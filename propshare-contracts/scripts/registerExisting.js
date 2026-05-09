const hre = require("hardhat");
require("dotenv").config();

// ─── Isi data properti yang sudah ada di DB ───────────────────────────────────
const EXISTING_PROPERTIES = [
  {
    propertyId:    "ISI_PROPERTY_ID_DARI_DB",      // UUID dari database
    ownerWallet:   "ISI_WALLET_ADDRESS_OWNER",      // walletAddress owner di DB
    fundingTarget:  200000,                         // fundingTarget dalam Rp
    totalTokens:    200,                            // totalTokens di DB
  },
  // tambahkan properti lain jika ada
];

const FUNDING_ABI = [
  "function registerProperty(string propertyId, address owner, uint256 fundingTarget, uint256 totalTokens) external",
  "function properties(string) external view returns (string,address,uint256,uint256,uint256,uint256,bool,bool,uint256)",
];

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Registering with:", deployer.address);

  const contract = new hre.ethers.Contract(
    process.env.FUNDING_CONTRACT_ADDRESS,
    FUNDING_ABI,
    deployer
  );

  for (const prop of EXISTING_PROPERTIES) {
    try {
      // Cek dulu apakah sudah terdaftar
      const existing = await contract.properties(prop.propertyId);
      if (existing[8] > 0n) { // createdAt > 0 berarti sudah terdaftar
        console.log(`✅ Already registered: ${prop.propertyId}`);
        continue;
      }

      // Konversi Rp ke ETH simulasi (1 ETH = 1.000.000 Rp)
      const fundingInWei = hre.ethers.parseEther(
        (prop.fundingTarget / 1_000_000).toFixed(6)
      );

      console.log(`📝 Registering: ${prop.propertyId}`);
      console.log(`   Owner:   ${prop.ownerWallet}`);
      console.log(`   Target:  ${hre.ethers.formatEther(fundingInWei)} ETH`);
      console.log(`   Tokens:  ${prop.totalTokens}`);

      const tx = await contract.registerProperty(
        prop.propertyId,
        prop.ownerWallet,
        fundingInWei,
        prop.totalTokens
      );

      console.log(`   TX sent: ${tx.hash}`);
      await tx.wait(1);
      console.log(`   ✅ Confirmed!`);

    } catch (err) {
      console.error(`❌ Failed ${prop.propertyId}:`, err.message);
    }
  }

  console.log("\n✅ Done registering all properties!");
}

main().catch((err) => { console.error(err); process.exit(1); });