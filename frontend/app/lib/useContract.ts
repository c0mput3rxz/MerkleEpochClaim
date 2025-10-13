"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useReadContract, useWriteContract } from "wagmi";
import { 
  merkleEpochClaimContract, 
  ERC20Contract,
  type EpochData,
  type ClaimData,
  type CreateEpochParams,
  CONTRACT_ADDRESS
} from "./contractIntegration";
import { MERKLE_EPOCH_CLAIM_ABI } from "./contracts";

// Hook for managing contract interactions
export function useContract() {
  const { address, isConnected } = useAccount();
  const { writeContract } = useWriteContract();
  const [epochs, setEpochs] = useState<EpochData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load epochs data
  const loadEpochs = useCallback(async () => {
    if (!isConnected) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const epochsData = await merkleEpochClaimContract.getEpochs();
      setEpochs(epochsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load epochs");
    } finally {
      setLoading(false);
    }
  }, [isConnected]);

  // Load epochs on mount and when connected
  useEffect(() => {
    loadEpochs();
  }, [loadEpochs]);

  // Create new epoch
  const createEpoch = useCallback(async (params: CreateEpochParams) => {
    if (!isConnected || !address) {
      throw new Error("Wallet not connected");
    }

    try {
      const transaction = merkleEpochClaimContract.createEpochTransaction(params);
      
      await writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "createEpoch",
        args: [
          params.token,
          params.merkleRoot as `0x${string}`,
          BigInt(params.claimDeadline),
          BigInt(params.totalAllocated)
        ],
      });

      // Reload epochs after creation
      await loadEpochs();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Failed to create epoch");
    }
  }, [isConnected, address, writeContract, loadEpochs]);

  // Claim tokens
  const claimTokens = useCallback(async (epochId: number, amount: string, merkleProof: string[]) => {
    if (!isConnected || !address) {
      throw new Error("Wallet not connected");
    }

    try {
      await writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "claim",
        args: [
          BigInt(epochId),
          BigInt(amount),
          merkleProof as `0x${string}`[]
        ],
      });

      // Reload epochs after claim
      await loadEpochs();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Failed to claim tokens");
    }
  }, [isConnected, address, writeContract, loadEpochs]);

  // Get Merkle proof for claiming
  const getMerkleProof = useCallback(async (epochId: number, userAddress: string) => {
    try {
      const response = await fetch('/api/merkle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'getProof',
          epochId: epochId.toString(),
          userAddress
        })
      });

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to get Merkle proof');
      }

      return {
        eligible: data.eligible,
        amount: data.amount,
        proof: data.proof,
        merkleRoot: data.merkleRoot
      };
    } catch (error) {
      console.error('Error getting Merkle proof:', error);
      throw error;
    }
  }, []);

  // Clawback unclaimed tokens
  const clawbackTokens = useCallback(async (epochId: number) => {
    if (!isConnected || !address) {
      throw new Error("Wallet not connected");
    }

    try {
      await writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "clawback",
        args: [BigInt(epochId)],
      });

      // Reload epochs after clawback
      await loadEpochs();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Failed to clawback tokens");
    }
  }, [isConnected, address, writeContract, loadEpochs]);

  // Deactivate epoch
  const deactivateEpoch = useCallback(async (epochId: number) => {
    if (!isConnected || !address) {
      throw new Error("Wallet not connected");
    }

    try {
      await writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "deactivateEpoch",
        args: [BigInt(epochId)],
      });

      // Reload epochs after deactivation
      await loadEpochs();
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : "Failed to deactivate epoch");
    }
  }, [isConnected, address, writeContract, loadEpochs]);

  return {
    epochs,
    loading,
    error,
    createEpoch,
    claimTokens,
    getMerkleProof,
    clawbackTokens,
    deactivateEpoch,
    loadEpochs,
  };
}

// Hook for checking user's claim status
export function useUserClaims() {
  const { address, isConnected } = useAccount();
  const [userClaims, setUserClaims] = useState<Record<number, { hasClaimed: boolean; claimedAmount: string }>>({});

  const checkUserClaims = useCallback(async (epochIds: number[]) => {
    if (!isConnected || !address) return;

    const claims: Record<number, { hasClaimed: boolean; claimedAmount: string }> = {};

    for (const epochId of epochIds) {
      try {
        const hasClaimed = await merkleEpochClaimContract.hasClaimed(epochId, address);
        const claimedAmount = await merkleEpochClaimContract.getClaimedAmount(epochId, address);
        
        claims[epochId] = { hasClaimed, claimedAmount };
      } catch (error) {
        console.error(`Error checking claims for epoch ${epochId}:`, error);
        claims[epochId] = { hasClaimed: false, claimedAmount: "0" };
      }
    }

    setUserClaims(claims);
  }, [isConnected, address]);

  return {
    userClaims,
    checkUserClaims,
  };
}

// Hook for ERC20 token interactions
export function useERC20(tokenAddress: string) {
  const { address, isConnected } = useAccount();
  const [tokenInfo, setTokenInfo] = useState<{ name: string; symbol: string; decimals: number } | null>(null);
  const [balance, setBalance] = useState<string>("0");
  const [allowance, setAllowance] = useState<string>("0");

  const erc20Contract = new ERC20Contract(tokenAddress as `0x${string}`);

  const loadTokenInfo = useCallback(async () => {
    if (!tokenAddress) return;

    try {
      const info = await erc20Contract.getTokenInfo();
      setTokenInfo(info);
    } catch (error) {
      console.error("Error loading token info:", error);
    }
  }, [tokenAddress]);

  const loadBalance = useCallback(async () => {
    if (!isConnected || !address || !tokenAddress) return;

    try {
      const tokenBalance = await erc20Contract.getBalance(address);
      setBalance(tokenBalance);
    } catch (error) {
      console.error("Error loading token balance:", error);
    }
  }, [isConnected, address, tokenAddress]);

  const loadAllowance = useCallback(async () => {
    if (!isConnected || !address || !tokenAddress) return;

    try {
      const tokenAllowance = await erc20Contract.getAllowance(address, CONTRACT_ADDRESS);
      setAllowance(tokenAllowance);
    } catch (error) {
      console.error("Error loading token allowance:", error);
    }
  }, [isConnected, address, tokenAddress]);

  useEffect(() => {
    loadTokenInfo();
  }, [loadTokenInfo]);

  useEffect(() => {
    loadBalance();
    loadAllowance();
  }, [loadBalance, loadAllowance]);

  return {
    tokenInfo,
    balance,
    allowance,
    loadBalance,
    loadAllowance,
  };
}
