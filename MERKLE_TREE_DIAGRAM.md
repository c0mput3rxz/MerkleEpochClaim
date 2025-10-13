# Merkle Tree Implementation Diagram

## Token Distribution Flow

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Admin Uploads │    │   CSV Processing │    │  Merkle Tree    │
│   CSV File      │───▶│   & Validation   │───▶│  Generation     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Smart Contract│    │   Root Hash      │    │  Store Root     │
│   Deployment    │◀───│   Storage        │◀───│  On-Chain       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Merkle Tree Structure

```
                    Root Hash (0xabc123...)
                           │
                    ┌──────┴──────┐
                    │             │
              Hash 0-1        Hash 1-1
                    │             │
              ┌─────┴─────┐   ┌───┴───┐
              │           │   │       │
          Hash 0-0    Hash 0-1  Hash 1-0  Hash 1-1
              │           │   │       │
          ┌───┴───┐   ┌───┴───┐ ┌───┴───┐ ┌───┴───┐
          │       │   │       │ │       │ │       │
        Leaf 0  Leaf 1 Leaf 2 Leaf 3 Leaf 4 Leaf 5 Leaf 6 Leaf 7
        (addr1, (addr2, (addr3, (addr4, (addr5, (addr6, (addr7, (addr8,
         amt1)   amt2)   amt3)   amt4)   amt5)   amt6)   amt7)   amt8)
```

## User Claim Process

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User Connects │    │   Check          │    │  Generate       │
│   Wallet        │───▶│   Eligibility    │───▶│  Merkle Proof   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Claim         │    │   Verify Proof   │    │  Transfer       │
│   Success       │◀───│   On-Chain       │◀───│  Tokens         │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Merkle Proof Example

For a user to prove they're in the tree:

```
User wants to prove Leaf 2 (addr3, amt3) is in the tree:

1. Start with Leaf 2: keccak256(addr3, amt3)
2. Hash with sibling Leaf 3: keccak256(leaf2, leaf3) = Hash 0-1
3. Hash with sibling Hash 1-1: keccak256(hash0-1, hash1-1) = Root

Proof = [Leaf 3, Hash 1-1]
```

## Gas Cost Comparison

### Traditional Approach
```
Store all recipients on-chain:
- 1000 recipients = 1000 storage slots
- Each slot = ~20,000 gas
- Total = 20,000,000 gas
- Cost at 30 gwei = 0.6 ETH
```

### Merkle Tree Approach
```
Store only root hash:
- 1 storage slot = 20,000 gas
- Each claim = ~100,000 gas
- Total for 1000 claims = 100,000,000 gas
- Cost at 30 gwei = 3 ETH
- BUT: Users pay their own gas!
```

## Security Model

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Cryptographic │    │   Hash Function  │    │   Collision     │
│   Proof         │───▶│   (keccak256)    │───▶│   Resistance    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Impossible to │    │   Deterministic  │    │   Practically   │
│   Forge Proofs  │    │   & Efficient    │    │   Impossible    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## API Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Layer      │    │   Smart Contract│
│   (React)       │───▶│   (Next.js)      │───▶│   (Solidity)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User Interface│    │   Merkle Tree    │    │   Token Storage │
│   & Wallet      │    │   Generation     │    │   & Verification│
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Event Flow

```
1. Admin creates epoch:
   EpochCreated(epochId, token, merkleRoot, deadline, totalAllocated)

2. User claims tokens:
   Claimed(epochId, user, amount)

3. Admin clawbacks unclaimed:
   TokensClawedBack(epochId, token, amount)

4. Admin deactivates epoch:
   EpochDeactivated(epochId)
```

## Data Flow

```
CSV Data → Leaf Nodes → Merkle Tree → Root Hash → Smart Contract
    │           │           │           │            │
    ▼           ▼           ▼           ▼            ▼
Addresses   Hashes    Tree Structure  Storage    Verification
Amounts     (keccak)  (merkletreejs)  (32 bytes)  (MerkleProof)
```

This diagram shows how our Merkle tree implementation provides efficient, secure, and scalable token distribution while maintaining gas optimization and user experience.

