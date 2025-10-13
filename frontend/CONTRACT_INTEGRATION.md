# Smart Contract Integration

This document describes how the frontend integrates with the MerkleEpochClaim smart contract using Merkle trees for efficient token distribution.

## What are Merkle Trees?

Merkle trees are a fundamental data structure invented by Ralph Merkle in 1979. They enable efficient verification of data integrity and inclusion without requiring the entire dataset.

### Key Concepts:
- **Root Hash**: Single hash representing all data in the tree
- **Leaf Nodes**: Individual data items (address + amount pairs)
- **Merkle Proof**: Path from leaf to root proving inclusion
- **Gas Efficiency**: Only store root hash on-chain, generate proofs off-chain

### Why Merkle Trees for Token Distribution?
- **Efficient Airdrops**: Store only root hash instead of all recipient data
- **Gas Optimization**: Users claim individually without affecting others
- **Scalability**: Support unlimited recipients with fixed contract size
- **Verification**: Cryptographic proof of eligibility

## Contract Functions

### Core Functions
- `createEpoch(token, merkleRoot, claimDeadline, totalAllocated)` - Create a new distribution epoch
- `claim(epochId, amount, merkleProof)` - Claim tokens for a user using Merkle proof
- `clawback(epochId)` - Recover unclaimed tokens after deadline
- `deactivateEpoch(epochId)` - Deactivate an epoch
- `getEpoch(epochId)` - Get epoch details
- `hasClaimed(epochId, user)` - Check if user has claimed
- `getClaimedAmount(epochId, user)` - Get user's claimed amount

### View Functions
- `getEpochToken(epochId)` - Get token address for epoch
- `emergencyTokenRecovery(token, amount)` - Emergency token recovery

## Merkle Tree Implementation

### Leaf Node Structure
Our implementation uses the standard approach for token distribution:
```typescript
// Each leaf node is a hash of (address, amount)
const leaf = keccak256(abi.encodePacked(address, amount));
```

### Tree Generation Process
1. **CSV Upload**: Admin uploads CSV with recipient addresses and amounts
2. **Leaf Creation**: Each row becomes a leaf node: `keccak256(address + amount)`
3. **Tree Building**: Use `merkletreejs` to build the complete tree
4. **Root Storage**: Store only the root hash in the smart contract
5. **Proof Generation**: Generate individual proofs for each recipient

### Proof Verification
The smart contract uses OpenZeppelin's `MerkleProof.verifyCalldata`:
```solidity
bytes32 node = keccak256(abi.encodePacked(account, amount));
bool isValidProof = MerkleProof.verifyCalldata(
    merkleProof,
    merkleRoot,
    node
);
```

## Integration Files

### `lib/merkle.ts`
Core Merkle tree utilities:
- `generateMerkleTree()` - Build tree from claim data
- `getMerkleProof()` - Generate proof for specific user
- `verifyMerkleProof()` - Verify proof validity

### `lib/merkleService.ts`
API service for Merkle operations:
- Server-side tree generation
- Proof retrieval for users
- Batch processing capabilities

### `lib/contractIntegration.ts`
Contract interaction logic:
- `MerkleEpochClaimContract` class for contract operations
- `ERC20Contract` class for token operations
- Utility functions for amount formatting

### `lib/useContract.ts`
React hooks for contract interactions:
- `useContract()` - Main contract operations
- `useUserClaims()` - User claim status
- `useERC20()` - ERC20 token operations

## Configuration

### Environment Variables
```bash
NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_api_key
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_PROJECT_NAME=MerkleEpoch Claim Platform
```

### Wallet Support
- Coinbase Wallet
- MetaMask
- WalletConnect
- Unicorn Wallet (custom configured)

## Usage Examples

### Creating an Epoch
```typescript
const { createEpoch } = useContract();

await createEpoch({
  token: "0x...",
  merkleRoot: "0x...",
  claimDeadline: 1234567890,
  totalAllocated: "1000000000"
});
```

### Claiming Tokens
```typescript
const { claimTokens } = useContract();

await claimTokens(epochId, amount, merkleProof);
```

### Clawing Back Tokens
```typescript
const { clawbackTokens } = useContract();

await clawbackTokens(epochId);
```

## Mock Data

Currently using mock data for development. To connect to real contract:

1. Deploy the MerkleEpochClaim contract
2. Update `NEXT_PUBLIC_CONTRACT_ADDRESS` in environment
3. Replace mock data in `contractIntegration.ts` with actual contract calls
4. Implement proper Merkle tree generation for claims

## Gas Optimization

### Contract-Level Optimizations
- **Single Root Storage**: Only store Merkle root hash, not individual claims
- **Bitmap Claims**: Use bitmaps for tracking claimed status (Uniswap optimization)
- **Efficient Hashing**: Use assembly for keccak256 operations
- **Minimal Storage**: Avoid storing redundant data

### User-Level Optimizations
- **Individual Claims**: Users claim independently without affecting others
- **Proof Verification**: Only verify Merkle proof, no additional checks
- **Gas Refunds**: Potential for gas refunds on contract cleanup

### Scalability Benefits
- **Unlimited Recipients**: Support any number of recipients
- **Fixed Contract Size**: Contract size doesn't grow with recipient count
- **Batch Processing**: Process multiple epochs efficiently

## Security Considerations

### Merkle Proof Security
- **Cryptographic Verification**: Impossible to forge valid proofs
- **Hash Collision Resistance**: keccak256 prevents collision attacks
- **Root Integrity**: Root hash represents complete dataset

### Contract Security
- **Access Controls**: Only owner can create epochs and clawback
- **Reentrancy Protection**: SafeERC20 and ReentrancyGuard
- **Input Validation**: Proper parameter validation

### Best Practices
- **Test Thoroughly**: Verify all proofs before mainnet deployment
- **Monitor Events**: Track all claim and clawback events
- **Backup Data**: Keep CSV and Merkle tree data for recovery

## Next Steps

1. Deploy contract to Polygon Amoy testnet
2. Test complete flow with real Merkle trees
3. Implement gas optimization features
4. Add comprehensive monitoring
5. Deploy to Polygon mainnet
