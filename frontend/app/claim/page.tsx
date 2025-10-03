"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import styles from "./page.module.css";

interface EpochData {
  epochId: number;
  tokenSymbol: string;
  status: "Active" | "Expired" | "Inactive";
  totalAllocated: string;
  totalClaimed: string;
  claimRate: number;
  timeRemaining: string;
  userAllocation?: string;
  canClaim?: boolean;
}

export default function ClaimPage() {
  const { isConnected, address } = useAccount();
  const [epochs, setEpochs] = useState<EpochData[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data - in production this would come from contract calls
  useEffect(() => {
    const mockEpochs: EpochData[] = [
      {
        epochId: 0,
        tokenSymbol: "USDC",
        status: "Active",
        totalAllocated: "1,000,000",
        totalClaimed: "750,000",
        claimRate: 75,
        timeRemaining: "7 days remaining",
        userAllocation: "100.0",
        canClaim: true,
      },
      {
        epochId: 1,
        tokenSymbol: "DAI",
        status: "Expired",
        totalAllocated: "5,000",
        totalClaimed: "4,500",
        claimRate: 90,
        timeRemaining: "Claim period ended",
        userAllocation: "50.0",
        canClaim: false,
      },
      {
        epochId: 2,
        tokenSymbol: "WETH",
        status: "Active",
        totalAllocated: "100",
        totalClaimed: "30",
        claimRate: 30,
        timeRemaining: "14 days remaining",
        userAllocation: "0.5",
        canClaim: true,
      },
    ];
    
    setEpochs(mockEpochs);
    setLoading(false);
  }, []);

  const handleClaim = async (epochId: number) => {
    // TODO: Implement actual claim logic with OnchainKit
    console.log(`Claiming epoch ${epochId}`);
  };

  if (!isConnected) {
    return (
      <div className={styles.connectContainer}>
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>🔗</div>
          <h1 className={styles.connectTitle}>Connect Your Wallet</h1>
          <p className={styles.connectDescription}>
            Connect your wallet to check if you're eligible for any token distributions
          </p>
          <Wallet>
            <ConnectWallet />
          </Wallet>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <h1 className={styles.title}>Your Token Claims</h1>
          <p className={styles.subtitle}>
            Check your eligibility and claim tokens from available distributions
          </p>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p className={styles.loadingText}>Loading your claims...</p>
          </div>
        ) : (
          <div className={styles.content}>
            {/* Available Epochs */}
            <div className={styles.epochsSection}>
              <h2 className={styles.epochsTitle}>Available Epochs</h2>
              <div className={styles.content}>
                {epochs.map((epoch) => (
                  <div key={epoch.epochId} className={styles.epochCard}>
                    <div className={styles.epochHeader}>
                      <div className={styles.epochInfo}>
                        <h3 className={styles.epochTitle}>Epoch #{epoch.epochId}</h3>
                        <p className={styles.epochToken}>{epoch.tokenSymbol} Token</p>
                      </div>
                      <span
                        className={`${styles.statusBadge} ${
                          epoch.status === "Active"
                            ? styles.statusActive
                            : epoch.status === "Expired"
                            ? styles.statusExpired
                            : styles.statusInactive
                        }`}
                      >
                        {epoch.status}
                      </span>
                    </div>

                    <div className={styles.allocationSection}>
                      <p className={styles.allocationLabel}>Your Allocation</p>
                      <p className={styles.allocationAmount}>
                        {epoch.userAllocation} {epoch.tokenSymbol}
                      </p>
                      <p className={styles.timeRemaining}>{epoch.timeRemaining}</p>
                    </div>

                    <button
                      onClick={() => handleClaim(epoch.epochId)}
                      disabled={!epoch.canClaim}
                      className={`${styles.claimButton} ${
                        epoch.canClaim ? styles.claimButtonEnabled : styles.claimButtonDisabled
                      }`}
                    >
                      {epoch.canClaim ? (
                        <span>
                          🎁 Claim Tokens
                        </span>
                      ) : (
                        <span>
                          ⏰ Claim Period Ended
                        </span>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* No claims message */}
            {epochs.filter(e => e.canClaim).length === 0 && (
              <div className={styles.noClaimsCard}>
                <div className={styles.noClaimsIcon}>ℹ️</div>
                <h3 className={styles.noClaimsTitle}>No Claimable Tokens</h3>
                <p className={styles.noClaimsDescription}>
                  You don't have any claimable tokens at the moment. Check back later for new distributions.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}