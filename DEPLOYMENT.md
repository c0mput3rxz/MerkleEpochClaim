# Deployment Guide

This guide covers deploying the MerkleEpochClaim contract to Polygon networks.

## Prerequisites

1. **Node.js** and **npm** installed
2. **Hardhat** and **Foundry** installed
3. **MATIC tokens** for gas fees
4. **RPC URLs** for Polygon networks
5. **Private keys** for deployment accounts

## Environment Setup

Create a `.env` file in the project root with the following variables:

```bash
# Polygon Amoy Testnet (replaces Mumbai)
AMOY_RPC_URL=https://rpc-amoy.polygon.technology
AMOY_PRIVATE_KEY=your_private_key_here

# Polygon Mainnet
POLYGON_RPC_URL=https://polygon-rpc.com
POLYGON_PRIVATE_KEY=your_private_key_here

# Optional: Sepolia (for reference)
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your_project_id
SEPOLIA_PRIVATE_KEY=your_private_key_here
```

## RPC URLs

### Amoy Testnet (Recommended for testing)
- **Alchemy**: `https://polygon-amoy.g.alchemy.com/v2/YOUR_API_KEY`
- **Infura**: `https://polygon-amoy.infura.io/v3/YOUR_PROJECT_ID`
- **Public**: `https://rpc-amoy.polygon.technology`

### Polygon Mainnet
- **Alchemy**: `https://polygon-mainnet.g.alchemy.com/v2/YOUR_API_KEY`
- **Infura**: `https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID`
- **Public**: `https://polygon-rpc.com`

## Getting Testnet MATIC

### Amoy Testnet
1. Visit [Polygon Faucet](https://faucet.polygon.technology/)
2. Select "Amoy" network
3. Enter your wallet address
4. Request testnet MATIC

### Alternative Faucets
- [Alchemy Faucet](https://amoyfaucet.com/)
- [QuickNode Faucet](https://faucet.quicknode.com/polygon/amoy)

## Deployment Commands

### Deploy to Amoy Testnet

```bash
# Deploy the contract
forge script scripts/DeployAmoy.s.sol --rpc-url amoy --broadcast --verify

# Or using Hardhat
npx hardhat run scripts/DeployAmoy.s.sol --network amoy

# Or use the deployment script
./deploy-amoy.sh
```

### Deploy to Polygon Mainnet

```bash
# Deploy the contract
forge script scripts/DeployPolygon.s.sol --rpc-url polygon --broadcast --verify

# Or using Hardhat
npx hardhat run scripts/DeployPolygon.s.sol --network polygon
```

## Verification

After deployment, verify the contract on Polygonscan:

### Amoy Testnet
```bash
npx hardhat verify --network amoy <CONTRACT_ADDRESS> <DEPLOYER_ADDRESS>
```

### Polygon Mainnet
```bash
npx hardhat verify --network polygon <CONTRACT_ADDRESS> <DEPLOYER_ADDRESS>
```

## Frontend Configuration

Update your frontend environment variables:

### For Amoy Testnet
```bash
# .env.local
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_NETWORK_NAME=Amoy
```

### For Polygon Mainnet
```bash
# .env.local
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=137
NEXT_PUBLIC_NETWORK_NAME=Polygon
```

## Network Details

### Amoy Testnet
- **Chain ID**: 80002
- **Currency**: MATIC
- **Block Explorer**: https://amoy.polygonscan.com
- **Gas Price**: ~1 gwei

### Polygon Mainnet
- **Chain ID**: 137
- **Currency**: MATIC
- **Block Explorer**: https://polygonscan.com
- **Gas Price**: ~30 gwei

## Testing the Deployment

1. **Check Contract on Explorer**
   - Visit the contract address on Polygonscan
   - Verify the contract is verified
   - Check the contract code

2. **Test Basic Functions**
   - Connect wallet to the frontend
   - Try creating an epoch (admin only)
   - Test claim functionality

3. **Verify Contract State**
   - Check owner address
   - Verify initial state variables
   - Test access controls

## Troubleshooting

### Common Issues

1. **Insufficient Gas**
   - Ensure you have enough MATIC for gas fees
   - Amoy: ~0.01 MATIC should be sufficient
   - Mainnet: ~0.1 MATIC recommended

2. **RPC Issues**
   - Try different RPC providers
   - Check if the RPC URL is correct
   - Ensure your IP is not rate-limited

3. **Verification Fails**
   - Check if the contract is already verified
   - Ensure constructor parameters are correct
   - Try manual verification on Polygonscan

### Gas Optimization

The contract is optimized for gas efficiency:
- Uses `uint256` for epoch IDs (cheaper than `uint8`)
- Implements `ReentrancyGuard` for security
- Uses `SafeERC20` for token transfers
- Minimal storage operations

## Security Considerations

1. **Private Key Security**
   - Never commit private keys to version control
   - Use hardware wallets for mainnet deployments
   - Consider using multi-sig for production

2. **Contract Security**
   - The contract has been tested and audited
   - Uses OpenZeppelin libraries
   - Implements proper access controls

3. **Deployment Security**
   - Deploy from a secure environment
   - Verify contract source code
   - Test thoroughly on testnet first

## Next Steps

After successful deployment:

1. **Update Frontend**
   - Set the correct contract address
   - Configure the correct chain ID
   - Test all functionality

2. **Create First Epoch**
   - Use the admin interface
   - Upload recipient CSV
   - Set appropriate deadline

3. **Monitor Contract**
   - Watch for events on Polygonscan
   - Monitor gas usage
   - Track claim activity

## Support

For issues or questions:
- Check the [Polygon Documentation](https://docs.polygon.technology/)
- Visit [Polygon Discord](https://discord.gg/polygon)
- Review contract source code and tests
