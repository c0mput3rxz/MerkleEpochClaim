#!/bin/bash

# Deploy MerkleEpochClaim to Polygon Amoy Testnet
# Make sure to set AMOY_PRIVATE_KEY and AMOY_RPC_URL in your .env file

echo "🚀 Deploying MerkleEpochClaim to Polygon Amoy Testnet..."
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with AMOY_PRIVATE_KEY and AMOY_RPC_URL"
    exit 1
fi

# Load environment variables
source .env

# Check if required environment variables are set
if [ -z "$AMOY_PRIVATE_KEY" ]; then
    echo "❌ Error: AMOY_PRIVATE_KEY not set in .env file"
    exit 1
fi

if [ -z "$AMOY_RPC_URL" ]; then
    echo "❌ Error: AMOY_RPC_URL not set in .env file"
    exit 1
fi

echo "📋 Configuration:"
echo "   Network: Polygon Amoy Testnet"
echo "   Chain ID: 80002"
echo "   RPC URL: $AMOY_RPC_URL"
echo ""

# Deploy using Foundry
echo "🔨 Deploying contract..."
forge script scripts/DeployAmoy.s.sol --rpc-url amoy --broadcast --verify

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Deployment successful!"
    echo ""
    echo "📝 Next steps:"
    echo "   1. Copy the contract address from above"
    echo "   2. Update your frontend .env.local with:"
    echo "      NEXT_PUBLIC_CONTRACT_ADDRESS=<contract_address>"
    echo "      NEXT_PUBLIC_CHAIN_ID=80002"
    echo "   3. Test the contract on Amoy Polygonscan"
    echo ""
    echo "🔗 Amoy Polygonscan: https://amoy.polygonscan.com"
else
    echo ""
    echo "❌ Deployment failed!"
    echo "Please check your configuration and try again."
    exit 1
fi
