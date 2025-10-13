import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { generateMerkleTree, getMerkleProof, verifyMerkleProof } from '../../../lib/merkle';
import { parseCSV } from '../../../lib/csv';
import { keccak256 } from 'viem';
import { apiSecurity } from '../../../lib/apiSecurity';

export async function POST(request: NextRequest) {
  try {
    // Security check
    const securityCheck = await apiSecurity.checkSecurity(request);
    if (!securityCheck.allowed) {
      return NextResponse.json({ 
        error: 'Security check failed', 
        details: securityCheck.errors 
      }, { status: 403 });
    }

    const { action, epochId, userAddress, csvData } = await request.json();

    switch (action) {
      case 'generate':
        return handleGenerateMerkleTree(epochId, csvData);
      case 'getProof':
        return handleGetProof(epochId, userAddress);
      case 'verify':
        return handleVerifyProof(epochId, userAddress, csvData);
      case 'storeEpoch':
        return handleStoreEpoch(csvData);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Proofs API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    // Security check
    const securityCheck = await apiSecurity.checkSecurity(request);
    if (!securityCheck.allowed) {
      return NextResponse.json({ 
        error: 'Security check failed', 
        details: securityCheck.errors 
      }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const epochId = searchParams.get('epochId');
    const userAddress = searchParams.get('userAddress');
    const action = searchParams.get('action');

    if (action === 'getProof' && epochId && userAddress) {
      return handleGetProof(parseInt(epochId), userAddress);
    }

    if (action === 'epochInfo' && epochId) {
      return handleGetEpochInfo(parseInt(epochId));
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  } catch (error) {
    console.error('Proofs API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleGenerateMerkleTree(epochId: number, csvData: string) {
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
    
    // Store in database
    const epoch = await prisma.epoch.upsert({
      where: { epochId },
      update: {
        merkleRoot: merkleTreeData.merkleRoot,
        totalAllocated: parseResult.data.reduce((sum, claim) => 
          (BigInt(sum) + BigInt(claim.amount)).toString(), '0'
        ),
        updatedAt: new Date()
      },
      create: {
        epochId,
        tokenAddress: '0x0000000000000000000000000000000000000000', // Will be updated later
        merkleRoot: merkleTreeData.merkleRoot,
        claimDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        totalAllocated: parseResult.data.reduce((sum, claim) => 
          (BigInt(sum) + BigInt(claim.amount)).toString(), '0'
        ),
        isActive: true
      }
    });

    // Store all Merkle leaves with proofs
    const merkleLeaves = [];
    for (const claim of parseResult.data) {
      const leafHash = keccak256(claim.address + claim.amount);
      const proof = getMerkleProof(merkleTreeData, claim.address, claim.amount);
      
      merkleLeaves.push({
        epochId: epoch.id,
        address: claim.address.toLowerCase(),
        amount: claim.amount,
        leafHash: leafHash,
        proof: proof,
        isClaimed: false
      });
    }

    // Batch insert all leaves
    await prisma.merkleLeaf.createMany({
      data: merkleLeaves,
      skipDuplicates: true
    });

    return NextResponse.json({
      success: true,
      merkleRoot: merkleTreeData.merkleRoot,
      totalClaims: parseResult.data.length,
      totalAmount: epoch.totalAllocated,
      epochId: epoch.epochId
    });
  } catch (error) {
    console.error('Error generating Merkle tree:', error);
    return NextResponse.json({ error: 'Failed to generate Merkle tree' }, { status: 500 });
  }
}

async function handleGetProof(epochId: number, userAddress: string) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ 
        error: 'Epoch not found',
        eligible: false 
      }, { status: 404 });
    }

    // Find user's Merkle leaf
    const merkleLeaf = await prisma.merkleLeaf.findFirst({
      where: {
        epochId: epoch.id,
        address: userAddress.toLowerCase()
      }
    });

    if (!merkleLeaf) {
      return NextResponse.json({ 
        error: 'No claim found for this address',
        eligible: false 
      }, { status: 404 });
    }

    // Check if already claimed
    if (merkleLeaf.isClaimed) {
      return NextResponse.json({
        success: true,
        eligible: true,
        amount: merkleLeaf.amount,
        proof: merkleLeaf.proof,
        merkleRoot: epoch.merkleRoot,
        alreadyClaimed: true
      });
    }

    // Validate proof integrity before returning
    const proofValidation = apiSecurity.validateMerkleProof(
      merkleLeaf.proof,
      epoch.merkleRoot,
      userAddress,
      merkleLeaf.amount
    );

    if (!proofValidation.valid) {
      console.error('Invalid proof detected:', proofValidation.errors);
      return NextResponse.json({ 
        error: 'Invalid proof detected - possible security issue',
        details: proofValidation.errors,
        eligible: false 
      }, { status: 400 });
    }

    // Verify the proof is complete and valid
    const isValidProof = verifyMerkleProof(
      epoch.merkleRoot,
      userAddress,
      merkleLeaf.amount,
      merkleLeaf.proof
    );

    if (!isValidProof) {
      return NextResponse.json({ 
        error: 'Invalid proof generated',
        eligible: false 
      }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      eligible: true,
      amount: merkleLeaf.amount,
      proof: merkleLeaf.proof,
      merkleRoot: epoch.merkleRoot,
      alreadyClaimed: false
    });
  } catch (error) {
    console.error('Error getting proof:', error);
    return NextResponse.json({ error: 'Failed to get proof' }, { status: 500 });
  }
}

async function handleVerifyProof(epochId: number, userAddress: string, data: any) {
  try {
    const { amount, proof, merkleRoot } = data;
    
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ 
        error: 'Epoch not found' 
      }, { status: 404 });
    }

    // Verify the proof matches the stored root
    if (epoch.merkleRoot !== merkleRoot) {
      return NextResponse.json({ 
        error: 'Merkle root mismatch' 
      }, { status: 400 });
    }

    // Verify the proof is complete and valid
    const isValidProof = verifyMerkleProof(merkleRoot, userAddress, amount, proof);
    
    if (!isValidProof) {
      return NextResponse.json({ 
        error: 'Invalid or incomplete proof',
        valid: false 
      }, { status: 400 });
    }

    // Check if this exact proof is stored in our database
    const storedLeaf = await prisma.merkleLeaf.findFirst({
      where: {
        epochId: epoch.id,
        address: userAddress.toLowerCase(),
        amount: amount
      }
    });

    if (!storedLeaf) {
      return NextResponse.json({ 
        error: 'Proof not found in database',
        valid: false 
      }, { status: 404 });
    }

    // Verify the proof matches exactly what we stored
    const storedProof = storedLeaf.proof;
    const proofsMatch = proof.length === storedProof.length && 
      proof.every((p: string, index: number) => p === storedProof[index]);

    if (!proofsMatch) {
      return NextResponse.json({ 
        error: 'Proof does not match stored proof',
        valid: false 
      }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      valid: true,
      message: 'Proof is valid and complete'
    });
  } catch (error) {
    console.error('Error verifying proof:', error);
    return NextResponse.json({ error: 'Failed to verify proof' }, { status: 500 });
  }
}

async function handleStoreEpoch(data: any) {
  try {
    const { epochId, tokenAddress, merkleRoot, claimDeadline, totalAllocated } = data;
    
    const epoch = await prisma.epoch.upsert({
      where: { epochId },
      update: {
        tokenAddress,
        merkleRoot,
        claimDeadline: new Date(claimDeadline * 1000),
        totalAllocated,
        updatedAt: new Date()
      },
      create: {
        epochId,
        tokenAddress,
        merkleRoot,
        claimDeadline: new Date(claimDeadline * 1000),
        totalAllocated,
        isActive: true
      }
    });

    return NextResponse.json({
      success: true,
      epochId: epoch.epochId,
      merkleRoot: epoch.merkleRoot
    });
  } catch (error) {
    console.error('Error storing epoch:', error);
    return NextResponse.json({ error: 'Failed to store epoch' }, { status: 500 });
  }
}

async function handleGetEpochInfo(epochId: number) {
  try {
    const epoch = await prisma.epoch.findUnique({
      where: { epochId },
      include: {
        _count: {
          select: {
            merkleLeaves: true,
            claims: true
          }
        }
      }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      epoch: {
        epochId: epoch.epochId,
        tokenAddress: epoch.tokenAddress,
        merkleRoot: epoch.merkleRoot,
        claimDeadline: epoch.claimDeadline,
        totalAllocated: epoch.totalAllocated,
        totalClaimed: epoch.totalClaimed,
        isActive: epoch.isActive,
        totalLeaves: epoch._count.merkleLeaves,
        totalClaims: epoch._count.claims
      }
    });
  } catch (error) {
    console.error('Error getting epoch info:', error);
    return NextResponse.json({ error: 'Failed to get epoch info' }, { status: 500 });
  }
}
