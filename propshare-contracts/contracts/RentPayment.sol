// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * RentPayment — Contract untuk pembayaran sewa menggunakan PSC atau ETH
 * Deploy ke Sepolia Testnet
 */
contract RentPayment is Ownable, ReentrancyGuard {

    IERC20 public immutable pscToken;

    // ─── Events ──────────────────────────────────────────────────────────────────
    event RentPaid(
        address indexed tenant,
        address indexed owner,
        string  rentalId,
        uint256 amount,
        bool    isPSC,
        uint256 timestamp
    );

    event PaymentRefunded(
        address indexed tenant,
        string  rentalId,
        uint256 amount
    );

    // ─── Structs ──────────────────────────────────────────────────────────────────
    struct Payment {
        address tenant;
        address owner;
        string  rentalId;
        uint256 amount;
        bool    isPSC;
        uint256 timestamp;
        bool    refunded;
    }

    // ─── State ────────────────────────────────────────────────────────────────────
    mapping(bytes32 => Payment) public payments;   // txKey → Payment
    mapping(string  => bytes32) public rentalTxKey; // rentalId → latest txKey
    bytes32[] public allPaymentKeys;

    uint256 public platformFeePercent = 2; // 2% platform fee
    address public feeCollector;

    constructor(address _pscToken) Ownable(msg.sender) {
        pscToken     = IERC20(_pscToken);
        feeCollector = msg.sender;
    }

    // ─── Pay with PSC ─────────────────────────────────────────────────────────────
    function payRentWithPSC(
        address ownerAddr,
        string  calldata rentalId,
        uint256 amount
    ) external nonReentrant {
        require(amount > 0,           "Amount must be > 0");
        require(ownerAddr != address(0), "Invalid owner");

        uint256 fee       = (amount * platformFeePercent) / 100;
        uint256 toOwner   = amount - fee;

        // Transfer PSC: tenant → owner
        require(pscToken.transferFrom(msg.sender, ownerAddr, toOwner), "Transfer to owner failed");
        // Transfer PSC: tenant → feeCollector
        if (fee > 0) {
            require(pscToken.transferFrom(msg.sender, feeCollector, fee), "Fee transfer failed");
        }

        _recordPayment(msg.sender, ownerAddr, rentalId, amount, true);
    }

    // ─── Pay with ETH ─────────────────────────────────────────────────────────────
    function payRentWithETH(
        address payable ownerAddr,
        string  calldata rentalId
    ) external payable nonReentrant {
        require(msg.value > 0,           "Amount must be > 0");
        require(ownerAddr != address(0), "Invalid owner");

        uint256 fee     = (msg.value * platformFeePercent) / 100;
        uint256 toOwner = msg.value - fee;

        // Transfer ETH ke owner
        (bool sentOwner, ) = ownerAddr.call{value: toOwner}("");
        require(sentOwner, "ETH transfer to owner failed");

        // Transfer ETH fee
        if (fee > 0) {
            (bool sentFee, ) = payable(feeCollector).call{value: fee}("");
            require(sentFee, "Fee transfer failed");
        }

        _recordPayment(msg.sender, ownerAddr, rentalId, msg.value, false);
    }

    // ─── Internal: Record payment ─────────────────────────────────────────────────
    function _recordPayment(
        address tenant,
        address owner,
        string  memory rentalId,
        uint256 amount,
        bool    isPSC
    ) internal {
        bytes32 key = keccak256(abi.encodePacked(tenant, rentalId, block.timestamp));

        payments[key] = Payment({
            tenant:    tenant,
            owner:     owner,
            rentalId:  rentalId,
            amount:    amount,
            isPSC:     isPSC,
            timestamp: block.timestamp,
            refunded:  false
        });

        rentalTxKey[rentalId] = key;
        allPaymentKeys.push(key);

        emit RentPaid(tenant, owner, rentalId, amount, isPSC, block.timestamp);
    }

    // ─── Verify payment on-chain ──────────────────────────────────────────────────
    function verifyPayment(string calldata rentalId)
        external view returns (bool paid, uint256 amount, uint256 timestamp)
    {
        bytes32 key     = rentalTxKey[rentalId];
        Payment storage p = payments[key];
        return (p.timestamp > 0 && !p.refunded, p.amount, p.timestamp);
    }

    // ─── Admin: Update fee ────────────────────────────────────────────────────────
    function setFeePercent(uint256 newFee) external onlyOwner {
        require(newFee <= 10, "Max fee 10%");
        platformFeePercent = newFee;
    }

    function setFeeCollector(address newCollector) external onlyOwner {
        feeCollector = newCollector;
    }
}
