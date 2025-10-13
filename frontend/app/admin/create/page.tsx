"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useContract, useERC20 } from "../../lib/useContract";
import { parseTokenAmount, formatTokenAmount } from "../../lib/contractIntegration";
import { MerkleService } from "../../lib/merkleService";
import Navbar from "../../components/Navbar";
import styles from "./page.module.css";

interface Step {
  number: number;
  title: string;
  description: string;
}

export default function CreateEpochPage() {
  const { isConnected, address } = useAccount();
  const { createEpoch } = useContract();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [tokenAddress, setTokenAddress] = useState("");
  const [deadline, setDeadline] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [merkleData, setMerkleData] = useState<any>(null);
  
  // Use the ERC20 hook to get token information
  const { tokenInfo, balance, allowance, loadBalance, loadAllowance } = useERC20(tokenAddress);

  // Load token information when address changes
  useEffect(() => {
    if (tokenAddress && tokenAddress.length === 42) {
      loadBalance();
      loadAllowance();
    }
  }, [tokenAddress, loadBalance, loadAllowance]);

  const steps: Step[] = [
    { number: 1, title: "Token Selection", description: "Choose the token to distribute" },
    { number: 2, title: "Upload Recipients", description: "Upload CSV with addresses and amounts" },
    { number: 3, title: "Set Deadline", description: "Configure claim deadline" },
    { number: 4, title: "Review & Deploy", description: "Review and create the epoch" },
  ];

  const handleCreateEpoch = async () => {
    if (!tokenAddress || !deadline || !csvFile || !merkleData) {
      alert("Please fill in all fields and generate Merkle data");
      return;
    }

    setCreating(true);
    try {
      const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);

      await createEpoch({
        token: tokenAddress as `0x${string}`,
        merkleRoot: merkleData.merkleRoot,
        claimDeadline: deadlineTimestamp,
        totalAllocated: merkleData.totalAmount,
      });

      alert("Epoch Created Successfully!");
      setStep(1);
      setTokenAddress("");
      setDeadline("");
      setCsvFile(null);
      setMerkleData(null);
    } catch (error) {
      console.error("Failed to create epoch:", error);
      alert(`Failed to create epoch: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setCreating(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCsvFile(file);
      setLoading(true);
      try {
        const csvContent = await file.text();
        const result = await MerkleService.generateMerkleTree(
          `epoch_${Date.now()}`, // Unique ID for the epoch
          csvContent
        );
        if (result.success) {
          setMerkleData(result.data);
          alert("Merkle tree generated successfully!");
        } else {
          throw new Error(result.error || "Failed to generate Merkle tree");
        }
      } catch (error) {
        console.error("Error processing CSV or generating Merkle tree:", error);
        alert(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
        setMerkleData(null);
      } finally {
        setLoading(false);
      }
    }
  };

  if (!isConnected) {
    return (
      <div className={styles.connectContainer}>
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>⚠️</div>
          <h1 className={styles.connectTitle}>Wallet Not Connected</h1>
          <p className={styles.connectDescription}>
            Please connect your wallet to create epochs.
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
          <Link href="/admin" className={styles.backButton}>
            ← Back to Admin
          </Link>
          <h1 className={styles.title}>Create New Epoch</h1>
          <p className={styles.subtitle}>
            Set up a new token distribution period
          </p>
        </div>

        {/* Progress Steps */}
        <div className={styles.progressCard}>
          <div className={styles.progressContainer}>
            <div className={styles.progressSteps}>
              {steps.map((stepItem, index) => (
                <div key={stepItem.number} className={styles.progressStep}>
                  <div className={styles.progressStep}>
                    <div
                      className={`${styles.stepNumber} ${
                        step >= stepItem.number ? styles.stepNumberActive : styles.stepNumberInactive
                      }`}
                    >
                      {stepItem.number}
                    </div>
                    <div className={styles.stepInfo}>
                      <p
                        className={`${styles.stepTitle} ${
                          step >= stepItem.number ? styles.stepTitleActive : ""
                        }`}
                      >
                        {stepItem.title}
                      </p>
                      <p className={styles.stepDescription}>{stepItem.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={styles.stepConnector} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Step 1: Token Selection */}
        {step === 1 && (
          <div className={styles.stepCard}>
            <h2 className={styles.stepTitle}>Select Token</h2>
            <p className={styles.stepDescription}>
              Enter the ERC20 token address you wish to distribute.
            </p>
            <div className={styles.formGroup}>
              <label htmlFor="tokenAddress" className={styles.formLabel}>
                Token Address
              </label>
              <input
                type="text"
                id="tokenAddress"
                className={styles.formInput}
                value={tokenAddress}
                onChange={(e) => setTokenAddress(e.target.value)}
                placeholder="e.g., 0x..."
              />
              {tokenAddress && tokenAddress.length !== 42 && (
                <p className={styles.errorText}>
                  Please enter a valid Ethereum address (42 characters starting with 0x)
                </p>
              )}
            </div>
            {tokenAddress && tokenAddress.length === 42 && (
              <div className={styles.tokenInfo}>
                {tokenInfo && tokenInfo.name ? (
                  <>
                    <p>
                      <strong>Name:</strong> {tokenInfo.name}
                    </p>
                    <p>
                      <strong>Symbol:</strong> {tokenInfo.symbol}
                    </p>
                    <p>
                      <strong>Decimals:</strong> {tokenInfo.decimals}
                    </p>
                    <p>
                      <strong>Your Balance:</strong> {formatTokenAmount(balance, tokenInfo.decimals)} {tokenInfo.symbol}
                    </p>
                    <p>
                      <strong>Allowance:</strong> {formatTokenAmount(allowance, tokenInfo.decimals)} {tokenInfo.symbol}
                    </p>
                  </>
                ) : (
                  <p>Loading token information...</p>
                )}
              </div>
            )}
            <div className={styles.navigationButtons}>
              <button
                onClick={() => setStep(2)}
                disabled={!tokenAddress || !tokenInfo || !tokenInfo.name}
                className={styles.nextButton}
              >
                Next: Upload Recipients →
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Upload Recipients */}
        {step === 2 && (
          <div className={styles.stepCard}>
            <h2 className={styles.stepTitle}>Upload Recipients</h2>
            <p className={styles.stepDescription}>
              Upload a CSV file containing recipient addresses and their allocated amounts.
            </p>
            <div className={styles.formGroup}>
              <label htmlFor="csvFile" className={styles.formLabel}>
                CSV File
              </label>
              <input
                type="file"
                id="csvFile"
                accept=".csv"
                onChange={handleFileUpload}
                className={styles.fileInput}
              />
            </div>
            {loading && (
              <div className={styles.loadingContainer}>
                <div className={styles.spinner}></div>
                <p className={styles.loadingText}>Processing CSV and generating Merkle tree...</p>
              </div>
            )}
            {merkleData && (
              <div className={styles.merkleInfo}>
                <p>
                  <strong>Merkle Root:</strong> {merkleData.merkleRoot.substring(0, 10)}...
                </p>
                <p>
                  <strong>Total Recipients:</strong> {merkleData.claims.length}
                </p>
                <p>
                  <strong>Total Allocated:</strong> {merkleData.totalAmount} tokens
                </p>
              </div>
            )}
            <div className={styles.navigationButtons}>
              <button
                onClick={() => setStep(1)}
                className={styles.backButton}
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!csvFile || !merkleData}
                className={styles.nextButton}
              >
                Next: Set Deadline →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Set Deadline */}
        {step === 3 && (
          <div className={styles.stepCard}>
            <h2 className={styles.stepTitle}>Set Claim Deadline</h2>
            <p className={styles.stepDescription}>
              Specify the date and time when the claim period will end.
            </p>
            <div className={styles.formGroup}>
              <label htmlFor="deadline" className={styles.formLabel}>
                Claim Deadline
              </label>
              <input
                type="datetime-local"
                id="deadline"
                className={styles.formInput}
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className={styles.navigationButtons}>
              <button
                onClick={() => setStep(2)}
                className={styles.backButton}
              >
                ← Back
              </button>
              <button
                onClick={() => setStep(4)}
                disabled={!deadline}
                className={styles.nextButton}
              >
                Next: Review & Deploy →
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review & Deploy */}
        {step === 4 && (
          <div className={styles.stepCard}>
            <h2 className={styles.stepTitle}>Review & Deploy</h2>
            <p className={styles.stepDescription}>
              Review the epoch details and deploy the contract.
            </p>
            <div className={styles.reviewSection}>
              <p>
                <strong>Token Address:</strong> {tokenAddress}
              </p>
              <p>
                <strong>Token Name:</strong> {tokenInfo?.name || "Loading..."}
              </p>
              <p>
                <strong>Token Symbol:</strong> {tokenInfo?.symbol || "Loading..."}
              </p>
              <p>
                <strong>Merkle Root:</strong> {merkleData?.merkleRoot}
              </p>
              <p>
                <strong>Total Allocated:</strong> {formatTokenAmount(merkleData?.totalAmount || "0", tokenInfo?.decimals || 18)} {tokenInfo?.symbol || ""}
              </p>
              <p>
                <strong>Claim Deadline:</strong> {new Date(deadline).toLocaleString()}
              </p>
            </div>
            <div className={styles.actionButtons}>
              <button
                onClick={handleCreateEpoch}
                disabled={creating}
                className={`${styles.createButton} ${creating ? styles.buttonDisabled : ''}`}
              >
                {creating ? (
                  <>
                    <div className={styles.spinner}></div>
                    Creating...
                  </>
                ) : (
                  "Create Epoch"
                )}
              </button>
            </div>
            <div className={styles.navigationButtons}>
              <button
                onClick={() => setStep(3)}
                className={styles.backButton}
              >
                ← Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
