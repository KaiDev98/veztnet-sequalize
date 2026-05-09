// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * PropShare Coin (PSC) — ERC-20 token untuk simulasi investasi properti
 * Deploy ke Sepolia Testnet
 */
contract PropShareCoin is ERC20, Ownable {
    uint8 private constant _DECIMALS = 18;
    uint256 public constant MAX_SUPPLY = 100_000_000 * 10**18; // 100 juta PSC

    event TokensMinted(address indexed to, uint256 amount);
    event TokensBurned(address indexed from, uint256 amount);

    constructor() ERC20("PropShare Coin", "PSC") Ownable(msg.sender) {
        // Mint 10 juta PSC ke deployer (admin) sebagai initial supply
        _mint(msg.sender, 10_000_000 * 10**18);
    }

    /**
     * Admin bisa mint PSC ke investor sebagai saldo awal simulasi
     */
    function mintTo(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }

    /**
     * Mint PSC ke banyak alamat sekaligus (batch airdrop)
     */
    function batchMint(address[] calldata recipients, uint256 amountEach) external onlyOwner {
        require(totalSupply() + (amountEach * recipients.length) <= MAX_SUPPLY, "Exceeds max supply");
        for (uint256 i = 0; i < recipients.length; i++) {
            _mint(recipients[i], amountEach);
            emit TokensMinted(recipients[i], amountEach);
        }
    }

    function decimals() public pure override returns (uint8) {
        return _DECIMALS;
    }
}
