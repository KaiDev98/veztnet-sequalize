// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract PropertyFunding is ReentrancyGuard {

    // ─── Events ──────────────────────────────────────────────────────────────────
    event PropertyCreated(string propertyId, address indexed owner, uint256 fundingTarget, uint256 totalTokens);
    event InvestmentMade(string propertyId, address indexed investor, uint256 amount, uint256 tokensReceived);
    event FundingCompleted(string propertyId, uint256 totalRaised);
    event FundsWithdrawn(string propertyId, address indexed owner, uint256 amount, uint256 fee);
    event DividendDistributed(string propertyId, uint256 totalAmount);
    event DividendClaimed(string propertyId, address indexed investor, uint256 amount);
    event PropertyMarkedFunded(string propertyId, address indexed markedBy);

    // ─── Structs ──────────────────────────────────────────────────────────────────
    struct Property {
        string  propertyId;
        address owner;
        uint256 fundingTarget;
        uint256 currentFunding;
        uint256 totalTokens;
        uint256 tokenPrice;
        bool    isFunded;
        bool    isWithdrawn;
        uint256 createdAt;
    }

    struct Investment {
        uint256 amount;
        uint256 tokenAmount;
        bool    exists;
    }

    // ─── State ────────────────────────────────────────────────────────────────────
    mapping(string  => Property)                        public properties;
    mapping(string  => mapping(address => Investment))  public investments;
    mapping(string  => address[])                       public propertyInvestors;
    mapping(string  => mapping(address => uint256))     public claimableDividends;
    mapping(string  => uint256)                         public totalDividendPool;

    uint256 public platformFeePercent = 2;
    address public feeCollector;
    address public admin;

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyPropertyOwner(string calldata propertyId) {
        require(properties[propertyId].owner == msg.sender, "Not property owner");
        _;
    }

    modifier propertyExists(string calldata propertyId) {
        require(properties[propertyId].createdAt > 0, "Property not found");
        _;
    }

    constructor() {
        admin        = msg.sender;
        feeCollector = msg.sender;
    }

    // ─── Admin: Register property ─────────────────────────────────────────────────
    function registerProperty(
        string  calldata propertyId,
        address owner,
        uint256 fundingTarget,
        uint256 totalTokens
    ) external onlyAdmin {
        require(properties[propertyId].createdAt == 0, "Property already registered");
        require(fundingTarget > 0 && totalTokens > 0, "Invalid params");

        uint256 tokenPrice = fundingTarget / totalTokens;

        properties[propertyId] = Property({
            propertyId:     propertyId,
            owner:          owner,
            fundingTarget:  fundingTarget,
            currentFunding: 0,
            totalTokens:    totalTokens,
            tokenPrice:     tokenPrice,
            isFunded:       false,
            isWithdrawn:    false,
            createdAt:      block.timestamp
        });

        emit PropertyCreated(propertyId, owner, fundingTarget, totalTokens);
    }

    // ─── Admin: Mark property as funded (sync off-chain investments) ──────────────
    function markAsFunded(string calldata propertyId)
        external onlyAdmin propertyExists(propertyId)
    {
        Property storage prop = properties[propertyId];
        require(!prop.isFunded,    "Already funded");
        require(!prop.isWithdrawn, "Already withdrawn");

        prop.isFunded      = true;
        prop.currentFunding = prop.fundingTarget;

        emit FundingCompleted(propertyId, prop.fundingTarget);
        emit PropertyMarkedFunded(propertyId, msg.sender);
    }

    // ─── Investor: Deposit ETH ────────────────────────────────────────────────────
    function invest(string calldata propertyId)
        external payable nonReentrant propertyExists(propertyId)
    {
        Property storage prop = properties[propertyId];
        require(!prop.isFunded, "Property already funded");
        require(msg.value > 0,  "Amount must be > 0");
        require(
            prop.currentFunding + msg.value <= prop.fundingTarget,
            "Exceeds funding target"
        );

        uint256 tokensReceived = (msg.value * prop.totalTokens) / prop.fundingTarget;

        if (investments[propertyId][msg.sender].exists) {
            investments[propertyId][msg.sender].amount      += msg.value;
            investments[propertyId][msg.sender].tokenAmount += tokensReceived;
        } else {
            investments[propertyId][msg.sender] = Investment({
                amount:      msg.value,
                tokenAmount: tokensReceived,
                exists:      true
            });
            propertyInvestors[propertyId].push(msg.sender);
        }

        prop.currentFunding += msg.value;

        if (prop.currentFunding >= prop.fundingTarget) {
            prop.isFunded = true;
            emit FundingCompleted(propertyId, prop.currentFunding);
        }

        emit InvestmentMade(propertyId, msg.sender, msg.value, tokensReceived);
    }

    // ─── Owner: Withdraw dana setelah funded ──────────────────────────────────────
    function withdrawFunds(string calldata propertyId)
        external nonReentrant propertyExists(propertyId) onlyPropertyOwner(propertyId)
    {
        Property storage prop = properties[propertyId];
        require(prop.isFunded,     "Property not fully funded");
        require(!prop.isWithdrawn, "Already withdrawn");

        prop.isWithdrawn = true;

        // Untuk properti yang di-markAsFunded (off-chain), contract tidak punya ETH
        // Maka kita skip transfer ETH dan hanya emit event sebagai bukti on-chain
        uint256 total   = prop.currentFunding;
        uint256 fee     = (total * platformFeePercent) / 100;
        uint256 toOwner = total - fee;

        uint256 contractBalance = address(this).balance;

        if (contractBalance >= total) {
            // Ada ETH di contract (invest() via contract) → transfer nyata
            if (fee > 0) {
                (bool feeSent, ) = payable(feeCollector).call{value: fee}("");
                require(feeSent, "Fee transfer failed");
            }
            (bool sent, ) = payable(msg.sender).call{value: toOwner}("");
            require(sent, "Transfer to owner failed");
        }
        // Jika tidak ada ETH (off-chain investment), emit event saja sebagai bukti

        emit FundsWithdrawn(propertyId, msg.sender, toOwner, fee);
    }

    // ─── Owner/Admin: Distribute dividend ────────────────────────────────────────
    function distributeDividend(string calldata propertyId)
        external payable nonReentrant propertyExists(propertyId)
    {
        Property storage prop = properties[propertyId];
        require(
            msg.sender == prop.owner || msg.sender == admin,
            "Not authorized"
        );
        require(msg.value > 0, "No ETH sent");

        address[] storage investors = propertyInvestors[propertyId];
        require(investors.length > 0, "No investors");

        uint256 pool = msg.value;
        totalDividendPool[propertyId] += pool;

        for (uint256 i = 0; i < investors.length; i++) {
            address investor = investors[i];
            uint256 tokens   = investments[propertyId][investor].tokenAmount;
            if (tokens > 0) {
                uint256 share = (pool * tokens) / prop.totalTokens;
                claimableDividends[propertyId][investor] += share;
            }
        }

        emit DividendDistributed(propertyId, pool);
    }

    // ─── Investor: Claim dividend ─────────────────────────────────────────────────
    function claimDividend(string calldata propertyId)
        external nonReentrant propertyExists(propertyId)
    {
        uint256 amount = claimableDividends[propertyId][msg.sender];
        require(amount > 0, "Nothing to claim");

        claimableDividends[propertyId][msg.sender] = 0;

        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        require(sent, "Transfer failed");

        emit DividendClaimed(propertyId, msg.sender, amount);
    }

    // ─── Views ────────────────────────────────────────────────────────────────────
    function getInvestment(string calldata propertyId, address investor)
        external view returns (uint256 amount, uint256 tokenAmount)
    {
        Investment storage inv = investments[propertyId][investor];
        return (inv.amount, inv.tokenAmount);
    }

    function getClaimable(string calldata propertyId, address investor)
        external view returns (uint256)
    {
        return claimableDividends[propertyId][investor];
    }

    function getInvestors(string calldata propertyId)
        external view returns (address[] memory)
    {
        return propertyInvestors[propertyId];
    }

    function isPropertyFunded(string calldata propertyId)
        external view returns (bool)
    {
        return properties[propertyId].isFunded;
    }

    // ─── Admin ────────────────────────────────────────────────────────────────────
    function setFeePercent(uint256 newFee) external onlyAdmin {
        require(newFee <= 10, "Max 10%");
        platformFeePercent = newFee;
    }

    function setFeeCollector(address newCollector) external onlyAdmin {
        feeCollector = newCollector;
    }

    receive() external payable {}
}