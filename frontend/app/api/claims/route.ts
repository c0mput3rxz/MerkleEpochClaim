import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { verifyMerkleProof } from '../../../lib/merkle';

// Rate limiting
const rateLimit = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 100; // claims per hour per IP

function checkRateLimit(identifier: string): boolean {
  const now = Date.now();
  const userLimit = rateLimit.get(identifier);
  
  if (!userLimit || now > userLimit.resetTime) {
    rateLimit.set(identifier, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  
  if (userLimit.count >= RATE_LIMIT_MAX) {
    return false;
  }
  
  userLimit.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const { action, epochId, userAddress, amount, proof, txHash, blockNumber, gasUsed } = await request.json();
    
    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    switch (action) {
      case 'record':
        return handleRecordClaim(epochId, userAddress, amount, proof, txHash, blockNumber, gasUsed);
      case 'verify':
        return handleVerifyClaim(epochId, userAddress, amount, proof);
      case 'updateStatus':
        return handleUpdateClaimStatus(epochId, userAddress, txHash, blockNumber, gasUsed);
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Claims API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const epochId = searchParams.get('epochId');
    const userAddress = searchParams.get('userAddress');
    const action = searchParams.get('action');

    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    if (!checkRateLimit(clientIP)) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    if (action === 'getClaim' && epochId && userAddress) {
      return handleGetClaim(parseInt(epochId), userAddress);
    }

    if (action === 'getUserClaims' && userAddress) {
      return handleGetUserClaims(userAddress);
    }

    if (action === 'getEpochClaims' && epochId) {
      return handleGetEpochClaims(parseInt(epochId));
    }

    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  } catch (error) {
    console.error('Claims API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handleRecordClaim(epochId: number, userAddress: string, amount: string, proof: string[], txHash?: string, blockNumber?: number, gasUsed?: string) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    // Verify the proof is valid
    const isValidProof = verifyMerkleProof(epoch.merkleRoot, userAddress, amount, proof);
    
    if (!isValidProof) {
      return NextResponse.json({ 
        error: 'Invalid or incomplete proof',
        valid: false 
      }, { status: 400 });
    }

    // Check if user already has a claim for this epoch
    const existingClaim = await prisma.claim.findUnique({
      where: {
        epochId_userAddress: {
          epochId: epoch.id,
          userAddress: userAddress.toLowerCase()
        }
      }
    });

    if (existingClaim) {
      return NextResponse.json({ 
        error: 'Claim already exists for this epoch',
        claim: existingClaim 
      }, { status: 409 });
    }

    // Verify the proof matches what we have stored
    const merkleLeaf = await prisma.merkleLeaf.findFirst({
      where: {
        epochId: epoch.id,
        address: userAddress.toLowerCase(),
        amount: amount
      }
    });

    if (!merkleLeaf) {
      return NextResponse.json({ 
        error: 'No valid claim found for this address and amount',
        valid: false 
      }, { status: 404 });
    }

    // Verify the proof matches exactly what we stored
    const storedProof = merkleLeaf.proof;
    const proofsMatch = proof.length === storedProof.length && 
      proof.every((p: string, index: number) => p === storedProof[index]);

    if (!proofsMatch) {
      return NextResponse.json({ 
        error: 'Proof does not match stored proof - possible partial proof attack',
        valid: false 
      }, { status: 400 });
    }

    // Create the claim record
    const claim = await prisma.claim.create({
      data: {
        epochId: epoch.id,
        userAddress: userAddress.toLowerCase(),
        amount: amount,
        txHash: txHash || null,
        blockNumber: blockNumber || null,
        gasUsed: gasUsed || null,
        status: txHash ? 'SUCCESS' : 'PENDING'
      }
    });

    // Update the merkle leaf as claimed
    await prisma.merkleLeaf.update({
      where: { id: merkleLeaf.id },
      data: {
        isClaimed: true,
        claimedAt: new Date()
      }
    });

    // Update epoch total claimed
    const newTotalClaimed = (BigInt(epoch.totalClaimed) + BigInt(amount)).toString();
    await prisma.epoch.update({
      where: { id: epoch.id },
      data: { totalClaimed: newTotalClaimed }
    });

    return NextResponse.json({
      success: true,
      claim: {
        id: claim.id,
        epochId: epoch.epochId,
        userAddress: claim.userAddress,
        amount: claim.amount,
        status: claim.status,
        txHash: claim.txHash,
        createdAt: claim.createdAt
      }
    });
  } catch (error) {
    console.error('Error recording claim:', error);
    return NextResponse.json({ error: 'Failed to record claim' }, { status: 500 });
  }
}

async function handleVerifyClaim(epochId: number, userAddress: string, amount: string, proof: string[]) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    // Verify the proof is valid
    const isValidProof = verifyMerkleProof(epoch.merkleRoot, userAddress, amount, proof);
    
    if (!isValidProof) {
      return NextResponse.json({ 
        error: 'Invalid or incomplete proof',
        valid: false 
      }, { status: 400 });
    }

    // Check if this exact proof is stored in our database
    const merkleLeaf = await prisma.merkleLeaf.findFirst({
      where: {
        epochId: epoch.id,
        address: userAddress.toLowerCase(),
        amount: amount
      }
    });

    if (!merkleLeaf) {
      return NextResponse.json({ 
        error: 'No valid claim found for this address and amount',
        valid: false 
      }, { status: 404 });
    }

    // Verify the proof matches exactly what we stored
    const storedProof = merkleLeaf.proof;
    const proofsMatch = proof.length === storedProof.length && 
      proof.every((p: string, index: number) => p === storedProof[index]);

    if (!proofsMatch) {
      return NextResponse.json({ 
        error: 'Proof does not match stored proof - possible partial proof attack',
        valid: false 
      }, { status: 400 });
    }

    // Check if already claimed
    const existingClaim = await prisma.claim.findUnique({
      where: {
        epochId_userAddress: {
          epochId: epoch.id,
          userAddress: userAddress.toLowerCase()
        }
      }
    });

    return NextResponse.json({
      success: true,
      valid: true,
      eligible: true,
      alreadyClaimed: !!existingClaim,
      amount: merkleLeaf.amount
    });
  } catch (error) {
    console.error('Error verifying claim:', error);
    return NextResponse.json({ error: 'Failed to verify claim' }, { status: 500 });
  }
}

async function handleUpdateClaimStatus(epochId: number, userAddress: string, txHash: string, blockNumber: number, gasUsed: string) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    // Update the claim
    const claim = await prisma.claim.update({
      where: {
        epochId_userAddress: {
          epochId: epoch.id,
          userAddress: userAddress.toLowerCase()
        }
      },
      data: {
        txHash,
        blockNumber,
        gasUsed,
        status: 'SUCCESS',
        updatedAt: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      claim: {
        id: claim.id,
        epochId: epoch.epochId,
        userAddress: claim.userAddress,
        amount: claim.amount,
        status: claim.status,
        txHash: claim.txHash,
        updatedAt: claim.updatedAt
      }
    });
  } catch (error) {
    console.error('Error updating claim status:', error);
    return NextResponse.json({ error: 'Failed to update claim status' }, { status: 500 });
  }
}

async function handleGetClaim(epochId: number, userAddress: string) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    // Find the claim
    const claim = await prisma.claim.findUnique({
      where: {
        epochId_userAddress: {
          epochId: epoch.id,
          userAddress: userAddress.toLowerCase()
        }
      }
    });

    if (!claim) {
      return NextResponse.json({ 
        error: 'Claim not found',
        hasClaimed: false 
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      hasClaimed: true,
      claim: {
        id: claim.id,
        epochId: epoch.epochId,
        userAddress: claim.userAddress,
        amount: claim.amount,
        status: claim.status,
        txHash: claim.txHash,
        blockNumber: claim.blockNumber,
        gasUsed: claim.gasUsed,
        createdAt: claim.createdAt,
        updatedAt: claim.updatedAt
      }
    });
  } catch (error) {
    console.error('Error getting claim:', error);
    return NextResponse.json({ error: 'Failed to get claim' }, { status: 500 });
  }
}

async function handleGetUserClaims(userAddress: string) {
  try {
    const claims = await prisma.claim.findMany({
      where: {
        userAddress: userAddress.toLowerCase()
      },
      include: {
        epoch: {
          select: {
            epochId: true,
            tokenAddress: true,
            claimDeadline: true,
            isActive: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      claims: claims.map(claim => ({
        id: claim.id,
        epochId: claim.epoch.epochId,
        tokenAddress: claim.epoch.tokenAddress,
        amount: claim.amount,
        status: claim.status,
        txHash: claim.txHash,
        claimDeadline: claim.epoch.claimDeadline,
        isActive: claim.epoch.isActive,
        createdAt: claim.createdAt
      }))
    });
  } catch (error) {
    console.error('Error getting user claims:', error);
    return NextResponse.json({ error: 'Failed to get user claims' }, { status: 500 });
  }
}

async function handleGetEpochClaims(epochId: number) {
  try {
    // Find the epoch
    const epoch = await prisma.epoch.findUnique({
      where: { epochId }
    });

    if (!epoch) {
      return NextResponse.json({ error: 'Epoch not found' }, { status: 404 });
    }

    const claims = await prisma.claim.findMany({
      where: {
        epochId: epoch.id
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      epochId: epoch.epochId,
      totalClaims: claims.length,
      claims: claims.map(claim => ({
        id: claim.id,
        userAddress: claim.userAddress,
        amount: claim.amount,
        status: claim.status,
        txHash: claim.txHash,
        createdAt: claim.createdAt
      }))
    });
  } catch (error) {
    console.error('Error getting epoch claims:', error);
    return NextResponse.json({ error: 'Failed to get epoch claims' }, { status: 500 });
  }
}

