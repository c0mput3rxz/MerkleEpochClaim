// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../contracts/MerkleEpochClaim.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract CreateEpochScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address contractAddress = vm.envAddress("CONTRACT_ADDRESS");
        address tokenAddress = vm.envAddress("TOKEN_ADDRESS");
        
        // Configuration
        bytes32 merkleRoot = vm.envBytes32("MERKLE_ROOT");
        uint256 totalAllocation = vm.envUint("TOTAL_ALLOCATION");
        uint256 deadlineDays = vm.envOr("DEADLINE_DAYS", uint256(30));
        
        uint256 deadline = block.timestamp + (deadlineDays * 1 days);
        
        console.log("Creating epoch with:");
        console.log("Contract:", contractAddress);
        console.log("Token:", tokenAddress);
        console.log("Merkle Root:", vm.toString(merkleRoot));
        console.log("Total Allocation:", totalAllocation);
        console.log("Deadline:", deadline);
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Approve tokens
        IERC20 token = IERC20(tokenAddress);
        token.approve(contractAddress, totalAllocation);
        console.log("Tokens approved");
        
        // Create epoch
        MerkleEpochClaim claimContract = MerkleEpochClaim(contractAddress);
        claimContract.createEpoch(tokenAddress, merkleRoot, deadline, totalAllocation);
        
        vm.stopBroadcast();
        
        console.log("Epoch created successfully!");
    }
}