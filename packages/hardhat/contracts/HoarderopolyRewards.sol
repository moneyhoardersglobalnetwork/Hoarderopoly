// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/draft-EIP712.sol";

/**
 * @title HoarderopolyRewards
 * @notice A separately funded BOP reward pool. A trusted match verifier signs
 *         capped, one-time rewards; players claim only for their own wallet.
 * @dev This contract does not mint BOP and does not alter the existing BOP token.
 */
contract HoarderopolyRewards is Ownable, ReentrancyGuard, EIP712 {
    using SafeERC20 for IERC20;

    bytes32 private constant MATCH_REWARD_TYPEHASH =
        keccak256("MatchReward(address player,bytes32 matchId,uint256 amount,uint256 deadline)");

    IERC20 public immutable bopToken;
    address public rewardSigner;
    uint256 public maxRewardPerMatch;
    mapping(bytes32 => bool) public claimedMatch;

    event PoolFunded(address indexed funder, uint256 amount);
    event RewardClaimed(address indexed player, bytes32 indexed matchId, uint256 amount);
    event RewardSignerUpdated(address indexed previousSigner, address indexed newSigner);
    event MaxRewardUpdated(uint256 previousMaximum, uint256 newMaximum);

    constructor(address tokenAddress, address initialRewardSigner, uint256 initialMaxReward)
        EIP712("Hoarderopoly Rewards", "1")
    {
        require(tokenAddress != address(0), "Invalid token");
        require(initialRewardSigner != address(0), "Invalid signer");
        require(initialMaxReward > 0, "Invalid reward cap");
        bopToken = IERC20(tokenAddress);
        rewardSigner = initialRewardSigner;
        maxRewardPerMatch = initialMaxReward;
    }

    function fund(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount is zero");
        bopToken.safeTransferFrom(msg.sender, address(this), amount);
        emit PoolFunded(msg.sender, amount);
    }

    function claim(bytes32 matchId, uint256 amount, uint256 deadline, bytes calldata signature)
        external
        nonReentrant
    {
        require(matchId != bytes32(0), "Invalid match id");
        require(!claimedMatch[matchId], "Match already claimed");
        require(block.timestamp <= deadline, "Signature expired");
        require(amount > 0 && amount <= maxRewardPerMatch, "Reward outside cap");

        bytes32 structHash = keccak256(
            abi.encode(MATCH_REWARD_TYPEHASH, msg.sender, matchId, amount, deadline)
        );
        bytes32 digest = _hashTypedDataV4(structHash);
        address recovered = ECDSA.recover(digest, signature);
        require(recovered == rewardSigner, "Invalid reward signature");
        require(bopToken.balanceOf(address(this)) >= amount, "Reward pool underfunded");

        claimedMatch[matchId] = true;
        bopToken.safeTransfer(msg.sender, amount);
        emit RewardClaimed(msg.sender, matchId, amount);
    }

    function setRewardSigner(address newSigner) external onlyOwner {
        require(newSigner != address(0), "Invalid signer");
        emit RewardSignerUpdated(rewardSigner, newSigner);
        rewardSigner = newSigner;
    }

    function setMaxRewardPerMatch(uint256 newMaximum) external onlyOwner {
        require(newMaximum > 0, "Invalid reward cap");
        emit MaxRewardUpdated(maxRewardPerMatch, newMaximum);
        maxRewardPerMatch = newMaximum;
    }

    function poolBalance() external view returns (uint256) {
        return bopToken.balanceOf(address(this));
    }
}
