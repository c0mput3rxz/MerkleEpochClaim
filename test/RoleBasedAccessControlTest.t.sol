// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../contracts/MerkleEpochClaim.sol";
import "../contracts/mocks/MockERC20.sol";

contract RoleBasedAccessControlTest is Test {
    MerkleEpochClaim public claimContract;
    MockERC20 public token;
    
    address public admin = address(0x1);
    address public admin2 = address(0x2);
    address public creator1 = address(0x3);
    address public creator2 = address(0x4);
    address public user = address(0x5);
    
    function setUp() public {
        vm.startPrank(admin);
        claimContract = new MerkleEpochClaim(admin);
        token = new MockERC20("Test Token", "TEST", 18);
        vm.stopPrank();
        
        // Mint tokens to creators and admins
        token.mint(creator1, 1000 ether);
        token.mint(creator2, 1000 ether);
        token.mint(admin, 1000 ether);
        token.mint(admin2, 1000 ether);
        
        // Approve tokens
        vm.startPrank(creator1);
        token.approve(address(claimContract), 1000 ether);
        vm.stopPrank();
        
        vm.startPrank(creator2);
        token.approve(address(claimContract), 1000 ether);
        vm.stopPrank();
        
        vm.startPrank(admin);
        token.approve(address(claimContract), 1000 ether);
        vm.stopPrank();
        
        vm.startPrank(admin2);
        token.approve(address(claimContract), 1000 ether);
        vm.stopPrank();
    }
    
    function testInitialRoles() public {
        // Admin should have all roles initially
        assertTrue(claimContract.hasRole(claimContract.DEFAULT_ADMIN_ROLE(), admin));
        assertTrue(claimContract.hasRole(claimContract.ADMIN_ROLE(), admin));
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), admin));
        
        // Other addresses should not have any roles initially
        assertFalse(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        assertFalse(claimContract.hasRole(claimContract.ADMIN_ROLE(), creator1));
    }
    
    function testGrantCreatorRole() public {
        vm.startPrank(admin);
        
        // Grant creator role to creator1
        claimContract.grantCreatorRole(creator1);
        
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        assertFalse(claimContract.hasRole(claimContract.ADMIN_ROLE(), creator1));
        
        vm.stopPrank();
    }
    
    function testGrantCreatorRoleRevertsIfNotAdmin() public {
        vm.startPrank(creator1);
        
        vm.expectRevert();
        claimContract.grantCreatorRole(creator2);
        
        vm.stopPrank();
    }
    
    function testGrantCreatorRoleRevertsIfZeroAddress() public {
        vm.startPrank(admin);
        
        vm.expectRevert("Invalid account address");
        claimContract.grantCreatorRole(address(0));
        
        vm.stopPrank();
    }
    
    function testRevokeCreatorRole() public {
        vm.startPrank(admin);
        
        // Grant then revoke creator role
        claimContract.grantCreatorRole(creator1);
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        
        claimContract.revokeCreatorRole(creator1);
        assertFalse(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        
        vm.stopPrank();
    }
    
    function testBatchGrantCreatorRole() public {
        address[] memory creators = new address[](2);
        creators[0] = creator1;
        creators[1] = creator2;
        
        vm.startPrank(admin);
        claimContract.batchGrantCreatorRole(creators);
        
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator2));
        
        vm.stopPrank();
    }
    
    function testBatchRevokeCreatorRole() public {
        address[] memory creators = new address[](2);
        creators[0] = creator1;
        creators[1] = creator2;
        
        vm.startPrank(admin);
        
        // Grant roles first
        claimContract.batchGrantCreatorRole(creators);
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        assertTrue(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator2));
        
        // Then revoke them
        claimContract.batchRevokeCreatorRole(creators);
        assertFalse(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator1));
        assertFalse(claimContract.hasRole(claimContract.CREATOR_ROLE(), creator2));
        
        vm.stopPrank();
    }
    
    function testCreateEpochWithCreatorRole() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        vm.stopPrank();
        
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        vm.startPrank(creator1);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Check that epoch was created
        (address tokenAddr, bytes32 root, uint256 claimDeadline, uint256 allocated, uint256 claimed, bool active, uint256 unclaimed) = 
            claimContract.getEpoch(1);
        
        assertEq(tokenAddr, address(token));
        assertEq(root, merkleRoot);
        assertEq(claimDeadline, deadline);
        assertEq(allocated, totalAllocated);
        assertEq(claimed, 0);
        assertTrue(active);
        assertEq(unclaimed, totalAllocated);
        
        // Check creator tracking
        assertEq(claimContract.getEpochCreator(1), creator1);
    }
    
    function testCreateEpochWithAdminRole() public {
        // Admin should be able to create epochs without needing creator role
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        vm.startPrank(admin);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Check that epoch was created
        (address tokenAddr, bytes32 root, uint256 claimDeadline, uint256 allocated, uint256 claimed, bool active, uint256 unclaimed) = 
            claimContract.getEpoch(1);
        
        assertEq(tokenAddr, address(token));
        assertEq(root, merkleRoot);
        assertEq(claimDeadline, deadline);
        assertEq(allocated, totalAllocated);
        assertEq(claimed, 0);
        assertTrue(active);
        assertEq(unclaimed, totalAllocated);
        
        // Check creator tracking
        assertEq(claimContract.getEpochCreator(1), admin);
    }
    
    function testCreateEpochRevertsWithoutAnyRole() public {
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        vm.startPrank(user);
        vm.expectRevert("Must have creator or admin role");
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
    }
    
    function testAdminFunctionsRequireAdminRole() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        
        // Create an epoch first
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        
        // Warp past deadline
        vm.warp(deadline + 1);
        
        // Admin can deactivate epoch
        claimContract.deactivateEpoch(1);
        
        // Admin can clawback
        claimContract.clawback(1);
        
        vm.stopPrank();
    }
    
    function testAdminFunctionsRevertWithoutAdminRole() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        
        // Create an epoch first
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Warp past deadline
        vm.warp(deadline + 1);
        
        // Creator cannot deactivate epoch (needs admin role)
        vm.startPrank(creator1);
        vm.expectRevert();
        claimContract.deactivateEpoch(1);
        vm.stopPrank();
    }
    
    function testEmergencyFunctionsRequireAdminRole() public {
        vm.startPrank(admin);
        // Admin role can perform emergency recovery
        claimContract.emergencyTokenRecovery(address(token));
        vm.stopPrank();
    }
    
    function testEmergencyFunctionsRevertWithoutAdminRole() public {
        vm.startPrank(creator1);
        vm.expectRevert();
        claimContract.emergencyTokenRecovery(address(token));
        vm.stopPrank();
    }
    
    function testGetEpochsByCreator() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        claimContract.grantCreatorRole(creator2);
        vm.stopPrank();
        
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        // Creator1 creates epoch 1
        vm.startPrank(creator1);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Creator2 creates epoch 2
        vm.startPrank(creator2);
        claimContract.createEpoch(2, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Creator1 creates epoch 3
        vm.startPrank(creator1);
        claimContract.createEpoch(3, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Check epochs by creator
        uint256[] memory creator1Epochs = claimContract.getEpochsByCreator(creator1);
        uint256[] memory creator2Epochs = claimContract.getEpochsByCreator(creator2);
        
        assertEq(creator1Epochs.length, 2);
        assertEq(creator1Epochs[0], 1);
        assertEq(creator1Epochs[1], 3);
        
        assertEq(creator2Epochs.length, 1);
        assertEq(creator2Epochs[0], 2);
        
        // Check epoch counts
        assertEq(claimContract.getEpochCountByCreator(creator1), 2);
        assertEq(claimContract.getEpochCountByCreator(creator2), 1);
        assertEq(claimContract.getEpochCountByCreator(admin), 0);
    }
    
    function testRoleEvents() public {
        vm.startPrank(admin);
        
        // Test creator role granted event
        vm.expectEmit(true, true, false, false);
        emit MerkleEpochClaim.CreatorRoleGranted(creator1, admin);
        claimContract.grantCreatorRole(creator1);
        
        // Test creator role revoked event
        vm.expectEmit(true, true, false, false);
        emit MerkleEpochClaim.CreatorRoleRevoked(creator1, admin);
        claimContract.revokeCreatorRole(creator1);
        
        vm.stopPrank();
    }
    
    function testEpochCreatedEventWithCreator() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        vm.stopPrank();
        
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        vm.startPrank(creator1);
        vm.expectEmit(true, true, true, false);
        emit MerkleEpochClaim.EpochCreated(1, creator1, address(token), merkleRoot, deadline, totalAllocated);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
    }
    
    function testMultipleAdminsCanManageRoles() public {
        vm.startPrank(admin);
        
        // Grant admin role to admin2
        claimContract.grantAdminRole(admin2);
        assertTrue(claimContract.hasRole(claimContract.ADMIN_ROLE(), admin2));
        
        vm.stopPrank();
        
        // Admin2 can now grant creator roles
        vm.startPrank(admin2);
        claimContract.grantCreatorRole(creator1);
        claimContract.grantCreatorRole(creator2);
        vm.stopPrank();
        
        // Both admins can create epochs
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        vm.startPrank(admin);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        vm.startPrank(admin2);
        claimContract.createEpoch(2, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Verify both epochs were created
        assertEq(claimContract.getEpochCreator(1), admin);
        assertEq(claimContract.getEpochCreator(2), admin2);
    }
    
    function testBatchGrantAdminRole() public {
        address[] memory newAdmins = new address[](2);
        newAdmins[0] = creator1;
        newAdmins[1] = creator2;
        
        vm.startPrank(admin);
        claimContract.batchGrantAdminRole(newAdmins);
        
        assertTrue(claimContract.hasRole(claimContract.ADMIN_ROLE(), creator1));
        assertTrue(claimContract.hasRole(claimContract.ADMIN_ROLE(), creator2));
        
        vm.stopPrank();
    }
    
    function testBatchRevokeAdminRole() public {
        address[] memory adminsToRevoke = new address[](1);
        adminsToRevoke[0] = admin2;
        
        vm.startPrank(admin);
        
        // First grant admin role
        claimContract.grantAdminRole(admin2);
        assertTrue(claimContract.hasRole(claimContract.ADMIN_ROLE(), admin2));
        
        // Then revoke it
        claimContract.batchRevokeAdminRole(adminsToRevoke);
        assertFalse(claimContract.hasRole(claimContract.ADMIN_ROLE(), admin2));
        
        vm.stopPrank();
    }
    
    function testMultipleCreatorsCanCreateEpochs() public {
        vm.startPrank(admin);
        claimContract.grantCreatorRole(creator1);
        claimContract.grantCreatorRole(creator2);
        vm.stopPrank();
        
        bytes32 merkleRoot = keccak256("test root");
        uint256 deadline = block.timestamp + 1 days;
        uint256 totalAllocated = 100 ether;
        
        // Both creators can create epochs
        vm.startPrank(creator1);
        claimContract.createEpoch(1, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        vm.startPrank(creator2);
        claimContract.createEpoch(2, address(token), merkleRoot, deadline, totalAllocated);
        vm.stopPrank();
        
        // Verify both epochs were created
        assertEq(claimContract.getEpochCreator(1), creator1);
        assertEq(claimContract.getEpochCreator(2), creator2);
        
        // Verify both creators can see their epochs
        uint256[] memory creator1Epochs = claimContract.getEpochsByCreator(creator1);
        uint256[] memory creator2Epochs = claimContract.getEpochsByCreator(creator2);
        
        assertEq(creator1Epochs.length, 1);
        assertEq(creator1Epochs[0], 1);
        
        assertEq(creator2Epochs.length, 1);
        assertEq(creator2Epochs[0], 2);
    }
}
