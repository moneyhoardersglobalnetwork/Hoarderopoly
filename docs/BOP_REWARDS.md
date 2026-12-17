# Hoarderopoly BOP rewards

## Current status

The game connects wallets through RainbowKit on Polygon. The BOP reward pool contract is source code only until it is deliberately deployed and funded. The game does not mint BOP, does not spend players' BOP, and does not advertise preview matches as claimable rewards.

## Reward design

- The game uses Hoard Credits for board purchases, rent, upgrades, auctions and trades.
- A separate `HoarderopolyRewards` contract holds BOP transferred into it by an authorized funder.
- A trusted match-verifier signs an EIP-712 reward voucher for a player's wallet, unique match ID, amount and expiry.
- Claims are one-time per match ID, expire, and are capped by `maxRewardPerMatch`.
- The reward contract uses OpenZeppelin SafeERC20, ECDSA, EIP-712 and ReentrancyGuard.
- The existing BOP token and legacy CryptoMonopoly contracts are not modified.

## Deployment is intentionally opt-in

Set these variables in the deployer's private environment; do not commit them:

- `BOP_TOKEN_ADDRESS`: verified BOP ERC-20 address on Polygon.
- `HOARDEROPOLY_REWARD_SIGNER`: dedicated backend signer address that will attest verified matches.
- `HOARDEROPOLY_MAX_REWARD_BASE_UNITS`: maximum reward per match expressed in the BOP token's smallest units. Check `decimals()` on the verified token contract first.

Then, after independently verifying the token and signer addresses and deciding the initial reward budget:

```powershell
cd packages/hardhat
yarn deploy --network polygon --tags HoarderopolyRewards
```

The deployment script skips itself unless both required addresses are present. It deploys only the new reward-pool contract; it does not redeploy CoinToken or CryptoMonopoly.

## Funding

After deployment, the pool owner/funder approves the reward contract to spend a chosen BOP amount, then calls `fund(amount)`. Use the BOP token's actual decimals when converting the funding amount. Confirm the pool balance on PolygonScan before enabling any claim UI.

## Backend requirements before public rewards

1. Verify match completion server-side; never trust a client-submitted winner or score.
2. Apply anti-cheat, duplicate-account, wallet and rate-limit checks.
3. Sign vouchers only for completed eligible matches, with a unique random match ID and short expiry.
4. Keep the signing key in a secret manager or HSM; never ship it to the browser.
5. Set a daily/season budget off-chain and monitor pool balance and claims.
6. Deploy and audit the contract, fund it, and verify it on PolygonScan before enabling claims in the frontend.

The contract's on-chain per-match cap is a second guardrail, not a replacement for the backend budget or security review.
