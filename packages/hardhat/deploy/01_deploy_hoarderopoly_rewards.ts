import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { ethers } from "hardhat";

/**
 * Deploys only the new Hoarderopoly reward-pool contract.
 * Existing BOP token and CryptoMonopoly deployments are never redeployed here.
 * Requires explicit BOP_TOKEN_ADDRESS and HOARDEROPOLY_REWARD_SIGNER env values.
 */
const deployHoarderopolyRewards: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const tokenAddress = process.env.BOP_TOKEN_ADDRESS;
  const rewardSigner = process.env.HOARDEROPOLY_REWARD_SIGNER;
  if (!tokenAddress || !rewardSigner) {
    console.log("Skipping HoarderopolyRewards: set BOP_TOKEN_ADDRESS and HOARDEROPOLY_REWARD_SIGNER to deploy.");
    return;
  }
  if (!ethers.utils.isAddress(tokenAddress) || !ethers.utils.isAddress(rewardSigner)) {
    throw new Error("BOP_TOKEN_ADDRESS and HOARDEROPOLY_REWARD_SIGNER must be valid addresses.");
  }
  const { deployer } = await hre.getNamedAccounts();
  const maximum = ethers.utils.parseEther(process.env.HOARDEROPOLY_MAX_REWARD_BOP || "25");
  await hre.deployments.deploy("HoarderopolyRewards", {
    from: deployer,
    args: [tokenAddress, rewardSigner, maximum],
    log: true,
    autoMine: true,
  });
};
export default deployHoarderopolyRewards;
deployHoarderopolyRewards.tags = ["HoarderopolyRewards"];
