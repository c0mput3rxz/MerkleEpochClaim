import { formatAmount, parseAmount } from './merkle';

export function formatTokenAmount(amount: string, decimals: number = 18): string {
  return formatAmount(amount, decimals);
}

export function parseTokenAmount(amount: string, decimals: number = 18): string {
  return parseAmount(amount, decimals);
}

export class MerkleEpochClaimContract {
  private contractAddress: string;
  private abi: any[];

  constructor(contractAddress: string, abi: any[]) {
    this.contractAddress = contractAddress;
    this.abi = abi;
  }

  // Contract interaction methods would go here
  // These would be implemented with wagmi hooks in the actual components
}

export class ERC20Contract {
  private contractAddress: string;
  private abi: any[];

  constructor(contractAddress: string, abi: any[]) {
    this.contractAddress = contractAddress;
    this.abi = abi;
  }

  // ERC20 interaction methods would go here
  // These would be implemented with wagmi hooks in the actual components
}

