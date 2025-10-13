"use client";
import { ReactNode } from "react";
import { base } from "wagmi/chains";
import { OnchainKitProvider } from "@coinbase/onchainkit";
import "@coinbase/onchainkit/styles.css";

// Unicorn Wallet configuration
const unicornWallet = {
  id: "unicorn",
  name: "Unicorn Wallet",
  icon: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iOCIgZmlsbD0iIzAwMDAwMCIvPgo8cGF0aCBkPSJNOCAxMkgxNlYyMEgyNFYxMkgxNlY0SDhWMTJaIiBmaWxsPSIjRkZGRkZGIi8+Cjwvc3ZnPgo=",
  downloadUrls: {
    chrome: "https://chrome.google.com/webstore/detail/unicorn-wallet",
    firefox: "https://addons.mozilla.org/en-US/firefox/addon/unicorn-wallet",
    safari: "https://apps.apple.com/app/unicorn-wallet",
  },
};

export function RootProvider({ children }: { children: ReactNode }) {
  return (
    <OnchainKitProvider
      apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
      chain={base}
      config={{
        appearance: {
          mode: "auto",
        },
        wallet: {
          display: "modal",
          preference: ["coinbaseWallet", "metamask", "walletConnect", "unicorn"],
          customWallets: [unicornWallet],
        },
      }}
    >
      {children}
    </OnchainKitProvider>
  );
}
