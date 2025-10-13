"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useContract } from "../lib/useContract";
import { formatTokenAmount } from "../lib/contractIntegration";
import Navbar from "../components/Navbar";
import styles from "./page.module.css";

interface AdminEpochData {
  epochId: number;
  tokenSymbol: string;
  status: "Active" | "Expired" | "Inactive";
  totalAllocated: string;
  totalClaimed: string;
  unclaimed: string;
  claimRate: number;
  timeRemaining: string;
}

export default function AdminPage() {
  const { isConnected, address } = useAccount();
  const { epochs, loading, clawbackTokens } = useContract();
  const [clawingBack, setClawingBack] = useState<Record<number, boolean>>({});

  // Convert contract epochs to admin format
  const adminEpochs: AdminEpochData[] = epochs.map(epoch => {
    const now = Math.floor(Date.now() / 1000);
    const isExpired = now > epoch.claimDeadline;
    const status = !epoch.active ? "Inactive" : isExpired ? "Expired" : "Active";
    
    const totalAllocated = parseFloat(epoch.totalAllocated);
    const totalClaimed = parseFloat(epoch.totalClaimed);
    const unclaimed = totalAllocated - totalClaimed;
    const claimRate = totalAllocated > 0 ? Math.round((totalClaimed / totalAllocated) * 100) : 0;
    
    const timeRemaining = isExpired 
      ? "Claim period ended" 
      : `${Math.ceil((epoch.claimDeadline - now) / (24 * 60 * 60))} days remaining`;

    return {
      epochId: epoch.epochId,
      tokenSymbol: "USDC", // In real implementation, get from token contract
      status,
      totalAllocated: formatTokenAmount(epoch.totalAllocated, 6),
      totalClaimed: formatTokenAmount(epoch.totalClaimed, 6),
      unclaimed: formatTokenAmount(unclaimed.toString(), 6),
      claimRate,
      timeRemaining,
    };
  });

  const getStatusClass = (status: string) => {
    switch (status) {
      case "Active": return styles.statusActive;
      case "Expired": return styles.statusExpired;
      case "Inactive": return styles.statusInactive;
      default: return styles.statusInactive;
    }
  };

  const handleClawback = async (epochId: number) => {
    setClawingBack(prev => ({ ...prev, [epochId]: true }));
    
    try {
      await clawbackTokens(epochId);
      console.log(`Successfully clawed back epoch ${epochId}`);
    } catch (error) {
      console.error(`Failed to clawback epoch ${epochId}:`, error);
    } finally {
      setClawingBack(prev => ({ ...prev, [epochId]: false }));
    }
  };

  const totalEpochs = adminEpochs.length;
  const activeEpochs = adminEpochs.filter(e => e.status === "Active").length;
  const totalAllocated = adminEpochs.reduce((sum, epoch) => {
    const allocated = parseFloat(epoch.totalAllocated.replace(/,/g, ""));
    return sum + allocated;
  }, 0);
  const totalClaimed = adminEpochs.reduce((sum, epoch) => {
    const claimed = parseFloat(epoch.totalClaimed.replace(/,/g, ""));
    return sum + claimed;
  }, 0);
  const totalUnclaimed = adminEpochs.reduce((sum, epoch) => {
    const unclaimed = parseFloat(epoch.unclaimed.replace(/,/g, ""));
    return sum + unclaimed;
  }, 0);

  if (!isConnected) {
    return (
      <div className={styles.connectContainer}>
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>⚠️</div>
          <h1 className={styles.connectTitle}>Wallet Not Connected</h1>
          <p className={styles.connectDescription}>
            Please connect your wallet to access the admin dashboard.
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
          <div className={styles.headerLeft}>
            <h1 className={styles.title}>Admin Dashboard</h1>
            <p className={styles.subtitle}>
              Manage token distributions and monitor claim activity
            </p>
          </div>
          <Link href="/admin/create" className={styles.createButton}>
            ➕ Create New Epoch
          </Link>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p className={styles.loadingText}>Loading admin data...</p>
          </div>
        ) : (
          <div className={styles.content}>
            {/* Admin Stats */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon}>📊</div>
                <div>
                  <p className={styles.statLabel}>Total Epochs</p>
                  <p className={styles.statValue}>{totalEpochs}</p>
                  <p className={styles.statSubtext}>All distributions</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>▶️</div>
                <div>
                  <p className={styles.statLabel}>Active Epochs</p>
                  <p className={styles.statValue}>{activeEpochs}</p>
                  <p className={styles.statSubtext}>Currently running</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>🪙</div>
                <div>
                  <p className={styles.statLabel}>Total Allocated</p>
                  <p className={styles.statValue}>{totalAllocated.toLocaleString()}</p>
                  <p className={styles.statSubtext}>Tokens distributed</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>✅</div>
                <div>
                  <p className={styles.statLabel}>Total Claimed</p>
                  <p className={styles.statValue}>{totalClaimed.toLocaleString()}</p>
                  <p className={styles.statSubtext}>Successfully claimed</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>⚠️</div>
                <div>
                  <p className={styles.statLabel}>Unclaimed</p>
                  <p className={styles.statValue}>{totalUnclaimed.toLocaleString()}</p>
                  <p className={styles.statSubtext}>Available for clawback</p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className={styles.quickActions}>
              <h2 className={styles.quickActionsTitle}>Quick Actions</h2>
              <div className={styles.quickActionsGrid}>
                <Link href="/admin/create" className={styles.quickActionButton}>
                  ➕ Create Epoch
                </Link>
                <Link href="/admin/merkle" className={styles.quickActionButton}>
                  🌳 Build Merkle Tree
                </Link>
                <button className={styles.quickActionButton}>
                  📥 Export Reports
                </button>
                <button className={styles.quickActionButton}>
                  ⚙️ Settings
                </button>
              </div>
            </div>

            {/* Epochs Table */}
            <div className={styles.tableSection}>
              <div className={styles.tableHeader}>
                <h2 className={styles.tableTitle}>All Epochs</h2>
              </div>
              <div className={styles.tableContainer}>
                <table className={styles.table}>
                  <thead className={styles.tableHead}>
                    <tr>
                      <th className={styles.tableHeaderCell}>Epoch</th>
                      <th className={styles.tableHeaderCell}>Token</th>
                      <th className={styles.tableHeaderCell}>Status</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Allocated</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Claimed</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Unclaimed</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Claim Rate</th>
                      <th className={styles.tableHeaderCell}>Deadline</th>
                      <th className={styles.tableHeaderCell}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className={styles.tableBody}>
                    {adminEpochs.map((epoch) => (
                      <tr key={epoch.epochId} className={styles.tableRow}>
                        <td className={`${styles.tableCell} ${styles.tableCellBold}`}>
                          #{epoch.epochId}
                        </td>
                        <td className={styles.tableCell}>
                          {epoch.tokenSymbol}
                        </td>
                        <td className={styles.tableCell}>
                          <span className={`${styles.statusBadge} ${getStatusClass(epoch.status)}`}>
                            {epoch.status}
                          </span>
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                          {epoch.totalAllocated}
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                          {epoch.totalClaimed}
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                          {epoch.unclaimed}
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                          {epoch.claimRate}%
                        </td>
                        <td className={styles.tableCell}>
                          {epoch.timeRemaining}
                        </td>
                        <td className={styles.tableCell}>
                          <div className={styles.actionsCell}>
                            <button className={styles.actionButton}>
                              👁️ View
                            </button>
                            {epoch.status === "Expired" && (
                              <button
                                onClick={() => handleClawback(epoch.epochId)}
                                disabled={clawingBack[epoch.epochId]}
                                className={`${styles.actionButton} ${styles.actionButtonRed}`}
                              >
                                {clawingBack[epoch.epochId] ? "⏳ Clawing..." : "💰 Clawback"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
