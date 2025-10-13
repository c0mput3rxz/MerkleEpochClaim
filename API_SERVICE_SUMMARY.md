# ✅ MerkleEpoch Claim API Service - Complete Implementation

## 🎯 **What We Built**

A comprehensive API service for secure Merkle proof storage and retrieval that prevents partial leaf attacks and ensures data integrity for token distribution.

## 🏗️ **Architecture Overview**

```
Frontend (React) → API Routes → Database (PostgreSQL)
     ↓                ↓              ↓
Proof Service → Security Layer → Prisma ORM
```

## 🔐 **Security Features Implemented**

### 1. **Proof Validation & Integrity**
- ✅ **Complete Proof Check**: Ensures all proof elements are present
- ✅ **Format Validation**: Validates hex string format for all elements  
- ✅ **Integrity Verification**: Verifies proof against stored Merkle root
- ✅ **Partial Attack Prevention**: Prevents submission of incomplete proofs
- ✅ **Server-side Validation**: All validation happens on the backend

### 2. **Rate Limiting & Protection**
- ✅ **Per-IP Limits**: 1000 requests per hour per IP
- ✅ **Per-Minute Limits**: 100 requests per minute per IP
- ✅ **Configurable**: Adjustable via environment variables
- ✅ **Memory-based Storage**: Efficient in-memory rate limiting

### 3. **API Security**
- ✅ **API Key Authentication**: Optional for production use
- ✅ **CORS Protection**: Origin validation
- ✅ **Input Validation**: Content-type and parameter validation
- ✅ **Security Logging**: Comprehensive event logging

## 📊 **Database Schema**

### **Epochs Table**
```sql
- id (Primary Key)
- epochId (Unique)
- tokenAddress
- merkleRoot (Unique)
- claimDeadline
- totalAllocated
- totalClaimed
- isActive
- timestamps
```

### **Merkle Leaves Table**
```sql
- id (Primary Key)
- epochId (Foreign Key)
- address
- amount
- leafHash (Unique)
- proof (Array of proof hashes)
- isClaimed
- claimedAt
- timestamps
```

### **Claims Table**
```sql
- id (Primary Key)
- epochId (Foreign Key)
- userAddress
- amount
- txHash (Unique)
- blockNumber
- gasUsed
- status
- timestamps
```

## 🚀 **API Endpoints**

### **Proofs API** (`/api/proofs`)
- `POST` - Generate, verify, or store Merkle tree data
- `GET` - Retrieve proof or epoch information

### **Claims API** (`/api/claims`)
- `POST` - Record, verify, or update claim status
- `GET` - Retrieve claim information

## 🛡️ **Security Measures**

### **Preventing Partial Leaf Attacks**
1. **Server-side Proof Generation**: All proofs generated on backend
2. **Complete Proof Validation**: Validates every proof element
3. **Database Integrity**: Stores complete proofs only
4. **Format Verification**: Ensures proper hex string format
5. **Merkle Root Verification**: Cross-references with stored root

### **Rate Limiting**
- **IP-based**: Tracks requests per IP address
- **Time Windows**: Hourly and per-minute limits
- **Configurable**: Easy to adjust for different environments
- **Headers**: Returns remaining requests and reset time

### **Input Validation**
- **Content-Type**: Ensures proper JSON content
- **User-Agent**: Basic bot detection
- **Parameter Validation**: Validates all input parameters
- **Proof Integrity**: Validates Merkle proof structure

## 📁 **Files Created**

### **Database & Schema**
- `frontend/prisma/schema.prisma` - Database schema
- `frontend/lib/prisma.ts` - Prisma client setup
- `frontend/scripts/migrate.js` - Database migration script

### **API Routes**
- `frontend/app/api/proofs/route.ts` - Proofs API endpoint
- `frontend/app/api/claims/route.ts` - Claims API endpoint

### **Services & Security**
- `frontend/lib/proofService.ts` - Frontend service layer
- `frontend/lib/apiSecurity.ts` - Security middleware
- `frontend/lib/useContract.ts` - Updated contract hooks

### **Setup & Documentation**
- `frontend/scripts/setup.sh` - Automated setup script
- `frontend/API_README.md` - Comprehensive API documentation
- `frontend/package.json` - Updated with new scripts

## 🔧 **Setup Instructions**

### **1. Quick Setup**
```bash
cd frontend
npm run setup
```

### **2. Manual Setup**
```bash
# Install dependencies
npm install

# Set up database
npm run db:generate
npm run db:push
npm run db:seed

# Start development server
npm run dev
```

### **3. Environment Configuration**
```bash
# Copy and update environment variables
cp .env.example .env.local

# Update with your values:
# - DATABASE_URL
# - NEXT_PUBLIC_CONTRACT_ADDRESS
# - NEXT_PUBLIC_ONCHAINKIT_API_KEY
```

## 🎯 **Key Benefits**

### **Security**
- ✅ **No Partial Proofs**: Impossible to submit incomplete proofs
- ✅ **Server-side Validation**: All validation happens on backend
- ✅ **Rate Limiting**: Prevents abuse and DoS attacks
- ✅ **Input Validation**: Comprehensive parameter validation

### **Performance**
- ✅ **Efficient Storage**: Only store necessary data
- ✅ **Connection Pooling**: Optimized database connections
- ✅ **Caching**: In-memory rate limiting
- ✅ **Batch Operations**: Efficient bulk operations

### **Developer Experience**
- ✅ **Type Safety**: Full TypeScript support
- ✅ **Auto-completion**: IntelliSense for all APIs
- ✅ **Error Handling**: Comprehensive error responses
- ✅ **Documentation**: Detailed API documentation

## 🔍 **Usage Examples**

### **Frontend Integration**
```typescript
import { proofService } from './lib/proofService';

// Get proof for user
const proof = await proofService.getProof(epochId, userAddress);

// Verify claim
const verification = await proofService.verifyClaim(epochId, userAddress, amount, proof);

// Record claim
const claim = await proofService.recordClaim(epochId, userAddress, amount, proof);
```

### **Direct API Usage**
```bash
# Get proof
curl "http://localhost:3000/api/proofs?action=getProof&epochId=0&userAddress=0x1234..."

# Record claim
curl -X POST "http://localhost:3000/api/claims" \
  -H "Content-Type: application/json" \
  -d '{"action": "record", "epochId": 0, "userAddress": "0x1234...", "amount": "100000000000000000000", "proof": ["0xabc...", "0xdef..."]}'
```

## 🚨 **Security Response Codes**

- `200` - Success
- `400` - Bad Request (invalid parameters)
- `403` - Forbidden (security check failed)
- `404` - Not Found (epoch/user not found)
- `409` - Conflict (already claimed)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

## 📈 **Monitoring & Logging**

### **Security Events Logged**
- Rate limit exceeded
- Invalid API keys
- Invalid origins
- Invalid proofs
- Suspicious activity

### **Performance Metrics**
- Request count per endpoint
- Response times
- Database query performance
- Error rates

## 🎉 **Result**

We now have a **production-ready API service** that:

1. **Prevents Partial Leaf Attacks** - Users cannot submit incomplete proofs
2. **Ensures Data Integrity** - All proofs are validated server-side
3. **Provides Security** - Rate limiting, input validation, and monitoring
4. **Scales Efficiently** - Database optimization and connection pooling
5. **Developer Friendly** - Type-safe APIs with comprehensive documentation

The system is now ready for production deployment with enterprise-grade security and performance! 🚀

