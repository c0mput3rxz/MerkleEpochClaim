# MerkleEpoch Claim API Service

This document describes the API service for storing and retrieving Merkle proofs securely, preventing partial leaf attacks and ensuring data integrity.

## Overview

The API service provides a secure backend for:
- Storing Merkle tree data and proofs
- Validating proof integrity
- Preventing partial leaf attacks
- Rate limiting and security
- Database management

## Architecture

```
Frontend (React) → API Routes → Database (PostgreSQL)
     ↓                ↓              ↓
Proof Service → Security Layer → Prisma ORM
```

## API Endpoints

### Proofs API (`/api/proofs`)

#### POST `/api/proofs`
Generate, verify, or store Merkle tree data.

**Actions:**
- `generate` - Generate Merkle tree from CSV data
- `getProof` - Get proof for specific user
- `verify` - Verify proof integrity
- `storeEpoch` - Store epoch data

**Example Request:**
```json
{
  "action": "getProof",
  "epochId": 0,
  "userAddress": "0x1234..."
}
```

**Example Response:**
```json
{
  "success": true,
  "eligible": true,
  "amount": "100000000000000000000",
  "proof": ["0xabc...", "0xdef..."],
  "merkleRoot": "0x123...",
  "alreadyClaimed": false
}
```

#### GET `/api/proofs`
Retrieve proof or epoch information.

**Parameters:**
- `action=getProof&epochId=0&userAddress=0x1234...`
- `action=epochInfo&epochId=0`

### Claims API (`/api/claims`)

#### POST `/api/claims`
Record, verify, or update claim status.

**Actions:**
- `record` - Record a new claim
- `verify` - Verify claim before submission
- `updateStatus` - Update claim status after transaction

#### GET `/api/claims`
Retrieve claim information.

**Parameters:**
- `action=getClaim&epochId=0&userAddress=0x1234...`
- `action=getUserClaims&userAddress=0x1234...`
- `action=getEpochClaims&epochId=0`

## Security Features

### 1. Proof Validation
- **Complete Proof Check**: Ensures all proof elements are present
- **Format Validation**: Validates hex string format for all elements
- **Integrity Verification**: Verifies proof against stored Merkle root
- **Partial Attack Prevention**: Prevents submission of incomplete proofs

### 2. Rate Limiting
- **Per-IP Limits**: 1000 requests per hour per IP
- **Per-Minute Limits**: 100 requests per minute per IP
- **Configurable**: Adjustable via environment variables

### 3. API Key Authentication
- **Optional**: Can be enabled for production
- **Database Storage**: API keys stored securely in database
- **Usage Tracking**: Last used timestamp and request counting

### 4. CORS Protection
- **Origin Validation**: Only allowed origins can access API
- **Configurable**: Set allowed origins via environment variables

### 5. Input Validation
- **Content-Type Check**: Ensures proper JSON content type
- **User-Agent Check**: Basic bot detection
- **Parameter Validation**: Validates all input parameters

## Database Schema

### Epochs Table
```sql
CREATE TABLE epochs (
  id TEXT PRIMARY KEY,
  epochId INTEGER UNIQUE,
  tokenAddress TEXT,
  merkleRoot TEXT UNIQUE,
  claimDeadline TIMESTAMP,
  totalAllocated TEXT,
  totalClaimed TEXT DEFAULT '0',
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW()
);
```

### Merkle Leaves Table
```sql
CREATE TABLE merkle_leaves (
  id TEXT PRIMARY KEY,
  epochId TEXT REFERENCES epochs(id),
  address TEXT,
  amount TEXT,
  leafHash TEXT UNIQUE,
  proof TEXT[],
  isClaimed BOOLEAN DEFAULT false,
  claimedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  UNIQUE(epochId, address)
);
```

### Claims Table
```sql
CREATE TABLE claims (
  id TEXT PRIMARY KEY,
  epochId TEXT REFERENCES epochs(id),
  userAddress TEXT,
  amount TEXT,
  txHash TEXT UNIQUE,
  blockNumber INTEGER,
  gasUsed TEXT,
  status TEXT DEFAULT 'PENDING',
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW(),
  UNIQUE(epochId, userAddress)
);
```

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Database Setup
```bash
# Install PostgreSQL and create database
createdb merkle_claims

# Update DATABASE_URL in .env.local
DATABASE_URL="postgresql://username:password@localhost:5432/merkle_claims?schema=public"
```

### 3. Run Setup Script
```bash
npm run setup
```

### 4. Generate Prisma Client
```bash
npm run db:generate
```

### 5. Push Database Schema
```bash
npm run db:push
```

### 6. Seed Database
```bash
npm run db:seed
```

## Environment Variables

```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/merkle_claims?schema=public"

# API Configuration
NEXT_PUBLIC_API_URL="http://localhost:3000/api"
NEXT_PUBLIC_CONTRACT_ADDRESS="0x..."
NEXT_PUBLIC_CHAIN_ID="80002"

# Security
API_SECURITY_REQUIRE_KEY="false"
API_SECURITY_MAX_REQUESTS_PER_HOUR="1000"
API_SECURITY_ALLOWED_ORIGINS="http://localhost:3000,https://yourdomain.com"

# OnchainKit
NEXT_PUBLIC_ONCHAINKIT_API_KEY="your_api_key"
```

## Usage Examples

### Frontend Integration

```typescript
import { proofService } from './lib/proofService';

// Get proof for user
const proof = await proofService.getProof(epochId, userAddress);

// Verify claim
const verification = await proofService.verifyClaim(epochId, userAddress, amount, proof);

// Record claim
const claim = await proofService.recordClaim(epochId, userAddress, amount, proof);
```

### Direct API Usage

```bash
# Get proof
curl "http://localhost:3000/api/proofs?action=getProof&epochId=0&userAddress=0x1234..."

# Record claim
curl -X POST "http://localhost:3000/api/claims" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "record",
    "epochId": 0,
    "userAddress": "0x1234...",
    "amount": "100000000000000000000",
    "proof": ["0xabc...", "0xdef..."]
  }'
```

## Security Best Practices

### 1. Production Deployment
- Enable API key authentication
- Use HTTPS only
- Set up proper CORS origins
- Monitor rate limits and security events
- Use environment-specific database credentials

### 2. Database Security
- Use connection pooling
- Enable SSL connections
- Regular backups
- Monitor query performance

### 3. API Security
- Validate all inputs
- Log security events
- Monitor for suspicious activity
- Regular security audits

## Monitoring and Logging

### Security Events
- Rate limit exceeded
- Invalid API keys
- Invalid origins
- Invalid proofs
- Suspicious activity

### Performance Metrics
- Request count per endpoint
- Response times
- Database query performance
- Error rates

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Ensure PostgreSQL is running
   - Verify credentials

2. **Rate Limit Exceeded**
   - Check rate limit configuration
   - Monitor request patterns
   - Adjust limits if needed

3. **Invalid Proof Errors**
   - Verify Merkle tree generation
   - Check proof format
   - Ensure complete proof data

4. **CORS Errors**
   - Check allowed origins configuration
   - Verify frontend URL
   - Update CORS settings

### Debug Mode
```bash
DEBUG=merkle:* npm run dev
```

## API Response Codes

- `200` - Success
- `400` - Bad Request (invalid parameters)
- `403` - Forbidden (security check failed)
- `404` - Not Found (epoch/user not found)
- `409` - Conflict (already claimed)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

## Rate Limit Headers

```
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1640995200000
```

This API service provides a robust, secure foundation for Merkle tree-based token distribution with comprehensive protection against partial leaf attacks and other security vulnerabilities.

