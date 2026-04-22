import { Contract, JsonRpcProvider } from "ethers";
import { CONTRACT_ADDRESS as FALLBACK_CONTRACT_ADDRESS } from "@/app/contract-config";
import { EDU_VERIFY_CHAIN_ABI } from "@/app/eduVerifyChainAbi";
import { getContractAddress, getRpcUrl } from "@/lib/config";

export function getRegistryAddress() {
  return getContractAddress() || FALLBACK_CONTRACT_ADDRESS;
}

export async function getRegistryContract() {
  const provider = new JsonRpcProvider(getRpcUrl());
  const address = getRegistryAddress();

  if (!address || address === "0x0000000000000000000000000000000000000000") {
    throw new Error("Blockchain contract address is not configured");
  }

  return new Contract(address, EDU_VERIFY_CHAIN_ABI, provider);
}

export async function getOnChainCertificate(certificateId: string) {
  const contract = await getRegistryContract();
  const record = await contract.getCertificateRecord(certificateId);

  return {
    certificateId: String(record[0]),
    certificateHash: String(record[1]),
    studentWallet: String(record[2]).toLowerCase(),
    issuerWallet: String(record[3]).toLowerCase(),
    issuedAt: Number(record[4]),
    updatedAt: Number(record[5]),
    status: String(record[6]),
    exists: Boolean(record[7]),
  };
}
