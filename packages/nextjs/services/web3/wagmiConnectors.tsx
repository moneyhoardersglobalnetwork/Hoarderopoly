import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import { braveWallet, metaMaskWallet, rainbowWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
import { configureChains } from "wagmi";
import * as chains from "wagmi/chains";
import { alchemyProvider } from "wagmi/providers/alchemy";
import { publicProvider } from "wagmi/providers/public";
import scaffoldConfig from "~~/scaffold.config";
import { burnerWalletConfig } from "~~/services/web3/wagmi-burner/burnerWalletConfig";
import { getTargetNetwork } from "~~/utils/scaffold-eth";

const configuredNetwork = getTargetNetwork();
const { onlyLocalBurnerWallet } = scaffoldConfig;

// We always want to have mainnet enabled (ENS resolution, ETH price, etc). But only once.
const enabledChains = configuredNetwork.id === 1 ? [configuredNetwork] : [configuredNetwork, chains.mainnet];

/**
 * Chains for the app
 */
export const appChains = configureChains(
  enabledChains,
  [
    alchemyProvider({
      apiKey: scaffoldConfig.alchemyApiKey,
    }),
    publicProvider(),
  ],
  {
    stallTimeout: 3_000,
    ...(configuredNetwork.id !== chains.hardhat.id
      ? {
          pollingInterval: scaffoldConfig.pollingInterval,
        }
      : {}),
  },
);

const hasWalletConnectProjectId = scaffoldConfig.walletConnectProjectId.length > 0;

const wallets = [
  metaMaskWallet(
    hasWalletConnectProjectId
      ? {
          chains: appChains.chains,
          projectId: scaffoldConfig.walletConnectProjectId,
          shimDisconnect: true,
        }
      : {
          chains: appChains.chains,
          walletConnectVersion: "1",
          shimDisconnect: true,
        },
  ),
  braveWallet({ chains: appChains.chains }),
  ...(hasWalletConnectProjectId
    ? [
        rainbowWallet({ chains: appChains.chains, projectId: scaffoldConfig.walletConnectProjectId }),
        walletConnectWallet({ chains: appChains.chains, projectId: scaffoldConfig.walletConnectProjectId }),
      ]
    : []),
  ...(configuredNetwork.id === chains.hardhat.id || !onlyLocalBurnerWallet
    ? [burnerWalletConfig({ chains: [appChains.chains[0]] })]
    : []),
];

/**
 * wagmi connectors for the wagmi context
 */
export const wagmiConnectors = connectorsForWallets([
  {
    groupName: "Supported Wallets",
    wallets,
  },
]);
