"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import Link from "next/link";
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
  const [epochs, setEpochs] = useState<AdminEpochData[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data - in production this would come from contract calls
  useEffect(() => {
    const mockEpochs: AdminEpochData[] = [
      {
        epochId: 0,
        tokenSymbol: "USDC",
        status: "Active",
        totalAllocated: "1,000,000",
        totalClaimed: "750,000",
        unclaimed: "250,000",
        claimRate: 75,
        timeRemaining: "7 days remaining",
      },
      {
        epochId: 1,
        tokenSymbol: "DAI",
        status: "Expired",
        totalAllocated: "5,000",
        totalClaimed: "4,500",
        unclaimed: "500",
        claimRate: 90,
        timeRemaining: "Expired",
      },
      {
        epochId: 2,
        tokenSymbol: "WETH",
        status: "Active",
        totalAllocated: "100",
        totalClaimed: "30",
        unclaimed: "70",
        claimRate: 30,
        timeRemaining: "14 days remaining",
      },
    ];
    
    setEpochs(mockEpochs);
    setLoading(false);
  }, []);

  const getStatusClass = (status: string) => {
    switch (status) {
      case "Active": return styles.statusActive;
      case "Expired": return styles.statusExpired;
      case "Inactive": return styles.statusInactive;
      default: return styles.statusInactive;
    }
  };

  const handleClawback = async (epochId: number) => {
    // TODO: Implement actual clawback logic with OnchainKit
    console.log(`Clawing back epoch ${epochId}`);
  };

  const totalEpochs = epochs.length;
  const activeEpochs = epochs.filter(e => e.status === "Active").length;
  const totalAllocated = epochs.reduce((sum, epoch) => {
    const allocated = parseFloat(epoch.totalAllocated.replace(/,/g, ""));
    return sum + allocated;
  }, 0);
  const totalClaimed = epochs.reduce((sum, epoch) => {
    const claimed = parseFloat(epoch.totalClaimed.replace(/,/g, ""));
    return sum + claimed;
  }, 0);
  const totalUnclaimed = epochs.reduce((sum, epoch) => {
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
                    {epochs.map((epoch) => (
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
                                className={`${styles.actionButton} ${styles.actionButtonRed}`}
                              >
                                💰 Clawback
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
