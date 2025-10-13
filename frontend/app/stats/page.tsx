"use client";

import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import styles from "./page.module.css";

interface EpochStats {
  epochId: number;
  tokenSymbol: string;
  status: "Active" | "Expired" | "Inactive";
  totalAllocated: string;
  totalClaimed: string;
  claimRate: number;
  uniqueClaimants: number;
  timeRemaining: string;
}

export default function StatsPage() {
  const [epochs, setEpochs] = useState<EpochStats[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock data - in production this would come from contract calls
  useEffect(() => {
    const mockEpochs: EpochStats[] = [
      {
        epochId: 0,
        tokenSymbol: "USDC",
        status: "Active",
        totalAllocated: "1,000,000",
        totalClaimed: "750,000",
        claimRate: 75,
        uniqueClaimants: 1250,
        timeRemaining: "7 days remaining",
      },
      {
        epochId: 1,
        tokenSymbol: "DAI",
        status: "Expired",
        totalAllocated: "5,000",
        totalClaimed: "4,500",
        claimRate: 90,
        uniqueClaimants: 890,
        timeRemaining: "Expired",
      },
      {
        epochId: 2,
        tokenSymbol: "WETH",
        status: "Active",
        totalAllocated: "100",
        totalClaimed: "30",
        claimRate: 30,
        uniqueClaimants: 45,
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
  const avgClaimRate = epochs.length > 0 
    ? epochs.reduce((sum, epoch) => sum + epoch.claimRate, 0) / epochs.length 
    : 0;

  return (
    <div className={styles.container}>
      <Navbar />
      <div className={styles.mainContent}>
        <div className={styles.header}>
          <h1 className={styles.title}>Platform Statistics</h1>
          <p className={styles.subtitle}>
            Overview of token distributions and claim activity
          </p>
        </div>

        {loading ? (
          <div className={styles.loadingContainer}>
            <div className={styles.spinner}></div>
            <p className={styles.loadingText}>Loading statistics...</p>
          </div>
        ) : (
          <div className={styles.content}>
            {/* Overview Stats */}
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statIcon}>📊</div>
                <div>
                  <p className={styles.statLabel}>Total Epochs</p>
                  <p className={styles.statValue}>{totalEpochs}</p>
                  <p className={styles.statSubtext}>Distribution periods</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>🪙</div>
                <div>
                  <p className={styles.statLabel}>Tokens Distributed</p>
                  <p className={styles.statValue}>{totalAllocated.toLocaleString()}</p>
                  <p className={styles.statSubtext}>Across all tokens</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>👥</div>
                <div>
                  <p className={styles.statLabel}>Unique Claimants</p>
                  <p className={styles.statValue}>
                    {Math.max(...epochs.map(e => e.uniqueClaimants))}
                  </p>
                  <p className={styles.statSubtext}>Total participants</p>
                </div>
              </div>

              <div className={styles.statCard}>
                <div className={styles.statIcon}>📈</div>
                <div>
                  <p className={styles.statLabel}>Avg Claim Rate</p>
                  <p className={styles.statValue}>{avgClaimRate.toFixed(1)}%</p>
                  <p className={styles.statSubtext}>Success rate</p>
                </div>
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
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Claim Rate</th>
                      <th className={`${styles.tableHeaderCell} ${styles.tableHeaderCellRight}`}>Claimants</th>
                      <th className={styles.tableHeaderCell}>Deadline</th>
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
                          {epoch.claimRate}%
                        </td>
                        <td className={`${styles.tableCell} ${styles.tableCellRight}`}>
                          {epoch.uniqueClaimants.toLocaleString()}
                        </td>
                        <td className={styles.tableCell}>
                          {epoch.timeRemaining}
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
