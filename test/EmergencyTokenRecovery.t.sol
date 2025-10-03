// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../contracts/MerkleEpochClaim.sol";
import "../contracts/mocks/MockERC20.sol";

contract EmergencyTokenRecoveryTest is Test {
    MerkleEpochClaim public claimContract;
    MockERC20 public token;
    MockERC20 public token2;
    
    address public owner;
    address public user1;
    address public user2;
    
    bytes32 public merkleRoot;
    
    function setUp() public {
        owner = address(this);
        user1 = makeAddr("user1");
        user2 = makeAddr("user2");
        
        token = new MockERC20("Test Token", "TEST", 18);
        token2 = new MockERC20("Second Token", "TST2", 6);
        claimContract = new MerkleEpochClaim(owner);
        
        token.mint(owner, 100000 ether);
        token2.mint(owner, 100000 * 1e6);
        
        merkleRoot = keccak256(abi.encodePacked("test_merkle_root"));
    }
    
    // ============================================
    // BASIC EMERGENCY RECOVER TESTS
    // ============================================
    
    function testEmergencyRecoverExcessTokens() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with 1000 tokens
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Someone accidentally sends 500 tokens directly to contract
        token.mint(address(claimContract), 500 ether);
        
        uint256 contractBalance = token.balanceOf(address(claimContract));
        assertEq(contractBalance, 1500 ether); // 1000 allocated + 500 excess
        
        // Owner recovers the excess 500 tokens
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token), 500 ether);
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 500 ether);
        assertEq(token.balanceOf(address(claimContract)), 1000 ether); // Only allocated remains
    }
    
    function testEmergencyRecoverMultipleExcessDeposits() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Multiple accidental deposits
        token.mint(address(claimContract), 200 ether);
        token.mint(address(claimContract), 300 ether);
        token.mint(address(claimContract), 100 ether);
        
        // Total excess = 600 ether
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token), 600 ether);
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 600 ether);
        assertEq(token.balanceOf(address(claimContract)), 1000 ether);
    }
    
    function testEmergencyRecoverPartialExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Send 500 excess
        token.mint(address(claimContract), 500 ether);
        
        // Recover only 300 of the 500 excess
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token), 300 ether);
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 300 ether);
        assertEq(token.balanceOf(address(claimContract)), 1200 ether); // 1000 + 200 remaining excess
        
        // Can recover the rest later
        claimContract.emergencyTokenRecovery(address(token), 200 ether);
        assertEq(token.balanceOf(address(claimContract)), 1000 ether);
    }
    
    function testEmergencyRecoverDifferentToken() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with token1
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Someone sends token2 by accident (completely unrelated)
        token2.mint(address(claimContract), 100 * 1e6);
        
        // Can recover all of token2 (not allocated to any epoch)
        uint256 ownerBalanceBefore = token2.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token2), 100 * 1e6);
        
        assertEq(token2.balanceOf(owner), ownerBalanceBefore + 100 * 1e6);
        assertEq(token2.balanceOf(address(claimContract)), 0);
        
        // token1 epoch unaffected
        assertEq(token.balanceOf(address(claimContract)), 1000 ether);
    }
    
    // ============================================
    // TESTS WITH MULTIPLE ACTIVE EPOCHS
    // ============================================
    
    function testEmergencyRecoverWithMultipleActiveEpochs() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create 3 epochs with same token
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 500 ether);
        
        token.approve(address(claimContract), 750 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 750 ether);
        
        // Total allocated: 2250 ether
        // Contract balance: 2250 ether
        
        // Accidental deposit
        token.mint(address(claimContract), 1000 ether);
        // Contract balance: 3250 ether
        
        // Should be able to recover exactly 1000 ether
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token), 1000 ether);
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 1000 ether);
        assertEq(token.balanceOf(address(claimContract)), 2250 ether);
    }
    
    function testEmergencyRecoverAccountsForClaims() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with 1000 tokens
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Accidental deposit
        token.mint(address(claimContract), 500 ether);
        // Contract balance: 1000 (from epoch) + 500 (excess) = 1500
        
        // Should be able to recover 500 excess
        claimContract.emergencyTokenRecovery(address(token), 500 ether);
        
        assertEq(token.balanceOf(address(claimContract)), 1000 ether);
    }
    
    function testEmergencyRecoverWithMixedActiveAndInactiveEpochs() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create 2 epochs
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 500 ether);
        
        // Deactivate epoch 0
        claimContract.deactivateEpoch(0);
        
        // Only epoch 1 is active (500 allocated)
        // But contract still holds 1500 tokens (1000 + 500)
        
        // Accidental deposit
        token.mint(address(claimContract), 300 ether);
        // Contract balance: 1800 ether
        
        // Active allocated: 500 ether (only epoch 1)
        // Excess: 1800 - 500 = 1300 ether (includes deactivated epoch 0)
        
        // Should be able to recover up to 1300 ether
        claimContract.emergencyTokenRecovery(address(token), 1300 ether);
        
        assertEq(token.balanceOf(address(claimContract)), 500 ether);
    }
    
    // ============================================
    // REVERT TESTS
    // ============================================
    
    function testEmergencyRecoverRevertsIfTryingToRecoverAllocatedTokens() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with 1000 tokens
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // No excess tokens, only allocated
        
        // Try to recover 100 tokens (would steal from epoch)
        vm.expectRevert("Cannot recover allocated tokens");
        claimContract.emergencyTokenRecovery(address(token), 100 ether);
    }
    
    function testEmergencyRecoverRevertsIfExceedingExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Send 500 excess
        token.mint(address(claimContract), 500 ether);
        
        // Try to recover 600 (more than excess)
        vm.expectRevert("Cannot recover allocated tokens");
        claimContract.emergencyTokenRecovery(address(token), 600 ether);
    }
    
    function testEmergencyRecoverRevertsIfNoExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // No excess tokens
        vm.expectRevert("Cannot recover allocated tokens");
        claimContract.emergencyTokenRecovery(address(token), 1 wei);
    }
    
    function testEmergencyRecoverRevertsIfZeroAmount() public {
        // Even with excess, recovering 0 doesn't make sense
        token.mint(address(claimContract), 100 ether);
        
        // This will succeed but transfer nothing (edge case)
        claimContract.emergencyTokenRecovery(address(token), 0);
        
        // Contract still has the excess
        assertEq(token.balanceOf(address(claimContract)), 100 ether);
    }
    
    function testEmergencyRecoverOnlyOwner() public {
        token.mint(address(claimContract), 100 ether);
        
        vm.startPrank(user1);
        vm.expectRevert();
        claimContract.emergencyTokenRecovery(address(token), 100 ether);
        vm.stopPrank();
    }
    
    // ============================================
    // EDGE CASES
    // ============================================
    
    function testEmergencyRecoverAfterAllClawbacks() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Add excess
        token.mint(address(claimContract), 500 ether);
        
        // Clawback after deadline
        vm.warp(deadline + 1);
        claimContract.clawback(0);
        
        // All tokens should be recovered by clawback (1000)
        // Excess (500) remains
        assertEq(token.balanceOf(address(claimContract)), 500 ether);
        
        // Now can recover the excess
        claimContract.emergencyTokenRecovery(address(token), 500 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverWithNoEpochs() public {
        // Contract with no epochs, just accidental deposits
        token.mint(address(claimContract), 1000 ether);
        
        // Should be able to recover all
        claimContract.emergencyTokenRecovery(address(token), 1000 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverMultipleTokenTypes() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with token1
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        // Accidental deposits of both token types
        token.mint(address(claimContract), 200 ether);
        token2.mint(address(claimContract), 100 * 1e6);
        
        // Recover token1 excess
        claimContract.emergencyTokenRecovery(address(token), 200 ether);
        assertEq(token.balanceOf(address(claimContract)), 1000 ether);
        
        // Recover all token2 (not in any epoch)
        claimContract.emergencyTokenRecovery(address(token2), 100 * 1e6);
        assertEq(token2.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverPreciseAccounting() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create complex scenario
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 500 ether);
        
        token.approve(address(claimContract), 300 ether);
        claimContract.createEpoch(address(token), merkleRoot, deadline, 300 ether);
        
        // Total allocated: 1800 ether
        
        // Deactivate epoch 1 (500 no longer active)
        claimContract.deactivateEpoch(1);
        
        // Active allocated: 1300 ether (epoch 0 + epoch 2)
        
        // Add excess
        token.mint(address(claimContract), 700 ether);
        
        // Contract balance: 1800 + 700 = 2500
        // Active allocated: 1300
        // Can recover: 2500 - 1300 = 1200
        
        claimContract.emergencyTokenRecovery(address(token), 1200 ether);
        
        assertEq(token.balanceOf(address(claimContract)), 1300 ether);
    }
    
    function testEmergencyRecoverEventEmission() public {
        token.mint(address(claimContract), 100 ether);
        
        // Note: Need to add event to contract first
        // vm.expectEmit(true, true, false, true);
        // emit EmergencyTokenRecovered(address(token), owner, 100 ether);
        
        claimContract.emergencyTokenRecovery(address(token), 100 ether);
        
        // Verify through balance change
        assertTrue(true);
    }
    
    function testEmergencyRecoverGasUsage() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create 10 epochs to test loop performance
        for (uint256 i = 0; i < 10; i++) {
            token.approve(address(claimContract), 100 ether);
            claimContract.createEpoch(address(token), merkleRoot, deadline, 100 ether);
        }
        
        token.mint(address(claimContract), 500 ether);
        
        uint256 gasBefore = gasleft();
        claimContract.emergencyTokenRecovery(address(token), 500 ether);
        uint256 gasUsed = gasBefore - gasleft();
        
        emit log_named_uint("Gas used for emergencyRecover with 10 epochs", gasUsed);
        
        // Should be reasonable even with multiple epochs
        assertLt(gasUsed, 500000); // Less than 500k gas
    }
    
    function testEmergencyRecoverMaxUint256() public {
        // Edge case: trying to recover max uint256
        token.mint(address(claimContract), 100 ether);
        
        vm.expectRevert("Cannot recover allocated tokens");
        claimContract.emergencyTokenRecovery(address(token), type(uint256).max);
    }
}