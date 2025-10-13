import { useState, useEffect, useCallback } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { MERKLE_EPOCH_CLAIM_ABI, ERC20_ABI } from "./contracts";
import { formatTokenAmount, parseTokenAmount } from "./contractIntegration";
import { proofService, type MerkleProofData } from "./proofService";

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`;

export interface EpochData {
  epochId: number;
  token: string;
  merkleRoot: string;
  claimDeadline: number;
  totalAllocated: string;
  totalClaimed: string;
  active: boolean;
}

export interface CreateEpochParams {
  token: `0x${string}`;
  merkleRoot: string;
  claimDeadline: number;
  totalAllocated: string;
}

export function useContract() {
  const { address } = useAccount();
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const [epochs, setEpochs] = useState<EpochData[]>([]);
  const [loading, setLoading] = useState(false);

  // Load epochs from contract
  const loadEpochs = useCallback(async () => {
    if (!CONTRACT_ADDRESS) return;
    
    setLoading(true);
    try {
      // In a real implementation, you would read from the contract
      // For now, we'll use mock data
      const mockEpochs: EpochData[] = [
        {
          epochId: 0,
          token: "0xA0b86a33E6441b8c4C8C0d4e8b8b8b8b8b8b8b8b",
          merkleRoot: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
          claimDeadline: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7 days
          totalAllocated: "1000000000000000000000000", // 1M tokens
          totalClaimed: "750000000000000000000000", // 750K tokens
          active: true,
        },
        {
          epochId: 1,
          token: "0xB0b86a33E6441b8c4C8C0d4e8b8b8b8b8b8b8b8b",
          merkleRoot: "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
          claimDeadline: Math.floor(Date.now() / 1000) - 24 * 60 * 60, // 1 day ago
          totalAllocated: "500000000000000000000000", // 500K tokens
          totalClaimed: "500000000000000000000000", // 500K tokens
          active: false,
        },
      ];
      
      setEpochs(mockEpochs);
    } catch (error) {
      console.error("Failed to load epochs:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Create a new epoch
  const createEpoch = useCallback(async (params: CreateEpochParams) => {
    if (!CONTRACT_ADDRESS) throw new Error("Contract address not configured");
    
    try {
      // First, store the epoch data in our database
      const storeResult = await proofService.storeEpoch({
        epochId: 0, // This would be the next epoch ID
        tokenAddress: params.token,
        merkleRoot: params.merkleRoot,
        claimDeadline: params.claimDeadline,
        totalAllocated: params.totalAllocated,
      });

      if (!storeResult.success) {
        throw new Error(storeResult.error || "Failed to store epoch data");
      }

      // Then create the epoch on-chain
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "createEpoch",
        args: [
          params.token,
          params.merkleRoot,
          BigInt(params.claimDeadline),
          BigInt(params.totalAllocated),
        ],
      });

      // Reload epochs after creation
      await loadEpochs();
    } catch (error) {
      console.error("Failed to create epoch:", error);
      throw error;
    }
  }, [writeContract, loadEpochs]);

  // Claim tokens for a user
  const claimTokens = useCallback(async (epochId: number, amount: string, proof: string[]) => {
    if (!CONTRACT_ADDRESS || !address) throw new Error("Contract address or user address not available");
    
    try {
      // First verify the claim with our proof service
      const verifyResult = await proofService.verifyClaim(epochId, address, amount, proof);
      
      if (!verifyResult.success || !verifyResult.valid) {
        throw new Error(verifyResult.error || "Invalid claim");
      }

      if (verifyResult.alreadyClaimed) {
        throw new Error("Tokens already claimed");
      }

      // Record the claim in our database
      const recordResult = await proofService.recordClaim(epochId, address, amount, proof);
      
      if (!recordResult.success) {
        throw new Error(recordResult.error || "Failed to record claim");
      }

      // Execute the claim on-chain
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "claim",
        args: [BigInt(epochId), BigInt(amount), proof],
      });

      // Update the claim status after transaction confirmation
      if (hash) {
        // This would be handled by the transaction receipt watcher
        // For now, we'll just log it
        console.log("Claim transaction submitted:", hash);
      }
    } catch (error) {
      console.error("Failed to claim tokens:", error);
      throw error;
    }
  }, [writeContract, address, hash]);

  // Clawback unclaimed tokens
  const clawbackTokens = useCallback(async (epochId: number) => {
    if (!CONTRACT_ADDRESS) throw new Error("Contract address not configured");
    
    try {
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: "clawback",
        args: [BigInt(epochId)],
      });
    } catch (error) {
      console.error("Failed to clawback tokens:", error);
      throw error;
    }
  }, [writeContract]);

  // Get Merkle proof for a user
  const getMerkleProof = useCallback(async (epochId: number, userAddress: string): Promise<MerkleProofData> => {
    try {
      const result = await proofService.getProof(epochId, userAddress);
      
      if (!result.success) {
        throw new Error(result.error || "Failed to get proof");
      }

      return {
        amount: result.amount || "0",
        proof: result.proof || [],
        merkleRoot: result.merkleRoot || "",
        eligible: result.eligible || false,
        alreadyClaimed: result.alreadyClaimed || false,
      };
    } catch (error) {
      console.error("Failed to get Merkle proof:", error);
      throw error;
    }
  }, []);

  // Load epochs on mount
  useEffect(() => {
    loadEpochs();
  }, [loadEpochs]);

  return {
    epochs,
    loading,
    createEpoch,
    claimTokens,
    clawbackTokens,
    getMerkleProof,
    isPending,
    isConfirming,
    isConfirmed,
    error,
  };
}

export function useUserClaims() {
  const { address } = useAccount();
  const [userClaims, setUserClaims] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(false);

  // Check user claims for specific epochs
  const checkUserClaims = useCallback(async (epochIds: number[]) => {
    if (!address) return;
    
    setLoading(true);
    try {
      const claims: Record<number, any> = {};
      
      for (const epochId of epochIds) {
        const result = await proofService.getClaim(epochId, address);
        if (result.success && result.hasClaimed) {
          claims[epochId] = result.claim;
        }
      }
      
      setUserClaims(claims);
    } catch (error) {
      console.error("Failed to check user claims:", error);
    } finally {
      setLoading(false);
    }
  }, [address]);

  // Get all user claims
  const getAllUserClaims = useCallback(async () => {
    if (!address) return;
    
    setLoading(true);
    try {
      const result = await proofService.getUserClaims(address);
      if (result.success) {
        const claims: Record<number, any> = {};
        result.claims.forEach((claim: any) => {
          claims[claim.epochId] = claim;
        });
        setUserClaims(claims);
      }
    } catch (error) {
      console.error("Failed to get user claims:", error);
    } finally {
      setLoading(false);
    }
  }, [address]);

  return {
    userClaims,
    loading,
    checkUserClaims,
    getAllUserClaims,
  };
}

export function useERC20(tokenAddress: string) {
  const { address } = useAccount();
  const [tokenInfo, setTokenInfo] = useState({
    name: "",
    symbol: "",
    decimals: 18,
  });
  const [balance, setBalance] = useState<bigint>(0n);
  const [allowance, setAllowance] = useState<bigint>(0n);

  // Load token info
  const loadTokenInfo = useCallback(async () => {
    if (!tokenAddress) return;
    
    try {
      // In a real implementation, you would read from the ERC20 contract
      // For now, we'll use mock data
      setTokenInfo({
        name: "USD Coin",
        symbol: "USDC",
        decimals: 6,
      });
    } catch (error) {
      console.error("Failed to load token info:", error);
    }
  }, [tokenAddress]);

  // Load balance
  const loadBalance = useCallback(async () => {
    if (!tokenAddress || !address) return;
    
    try {
      // In a real implementation, you would read from the ERC20 contract
      // For now, we'll use mock data
      setBalance(1000000000n); // 1000 USDC
    } catch (error) {
      console.error("Failed to load balance:", error);
    }
  }, [tokenAddress, address]);

  // Load allowance
  const loadAllowance = useCallback(async () => {
    if (!tokenAddress || !address || !CONTRACT_ADDRESS) return;
    
    try {
      // In a real implementation, you would read from the ERC20 contract
      // For now, we'll use mock data
      setAllowance(500000000n); // 500 USDC
    } catch (error) {
      console.error("Failed to load allowance:", error);
    }
  }, [tokenAddress, address]);

  // Approve tokens
  const approveTokens = useCallback(async (token: `0x${string}`, amount: string) => {
    if (!CONTRACT_ADDRESS) throw new Error("Contract address not configured");
    
    try {
      // In a real implementation, you would call the ERC20 approve function
      // For now, we'll just simulate it
      console.log("Approving tokens:", { token, amount, spender: CONTRACT_ADDRESS });
      
      // Simulate approval
      setAllowance(BigInt(amount));
    } catch (error) {
      console.error("Failed to approve tokens:", error);
      throw error;
    }
  }, []);

  // Load data on mount
  useEffect(() => {
    loadTokenInfo();
    loadBalance();
    loadAllowance();
  }, [loadTokenInfo, loadBalance, loadAllowance]);

  return {
    tokenInfo,
    balance,
    allowance,
    loadTokenInfo,
    loadBalance,
    loadAllowance,
    approveTokens,
  };
}

