import { generateMerkleTree, getMerkleProof, verifyMerkleProof, type ClaimData } from './merkle';

export interface MerkleServiceResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export class MerkleService {
  private static baseUrl = '/api/merkle';

  // Generate Merkle tree from CSV data
  static async generateMerkleTree(epochId: string, csvData: string): Promise<MerkleServiceResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'generate',
          epochId,
          csvData
        })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error generating Merkle tree:', error);
      return {
        success: false,
        error: 'Failed to generate Merkle tree'
      };
    }
  }

  // Get Merkle proof for a user
  static async getMerkleProof(epochId: string, userAddress: string): Promise<MerkleServiceResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'getProof',
          epochId,
          userAddress
        })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting Merkle proof:', error);
      return {
        success: false,
        error: 'Failed to get Merkle proof'
      };
    }
  }

  // Verify Merkle proof
  static async verifyMerkleProof(
    epochId: string, 
    userAddress: string, 
    amount: string, 
    proof: string[], 
    merkleRoot: string
  ): Promise<MerkleServiceResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'verify',
          epochId,
          userAddress,
          data: { amount, proof, merkleRoot }
        })
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error verifying Merkle proof:', error);
      return {
        success: false,
        error: 'Failed to verify Merkle proof'
      };
    }
  }

  // Get epoch Merkle tree info
  static async getEpochInfo(epochId: string): Promise<MerkleServiceResponse> {
    try {
      const response = await fetch(`${this.baseUrl}?epochId=${epochId}`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting epoch info:', error);
      return {
        success: false,
        error: 'Failed to get epoch info'
      };
    }
  }

  // Client-side Merkle tree generation (for immediate feedback)
  static generateMerkleTreeClient(claims: ClaimData[]) {
    try {
      return generateMerkleTree(claims);
    } catch (error) {
      console.error('Error generating Merkle tree client-side:', error);
      throw error;
    }
  }

  // Client-side proof generation
  static getMerkleProofClient(tree: any, userAddress: string, amount: string) {
    try {
      return getMerkleProof(tree, userAddress, amount);
    } catch (error) {
      console.error('Error generating proof client-side:', error);
      throw error;
    }
  }

  // Client-side proof verification
  static verifyMerkleProofClient(merkleRoot: string, userAddress: string, amount: string, proof: string[]) {
    try {
      return verifyMerkleProof(merkleRoot, userAddress, amount, proof);
    } catch (error) {
      console.error('Error verifying proof client-side:', error);
      throw error;
    }
  }
}

