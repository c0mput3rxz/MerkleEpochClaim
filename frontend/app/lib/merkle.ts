import { MerkleTree } from "merkletreejs";
import { keccak256 } from "viem";

export interface ClaimData {
  address: string;
  amount: string; // Amount in wei (smallest unit)
}

export interface MerkleTreeData {
  tree: MerkleTree;
  root: string;
  claims: ClaimData[];
}

/**
 * Generate a Merkle tree from claim data
 */
export function generateMerkleTree(claims: ClaimData[]): MerkleTreeData {
  if (claims.length === 0) {
    throw new Error("Cannot generate Merkle tree with empty claims");
  }

  // Sort claims by address for consistent ordering
  const sortedClaims = [...claims].sort((a, b) => 
    a.address.toLowerCase().localeCompare(b.address.toLowerCase())
  );

  // Generate leaves using the same format as the contract
  const leaves = sortedClaims.map(claim => {
    // Contract uses: keccak256(bytes.concat(keccak256(abi.encode(msg.sender, amount))))
    // We need to replicate this in JavaScript
    const encoded = keccak256(
      new TextEncoder().encode(claim.address + claim.amount)
    );
    return keccak256(encoded);
  });

  const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
  const root = tree.getHexRoot();

  return {
    tree,
    root,
    claims: sortedClaims,
  };
}

/**
 * Get Merkle proof for a specific address and amount
 */
export function getMerkleProof(
  tree: MerkleTree,
  address: string,
  amount: string
): string[] {
  // Generate the leaf hash the same way as in generateMerkleTree
  const encoded = keccak256(
    new TextEncoder().encode(address + amount)
  );
  const leaf = keccak256(encoded);
  
  const proof = tree.getHexProof(leaf);
  return proof;
}

/**
 * Verify a Merkle proof
 */
export function verifyMerkleProof(
  proof: string[],
  root: string,
  address: string,
  amount: string
): boolean {
  const encoded = keccak256(
    new TextEncoder().encode(address + amount)
  );
  const leaf = keccak256(encoded);
  
  return MerkleTree.verify(proof, leaf, root, keccak256);
}

/**
 * Format amount with decimals
 */
export function formatAmount(amount: string, decimals: number): string {
  const num = BigInt(amount);
  const divisor = BigInt(10 ** decimals);
  const wholePart = num / divisor;
  const fractionalPart = num % divisor;
  
  if (fractionalPart === 0n) {
    return wholePart.toString();
  }
  
  const fractionalStr = fractionalPart.toString().padStart(decimals, '0');
  const trimmedFractional = fractionalStr.replace(/0+$/, '');
  
  if (trimmedFractional === '') {
    return wholePart.toString();
  }
  
  return `${wholePart}.${trimmedFractional}`;
}

/**
 * Parse amount to wei
 */
export function parseAmount(amount: string, decimals: number): string {
  const [wholePart, fractionalPart = ''] = amount.split('.');
  const paddedFractional = fractionalPart.padEnd(decimals, '0').slice(0, decimals);
  const weiAmount = BigInt(wholePart) * BigInt(10 ** decimals) + BigInt(paddedFractional);
  return weiAmount.toString();
}
