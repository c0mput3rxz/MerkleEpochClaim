# Product Requirements Document (PRD)
## Multi-Epoch Merkle Claim Platform with Multi-Token Support

**Version:** 1.0  
**Last Updated:** September 30, 2025  
**Author:** Product Team  

---

## 1. Executive Summary

### 1.1 Product Overview
A comprehensive token distribution platform that enables organizations to distribute multiple ERC20 tokens to recipients using Merkle tree-based claims across multiple epochs. The system supports deadline-based claims with clawback functionality for unclaimed tokens.

### 1.2 Key Objectives
- Enable secure, gas-efficient token distribution using Merkle proofs
- Support multiple distribution epochs with different tokens
- Provide deadline management with automatic clawback capabilities
- Offer comprehensive tracking and reporting of claimed/unclaimed tokens
- Deliver intuitive user experience for both administrators and claimants

---

## 2. Smart Contract Requirements

### 2.1 Core Contract Features

#### 2.1.1 Multi-Epoch Management
- **Epoch Creation**
  - Admin can create unlimited epochs
  - Each epoch must specify:
    - ERC20 token address (different token per epoch)
    - Merkle root for claim verification
    - Claim deadline (Unix timestamp)
    - Total allocated amount
  - Contract receives and holds tokens upon epoch creation
  - Each epoch has unique ID (auto-incrementing)

#### 2.1.2 Claim Functionality
- **User Claims**
  - Users provide: epoch ID, amount, and Merkle proof
  - Verify user is in Merkle tree for specified epoch
  - Prevent double-claiming (track claimed status per user per epoch)
  - Transfer tokens immediately upon successful claim
  - Emit events for all claim actions
  - Must be before deadline for epoch

#### 2.1.3 Clawback Mechanism
- **Post-Deadline Recovery**
  - Admin can recover unclaimed tokens after deadline passes
  - Only works after `claimDeadline` has expired
  - Automatically deactivates epoch after clawback
  - Returns tokens to contract owner
  - Cannot claw back already claimed tokens
  - Emit events for clawback actions

#### 2.1.4 Epoch Management
- **Epoch Controls**
  - View epoch details (token, merkle root, deadline, allocations)
  - Emergency deactivation capability
  - Check if user has claimed for specific epoch
  - Query claimed amount per user per epoch
  - Calculate unclaimed amount per epoch
  - Get token address for any epoch

### 2.2 Security Requirements

#### 2.2.1 Access Control
- Owner-only functions:
  - `createEpoch()`
  - `clawback()`
  - `deactivateEpoch()`
- Use OpenZeppelin `Ownable`
- Implement `ReentrancyGuard` on claim function

#### 2.2.2 Validation Requirements
- Verify token addresses are non-zero
- Verify Merkle roots are non-zero
- Verify deadlines are in the future on creation
- Verify epochs are active before allowing claims
- Verify claims are before deadline
- Verify users haven't already claimed
- Verify Merkle proofs are valid

#### 2.2.3 Token Safety
- Use OpenZeppelin `SafeERC20` for all transfers
- Support any ERC20 token standard
- Handle tokens with different decimals
- Prevent token loss scenarios

### 2.3 Events & Logging
Required events:
```solidity
event EpochCreated(uint256 indexed epochId, address indexed token, bytes32 merkleRoot, uint256 claimDeadline, uint256 totalAllocated)
event Claimed(uint256 indexed epochId, address indexed user, uint256 amount)
event EpochDeactivated(uint256 indexed epochId)
event TokensClawedBack(uint256 indexed epochId, address indexed token, uint256 amount)
```

### 2.4 View Functions
Required read-only functions:
- `getEpoch(epochId)` - Returns all epoch details
- `hasClaimed(epochId, user)` - Boolean claim status
- `getClaimedAmount(epochId, user)` - Amount claimed
- `getEpochToken(epochId)` - Token address for epoch
- `currentEpochId` - Next epoch ID to be created

---

## 3. Backend Utilities Requirements

### 3.1 Merkle Tree Generation

#### 3.1.1 Tree Creation
- Accept array of claim data (address, amount pairs)
- Generate leaves using: `keccak256(abi.encode(address, uint256))`
- Create Merkle tree with sorted pairs
- Return Merkle root as hex string
- Store tree for proof generation

#### 3.1.2 Proof Generation
- Generate proof for specific address/amount pair
- Return proof as array of hex strings (bytes32[])
- Verify proof correctness before returning

#### 3.1.3 Proof Verification
- Verify proof off-chain before submission
- Match on-chain verification logic exactly
- Provide verification utility function

### 3.2 Claim Data Management

#### 3.2.1 Data Storage
- Store claim data per epoch with:
  - Epoch ID
  - Token address
  - All recipient addresses and amounts
  - Merkle root
  - Merkle tree object
- Support JSON serialization/deserialization
- Enable data export and import

#### 3.2.2 Data Validation
- Validate all addresses are valid Ethereum addresses
- Validate amounts are positive numbers
- Validate no duplicate addresses per epoch
- Validate total amounts match allocation

### 3.3 Unclaimed Token Tracking

#### 3.3.1 Single Epoch Reports
- Query contract for epoch details
- Query claim status for all addresses in epoch
- Calculate unclaimed amount per address
- Fetch token symbol and decimals automatically
- Generate report with:
  - Epoch ID
  - Token details (address, symbol, decimals)
  - Total allocated
  - Total claimed
  - Total unclaimed
  - List of unclaimed addresses with amounts

#### 3.3.2 Multi-Epoch Reports
- Generate reports across multiple epochs
- Support different tokens per epoch
- Create summary table showing all epochs
- Show per-epoch unclaimed details
- Calculate aggregate statistics

#### 3.3.3 Report Formatting
- Console-friendly formatted output
- CSV export capability
- Include formatted amounts (with decimals)
- Human-readable summaries
- Sortable by amount or address

---

## 4. Frontend Application Requirements

### 4.1 Technology Stack

#### 4.1.1 Core Framework
- **Next.js 14+** with App Router
- TypeScript for type safety
- React 18+

#### 4.1.2 UI Framework
- **Chakra UI** for component library
- Responsive design (mobile, tablet, desktop)
- Dark mode support
- Accessible components (WCAG 2.1 AA)

#### 4.1.3 Web3 Integration
- **Wagmi v2** for React hooks
- **Viem** for Ethereum interactions
- **Coinbase Wallet SDK** for wallet connection
- Support for injected wallets (MetaMask, etc.)

### 4.2 Wallet Integration

#### 4.2.1 Supported Wallets
- Coinbase Wallet (with Smart Wallet support)
- MetaMask (via injected connector)
- WalletConnect (optional)
- Any injected web3 provider

#### 4.2.2 Wallet Features
- Connect/disconnect functionality
- Display connected address (shortened format)
- Show current balance
- Display current network
- Network switching capability
- Connection state persistence
- Toast notifications for all actions

#### 4.2.3 Supported Networks
- Ethereum Mainnet
- Sepolia Testnet
- Base
- Base Sepolia
- **Unichain** (custom network configuration)
- Easy addition of new networks

### 4.3 User Roles & Views

#### 4.3.1 Admin Dashboard
**Purpose:** Manage epochs and distributions

**Features:**
- Create new epochs
  - Select ERC20 token (dropdown or input)
  - Upload CSV of recipients and amounts
  - Set claim deadline (date/time picker)
  - Preview Merkle root
  - Approve token transfer
  - Submit epoch creation transaction
- View all epochs
  - List view with filters (active, expired, completed)
  - Status indicators (active, claimable, clawback available)
  - Quick stats (total allocated, claimed, unclaimed)
- Epoch details page
  - Full epoch information
  - List of all claims (with status)
  - Unclaimed addresses list
  - Download unclaimed CSV
  - Clawback button (enabled after deadline)
- Execute clawback
  - Shows amount to be recovered
  - Confirmation modal
  - Transaction submission
  - Success/error handling

#### 4.3.2 Claimant Interface
**Purpose:** Check eligibility and claim tokens

**Features:**
- Check eligibility
  - Automatic detection of connected wallet
  - Display all available epochs for address
  - Show claimable amounts per epoch
  - Show claim status (unclaimed, claimed, expired)
- Claim tokens
  - One-click claim for each epoch
  - Clear call-to-action buttons
  - Disabled state for claimed/expired
  - Transaction progress indicator
  - Success confirmation with transaction link
- Claim history
  - List of all claims by connected wallet
  - Show token amounts and timestamps
  - Transaction hash links to explorer
  - Filter by token or epoch

#### 4.3.3 Public Dashboard
**Purpose:** Transparency and statistics

**Features:**
- Overall statistics
  - Total epochs created
  - Total tokens distributed (by token type)
  - Total unique claimants
  - Claim rate percentages
- Active epochs list
  - Time remaining until deadline
  - Total claimable amount
  - Number of eligible addresses
- Completed epochs list
  - Final claim statistics
  - Total recovered in clawbacks

### 4.4 Components Requirements

#### 4.4.1 Wallet Connection Component
- Connect button with wallet icons
- Connected state display
  - Address (shortened)
  - Balance
  - Current network badge
  - Disconnect button
- Network switcher dropdown
- Copy address to clipboard
- Link to block explorer

#### 4.4.2 Epoch Creation Form
- Token selection/input with validation
- CSV upload with parsing and validation
  - Accept .csv files
  - Validate format (address, amount columns)
  - Show preview of parsed data
  - Display total allocation
  - Error handling for invalid data
- Date/time picker for deadline
  - Minimum date is current time
  - Time zone handling
  - Show Unix timestamp preview
- Merkle root display (auto-generated)
- Token approval step
  - Check current allowance
  - Request approval if needed
  - Show approval transaction
- Create epoch transaction
  - Gas estimation
  - Transaction submission
  - Confirmation modal

#### 4.4.3 Claim Component
- Eligibility badge (Yes/No/Claimed)
- Amount display with token symbol
- Claim button
  - Disabled states with explanations
  - Loading state during transaction
  - Success/error states
- Countdown to deadline
- Transaction status tracker

#### 4.4.4 Epoch List Component
- Filterable/sortable table
- Columns:
  - Epoch ID
  - Token symbol
  - Status badge
  - Total allocated
  - Claimed amount
  - Unclaimed amount
  - Deadline
  - Actions
- Pagination for large lists
- Export data button

#### 4.4.5 Unclaimed Report Component
- Summary statistics
- Downloadable CSV
- Filterable table of unclaimed addresses
- Copy addresses to clipboard
- Send reminder functionality (optional)

### 4.5 State Management

#### 4.5.1 Wallet State
- Connected address
- Chain ID
- Balance
- Connection status
- Use Wagmi hooks

#### 4.5.2 Contract State
- All epochs data
- User's claimable epochs
- User's claim history
- Current allowances
- Transaction states

#### 4.5.3 UI State
- Loading states
- Error states
- Modal states
- Form data
- Filters and sorting

### 4.6 User Experience Requirements

#### 4.6.1 Loading States
- Skeleton screens for data loading
- Spinner for transactions
- Progress indicators for multi-step processes
- Disable buttons during processing

#### 4.6.2 Error Handling
- User-friendly error messages
- Transaction failure explanations
- Network error handling
- Fallback UI for critical errors
- Retry mechanisms

#### 4.6.3 Notifications
- Toast notifications for:
  - Wallet connection/disconnection
  - Network switches
  - Transaction submissions
  - Transaction confirmations
  - Transaction failures
  - Claim success/failure
- Persistent notifications for important actions
- Dismissible notifications

#### 4.6.4 Accessibility
- Keyboard navigation support
- Screen reader friendly
- Color contrast compliance
- Focus indicators
- ARIA labels

#### 4.6.5 Performance
- Code splitting by route
- Lazy loading of heavy components
- Optimistic UI updates
- Debounced API calls
- Cached contract reads

---

## 5. Integration Requirements

### 5.1 Smart Contract Integration

#### 5.1.1 Contract ABI
- Export contract ABI as JSON
- Include in frontend project
- Type generation for TypeScript

#### 5.1.2 Contract Address Management
- Environment variables for contract addresses
- Per-network contract addresses
- Easy deployment address updates

#### 5.1.3 Contract Calls
- Read operations (view functions)
  - Use multicall for batch reads
  - Cache results appropriately
- Write operations (transactions)
  - Gas estimation before submission
  - Nonce management
  - Transaction confirmation waiting
  - Receipt parsing

### 5.2 Token Integration

#### 5.2.1 Token Metadata
- Fetch token symbol
- Fetch token decimals
- Fetch token total supply (optional)
- Cache token information

#### 5.2.2 Token Approval Flow
- Check current allowance
- Request approval for exact amount or unlimited
- Wait for approval confirmation
- Handle approval errors

#### 5.2.3 Balance Queries
- Show admin's token balance
- Show claimant's token balance after claim
- Real-time balance updates

### 5.3 Block Explorer Integration

#### 5.3.1 Transaction Links
- Link to transaction hash on explorer
- Link to address on explorer
- Link to token contract on explorer
- Use correct explorer per network

#### 5.3.2 Explorer API (Optional)
- Fetch transaction history
- Verify contract source code
- Get additional transaction details

---

## 6. Data Requirements

### 6.1 On-Chain Data Storage
**Stored in Smart Contract:**
- Epoch configurations
- Merkle roots
- Claim status per user per epoch
- Claimed amounts
- Epoch metadata

### 6.2 Off-Chain Data Storage
**Stored by Admin:**
- Full claim data (addresses and amounts) per epoch
- Merkle trees (for proof generation)
- Epoch metadata
- CSV files of recipients

**Storage Options:**
- Local file system (JSON files)
- Database (PostgreSQL, MongoDB)
- IPFS (for transparency)
- Decentralized storage

### 6.3 Data Models

#### 6.3.1 Claim Data
```typescript
interface ClaimData {
  address: string          // Ethereum address
  amount: string           // Token amount (wei/smallest unit)
}
```

#### 6.3.2 Epoch Configuration
```typescript
interface EpochConfig {
  epochId: number
  tokenAddress: string
  tokenSymbol: string
  tokenDecimals: number
  merkleRoot: string
  claimDeadline: number    // Unix timestamp
  totalAllocated: string
  claims: ClaimData[]
  createdAt: number
  createdBy: string
}
```

#### 6.3.3 Claim Record
```typescript
interface ClaimRecord {
  epochId: number
  claimant: string
  amount: string
  timestamp: number
  transactionHash: string
  blockNumber: number
}
```

---

## 7. API Requirements (Optional Backend)

### 7.1 Admin API Endpoints

#### 7.1.1 Epoch Management
- `POST /api/epochs` - Create epoch configuration
- `GET /api/epochs` - List all epochs
- `GET /api/epochs/:id` - Get epoch details
- `GET /api/epochs/:id/unclaimed` - Get unclaimed addresses

#### 7.1.2 Proof Generation
- `POST /api/proof` - Generate Merkle proof
  - Input: epochId, address
  - Output: amount, proof array

### 7.2 Public API Endpoints

#### 7.2.1 Claim Information
- `GET /api/claims/:address` - Get all claims for address
- `GET /api/epochs/:id/stats` - Get epoch statistics

### 7.3 API Response Formats
- JSON responses
- Consistent error format
- Pagination for lists
- Rate limiting

---

## 8. Testing Requirements

### 8.1 Smart Contract Testing

#### 8.1.1 Unit Tests
- Test epoch creation
- Test claim functionality
- Test Merkle proof verification
- Test clawback mechanism
- Test access control
- Test edge cases

#### 8.1.2 Integration Tests
- Test full claim flow
- Test multi-epoch scenarios
- Test token interactions
- Test deadline enforcement

#### 8.1.3 Security Tests
- Test reentrancy protection
- Test overflow/underflow
- Test authorization
- Test invalid inputs

#### 8.1.4 Gas Optimization Tests
- Measure gas costs
- Optimize expensive operations
- Compare against alternatives

### 8.2 Frontend Testing

#### 8.2.1 Component Tests
- Test wallet connection
- Test form validation
- Test claim button states
- Test data display

#### 8.2.2 Integration Tests
- Test contract interactions
- Test transaction flows
- Test error scenarios

#### 8.2.3 E2E Tests
- Test complete user flows
- Test admin workflows
- Test multi-browser support

### 8.3 Utility Testing

#### 8.3.1 Merkle Tree Tests
- Test tree generation
- Test proof generation
- Test proof verification
- Test edge cases (1 leaf, many leaves)

#### 8.3.2 Data Processing Tests
- Test CSV parsing
- Test data validation
- Test report generation

---

## 9. Deployment Requirements

### 9.1 Smart Contract Deployment

#### 9.1.1 Deployment Script
- Hardhat or Foundry deployment script
- Constructor parameter configuration
- Verification on block explorer
- Save deployment addresses

#### 9.1.2 Network Deployment
- Testnet deployment first (Sepolia, Base Sepolia)
- Mainnet deployment after testing
- Unichain deployment
- Document all deployed addresses

#### 9.1.3 Post-Deployment
- Verify contract source code
- Transfer ownership if needed
- Initial configuration
- Test basic functions

### 9.2 Frontend Deployment

#### 9.2.1 Build Process
- Production build optimization
- Environment variable configuration
- Static asset optimization

#### 9.2.2 Hosting Options
- Vercel (recommended for Next.js)
- Netlify
- AWS Amplify
- Self-hosted

#### 9.2.3 Domain & SSL
- Custom domain configuration
- SSL certificate
- DNS configuration

### 9.3 Configuration Management

#### 9.3.1 Environment Variables
```
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=1
NEXT_PUBLIC_ALCHEMY_KEY=...
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=...
```

#### 9.3.2 Network Configurations
- RPC URLs per network
- Block explorer URLs
- Contract addresses per network

---

## 10. Documentation Requirements

### 10.1 Technical Documentation

#### 10.1.1 Smart Contract Documentation
- Function descriptions
- Parameter explanations
- Event documentation
- Usage examples
- Security considerations

#### 10.1.2 Integration Guide
- How to generate Merkle trees
- How to create epochs
- How to generate proofs
- Code examples

#### 10.1.3 API Documentation
- Endpoint descriptions
- Request/response formats
- Authentication (if applicable)
- Rate limits
- Examples

### 10.2 User Documentation

#### 10.2.1 Admin Guide
- How to create an epoch
- How to upload recipient data
- How to execute clawback
- How to view reports
- Troubleshooting

#### 10.2.2 Claimant Guide
- How to connect wallet
- How to check eligibility
- How to claim tokens
- How to view claim history
- FAQ

#### 10.2.3 Video Tutorials
- Admin walkthrough
- Claimant walkthrough
- Common issues resolution

---

## 11. Security Considerations

### 11.1 Smart Contract Security
- Audit by reputable firm (recommended)
- Follow OpenZeppelin best practices
- Implement proper access controls
- Use SafeERC20 for token transfers
- ReentrancyGuard on state-changing functions
- Input validation on all functions
- Emergency pause mechanism (optional)

### 11.2 Frontend Security
- Validate all user inputs
- Sanitize data before display
- Secure API endpoints
- Rate limiting on endpoints
- CSRF protection
- XSS prevention
- Content Security Policy headers

### 11.3 Data Security
- Secure storage of sensitive data
- Encrypt private keys (never expose)
- Secure backup of claim data
- Access control on admin functions

### 11.4 Operational Security
- Secure admin wallet (hardware wallet)
- Multi-sig for critical operations (recommended)
- Regular security updates
- Monitoring and alerting
- Incident response plan

---

## 12. Performance Requirements

### 12.1 Smart Contract Performance
- Gas-efficient operations
- Support for large Merkle trees (10,000+ addresses)
- Batch operations where possible
- Optimal storage patterns

### 12.2 Frontend Performance
- Page load time < 3 seconds
- Time to interactive < 5 seconds
- Smooth animations (60fps)
- Efficient data fetching
- Proper caching strategies

### 12.3 Scalability
- Support 100+ concurrent epochs
- Handle 10,000+ claims per epoch
- Support millions of total claims
- Efficient query performance

---

## 13. Monitoring & Analytics

### 13.1 On-Chain Monitoring
- Watch contract events
- Track gas usage
- Monitor failed transactions
- Alert on unusual activity

### 13.2 Application Monitoring
- User analytics (privacy-respecting)
- Error tracking (Sentry)
- Performance monitoring
- Uptime monitoring

### 13.3 Business Metrics
- Total epochs created
- Total tokens distributed
- Claim rate per epoch
- Average time to claim
- Unclaimed token value

---

## 14. Maintenance & Support

### 14.1 Regular Maintenance
- Dependency updates
- Security patches
- Bug fixes
- Performance optimization

### 14.2 User Support
- Help documentation
- FAQ section
- Support email/chat
- Community forum (optional)

### 14.3 Incident Response
- Bug reporting system
- Critical issue escalation
- Rollback procedures
- Communication plan

---

## 15. Future Enhancements

### 15.1 Potential Features
- Multi-token claims per epoch (claim multiple tokens at once)
- Vesting schedules for claims
- Claim delegation
- Gasless claims (meta-transactions)
- Mobile app
- Email notifications
- Discord/Telegram integration
- DAO governance for configuration

### 15.2 Optimization Opportunities
- Layer 2 deployment for lower fees
- Batch claim functionality
- Merkle tree compression
- Off-chain proof generation API

---

## 16. Success Criteria

### 16.1 Launch Criteria
- ✅ Smart contract deployed and verified
- ✅ Frontend deployed and accessible
- ✅ Admin can create epochs
- ✅ Users can claim tokens
- ✅ Clawback functionality works
- ✅ Documentation complete
- ✅ Testing complete

### 16.2 Performance Metrics
- 95%+ uptime
- < 1% failed transactions
- Average claim time < 2 minutes
- User satisfaction > 4/5 stars

### 16.3 Business Metrics
- 80%+ claim rate within deadline
- Support < 5% of total claimants
- Zero critical security incidents

---

## 17. Glossary

**Merkle Tree**: Binary tree structure for efficient verification of data inclusion  
**Merkle Proof**: Array of hashes proving an element exists in Merkle tree  
**Merkle Root**: Top hash of Merkle tree, stored on-chain  
**Epoch**: Distribution period with specific token, recipients, and deadline  
**Clawback**: Recovery of unclaimed tokens after deadline  
**Wei**: Smallest unit of ETH (10^-18)  
**Gas**: Computational cost for blockchain transactions  
**ABI**: Application Binary Interface for contract interaction  
**Claimant**: User eligible to claim tokens  
**ERC20**: Standard interface for fungible tokens  

---

## 18. Appendices

### Appendix A: Sample CSV Format
```csv
address,amount
0x1234567890123456789012345678901234567890,1000000000000000000
0x2345678901234567890123456789012345678901,2500000000000000000
0x3456789012345678901234567890123456789012,5000000000000000000
```

### Appendix B: Sample Merkle Tree Generation
```typescript
// See TypeScript utilities artifact for complete code
const claims = [
  { address: '0x123...', amount: '1000000000000000000' }
];
const { root, tree } = generateMerkleTree(claims);
```

### Appendix C: Smart Contract Addresses
```
Mainnet: TBD
Sepolia: TBD
Base: TBD
Base Sepolia: TBD
Unichain: TBD
```

---

**End of Document**