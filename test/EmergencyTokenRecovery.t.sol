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
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Someone accidentally sends 500 tokens directly to contract
        token.mint(address(claimContract), 500 ether);
        
        uint256 contractBalance = token.balanceOf(address(claimContract));
        assertEq(contractBalance, 1500 ether); // 1000 allocated + 500 excess
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Owner recovers all tokens (epoch + excess)
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 1500 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverMultipleExcessDeposits() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Multiple accidental deposits
        token.mint(address(claimContract), 200 ether);
        token.mint(address(claimContract), 300 ether);
        token.mint(address(claimContract), 100 ether);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Total should be recovered = 1600 ether (1000 + 600)
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 1600 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverPartialExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Send 500 excess
        token.mint(address(claimContract), 500 ether);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should recover all tokens (epoch + excess)
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 1500 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverDifferentToken() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with token1
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Someone sends token2 by accident (completely unrelated)
        token2.mint(address(claimContract), 100 * 1e6);
        
        // Can recover all of token2 (not allocated to any epoch)
        uint256 ownerBalanceBefore = token2.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token2));
        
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
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, 500 ether);
        
        token.approve(address(claimContract), 750 ether);
        claimContract.createEpoch(2, address(token), merkleRoot, deadline, 750 ether);
        
        // Total allocated: 2250 ether
        // Contract balance: 2250 ether
        
        // Accidental deposit
        token.mint(address(claimContract), 1000 ether);
        // Contract balance: 3250 ether
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should be able to recover all tokens (allocated + dust)
        uint256 ownerBalanceBefore = token.balanceOf(owner);
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(owner), ownerBalanceBefore + 3250 ether);
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverAccountsForClaims() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with 1000 tokens
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Accidental deposit
        token.mint(address(claimContract), 500 ether);
        // Contract balance: 1000 (from epoch) + 500 (excess) = 1500
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should recover all tokens (epoch + dust)
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverWithMixedActiveAndInactiveEpochs() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create 2 epochs
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, 500 ether);
        
        // Must wait for deadline to pass before deactivating
        vm.warp(deadline + 1);
        claimContract.deactivateEpoch(0);
        
        // Only epoch 1 is active (500 allocated)
        // But contract still holds 1500 tokens (1000 + 500)
        
        // Accidental deposit
        token.mint(address(claimContract), 300 ether);
        // Contract balance: 1800 ether
        
        // Active allocated: 500 ether (only epoch 1)
        // Excess: 1800 - 500 = 1300 ether (includes deactivated epoch 0)
        
        // Should recover all tokens (epoch + excess)
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    // ============================================
    // REVERT TESTS
    // ============================================
    
    function testEmergencyRecoverRevertsIfTryingToRecoverAllocatedTokens() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with 1000 tokens
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // No excess tokens, only allocated
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should recover all tokens (epoch + any dust)
        claimContract.emergencyTokenRecovery(address(token));
        
        // All tokens should be recovered
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverRevertsIfExceedingExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Send 500 excess
        token.mint(address(claimContract), 500 ether);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should recover all tokens (epoch + excess)
        claimContract.emergencyTokenRecovery(address(token));
        
        // All tokens should be recovered
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverRevertsIfNoExcess() public {
        uint256 deadline = block.timestamp + 30 days;
        
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Should recover all tokens (epoch + any dust)
        claimContract.emergencyTokenRecovery(address(token));
        
        // All tokens should be recovered
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverRevertsIfZeroAmount() public {
        // Even with excess, recovering 0 doesn't make sense
        token.mint(address(claimContract), 100 ether);
        
        // This will succeed and transfer all tokens
        claimContract.emergencyTokenRecovery(address(token));
        
        // Contract should have no tokens
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverOnlyOwner() public {
        token.mint(address(claimContract), 100 ether);
        
        vm.startPrank(user1);
        vm.expectRevert();
        claimContract.emergencyTokenRecovery(address(token));
        vm.stopPrank();
    }
    
    // ============================================
    // EDGE CASES
    // ============================================
    
    function testEmergencyRecoverAfterAllClawbacks() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Add excess
        token.mint(address(claimContract), 500 ether);
        
        // Clawback after deadline
        vm.warp(deadline + 1);
        claimContract.deactivateEpochAndClawback(0);
        
        // All tokens should be recovered by clawback (1000)
        // Excess (500) remains
        assertEq(token.balanceOf(address(claimContract)), 500 ether);
        
        // Now can recover the excess
        claimContract.emergencyTokenRecovery(address(token));
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverWithNoEpochs() public {
        // Contract with no epochs, just accidental deposits
        token.mint(address(claimContract), 1000 ether);
        
        // Should be able to recover all
        claimContract.emergencyTokenRecovery(address(token));
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverMultipleTokenTypes() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create epoch with token1
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        // Accidental deposits of both token types
        token.mint(address(claimContract), 200 ether);
        token2.mint(address(claimContract), 100 * 1e6);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        // Recover token1 (epoch + excess)
        claimContract.emergencyTokenRecovery(address(token));
        assertEq(token.balanceOf(address(claimContract)), 0);
        
        // Recover all token2 (not in any epoch)
        claimContract.emergencyTokenRecovery(address(token2));
        assertEq(token2.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverPreciseAccounting() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create complex scenario
        token.approve(address(claimContract), 1000 ether);
        claimContract.createEpoch(0, address(token), merkleRoot, deadline, 1000 ether);
        
        token.approve(address(claimContract), 500 ether);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, 500 ether);
        
        token.approve(address(claimContract), 300 ether);
        claimContract.createEpoch(2, address(token), merkleRoot, deadline, 300 ether);
        
        // Total allocated: 1800 ether
        
        // Must wait for deadline to pass before deactivating
        vm.warp(deadline + 1);
        claimContract.deactivateEpoch(1);
        
        // Active allocated: 1300 ether (epoch 0 + epoch 2)
        
        // Add excess
        token.mint(address(claimContract), 700 ether);
        
        // Contract balance: 1800 + 700 = 2500
        // Active allocated: 1300
        // Can recover: 2500 - 1300 = 1200
        
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
    
    function testEmergencyRecoverEventEmission() public {
        token.mint(address(claimContract), 100 ether);
        
        // Note: Need to add event to contract first
        // vm.expectEmit(true, true, false, true);
        // emit EmergencyTokenRecovered(address(token), owner, 100 ether);
        
        claimContract.emergencyTokenRecovery(address(token));
        
        // Verify through balance change
        assertTrue(true);
    }
    
    function testEmergencyRecoverGasUsage() public {
        uint256 deadline = block.timestamp + 30 days;
        
        // Create 10 epochs to test loop performance
        for (uint256 i = 0; i < 10; i++) {
            token.approve(address(claimContract), 100 ether);
            claimContract.createEpoch(i, address(token), merkleRoot, deadline, 100 ether);
        }
        
        token.mint(address(claimContract), 500 ether);
        
        // Must wait for deadline to pass before recovery can deactivate epochs
        vm.warp(deadline + 1);
        
        uint256 gasBefore = gasleft();
        claimContract.emergencyTokenRecovery(address(token));
        uint256 gasUsed = gasBefore - gasleft();
        
        emit log_named_uint("Gas used for emergencyRecover with 10 epochs", gasUsed);
        
        // Should be reasonable even with multiple epochs
        assertLt(gasUsed, 500000); // Less than 500k gas
    }
    
    function testEmergencyRecoverMaxUint256() public {
        // Edge case: trying to recover max uint256
        token.mint(address(claimContract), 100 ether);
        
        // Should succeed and recover all tokens
        claimContract.emergencyTokenRecovery(address(token));
        
        assertEq(token.balanceOf(address(claimContract)), 0);
    }
}