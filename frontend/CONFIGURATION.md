# Frontend Configuration Guide

This guide explains how to configure the frontend for different networks and contract deployments.

## Environment Variables

Create a `.env.local` file in the frontend directory with the following variables:

### Required Variables

```bash
# OnchainKit API Key (get from https://portal.cdp.coinbase.com/)
NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_onchainkit_api_key_here

# Contract Address (deploy contract first)
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...

# Network Configuration
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology

# Project Name
NEXT_PUBLIC_PROJECT_NAME=MerkleEpoch Claim Platform
```

## Network Configurations

### Polygon Amoy Testnet (Recommended for testing)
```bash
NEXT_PUBLIC_CHAIN_ID=80002
NEXT_PUBLIC_RPC_URL=https://rpc-amoy.polygon.technology
```

### Polygon Mainnet
```bash
NEXT_PUBLIC_CHAIN_ID=137
NEXT_PUBLIC_RPC_URL=https://polygon-rpc.com
```

### Base Sepolia (Alternative)
```bash
NEXT_PUBLIC_CHAIN_ID=84532
NEXT_PUBLIC_RPC_URL=https://sepolia.base.org
```

### Base Mainnet (Alternative)
```bash
NEXT_PUBLIC_CHAIN_ID=8453
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org
```

## Getting API Keys

### OnchainKit API Key
1. Visit [Coinbase Developer Portal](https://portal.cdp.coinbase.com/)
2. Create a new project
3. Get your API key from the dashboard
4. Add it to your `.env.local` file

### RPC URLs
- **Alchemy**: Get from [Alchemy Dashboard](https://dashboard.alchemy.com/)
- **Infura**: Get from [Infura Dashboard](https://infura.io/dashboard)
- **Public**: Use the public RPC URLs provided above

## Contract Deployment

1. Deploy the contract using the deployment scripts
2. Copy the deployed contract address
3. Update `NEXT_PUBLIC_CONTRACT_ADDRESS` in your `.env.local`
4. Verify the contract on the block explorer

## Testing the Configuration

1. Start the development server: `npm run dev`
2. Open the application in your browser
3. Connect your wallet
4. Check if the contract data loads correctly
5. Test creating an epoch (admin only)
6. Test claiming tokens (if eligible)

## Troubleshooting

### Contract Not Loading
- Check if `NEXT_PUBLIC_CONTRACT_ADDRESS` is correct
- Verify the contract is deployed on the correct network
- Check if the RPC URL is working

### Wallet Connection Issues
- Ensure `NEXT_PUBLIC_ONCHAINKIT_API_KEY` is set
- Check if your wallet supports the configured network
- Try refreshing the page

### API Errors
- Check browser console for error messages
- Verify all environment variables are set
- Ensure the contract is verified on the block explorer

## Production Deployment

For production deployment:

1. Set up environment variables in your hosting platform
2. Use a production RPC URL (Alchemy/Infura recommended)
3. Deploy to the mainnet of your choice
4. Update the contract address
5. Test thoroughly before going live

## Security Notes

- Never commit `.env.local` to version control
- Use environment variables in your hosting platform
- Consider using a multi-sig wallet for contract ownership
- Test thoroughly on testnet before mainnet deployment

