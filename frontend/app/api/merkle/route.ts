import { NextRequest, NextResponse } from 'next/server';
import { generateMerkleTree, getMerkleProof, verifyMerkleProof } from '../../lib/merkle';
import { parseCSV } from '../../lib/csv';

// In-memory storage for demo (in production, use a database)
const merkleTrees = new Map<string, any>();
const userClaims = new Map<string, any>();

export async function POST(request: NextRequest) {
  try {
    const { action, epochId, userAddress, csvData } = await request.json();

    switch (action) {
      case 'generate':
        return handleGenerateMerkleTree(epochId, csvData);
      case 'getProof':
        return handleGetProof(epochId, userAddress);
      case 'verify':
        return handleVerifyProof(epochId, userAddress, csvData);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleGenerateMerkleTree(epochId: string, csvData: string) {
  try {
    // Parse CSV data
    const parseResult = parseCSV(csvData);
    
    if (!parseResult.success) {
      return NextResponse.json({ 
        error: 'Invalid CSV data', 
        details: parseResult.errors 
      }, { status: 400 });
    }

    // Generate Merkle tree
    const merkleTreeData = generateMerkleTree(parseResult.data);
    
    // Store the tree data
    merkleTrees.set(epochId, {
      tree: merkleTreeData,
      claims: parseResult.data,
      createdAt: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      data: {
        merkleRoot: merkleTreeData.merkleRoot,
        totalAmount: parseResult.data.reduce((sum, claim) => sum + BigInt(claim.amount), 0n).toString(),
        claims: parseResult.data.map(claim => ({
          address: claim.address,
          amount: claim.amount,
          proof: getMerkleProof(merkleTreeData, claim.address, claim.amount)
        }))
      }
    });
  } catch (error) {
    console.error('Error generating Merkle tree:', error);
    return NextResponse.json({ error: 'Failed to generate Merkle tree' }, { status: 500 });
  }
}

async function handleGetProof(epochId: string, userAddress: string) {
  try {
    const treeData = merkleTrees.get(epochId);
    
    if (!treeData) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    // Find user's claim
    const userClaim = treeData.claims.find((claim: any) => 
      claim.address.toLowerCase() === userAddress.toLowerCase()
    );

    if (!userClaim) {
      return NextResponse.json({ 
        error: 'No claim found for this address',
        eligible: false 
      }, { status: 404 });
    }

    // Generate Merkle proof
    const proof = getMerkleProof(treeData.tree, userAddress, userClaim.amount);

    return NextResponse.json({
      success: true,
      eligible: true,
      amount: userClaim.amount,
      proof: proof,
      merkleRoot: treeData.tree.merkleRoot
    });
  } catch (error) {
    console.error('Error getting proof:', error);
    return NextResponse.json({ error: 'Failed to get proof' }, { status: 500 });
  }
}

async function handleVerifyProof(epochId: string, userAddress: string, data: any) {
  try {
    const { amount, proof, merkleRoot } = data;
    
    const isValid = verifyMerkleProof(merkleRoot, userAddress, amount, proof);
    
    return NextResponse.json({
      success: true,
      valid: isValid
    });
  } catch (error) {
    console.error('Error verifying proof:', error);
    return NextResponse.json({ error: 'Failed to verify proof' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const epochId = searchParams.get('epochId');
  const userAddress = searchParams.get('userAddress');

  if (!epochId) {
    return NextResponse.json({ error: 'Epoch ID required' }, { status: 400 });
  }

  if (userAddress) {
    // Get user's claim info
    return handleGetProof(epochId, userAddress);
  } else {
    // Get epoch info
    const treeData = merkleTrees.get(epochId);
    
    if (!treeData) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      merkleRoot: treeData.tree.merkleRoot,
      totalClaims: treeData.claims.length,
      createdAt: treeData.createdAt
    });
  }
}

