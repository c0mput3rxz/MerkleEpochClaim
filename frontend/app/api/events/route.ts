import { NextRequest, NextResponse } from 'next/server';
import { createPublicClient, http, parseAbi } from 'viem';
import { polygon, polygonAmoy } from 'viem/chains';

// Contract ABI for events
const MERKLE_EPOCH_CLAIM_ABI = parseAbi([
  'event EpochCreated(uint256 indexed epochId, address indexed token, bytes32 merkleRoot, uint256 claimDeadline, uint256 totalAllocated)',
  'event Claimed(uint256 indexed epochId, address indexed user, uint256 amount)',
  'event EpochDeactivated(uint256 indexed epochId)',
  'event TokensClawedBack(uint256 indexed epochId, address indexed token, uint256 amount)',
  'function getEpoch(uint256 epochId) view returns (address token, bytes32 merkleRoot, uint256 claimDeadline, uint256 totalAllocated, uint256 totalClaimed, bool active, uint256 unclaimed)',
  'function hasClaimed(uint256 epochId, address user) view returns (bool)',
  'function getClaimedAmount(uint256 epochId, address user) view returns (uint256)',
  'function currentEpochId() view returns (uint256)'
]);

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`;
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://rpc-amoy.polygon.technology';
const CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '80002');

// Create Viem client
const client = createPublicClient({
  chain: CHAIN_ID === 137 ? polygon : polygonAmoy,
  transport: http(RPC_URL)
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const epochId = searchParams.get('epochId');
    const userAddress = searchParams.get('userAddress');

    switch (action) {
      case 'epochs':
        return await getEpochs();
      case 'epoch':
        if (!epochId) return NextResponse.json({ error: 'Epoch ID required' }, { status: 400 });
        return await getEpoch(parseInt(epochId));
      case 'userClaim':
        if (!epochId || !userAddress) {
          return NextResponse.json({ error: 'Epoch ID and user address required' }, { status: 400 });
        }
        return await getUserClaim(parseInt(epochId), userAddress as `0x${string}`);
      case 'events':
        if (!epochId) return NextResponse.json({ error: 'Epoch ID required' }, { status: 400 });
        return await getEpochEvents(parseInt(epochId));
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Events API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function getEpochs() {
  try {
    // Get current epoch count
    const currentEpochId = await client.readContract({
      address: CONTRACT_ADDRESS,
      abi: MERKLE_EPOCH_CLAIM_ABI,
      functionName: 'currentEpochId'
    });

    const epochs = [];
    
    // Fetch all epochs
    for (let i = 0; i < Number(currentEpochId); i++) {
      try {
        const epochData = await client.readContract({
          address: CONTRACT_ADDRESS,
          abi: MERKLE_EPOCH_CLAIM_ABI,
          functionName: 'getEpoch',
          args: [BigInt(i)]
        });

        epochs.push({
          epochId: i,
          token: epochData[0],
          merkleRoot: epochData[1],
          claimDeadline: Number(epochData[2]),
          totalAllocated: epochData[3].toString(),
          totalClaimed: epochData[4].toString(),
          active: epochData[5],
          unclaimed: epochData[6].toString()
        });
      } catch (error) {
        console.warn(`Failed to fetch epoch ${i}:`, error);
      }
    }

    return NextResponse.json({ success: true, epochs });
  } catch (error) {
    console.error('Error fetching epochs:', error);
    return NextResponse.json({ error: 'Failed to fetch epochs' }, { status: 500 });
  }
}

async function getEpoch(epochId: number) {
  try {
    const epochData = await client.readContract({
      address: CONTRACT_ADDRESS,
      abi: MERKLE_EPOCH_CLAIM_ABI,
      functionName: 'getEpoch',
      args: [BigInt(epochId)]
    });

    return NextResponse.json({
      success: true,
      epoch: {
        epochId,
        token: epochData[0],
        merkleRoot: epochData[1],
        claimDeadline: Number(epochData[2]),
        totalAllocated: epochData[3].toString(),
        totalClaimed: epochData[4].toString(),
        active: epochData[5],
        unclaimed: epochData[6].toString()
      }
    });
  } catch (error) {
    console.error('Error fetching epoch:', error);
    return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
  }
}

async function getUserClaim(epochId: number, userAddress: `0x${string}`) {
  try {
    const [hasClaimed, claimedAmount] = await Promise.all([
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: 'hasClaimed',
        args: [BigInt(epochId), userAddress]
      }),
      client.readContract({
        address: CONTRACT_ADDRESS,
        abi: MERKLE_EPOCH_CLAIM_ABI,
        functionName: 'getClaimedAmount',
        args: [BigInt(epochId), userAddress]
      })
    ]);

    return NextResponse.json({
      success: true,
      hasClaimed,
      claimedAmount: claimedAmount.toString()
    });
  } catch (error) {
    console.error('Error fetching user claim:', error);
    return NextResponse.json({ error: 'Failed to fetch user claim' }, { status: 500 });
  }
}

async function getEpochEvents(epochId: number) {
  try {
    // Get events for the specific epoch
    const fromBlock = await client.getBlockNumber();
    const toBlock = fromBlock + 1000n; // Look back 1000 blocks

    const [epochCreatedEvents, claimedEvents, deactivatedEvents, clawbackEvents] = await Promise.all([
      client.getLogs({
        address: CONTRACT_ADDRESS,
        event: parseAbi(['event EpochCreated(uint256 indexed epochId, address indexed token, bytes32 merkleRoot, uint256 claimDeadline, uint256 totalAllocated)'])[0],
        args: { epochId: BigInt(epochId) },
        fromBlock: fromBlock - 1000n,
        toBlock: fromBlock
      }),
      client.getLogs({
        address: CONTRACT_ADDRESS,
        event: parseAbi(['event Claimed(uint256 indexed epochId, address indexed user, uint256 amount)'])[0],
        args: { epochId: BigInt(epochId) },
        fromBlock: fromBlock - 1000n,
        toBlock: fromBlock
      }),
      client.getLogs({
        address: CONTRACT_ADDRESS,
        event: parseAbi(['event EpochDeactivated(uint256 indexed epochId)'])[0],
        args: { epochId: BigInt(epochId) },
        fromBlock: fromBlock - 1000n,
        toBlock: fromBlock
      }),
      client.getLogs({
        address: CONTRACT_ADDRESS,
        event: parseAbi(['event TokensClawedBack(uint256 indexed epochId, address indexed token, uint256 amount)'])[0],
        args: { epochId: BigInt(epochId) },
        fromBlock: fromBlock - 1000n,
        toBlock: fromBlock
      })
    ]);

    return NextResponse.json({
      success: true,
      events: {
        created: epochCreatedEvents,
        claims: claimedEvents,
        deactivated: deactivatedEvents,
        clawbacks: clawbackEvents
      }
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
  }
}

