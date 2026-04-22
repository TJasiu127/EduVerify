import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const EduVerifyChainModule = buildModule("EduVerifyChainModule", (m) => {
  const eduVerifyChain = m.contract("EduVerifyChain");

  return { eduVerifyChain };
});

export default EduVerifyChainModule;