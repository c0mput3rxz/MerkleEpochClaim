import { ClaimData, MerkleTreeData } from './merkle';

export interface ProofServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  eligible?: boolean;
  valid?: boolean;
  alreadyClaimed?: boolean;
}

export interface EpochInfo {
  epochId: number;
  tokenAddress: string;
  merkleRoot: string;
  claimDeadline: string;
  totalAllocated: string;
  totalClaimed: string;
  isActive: boolean;
  totalLeaves: number;
  totalClaims: number;
}

export interface ClaimInfo {
  id: string;
  epochId: number;
  userAddress: string;
  amount: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REVERTED';
  txHash?: string;
  blockNumber?: number;
  gasUsed?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MerkleProofData {
  amount: string;
  proof: string[];
  merkleRoot: string;
  eligible: boolean;
  alreadyClaimed: boolean;
}

class ProofService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ProofServiceResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Request failed',
          ...data,
        };
      }

      return {
        success: true,
        ...data,
      };
    } catch (error) {
      console.error('ProofService request failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  /**
   * Generate Merkle tree from CSV data and store in database
   */
  async generateMerkleTree(epochId: number, csvData: string): Promise<ProofServiceResponse<{
    merkleRoot: string;
    totalClaims: number;
    totalAmount: string;
    epochId: number;
  }>> {
    return this.makeRequest('/proofs', {
      method: 'POST',
      body: JSON.stringify({
        action: 'generate',
        epochId,
        csvData,
      }),
    });
  }

  /**
   * Get Merkle proof for a specific user and epoch
   */
  async getProof(epochId: number, userAddress: string): Promise<ProofServiceResponse<MerkleProofData>> {
    return this.makeRequest(`/proofs?action=getProof&epochId=${epochId}&userAddress=${userAddress}`);
  }

  /**
   * Verify a Merkle proof is complete and valid
   */
  async verifyProof(
    epochId: number,
    userAddress: string,
    amount: string,
    proof: string[],
    merkleRoot: string
  ): Promise<ProofServiceResponse<{ valid: boolean; message?: string }>> {
    return this.makeRequest('/proofs', {
      method: 'POST',
      body: JSON.stringify({
        action: 'verify',
        epochId,
        userAddress,
        data: { amount, proof, merkleRoot },
      }),
    });
  }

  /**
   * Store epoch data in database
   */
  async storeEpoch(data: {
    epochId: number;
    tokenAddress: string;
    merkleRoot: string;
    claimDeadline: number;
    totalAllocated: string;
  }): Promise<ProofServiceResponse<{ epochId: number; merkleRoot: string }>> {
    return this.makeRequest('/proofs', {
      method: 'POST',
      body: JSON.stringify({
        action: 'storeEpoch',
        ...data,
      }),
    });
  }

  /**
   * Get epoch information
   */
  async getEpochInfo(epochId: number): Promise<ProofServiceResponse<{ epoch: EpochInfo }>> {
    return this.makeRequest(`/proofs?action=epochInfo&epochId=${epochId}`);
  }

  /**
   * Record a claim in the database
   */
  async recordClaim(
    epochId: number,
    userAddress: string,
    amount: string,
    proof: string[],
    txHash?: string,
    blockNumber?: number,
    gasUsed?: string
  ): Promise<ProofServiceResponse<{ claim: ClaimInfo }>> {
    return this.makeRequest('/claims', {
      method: 'POST',
      body: JSON.stringify({
        action: 'record',
        epochId,
        userAddress,
        amount,
        proof,
        txHash,
        blockNumber,
        gasUsed,
      }),
    });
  }

  /**
   * Verify a claim before submission
   */
  async verifyClaim(
    epochId: number,
    userAddress: string,
    amount: string,
    proof: string[]
  ): Promise<ProofServiceResponse<{
    valid: boolean;
    eligible: boolean;
    alreadyClaimed: boolean;
    amount: string;
  }>> {
    return this.makeRequest('/claims', {
      method: 'POST',
      body: JSON.stringify({
        action: 'verify',
        epochId,
        userAddress,
        amount,
        proof,
      }),
    });
  }

  /**
   * Update claim status after transaction confirmation
   */
  async updateClaimStatus(
    epochId: number,
    userAddress: string,
    txHash: string,
    blockNumber: number,
    gasUsed: string
  ): Promise<ProofServiceResponse<{ claim: ClaimInfo }>> {
    return this.makeRequest('/claims', {
      method: 'POST',
      body: JSON.stringify({
        action: 'updateStatus',
        epochId,
        userAddress,
        txHash,
        blockNumber,
        gasUsed,
      }),
    });
  }

  /**
   * Get user's claim for a specific epoch
   */
  async getClaim(epochId: number, userAddress: string): Promise<ProofServiceResponse<{
    hasClaimed: boolean;
    claim?: ClaimInfo;
  }>> {
    return this.makeRequest(`/claims?action=getClaim&epochId=${epochId}&userAddress=${userAddress}`);
  }

  /**
   * Get all claims for a user
   */
  async getUserClaims(userAddress: string): Promise<ProofServiceResponse<{
    claims: ClaimInfo[];
  }>> {
    return this.makeRequest(`/claims?action=getUserClaims&userAddress=${userAddress}`);
  }

  /**
   * Get all claims for an epoch
   */
  async getEpochClaims(epochId: number): Promise<ProofServiceResponse<{
    epochId: number;
    totalClaims: number;
    claims: ClaimInfo[];
  }>> {
    return this.makeRequest(`/claims?action=getEpochClaims&epochId=${epochId}`);
  }
}

// Export singleton instance
export const proofService = new ProofService();

// Export types
export type { ProofServiceResponse, EpochInfo, ClaimInfo, MerkleProofData };

