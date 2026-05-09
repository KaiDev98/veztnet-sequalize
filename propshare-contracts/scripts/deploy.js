const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  // 1. Deploy PropShareCoin
  const PSC = await hre.ethers.getContractFactory("PropShareCoin");
  const psc = await PSC.deploy();
  await psc.waitForDeployment();
  const pscAddress = await psc.getAddress();
  console.log("PropShareCoin deployed to:", pscAddress);

  // 2. Deploy RentPayment
  const RentPayment = await hre.ethers.getContractFactory("RentPayment");
  const rent = await RentPayment.deploy(pscAddress);
  await rent.waitForDeployment();
  const rentAddress = await rent.getAddress();
  console.log("RentPayment deployed to:", rentAddress);

  // 3. Deploy PropertyFunding
  const PropertyFunding = await hre.ethers.getContractFactory("PropertyFunding");
  const funding = await PropertyFunding.deploy();
  await funding.waitForDeployment();
  const fundingAddress = await funding.getAddress();
  console.log("PropertyFunding deployed to:", fundingAddress);

  // 4. Output env vars
  console.log("\n=== Salin ke .env frontend & backend ===");
  console.log(`VITE_PSC_CONTRACT_ADDRESS=${pscAddress}`);
  console.log(`VITE_RENT_CONTRACT_ADDRESS=${rentAddress}`);
  console.log(`VITE_FUNDING_CONTRACT_ADDRESS=${fundingAddress}`);
  console.log(`PSC_CONTRACT_ADDRESS=${pscAddress}`);
  console.log(`RENT_CONTRACT_ADDRESS=${rentAddress}`);
  console.log(`FUNDING_CONTRACT_ADDRESS=${fundingAddress}`);
  console.log(`NETWORK=sepolia`);
  console.log("========================================\n");

  // 5. Verify (opsional)
  if (process.env.ETHERSCAN_API_KEY) {
    await hre.run("verify:verify", { address: pscAddress, constructorArguments: [] });
    await hre.run("verify:verify", { address: rentAddress, constructorArguments: [pscAddress] });
    await hre.run("verify:verify", { address: fundingAddress, constructorArguments: [] });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });