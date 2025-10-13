import Papa from 'papaparse';

export interface ClaimData {
  address: string;
  amount: string; // Amount in wei (smallest unit)
}

export interface CSVParseResult {
  success: boolean;
  data: ClaimData[];
  errors: string[];
}

export function parseCSV(csvContent: string): CSVParseResult {
  const errors: string[] = [];
  const data: ClaimData[] = [];

  try {
    const result = Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.toLowerCase().trim(),
    });

    if (result.errors.length > 0) {
      errors.push(...result.errors.map(error => `Row ${error.row}: ${error.message}`));
    }

    for (let i = 0; i < result.data.length; i++) {
      const row = result.data[i] as any;
      const rowNumber = i + 2; // +2 because of header and 0-based indexing

      // Check for required fields
      if (!row.address || !row.amount) {
        errors.push(`Row ${rowNumber}: Missing required fields (address, amount)`);
        continue;
      }

      // Validate address
      if (!isValidAddress(row.address)) {
        errors.push(`Row ${rowNumber}: Invalid Ethereum address: ${row.address}`);
        continue;
      }

      // Validate amount
      if (!isValidAmount(row.amount)) {
        errors.push(`Row ${rowNumber}: Invalid amount: ${row.amount}`);
        continue;
      }

      // Parse amount to wei (assuming input is in token units, not wei)
      const amountInWei = parseAmount(row.amount, 18); // Assuming 18 decimals

      data.push({
        address: row.address.toLowerCase(),
        amount: amountInWei,
      });
    }

    return {
      success: errors.length === 0,
      data,
      errors,
    };
  } catch (error) {
    return {
      success: false,
      data: [],
      errors: [`CSV parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
    };
  }
}

export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function isValidAmount(amount: string): boolean {
  // Check if it's a valid number
  if (!/^\d+(\.\d+)?$/.test(amount)) {
    return false;
  }

  // Check if it's positive
  const num = parseFloat(amount);
  return num > 0 && !isNaN(num) && isFinite(num);
}

export function parseAmount(amount: string, decimals: number = 18): string {
  const [whole, fractional = ''] = amount.split('.');
  const paddedFractional = fractional.padEnd(decimals, '0').slice(0, decimals);
  return (BigInt(whole) * BigInt(10 ** decimals) + BigInt(paddedFractional)).toString();
}

export function generateSampleCSV(): string {
  const sampleData = [
    { address: '0x1234567890123456789012345678901234567890', amount: '100.0' },
    { address: '0x2345678901234567890123456789012345678901', amount: '250.5' },
    { address: '0x3456789012345678901234567890123456789012', amount: '75.25' },
  ];

  return Papa.unparse(sampleData);
}

export function exportToCSV(data: ClaimData[]): string {
  const formattedData = data.map(claim => ({
    address: claim.address,
    amount: formatAmount(claim.amount, 18), // Convert back to human-readable format
  }));

  return Papa.unparse(formattedData);
}

function formatAmount(amount: string, decimals: number = 18): string {
  const num = BigInt(amount);
  const divisor = BigInt(10 ** decimals);
  const whole = num / divisor;
  const remainder = num % divisor;
  
  if (remainder === 0n) {
    return whole.toString();
  }
  
  const remainderStr = remainder.toString().padStart(decimals, '0');
  const trimmed = remainderStr.replace(/0+$/, '');
  
  if (trimmed === '') {
    return whole.toString();
  }
  
  return `${whole}.${trimmed}`;
}

