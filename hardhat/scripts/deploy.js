import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import hre from "hardhat";

async function main() {
  const { ethers } = await hre.network.create();

  const contract = await ethers.deployContract("EduVerifyChain");
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const code = await ethers.provider.getCode(contractAddress);

  if (code === "0x") {
    throw new Error(`Deployment failed: no bytecode found at ${contractAddress}`);
  }

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = dirname(__filename);
  const frontendDir = resolve(__dirname, "../../frontend/app");
  const frontendConfigPath = resolve(frontendDir, "contract-config.ts");

  mkdirSync(frontendDir, { recursive: true });

  writeFileSync(
    frontendConfigPath,
    `export const CONTRACT_ADDRESS = "${contractAddress}";\nexport const EXPECTED_CHAIN_ID = 31337;\n`
  );

  console.log("EduVerifyChain deployed to:", contractAddress);
  console.log("Frontend config updated:", frontendConfigPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});