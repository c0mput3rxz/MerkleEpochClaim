# Multi-Epoch Merkle Claim Platform
## Implementation Checklist & Timeline

**Target Completion:** Tuesday (Demo Ready)  
**Start Date:** Friday  
**Total Time:** 3.5 days (working weekend)  
**Project Value:** $8,000 USD

---

## Phase 1: Smart Contracts & Testing (Day 1 - Friday, 8 hours)

### ✅ Ticket #1: Core Smart Contract (3 hours)
**Priority:** CRITICAL  
**Assignee:** Smart Contract Developer

**Tasks:**
- [ ] Set up Hardhat 3 project with TypeScript (30 min)
  - Install dependencies (hardhat, viem, @openzeppelin/contracts)
  - Configure hardhat.config.ts with networks
  - Set up .env with private keys
- [ ] Implement MerkleEpochClaim.sol (1.5 hours)
  - Create Epoch struct with all required fields
  - Implement createEpoch function with validations
  - Implement claim function with Merkle proof verification
  - Implement clawback function with deadline checks
  - Implement deactivateEpoch function
  - Implement emergencyTokenRecovery function
  - Add all view functions (getEpoch, hasClaimed, etc.)
- [ ] Add OpenZeppelin imports (15 min)
  - SafeERC20, Ownable, ReentrancyGuard, MerkleProof
- [ ] Write inline documentation (30 min)
  - NatSpec comments for all functions
  - Document all events
- [ ] Deploy to local network for testing (15 min)

**Deliverables:**
- contracts/MerkleEpochClaim.sol (150 lines)
- contracts/mocks/MockERC20.sol (30 lines)
- Compiles without errors
- Ready for testing

---

### ✅ Ticket #2: Comprehensive Testing Suite (4 hours)
**Priority:** CRITICAL  
**Assignee:** Smart Contract Developer

**Tasks:**
- [ ] Create test file structure (15 min)
  - test/MerkleEpochClaim.t.sol
  - test/EmergencyTokenRecovery.t.sol
- [ ] Write epoch creation tests (45 min)
  - 10 tests covering all validation cases
  - Multi-token scenarios
  - Edge cases (max allocation, min deadline, etc.)
- [ ] Write claim tests (1 hour)
  - Valid/invalid proof tests
  - Double claim prevention
  - Deadline enforcement
  - Inactive epoch rejection
- [ ] Write clawback tests (45 min)
  - Before/after deadline tests
  - Multiple epoch scenarios
  - Active/inactive validation
  - Token transfer verification
- [ ] Write emergency recovery tests (1 hour)
  - Excess token recovery
  - Multi-epoch accounting
  - Protection against stealing allocated tokens
  - Edge cases
- [ ] Gas optimization tests (15 min)
  - Measure gas usage per function
  - Ensure under target thresholds

**Deliverables:**
- 75+ passing unit tests
- 100% function coverage
- Gas usage report

---

### ✅ Ticket #3: Deployment Scripts (1 hour)
**Priority:** HIGH  
**Assignee:** Smart Contract Developer

**Tasks:**
- [ ] Create deployment script (30 min)
  - script/Deploy.s.sol
  - Network detection
  - Owner address configuration
  - Post-deployment verification
- [ ] Create epoch creation script (20 min)
  - script/CreateEpoch.s.sol
  - CSV parsing for claims
  - Merkle tree generation
  - Token approval handling
- [ ] Create clawback script (10 min)
  - script/Clawback.s.sol
  - Epoch ID input
  - Safety checks

**Deliverables:**
- 3 deployment scripts
- Tested on local network
- Ready for testnet deployment

---

## Phase 2: Backend Utilities (Day 2 - Saturday, 6 hours)

### ✅ Ticket #4: Merkle Tree Generation Utilities (2 hours)
**Priority:** CRITICAL  
**Assignee:** Backend Developer

**Tasks:**
- [ ] Install merkletreejs dependency (5 min)
- [ ] Create merkle utility functions (45 min)
  - generateMerkleTree(claims)
  - getMerkleProof(tree, address, amount)
  - verifyProof(proof, root, address, amount)
- [ ] Create CSV parser (30 min)
  - Parse CSV with address, amount columns
  - Validate addresses (checksum)
  - Validate amounts (positive numbers)
  - Handle different decimal formats
- [ ] Create claim data manager (30 min)
  - Save epoch data to JSON
  - Load epoch data from JSON
  - Export proofs for users
- [ ] Write tests for utilities (15 min)
  - Test tree generation
  - Test proof generation
  - Test CSV parsing

**Deliverables:**
- utils/merkle.ts (150 lines)
- utils/csv.ts (80 lines)
- Sample CSV template
- Unit tests passing

---

### ✅ Ticket #5: Unclaimed Token Tracking (2 hours)
**Priority:** HIGH  
**Assignee:** Backend Developer

**Tasks:**
- [ ] Create tracking utilities (1 hour)
  - getUnclaimedReport(contract, epochId, claims)
  - getMultiEpochReports(contract, epochIds, claimsMap)
  - Fetch token metadata (symbol, decimals)
- [ ] Create report formatters (45 min)
  - formatUnclaimedReport(report) for console
  - exportUnclaimedToCSV(report)
  - formatMultiEpochReport(reports)
- [ ] Add caching layer (15 min)
  - Cache token metadata
  - Cache contract reads

**Deliverables:**
- utils/tracking.ts (200 lines)
- CSV export functionality
- Example reports

---

### ✅ Ticket #6: Admin CLI Tools (2 hours)
**Priority:** MEDIUM  
**Assignee:** Backend Developer

**Tasks:**
- [ ] Create CLI interface (1 hour)
  - Create epoch command
  - List epochs command
  - View unclaimed command
  - Execute clawback command
- [ ] Add interactive prompts (30 min)
  - Token address input
  - CSV file selection
  - Deadline date picker
  - Confirmation prompts
- [ ] Add progress indicators (30 min)
  - Transaction pending states
  - Block confirmation waiting
  - Success/error messages

**Deliverables:**
- cli/admin.ts (300 lines)
- Help documentation
- Example usage guide

---

## Phase 3: Frontend Application (Day 2-3 - Saturday Evening to Sunday, 12 hours)

### ✅ Ticket #7: Project Setup & Wallet Integration (2 hours)
**Priority:** CRITICAL  
**Assignee:** Frontend Developer

**Tasks:**
- [ ] Initialize Next.js 14 project (15 min)
  - Create app with TypeScript
  - Install dependencies (Chakra UI, Wagmi, Viem)
- [ ] Configure wagmi (30 min)
  - Set up chains (mainnet, sepolia, base, baseSepolia, unichain)
  - Add Unicorn Wallet connector
  - Add injected connector (MetaMask)
  - Configure transports
- [ ] Create providers wrapper (30 min)
  - WagmiProvider setup
  - ChakraProvider setup
  - QueryClientProvider setup
- [ ] Build WalletConnect component (45 min)
  - Connect button with wallet options
  - Connected state display (address, balance, network)
  - Disconnect functionality
  - Network switcher dropdown

**Deliverables:**
- Working Next.js app
- Wallet connection functional
- Multi-network support

---

### ✅ Ticket #8: Admin Dashboard - Epoch Creation (3 hours)
**Priority:** CRITICAL  
**Assignee:** Frontend Developer

**Tasks:**
- [ ] Create admin layout (30 min)
  - Navigation sidebar
  - Header with wallet status
  - Responsive design
- [ ] Build epoch creation form (1.5 hours)
  - Token address input with validation
  - CSV file upload with drag-drop
  - CSV preview table
  - Deadline date/time picker
  - Total allocation display
  - Merkle root generation (client-side)
- [ ] Implement form submission flow (45 min)
  - Token approval transaction
  - Create epoch transaction
  - Transaction status tracking
  - Success/error handling
  - Toast notifications
- [ ] Add form validation (15 min)
  - Required field validation
  - Address format validation
  - CSV format validation
  - Deadline future date check

**Deliverables:**
- Admin dashboard page
- Epoch creation form
- Transaction handling
- CSV upload working

---

### ✅ Ticket #9: Admin Dashboard - Epoch Management (2 hours)
**Priority:** HIGH  
**Assignee:** Frontend Developer

**Tasks:**
- [ ] Create epochs list view (1 hour)
  - Fetch all epochs from contract
  - Display in sortable table
  - Status badges (active, expired, completed)
  - Filter by status
  - Search by token
- [ ] Build epoch detail page (45 min)
  - Full epoch information
  - Claim statistics (allocated, claimed, unclaimed)
  - Progress bar visualization
  - Unclaimed addresses list
  - Download unclaimed CSV button
- [ ] Add clawback functionality (15 min)
  - Clawback button (enabled after deadline)
  - Confirmation modal
  - Transaction execution
  - Success feedback

**Deliverables:**
- Epochs list page
- Epoch detail page
- Clawback functionality
- CSV export

---

### ✅ Ticket #10: Claimant Interface (3 hours)
**Priority:** CRITICAL  
**Assignee:** Frontend Developer

**Tasks:**
- [ ] Create claimant landing page (30 min)
  - Hero section with CTA
  - "Connect Wallet" button
  - How it works section
- [ ] Build eligibility checker (1 hour)
  - Auto-detect connected wallet
  - Fetch all epochs from contract
  - Check eligibility for each epoch
  - Display claimable amounts
  - Show claim status (unclaimed, claimed, expired)
- [ ] Implement claim functionality (1 hour)
  - Generate Merkle proof client-side
  - One-click claim button per epoch
  - Transaction status tracking
  - Success animation
  - Error handling
- [ ] Create claim history view (30 min)
  - List all claimed epochs
  - Show amounts and timestamps
  - Transaction hash links to explorer
  - Total claimed summary

**Deliverables:**
- Claimant interface
- Claim functionality working
- History view
- Mobile responsive

---

### ✅ Ticket #11: Public Dashboard & Polish (2 hours)
**Priority:** MEDIUM  
**Assignee:** Frontend Developer

**Tasks:**
- [ ] Create public stats page (1 hour)
  - Total epochs created counter
  - Total tokens distributed by type
  - Total unique claimants
  - Claim rate percentages
  - Active epochs list
  - Recent claims activity feed
- [ ] Add UI polish (45 min)
  - Loading skeletons
  - Empty states
  - Error boundaries
  - Toast notifications styling
  - Dark mode toggle
  - Animations and transitions
- [ ] Mobile optimization (15 min)
  - Test on mobile viewport
  - Adjust spacing and sizing
  - Touch-friendly buttons

**Deliverables:**
- Public dashboard
- Polished UI/UX
- Mobile optimized
- Dark mode support

---

## Phase 4: Integration & Testing (Day 3 - Sunday Evening, 4 hours)

### ✅ Ticket #12: Testnet Deployment (1 hour)
**Priority:** CRITICAL  
**Assignee:** DevOps/Full Stack

**Tasks:**
- [ ] Deploy to Sepolia testnet (20 min)
  - Run deployment script
  - Verify contract on Etherscan
  - Save contract address
- [ ] Deploy to Base Sepolia (20 min)
  - Run deployment script
  - Verify contract on Basescan
  - Save contract address
- [ ] Update frontend config (10 min)
  - Add contract addresses
  - Update network configurations
- [ ] Create test tokens (10 min)
  - Deploy MockERC20 on both testnets
  - Mint test tokens to demo wallet

**Deliverables:**
- Contracts live on 2 testnets
- Verified on explorers
- Test tokens available

---

### ✅ Ticket #13: End-to-End Testing (2 hours)
**Priority:** CRITICAL  
**Assignee:** QA/Full Stack

**Tasks:**
- [ ] Test admin flow (45 min)
  - Create epoch with CSV upload
  - Verify epoch appears in list
  - Check contract state matches UI
  - Test clawback (wait for deadline or manipulate time)
- [ ] Test claimant flow (45 min)
  - Connect wallet
  - Check eligibility detection
  - Execute claim
  - Verify tokens received
  - Check history updates
- [ ] Test edge cases (30 min)
  - Invalid Merkle proofs
  - Double claim attempts
  - Network switching
  - Wallet disconnection
  - Mobile browser testing

**Deliverables:**
- All flows tested and working
- Bug list (if any)
- Demo script ready

---

### ✅ Ticket #14: Documentation & Demo Prep (1 hour)
**Priority:** HIGH  
**Assignee:** Tech Lead

**Tasks:**
- [ ] Create README.md (20 min)
  - Project overview
  - Setup instructions
  - Demo walkthrough
  - Architecture diagram
- [ ] Record demo video (20 min)
  - Admin creating epoch
  - User claiming tokens
  - Viewing statistics
- [ ] Prepare demo data (10 min)
  - Sample CSV with 10 addresses
  - Test wallets with claims
  - Pre-populated epochs
- [ ] Write deployment guide (10 min)
  - Network requirements
  - Environment variables
  - Deployment steps

**Deliverables:**
- Complete README
- Demo video
- Demo-ready deployment
- Quick start guide

---

## Phase 5: Final Polish & Presentation (Day 4 - Monday, 4 hours)

### ✅ Ticket #15: Bug Fixes & Refinements (2 hours)
**Priority:** HIGH  
**Assignee:** Full Stack Team

**Tasks:**
- [ ] Fix any critical bugs from testing (1 hour)
- [ ] UI/UX improvements based on feedback (30 min)
- [ ] Performance optimization (30 min)
  - Code splitting
  - Image optimization
  - Caching strategies

**Deliverables:**
- Zero critical bugs
- Smooth user experience
- Fast load times

---

### ✅ Ticket #16: Demo Environment Setup (1 hour)
**Priority:** CRITICAL  
**Assignee:** DevOps

**Tasks:**
- [ ] Deploy frontend to Vercel (20 min)
- [ ] Configure custom domain (if available) (10 min)
- [ ] Set up demo wallet with test tokens (15 min)
- [ ] Create sample epochs (15 min)
  - Epoch 1: USDC distribution (active)
  - Epoch 2: DAI distribution (near deadline)
  - Epoch 3: TEST token (expired, ready for clawback)

**Deliverables:**
- Live demo URL
- Functioning demo environment
- Sample data loaded

---

### ✅ Ticket #17: Presentation Materials (1 hour)
**Priority:** MEDIUM  
**Assignee:** Tech Lead

**Tasks:**
- [ ] Create demo script (20 min)
  - Step-by-step walkthrough
  - Key features to highlight
  - Talking points
- [ ] Prepare slides (30 min)
  - Architecture overview
  - Key features
  - Security measures
  - Code quality metrics
- [ ] Practice demo (10 min)

**Deliverables:**
- Demo script
- Presentation slides
- Confident delivery

---

## Tuesday: Demo Day

### ✅ Ticket #18: Demo Presentation
**Priority:** CRITICAL  
**Assignee:** Tech Lead

**Demo Flow (30 minutes):**

**Part 1: Admin Experience (10 min)**
1. Show admin dashboard
2. Create new epoch
   - Upload CSV with recipients
   - Set deadline
   - Approve tokens
   - Create epoch
3. View epochs list
4. Show epoch details and statistics

**Part 2: Claimant Experience (10 min)**
1. Connect wallet as claimant
2. Show eligibility detection
3. Claim tokens
4. View transaction on block explorer
5. Show claim history

**Part 3: Advanced Features (10 min)**
1. Show multi-token support
2. Demonstrate clawback functionality
3. Show emergency token recovery
4. Display public statistics dashboard
5. Highlight security features

**Q&A Preparation:**
- Smart contract security measures
- Gas optimization strategies
- Scalability considerations
- Mobile responsiveness
- Browser compatibility

---

## Hour Breakdown by Phase

### Smart Contracts & Testing: 8 hours
- Ticket #1: Smart Contract Implementation - 3 hours
- Ticket #2: Testing Suite - 4 hours
- Ticket #3: Deployment Scripts - 1 hour

### Backend Utilities: 6 hours
- Ticket #4: Merkle Tree Generation - 2 hours
- Ticket #5: Unclaimed Tracking - 2 hours
- Ticket #6: Admin CLI Tools - 2 hours

### Frontend Application: 12 hours
- Ticket #7: Wallet Integration - 2 hours
- Ticket #8: Admin - Epoch Creation - 3 hours
- Ticket #9: Admin - Epoch Management - 2 hours
- Ticket #10: Claimant Interface - 3 hours
- Ticket #11: Public Dashboard & Polish - 2 hours

### Integration & Testing: 4 hours
- Ticket #12: Testnet Deployment - 1 hour
- Ticket #13: End-to-End Testing - 2 hours
- Ticket #14: Documentation & Demo Prep - 1 hour

### Final Polish: 4 hours
- Ticket #15: Bug Fixes & Refinements - 2 hours
- Ticket #16: Demo Environment Setup - 1 hour
- Ticket #17: Presentation Materials - 1 hour

**Total Development Time: 34 hours**

---

## Timeline Summary

**Friday (Day 1):** 8 hours
- Complete smart contracts
- Write comprehensive tests
- Create deployment scripts

**Saturday (Day 2):** 12 hours
- Build backend utilities (6 hours)
- Start frontend (6 hours - wallet + admin creation)

**Sunday (Day 3):** 10 hours
- Complete frontend (6 hours - admin management + claimant UI)
- Integration & testing (4 hours)

**Monday (Day 4):** 4 hours
- Final polish
- Demo environment
- Presentation prep

**Tuesday (Demo Day):** 0.5 hours
- Present demo
- Q&A

---

## Risk Mitigation

### High Risk Items
1. **Merkle tree generation in browser**
   - Mitigation: Use proven merkletreejs library
   - Backup: Server-side generation if needed

2. **CSV parsing edge cases**
   - Mitigation: Comprehensive validation
   - Test with various CSV formats

3. **Network congestion during demo**
   - Mitigation: Use testnets with reliable RPC
   - Backup: Pre-record demo video

### Timeline Risks
- **Scope creep:** Stick to defined tickets only
- **Bug fixes:** Budget included in Phase 5
- **Learning curve:** Use familiar technologies

---

## Success Criteria

### Must Have (Demo Ready)
✅ Smart contract deployed and verified on testnet  
✅ Admin can create epoch via UI  
✅ Users can claim tokens via UI  
✅ Clawback functionality works  
✅ Mobile responsive  
✅ No critical bugs  

### Nice to Have
✅ Multiple network support  
✅ Dark mode  
✅ Public statistics dashboard  
✅ Emergency token recovery UI  

### Post-Demo Improvements
- Formal security audit
- Mainnet deployment
- Advanced analytics
- Email notifications

---

## Team Allocation

**Recommended Team:**
- 1 Smart Contract Developer (8 hours)
- 1 Backend Developer (6 hours)
- 1 Frontend Developer (12 hours)
- 1 Full Stack/DevOps (8 hours)

**Solo Developer Timeline:**
- Extend to 5-6 days
- Focus on critical path items first
- Simplify UI for initial demo

---

## Post-Demo Next Steps

1. **Gather feedback** from demo
2. **Prioritize improvements** based on feedback
3. **Schedule security audit** (recommended)
4. **Plan mainnet deployment**
5. **Create marketing materials**
6. **Onboard first users**

---

## Contract Deliverables Checklist

- [ ] Smart contracts (MerkleEpochClaim.sol, MockERC20.sol)
- [ ] 75+ unit tests with full coverage
- [ ] Deployment scripts for multiple networks
- [ ] Merkle tree generation utilities
- [ ] CSV parsing and validation
- [ ] Unclaimed token tracking
- [ ] Admin CLI tools
- [ ] Next.js frontend application
- [ ] Admin dashboard (epoch creation, management)
- [ ] Claimant interface (eligibility, claiming)
- [ ] Public statistics dashboard
- [ ] Wallet integration (Unicorn Wallet)
- [ ] Mobile responsive design
- [ ] Dark mode support
- [ ] Testnet deployment
- [ ] Contract verification on explorers
- [ ] README and documentation
- [ ] Demo video
- [ ] Presentation materials

**Total Value:** $8,000  
**Total Hours:** 34 hours development + 20 hours support (included)
**Effective Development Rate:** $148/hour (premium for rapid delivery)  
**Additional Support Rate:** $200/hour (beyond included 20 hours)

---

## Support Package (Included)

### 20 Hours of Technical Support
**Duration:** 3 months from delivery  
**Response Time:** Within 24 hours (business days)  
**Emergency Response:** Within 4 hours

**Support Includes:**
- ✅ Bug fixes (not caused by modifications)
- ✅ Configuration assistance
- ✅ Deployment troubleshooting
- ✅ Network expansion (adding new chains)
- ✅ Documentation clarifications
- ✅ Code walkthroughs and training
- ✅ Performance optimization guidance
- ✅ Security best practice consultation

**Support Does NOT Include:**
- ❌ New feature development
- ❌ Major refactoring
- ❌ Third-party integrations
- ❌ Issues from client code modifications

**Additional Support Beyond 20 Hours:**
- Rate: $200/hour
- Billed in 30-minute increments
- Invoiced monthly
- Same response times

**Support Request Process:**
1. Submit ticket via email/GitHub
2. Include: description, screenshots, error logs
3. Priority classification (Critical/High/Medium/Low)
4. Track hours in shared spreadsheet

---

*This aggressive timeline is achievable with focused execution and minimal distractions. All non-critical features can be deferred to post-demo phase.*

---

## Pricing Breakdown

### Development (34 hours)
- Smart Contracts & Testing: 8 hours
- Backend Utilities: 6 hours  
- Frontend Application: 12 hours
- Integration & Testing: 4 hours
- Final Polish & Demo: 4 hours

**Development Subtotal:** $5,032 (34 hours × $148/hr)

### Support Package (20 hours included)
**Support Value:** $2,968 (20 hours × $148/hr)

**Total Package Value:** $8,000

### Additional Services
- **Extra Support Hours:** $200/hour
- **Mainnet Deployment:** $500 (included in support if within 20 hours)
- **Security Audit Coordination:** $500 (included in support if within 20 hours)
- **Custom Feature Development:** $200/hour

---

## Support Tracking

**Included Hours:** 20  
**Support Start Date:** Upon demo completion (Tuesday)  
**Support End Date:** 3 months from start

**Hour Usage Example:**
- Week 1: Deployment questions (2 hours)
- Week 2: CSV formatting help (1 hour)  
- Week 3: Add new network (3 hours)
- Month 2: Performance optimization (4 hours)
- Month 3: Training session (2 hours)
- **Remaining:** 8 hours

Once 20 hours exhausted, additional support billed at $200/hour.