"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

interface Step {
  number: number;
  title: string;
  description: string;
}

export default function CreateEpochPage() {
  const { isConnected, address } = useAccount();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [tokenAddress, setTokenAddress] = useState("");
  const [deadline, setDeadline] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const steps: Step[] = [
    { number: 1, title: "Token Selection", description: "Choose the token to distribute" },
    { number: 2, title: "Upload Recipients", description: "Upload CSV with addresses and amounts" },
    { number: 3, title: "Set Deadline", description: "Configure claim deadline" },
    { number: 4, title: "Review & Deploy", description: "Review and create the epoch" },
  ];

  const handleCreateEpoch = async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      alert("Epoch Created Successfully!");
      setStep(1);
      setTokenAddress("");
      setDeadline("");
      setCsvFile(null);
    } catch (error) {
      alert("Failed to create epoch");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCsvFile(file);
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
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-6">Select Token</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Token Contract Address *
                </label>
                <input
                  type="text"
                  placeholder="0x..."
                  value={tokenAddress}
                  onChange={(e) => setTokenAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                />
              </div>

              {tokenAddress && (
                <div className="bg-green-50 border border-green-200 rounded-md p-4">
                  <h3 className="text-sm font-medium text-green-800 mb-2">Token Information</h3>
                  <div className="space-y-1 text-sm text-green-700">
                    <p>Symbol: TEST</p>
                    <p>Decimals: 18</p>
                    <p>Your Balance: 1000.0 TEST</p>
                  </div>
                </div>
              )}

              <button
                onClick={() => setStep(2)}
                disabled={!tokenAddress}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-colors"
              >
                Next: Upload Recipients
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Upload Recipients */}
        {step === 2 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-6">Upload Recipients</h2>
            
            <div className="space-y-6">
              <div>
                <p className="text-gray-600 mb-4">
                  Upload a CSV file with recipient addresses and amounts. The CSV should have columns: <code className="bg-gray-100 px-2 py-1 rounded">address, amount</code>
                </p>
                
                <div className="flex gap-4">
                  <label className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer flex items-center gap-2">
                    📤 Upload CSV
                    <input
                      type="file"
                      accept=".csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2">
                    📥 Download Sample
                  </button>
                </div>
              </div>

              {csvFile && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <h3 className="text-sm font-medium text-blue-800 mb-2">File Uploaded</h3>
                  <p className="text-sm text-blue-700">
                    {csvFile.name} ({Math.round(csvFile.size / 1024)} KB)
                  </p>
                </div>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <h3 className="text-sm font-medium text-blue-800 mb-2">Mock Data Loaded</h3>
                <p className="text-sm text-blue-700">
                  For demonstration, we'll use mock recipient data. In production, this would be loaded from your CSV file.
                </p>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Next: Set Deadline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Set Deadline */}
        {step === 3 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-6">Set Claim Deadline</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Claim Deadline *
                </label>
                <input
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                <h3 className="text-sm font-medium text-blue-800 mb-2">Merkle Root Generated</h3>
                <p className="font-mono text-sm text-blue-700 break-all">
                  0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
                </p>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setStep(2)}
                  className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  disabled={!deadline}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Next: Review & Deploy
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Deploy */}
        {step === 4 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-xl font-semibold mb-6">Review & Deploy</h2>
            
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium mb-2">Token Information</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Symbol: TEST</p>
                    <p>Decimals: 18</p>
                    <p>Contract: {tokenAddress}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Distribution Details</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Recipients: 100</p>
                    <p>Total Allocation: 10,000 TEST</p>
                    <p>Deadline: {new Date(deadline).toLocaleString()}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Merkle Root</h3>
                  <p className="font-mono text-sm text-gray-600 break-all">
                    0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
                  </p>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <h3 className="text-sm font-medium text-yellow-800 mb-2">Important</h3>
                <p className="text-sm text-yellow-700">
                  Make sure you have enough tokens in your wallet to cover the total allocation. 
                  You will need to approve the contract to spend your tokens.
                </p>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setStep(3)}
                  className="border border-gray-300 hover:border-gray-400 text-gray-700 hover:text-gray-900 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleCreateEpoch}
                  disabled={loading}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    "Create Epoch"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
