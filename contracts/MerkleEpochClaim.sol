// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MerkleEpochClaim
 * @notice Allows users to claim ERC20 tokens using Merkle proofs across multiple epochs
 * @dev Each epoch can distribute a different ERC20 token and has a deadline for clawback
 */
contract MerkleEpochClaim is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    struct Epoch {
        address token;
        bytes32 merkleRoot;
        uint256 claimDeadline;
        uint256 totalAllocated;
        uint256 totalClaimed;
        bool active;
    }
    
    mapping(uint256 => Epoch) public epochs;
    mapping(uint256 => mapping(address => uint256)) public claimed;
    
    uint256 public currentEpochId;

    event EpochCreated(
        uint256 indexed epochId, 
        address indexed token,
        bytes32 merkleRoot, 
        uint256 claimDeadline, 
        uint256 totalAllocated
    );
    event Claimed(uint256 indexed epochId, address indexed user, uint256 amount);
    event EpochDeactivated(uint256 indexed epochId);
    event TokensClawedBack(uint256 indexed epochId, address indexed token, uint256 amount);

    constructor(address initialOwner) Ownable(initialOwner) {}

    function createEpoch(
        address token,
        bytes32 merkleRoot,
        uint256 claimDeadline,
        uint256 totalAllocated
    ) external onlyOwner {
        require(token != address(0), "Invalid token address");
        require(merkleRoot != bytes32(0), "Invalid merkle root");
        require(claimDeadline > block.timestamp, "Deadline must be in future");
        require(totalAllocated > 0, "Must allocate tokens");

        uint256 epochId = currentEpochId++;
        
        epochs[epochId] = Epoch({
            token: token,
            merkleRoot: merkleRoot,
            claimDeadline: claimDeadline,
            totalAllocated: totalAllocated,
            totalClaimed: 0,
            active: true
        });

        IERC20(token).safeTransferFrom(msg.sender, address(this), totalAllocated);

        emit EpochCreated(epochId, token, merkleRoot, claimDeadline, totalAllocated);
    }

    function claim(
        uint256 epochId,
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external nonReentrant {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.active, "Epoch not active");
        require(block.timestamp <= epoch.claimDeadline, "Claim period expired");
        require(claimed[epochId][msg.sender] == 0, "Already claimed");
        
        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender, amount))));
        require(MerkleProof.verify(merkleProof, epoch.merkleRoot, leaf), "Invalid proof");
        
        claimed[epochId][msg.sender] = amount;
        epoch.totalClaimed += amount;
        
        IERC20(epoch.token).safeTransfer(msg.sender, amount);
        
        emit Claimed(epochId, msg.sender, amount);
    }

    function clawback(uint256 epochId) external onlyOwner {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.active, "Epoch not active");
        require(block.timestamp > epoch.claimDeadline, "Deadline not passed");
        
        uint256 unclaimedAmount = epoch.totalAllocated - epoch.totalClaimed;
        require(unclaimedAmount > 0, "Nothing to claw back");
        
        epoch.active = false;
        
        IERC20(epoch.token).safeTransfer(owner(), unclaimedAmount);
        
        emit TokensClawedBack(epochId, epoch.token, unclaimedAmount);
        emit EpochDeactivated(epochId);
    }

    function deactivateEpoch(uint256 epochId) external onlyOwner {
        require(epochs[epochId].active, "Epoch already inactive");
        epochs[epochId].active = false;
        emit EpochDeactivated(epochId);
    }

    function getEpoch(uint256 epochId) external view returns (
        address token,
        bytes32 merkleRoot,
        uint256 claimDeadline,
        uint256 totalAllocated,
        uint256 totalClaimed,
        bool active,
        uint256 unclaimed
    ) {
        Epoch memory epoch = epochs[epochId];
        return (
            epoch.token,
            epoch.merkleRoot,
            epoch.claimDeadline,
            epoch.totalAllocated,
            epoch.totalClaimed,
            epoch.active,
            epoch.totalAllocated - epoch.totalClaimed
        );
    }

    function hasClaimed(uint256 epochId, address user) external view returns (bool) {
        return claimed[epochId][user] > 0;
    }

    function getClaimedAmount(uint256 epochId, address user) external view returns (uint256) {
        return claimed[epochId][user];
    }

    function getEpochToken(uint256 epochId) external view returns (address) {
        return epochs[epochId].token;
    }

    function emergencyTokenRecovery(address token, uint256 amount) external onlyOwner {
    // Calculate how much is allocated across all active epochs
    uint256 allocatedAmount = 0;
    
    for (uint256 i = 0; i < currentEpochId; i++) {
        if (epochs[i].token == token && epochs[i].active) {
            allocatedAmount += (epochs[i].totalAllocated - epochs[i].totalClaimed);
        }
    }
    
    uint256 contractBalance = IERC20(token).balanceOf(address(this));
    uint256 excessAmount = contractBalance - allocatedAmount;
    
    require(amount <= excessAmount, "Cannot recover allocated tokens");
    
    IERC20(token).safeTransfer(owner(), amount);
}
}