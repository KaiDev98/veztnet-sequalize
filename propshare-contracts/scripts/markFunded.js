// scripts/markFunded.js
require("dotenv").config({ path: "../backend/.env" });
const hre = require("hardhat");

const PROPERTY_ID = "5b301e66-27c7-416a-ac83-70c9138a31a9"; // ← ganti ini

const FUNDING_ABI = [
  "function markAsFunded(string propertyId) external",
  "function properties(string) external view returns (string,address,uint256,uint256,uint256,uint256,bool,bool,uint256)",
];

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Using wallet:", deployer.address);

  const contract = new hre.ethers.Contract(
    process.env.FUNDING_CONTRACT_ADDRESS,
    FUNDING_ABI,
    deployer
  );

  // Cek status dulu
  const prop = await contract.properties(PROPERTY_ID);
  console.log("createdAt :", prop[8].toString());
  console.log("isFunded  :", prop[6]);
  console.log("isWithdrawn:", prop[7]);

  if (prop[8] === 0n) {
    console.log("❌ Property belum terdaftar di contract!");
    return;
  }
  if (prop[6]) {
    console.log("✅ Property sudah funded, skip");
    return;
  }

  console.log("Marking as funded...");
  const tx = await contract.markAsFunded(PROPERTY_ID);
  console.log("TX sent:", tx.hash);
  await tx.wait(1);
  console.log("✅ Done!");
}

main().catch(console.error);