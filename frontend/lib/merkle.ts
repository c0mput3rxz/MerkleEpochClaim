import { MerkleTree } from 'merkletreejs';
import CryptoJS from 'crypto-js';

export interface ClaimData {
  address: string;
  amount: string; // Amount in wei (smallest unit)
}

export interface MerkleTreeData {
  merkleTree: MerkleTree;
  merkleRoot: string;
  claims: ClaimData[];
}

// Custom hash function using crypto-js
function hashFunction(data: Buffer): Buffer {
  const hash = CryptoJS.SHA256(data.toString('hex'));
  return Buffer.from(hash.toString(CryptoJS.enc.Hex), 'hex');
}

export function generateMerkleTree(claims: ClaimData[]): MerkleTreeData {
  if (claims.length === 0) {
    throw new Error('Cannot generate Merkle tree with no claims');
  }

  // Create leaf nodes by hashing address + amount
  const leaves = claims.map(claim => {
    const data = `${claim.address}${claim.amount}`;
    return hashFunction(Buffer.from(data));
  });

  // Create Merkle tree
  const merkleTree = new MerkleTree(leaves, hashFunction, { sortPairs: true });
  const merkleRoot = merkleTree.getHexRoot();

  return {
    merkleTree,
    merkleRoot,
    claims,
  };
}

export function getMerkleProof(
  merkleTreeData: MerkleTreeData,
  address: string,
  amount: string
): string[] {
  const leaf = hashFunction(Buffer.from(`${address}${amount}`));
  return merkleTreeData.merkleTree.getHexProof(leaf);
}

export function verifyMerkleProof(
  merkleRoot: string,
  address: string,
  amount: string,
  proof: string[]
): boolean {
  try {
    const leaf = hashFunction(Buffer.from(`${address}${amount}`));
    return MerkleTree.verify(proof, leaf, merkleRoot, hashFunction);
  } catch (error) {
    console.error('Merkle proof verification failed:', error);
    return false;
  }
}

export function formatAmount(amount: string, decimals: number = 18): string {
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

export function parseAmount(amount: string, decimals: number = 18): string {
  const [whole, fractional = ''] = amount.split('.');
  const paddedFractional = fractional.padEnd(decimals, '0').slice(0, decimals);
  return (BigInt(whole) * BigInt(10 ** decimals) + BigInt(paddedFractional)).toString();
}

