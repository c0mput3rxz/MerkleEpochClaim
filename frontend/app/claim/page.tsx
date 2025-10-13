"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import { useContract, useUserClaims } from "../lib/useContract";
import { formatTokenAmount } from "../lib/contractIntegration";
import Navbar from "../components/Navbar";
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
  const { epochs, loading, claimTokens, getMerkleProof } = useContract();
  const { userClaims, checkUserClaims } = useUserClaims();
  const [claiming, setClaiming] = useState<Record<number, boolean>>({});
  const [userEligibility, setUserEligibility] = useState<Record<number, any>>({});

  // Check user claims when epochs load
  useEffect(() => {
    if (epochs.length > 0 && address) {
      const epochIds = epochs.map(epoch => epoch.epochId);
      checkUserClaims(epochIds);
      
      // Check eligibility for each epoch
      checkEligibility(epochIds);
    }
  }, [epochs, address, checkUserClaims]);

  const checkEligibility = async (epochIds: number[]) => {
    if (!address) return;
    
    for (const epochId of epochIds) {
      try {
        const eligibility = await getMerkleProof(epochId, address);
        setUserEligibility(prev => ({
          ...prev,
          [epochId]: eligibility
        }));
      } catch (error) {
        console.error(`Failed to check eligibility for epoch ${epochId}:`, error);
        setUserEligibility(prev => ({
          ...prev,
          [epochId]: { eligible: false, amount: "0" }
        }));
      }
    }
  };

  const handleClaim = async (epochId: number) => {
    if (!isConnected || !address) return;
    
    setClaiming(prev => ({ ...prev, [epochId]: true }));
    
    try {
      // Get Merkle proof from API
      const proofData = await getMerkleProof(epochId, address);
      
      if (!proofData.eligible) {
        throw new Error('You are not eligible for this epoch');
      }
      
      await claimTokens(epochId, proofData.amount, proofData.proof);
      
      // Update eligibility after successful claim
      setUserEligibility(prev => ({
        ...prev,
        [epochId]: { ...proofData, claimed: true }
      }));
      
      // Show success message
      console.log(`Successfully claimed epoch ${epochId}`);
    } catch (error) {
      console.error(`Failed to claim epoch ${epochId}:`, error);
      // Show error message to user
    } finally {
      setClaiming(prev => ({ ...prev, [epochId]: false }));
    }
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
      <Navbar />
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