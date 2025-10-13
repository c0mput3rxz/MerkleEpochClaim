import { generateMerkleTree, parseCSV, ClaimData } from './merkle';

export interface MerkleServiceResult {
  success: boolean;
  data?: {
    merkleRoot: string;
    totalAmount: string;
    claims: ClaimData[];
  };
  error?: string;
}

export class MerkleService {
  static async generateMerkleTree(
    epochId: string,
    csvContent: string
  ): Promise<MerkleServiceResult> {
    try {
      // Parse CSV content
      const parseResult = parseCSV(csvContent);
      
      if (!parseResult.success) {
        return {
          success: false,
          error: `CSV parsing failed: ${parseResult.errors.join(', ')}`
        };
      }

      // Generate Merkle tree
      const merkleTreeData = generateMerkleTree(parseResult.data);
      
      // Calculate total amount
      const totalAmount = parseResult.data.reduce((sum, claim) => 
        (BigInt(sum) + BigInt(claim.amount)).toString(), '0'
      );

      return {
        success: true,
        data: {
          merkleRoot: merkleTreeData.merkleRoot,
          totalAmount,
          claims: parseResult.data
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  static async generateSampleCSV(): Promise<string> {
    const sampleData = [
      { address: '0x1234567890123456789012345678901234567890', amount: '100.0' },
      { address: '0x2345678901234567890123456789012345678901', amount: '250.5' },
      { address: '0x3456789012345678901234567890123456789012', amount: '75.25' },
    ];

    return sampleData.map(row => `${row.address},${row.amount}`).join('\n');
  }
}

