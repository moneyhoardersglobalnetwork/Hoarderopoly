import { ethers } from "hardhat";
import { expect } from "chai";

describe("HoarderopolyRewards", () => {
  it("pays a funded, signed match reward once and blocks replay", async () => {
    const [owner, verifier, player, funder] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("CoinToken");
    const token = await Token.deploy();
    await token.deployed();

    const cap = ethers.utils.parseEther("25");
    const poolAmount = ethers.utils.parseEther("100");
    const Rewards = await ethers.getContractFactory("HoarderopolyRewards");
    const rewards = await Rewards.deploy(token.address, verifier.address, cap);
    await rewards.deployed();

    await token.mint(funder.address, poolAmount);
    await token.connect(funder).approve(rewards.address, poolAmount);
    await rewards.connect(funder).fund(poolAmount);

    const matchId = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("match-001"));
    const amount = ethers.utils.parseEther("10");
    const deadline = Math.floor(Date.now() / 1000) + 3600;
    const network = await ethers.provider.getNetwork();
    const domain = {
      name: "Hoarderopoly Rewards",
      version: "1",
      chainId: network.chainId,
      verifyingContract: rewards.address,
    };
    const types = {
      MatchReward: [
        { name: "player", type: "address" },
        { name: "matchId", type: "bytes32" },
        { name: "amount", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
    };
    const signature = await verifier._signTypedData(domain, types, {
      player: player.address,
      matchId,
      amount,
      deadline,
    });

    await expect(rewards.connect(player).claim(matchId, amount, deadline, signature))
      .to.emit(rewards, "RewardClaimed")
      .withArgs(player.address, matchId, amount);
    expect(await token.balanceOf(player.address)).to.equal(amount);
    expect(await rewards.claimedMatch(matchId)).to.equal(true);
    await expect(rewards.connect(player).claim(matchId, amount, deadline, signature))
      .to.be.revertedWith("Match already claimed");
  });

  it("rejects a reward above the configured per-match cap", async () => {
    const [owner, verifier, player] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("CoinToken");
    const token = await Token.deploy();
    await token.deployed();
    const cap = ethers.utils.parseEther("5");
    const Rewards = await ethers.getContractFactory("HoarderopolyRewards");
    const rewards = await Rewards.deploy(token.address, verifier.address, cap);
    await rewards.deployed();

    const matchId = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("match-over-cap"));
    const amount = ethers.utils.parseEther("6");
    const deadline = Math.floor(Date.now() / 1000) + 3600;
    const network = await ethers.provider.getNetwork();
    const domain = { name: "Hoarderopoly Rewards", version: "1", chainId: network.chainId, verifyingContract: rewards.address };
    const types = { MatchReward: [
      { name: "player", type: "address" }, { name: "matchId", type: "bytes32" },
      { name: "amount", type: "uint256" }, { name: "deadline", type: "uint256" },
    ] };
    const signature = await verifier._signTypedData(domain, types, { player: player.address, matchId, amount, deadline });
    await expect(rewards.connect(player).claim(matchId, amount, deadline, signature))
      .to.be.revertedWith("Reward outside cap");
  });
});
