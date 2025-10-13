import { Address, parseEther, formatEther, encodeFunctionData } from "viem";
import { MERKLE_EPOCH_CLAIM_ABI, ERC20_ABI } from "./contracts";

// Contract configuration
export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as Address;
export const CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '80002'); // Polygon Amoy by default
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc-amoy.polygon.technology';

// Types for contract interactions
export interface EpochData {
  epochId: number;
  token: Address;
  merkleRoot: string;
  claimDeadline: number;
  totalAllocated: string;
  totalClaimed: string;
  active: boolean;
  unclaimed: string;
}

export interface ClaimData {
  address: string;
  amount: string;
}

export interface CreateEpochParams {
  token: Address;
  merkleRoot: string;
  claimDeadline: number;
  totalAllocated: string;
}

// Contract interaction functions
export class MerkleEpochClaimContract {
  private contractAddress: Address;

  constructor(contractAddress: Address) {
    this.contractAddress = contractAddress;
  }

  // Get all epochs data
  async getEpochs(): Promise<EpochData[]> {
    try {
      const response = await fetch('/api/events?action=epochs');
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch epochs');
      }
      
      return data.epochs.map((epoch: any) => ({
        epochId: epoch.epochId,
        token: epoch.token,
        merkleRoot: epoch.merkleRoot,
        claimDeadline: epoch.claimDeadline,
        totalAllocated: epoch.totalAllocated,
        totalClaimed: epoch.totalClaimed,
        active: epoch.active,
        unclaimed: epoch.unclaimed
      }));
    } catch (error) {
      console.error('Error fetching epochs:', error);
      return [];
    }
  }

  // Get single epoch data
  async getEpoch(epochId: number): Promise<EpochData | null> {
    try {
      const response = await fetch(`/api/events?action=epoch&epochId=${epochId}`);
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch epoch');
      }
      
      return {
        epochId: data.epoch.epochId,
        token: data.epoch.token,
        merkleRoot: data.epoch.merkleRoot,
        claimDeadline: data.epoch.claimDeadline,
        totalAllocated: data.epoch.totalAllocated,
        totalClaimed: data.epoch.totalClaimed,
        active: data.epoch.active,
        unclaimed: data.epoch.unclaimed
      };
    } catch (error) {
      console.error(`Error fetching epoch ${epochId}:`, error);
      return null;
    }
  }

  // Check if user has claimed for an epoch
  async hasClaimed(epochId: number, userAddress: Address): Promise<boolean> {
    try {
      const response = await fetch(`/api/events?action=userClaim&epochId=${epochId}&userAddress=${userAddress}`);
      const data = await response.json();
      
      if (!data.success) {
        return false;
      }
      
      return data.hasClaimed;
    } catch (error) {
      console.error(`Error checking claim status for epoch ${epochId}:`, error);
      return false;
    }
  }

  // Get claimed amount for user in epoch
  async getClaimedAmount(epochId: number, userAddress: Address): Promise<string> {
    try {
      const response = await fetch(`/api/events?action=userClaim&epochId=${epochId}&userAddress=${userAddress}`);
      const data = await response.json();
      
      if (!data.success) {
        return "0";
      }
      
      return data.claimedAmount;
    } catch (error) {
      console.error(`Error getting claimed amount for epoch ${epochId}:`, error);
      return "0";
    }
  }

  // Create epoch transaction data
  createEpochTransaction(params: CreateEpochParams) {
    const { token, merkleRoot, claimDeadline, totalAllocated } = params;
    
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "createEpoch",
        args: [
          token,
          merkleRoot as `0x${string}`,
          BigInt(claimDeadline),
          BigInt(totalAllocated)
        ],
      }),
    };
  }

  // Claim transaction data
  claimTransaction(epochId: number, amount: string, merkleProof: string[]) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "claim",
        args: [
          BigInt(epochId),
          BigInt(amount),
          merkleProof as `0x${string}`[]
        ],
      }),
    };
  }

  // Clawback transaction data
  clawbackTransaction(epochId: number) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "clawback",
        args: [BigInt(epochId)],
      }),
    };
  }

  // Deactivate epoch transaction data
  deactivateEpochTransaction(epochId: number) {
    return {
      to: this.contractAddress,
      data: encodeFunctionData({
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "deactivateEpoch",
        args: [BigInt(epochId)],
      }),
    };
  }
}

// ERC20 token interaction functions
export class ERC20Contract {
  private tokenAddress: Address;

  constructor(tokenAddress: Address) {
    this.tokenAddress = tokenAddress;
  }

  // Get token allowance for spender
  async getAllowance(owner: Address, spender: Address): Promise<string> {
    try {
      // This would be replaced with actual contract calls
      return "0"; // Mock: no allowance
    } catch (error) {
      console.error(`Error getting allowance for token ${this.tokenAddress}:`, error);
      return "0";
    }
  }

  // Get token balance
  async getBalance(owner: Address): Promise<string> {
    try {
      // This would be replaced with actual contract calls
      return "0"; // Mock: no balance
    } catch (error) {
      console.error(`Error getting balance for token ${this.tokenAddress}:`, error);
      return "0";
    }
  }

  // Approve transaction data
  approveTransaction(spender: Address, amount: string) {
    return {
      to: this.tokenAddress,
      data: encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "approve",
        args: [spender, BigInt(amount)],
      }),
    };
  }

  // Get token info (name, symbol, decimals)
  async getTokenInfo(): Promise<{ name: string; symbol: string; decimals: number }> {
    try {
      // This would be replaced with actual contract calls
      return {
        name: "USD Coin",
        symbol: "USDC",
        decimals: 6,
      };
    } catch (error) {
      console.error(`Error getting token info for ${this.tokenAddress}:`, error);
      return {
        name: "Unknown Token",
        symbol: "UNKNOWN",
        decimals: 18,
      };
    }
  }
}

// Utility functions
export function formatTokenAmount(amount: string, decimals: number): string {
  try {
    const formatted = formatEther(BigInt(amount) * BigInt(10 ** (18 - decimals)));
    return parseFloat(formatted).toFixed(2);
  } catch (error) {
    console.error("Error formatting token amount:", error);
    return "0.00";
  }
}

export function parseTokenAmount(amount: string, decimals: number): string {
  try {
    const parsed = parseEther(amount);
    return (parsed / BigInt(10 ** (18 - decimals))).toString();
  } catch (error) {
    console.error("Error parsing token amount:", error);
    return "0";
  }
}

// Contract instance
export const merkleEpochClaimContract = new MerkleEpochClaimContract(
  CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000" as Address
);
