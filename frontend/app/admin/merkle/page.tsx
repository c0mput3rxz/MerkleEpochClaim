"use client";

import { Wallet, ConnectWallet } from "@coinbase/onchainkit/wallet";
import { useAccount } from "wagmi";
import { useState, useRef } from "react";
import Link from "next/link";
import * as XLSX from 'xlsx';
import { MerkleService } from "../../lib/merkleService";
import Navbar from "../../components/Navbar";
import styles from "./page.module.css";

interface MerkleData {
  merkleRoot: string;
  totalAmount: string;
  claims: Array<{
    address: string;
    amount: string;
    proof: string[];
  }>;
}

interface ExcelRow {
  wallet: string;
  amount?: string;
}

export default function AdminMerklePage() {
  const { isConnected, address } = useAccount();
  const [loading, setLoading] = useState(false);
  const [excelData, setExcelData] = useState<ExcelRow[]>([]);
  const [excelFileName, setExcelFileName] = useState("");
  const [merkleData, setMerkleData] = useState<MerkleData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
      "application/vnd.ms-excel", // .xls
      "text/csv", // .csv
    ];

    if (!validTypes.includes(file.type)) {
      setError("Please select a valid Excel (.xlsx, .xls) or CSV file");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);
    setExcelFileName(file.name);

    try {
      let rows: ExcelRow[] = [];

      if (file.type === "text/csv") {
        // Handle CSV files
        const csvContent = await file.text();
        const lines = csvContent.split('\n').filter(line => line.trim());
        
        rows = lines.map((line, index) => {
          const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
          return {
            wallet: columns[0] || '',
            amount: columns[1] || '0'
          };
        });
      } else {
        // Handle Excel files using xlsx library
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        rows = jsonData.map((row: any) => ({
          wallet: row[0] || '',
          amount: row[1] || '0'
        }));
      }

      // Filter out empty rows and validate addresses
      const validRows = rows.filter(row => {
        if (!row.wallet || row.wallet.length !== 42 || !row.wallet.startsWith('0x')) {
          return false;
        }
        return true;
      });

      if (validRows.length === 0) {
        setError("No valid Ethereum addresses found in the file");
        setLoading(false);
        return;
      }

      setExcelData(validRows);
      setSuccess(`Successfully loaded ${validRows.length} valid addresses`);
    } catch (err) {
      setError(`Error processing file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const generateMerkleTree = async () => {
    if (excelData.length === 0) {
      setError("Please upload a file with valid addresses first");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Convert Excel data to CSV format for MerkleService
      const csvContent = excelData.map(row => 
        `${row.wallet},${row.amount || '0'}`
      ).join('\n');

      const result = await MerkleService.generateMerkleTree(
        `merkle_${Date.now()}`, // Unique ID
        csvContent
      );

      if (result.success) {
        setMerkleData(result.data);
        setSuccess("Merkle tree generated successfully!");
      } else {
        setError(result.error || "Failed to generate Merkle tree");
      }
    } catch (err) {
      setError(`Error generating Merkle tree: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadMerkleData = () => {
    if (!merkleData) return;

    const dataToDownload = {
      merkleRoot: merkleData.merkleRoot,
      totalAmount: merkleData.totalAmount,
      totalRecipients: merkleData.claims.length,
      claims: merkleData.claims.map(claim => ({
        address: claim.address,
        amount: claim.amount,
        proof: claim.proof
      }))
    };

    const blob = new Blob([JSON.stringify(dataToDownload, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `merkle-data-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setExcelData([]);
    setExcelFileName("");
    setMerkleData(null);
    setError(null);
    setSuccess(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (!isConnected) {
    return (
      <div className={styles.connectContainer}>
        <div className={styles.connectCard}>
          <div className={styles.connectIcon}>⚠️</div>
          <h1 className={styles.connectTitle}>Wallet Not Connected</h1>
          <p className={styles.connectDescription}>
            Please connect your wallet to access the Merkle tree builder.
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
          <h1 className={styles.title}>Merkle Tree Builder</h1>
          <p className={styles.subtitle}>
            Upload recipient data and generate Merkle trees for token distributions
          </p>
        </div>

        <div className={styles.content}>
          {/* File Upload Section */}
          <div className={styles.uploadCard}>
            <h2 className={styles.cardTitle}>Upload Recipient Data</h2>
            <p className={styles.cardDescription}>
              Upload a CSV or Excel file containing recipient addresses and amounts. 
              Format: address,amount (one per line/row)
            </p>
            
            <div className={styles.fileUploadSection}>
              <div className={styles.fileInputWrapper}>
                <button
                  className={styles.fileButton}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                >
                  {loading ? "Processing..." : "Select File"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className={styles.fileInput}
                />
              </div>
              
              {excelFileName && (
                <div className={styles.fileInfo}>
                  <p className={styles.fileName}>📄 {excelFileName}</p>
                  <p className={styles.fileStats}>
                    {excelData.length} valid addresses loaded
                  </p>
                </div>
              )}
            </div>

            {/* Status Messages */}
            {error && (
              <div className={styles.errorMessage}>
                <span className={styles.errorIcon}>❌</span>
                {error}
              </div>
            )}
            
            {success && (
              <div className={styles.successMessage}>
                <span className={styles.successIcon}>✅</span>
                {success}
              </div>
            )}

            {/* Generate Button */}
            <div className={styles.actionButtons}>
              <button
                onClick={generateMerkleTree}
                disabled={loading || excelData.length === 0}
                className={styles.generateButton}
              >
                {loading ? (
                  <>
                    <div className={styles.spinner}></div>
                    Generating Merkle Tree...
                  </>
                ) : (
                  "Generate Merkle Tree"
                )}
              </button>
              
              <button
                onClick={resetForm}
                className={styles.resetButton}
              >
                Reset
              </button>
            </div>
          </div>

          {/* Merkle Tree Results */}
          {merkleData && (
            <div className={styles.resultsCard}>
              <h2 className={styles.cardTitle}>Merkle Tree Generated</h2>
              
              <div className={styles.merkleInfo}>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Merkle Root:</span>
                  <span className={styles.infoValue}>
                    {merkleData.merkleRoot.substring(0, 20)}...
                  </span>
                </div>
                
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Total Recipients:</span>
                  <span className={styles.infoValue}>{merkleData.claims.length}</span>
                </div>
                
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Total Amount:</span>
                  <span className={styles.infoValue}>{merkleData.totalAmount}</span>
                </div>
              </div>

              <div className={styles.downloadSection}>
                <button
                  onClick={downloadMerkleData}
                  className={styles.downloadButton}
                >
                  📥 Download Merkle Data
                </button>
              </div>

              {/* Sample Claims Preview */}
              <div className={styles.previewSection}>
                <h3 className={styles.previewTitle}>Sample Claims (First 5)</h3>
                <div className={styles.claimsTable}>
                  <div className={styles.tableHeader}>
                    <span>Address</span>
                    <span>Amount</span>
                    <span>Proof Length</span>
                  </div>
                  {merkleData.claims.slice(0, 5).map((claim, index) => (
                    <div key={index} className={styles.tableRow}>
                      <span className={styles.addressCell}>
                        {claim.address.substring(0, 10)}...{claim.address.substring(38)}
                      </span>
                      <span>{claim.amount}</span>
                      <span>{claim.proof.length} proofs</span>
                    </div>
                  ))}
                  {merkleData.claims.length > 5 && (
                    <div className={styles.tableFooter}>
                      ... and {merkleData.claims.length - 5} more claims
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className={styles.instructionsCard}>
            <h2 className={styles.cardTitle}>Instructions</h2>
            <div className={styles.instructionsList}>
              <div className={styles.instructionItem}>
                <span className={styles.instructionNumber}>1</span>
                <div>
                  <h4>Prepare Your Data</h4>
                  <p>Create a CSV or Excel file with recipient addresses and amounts. Format: address,amount</p>
                </div>
              </div>
              
              <div className={styles.instructionItem}>
                <span className={styles.instructionNumber}>2</span>
                <div>
                  <h4>Upload File</h4>
                  <p>Select your CSV or Excel file using the upload button above</p>
                </div>
              </div>
              
              <div className={styles.instructionItem}>
                <span className={styles.instructionNumber}>3</span>
                <div>
                  <h4>Generate Tree</h4>
                  <p>Click "Generate Merkle Tree" to create the cryptographic tree</p>
                </div>
              </div>
              
              <div className={styles.instructionItem}>
                <span className={styles.instructionNumber}>4</span>
                <div>
                  <h4>Download Data</h4>
                  <p>Download the generated Merkle data for use in your smart contract</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
