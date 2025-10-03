import Papa from "papaparse";
import { ClaimData } from "./merkle";

export interface CSVParseResult {
  data: ClaimData[];
  errors: string[];
  isValid: boolean;
}

/**
 * Parse CSV file content and validate claim data
 */
export function parseCSV(csvContent: string): CSVParseResult {
  const errors: string[] = [];
  const data: ClaimData[] = [];

  try {
    const result = Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.toLowerCase().trim(),
    });

    if (result.errors.length > 0) {
      errors.push(...result.errors.map(err => `Row ${err.row}: ${err.message}`));
    }

    // Validate required columns
    const headers = result.meta.fields || [];
    if (!headers.includes('address') || !headers.includes('amount')) {
      errors.push("CSV must contain 'address' and 'amount' columns");
      return { data, errors, isValid: false };
    }

    // Process each row
    result.data.forEach((row: any, index: number) => {
      const rowErrors: string[] = [];
      
      // Validate address
      if (!row.address || typeof row.address !== 'string') {
        rowErrors.push("Address is required");
      } else if (!isValidAddress(row.address)) {
        rowErrors.push("Invalid Ethereum address format");
      }

      // Validate amount
      if (!row.amount || typeof row.amount !== 'string') {
        rowErrors.push("Amount is required");
      } else if (!isValidAmount(row.amount)) {
        rowErrors.push("Amount must be a positive number");
      }

      if (rowErrors.length > 0) {
        errors.push(`Row ${index + 2}: ${rowErrors.join(', ')}`);
      } else {
        data.push({
          address: row.address.trim(),
          amount: row.amount.trim(),
        });
      }
    });

    // Check for duplicate addresses
    const addresses = data.map(claim => claim.address.toLowerCase());
    const uniqueAddresses = new Set(addresses);
    if (addresses.length !== uniqueAddresses.size) {
      errors.push("Duplicate addresses found in CSV");
    }

    return {
      data,
      errors,
      isValid: errors.length === 0,
    };
  } catch (error) {
    errors.push(`Failed to parse CSV: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { data, errors, isValid: false };
  }
}

/**
 * Validate Ethereum address format
 */
function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Validate amount format
 */
function isValidAmount(amount: string): boolean {
  const num = parseFloat(amount);
  return !isNaN(num) && num > 0 && isFinite(num);
}

/**
 * Generate sample CSV content
 */
export function generateSampleCSV(): string {
  const sampleData = [
    { address: "0x1234567890123456789012345678901234567890", amount: "100.0" },
    { address: "0x2345678901234567890123456789012345678901", amount: "250.5" },
    { address: "0x3456789012345678901234567890123456789012", amount: "500.0" },
  ];

  return Papa.unparse(sampleData, {
    header: true,
  });
}

/**
 * Export data to CSV
 */
export function exportToCSV(data: ClaimData[], filename: string = "claims.csv"): void {
  const csv = Papa.unparse(data, {
    header: true,
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
