// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../contracts/MerkleEpochClaim.sol";

contract ClawbackScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address contractAddress = vm.envAddress("CONTRACT_ADDRESS");
        uint256 epochId = vm.envUint("EPOCH_ID");
        
        console.log("Clawback for:");
        console.log("Contract:", contractAddress);
        console.log("Epoch ID:", epochId);
        
        MerkleEpochClaim claimContract = MerkleEpochClaim(contractAddress);
        
        // Check epoch details
        (
            address token,
            ,
            uint256 claimDeadline,
            uint256 totalAllocated,
            uint256 totalClaimed,
            bool active,
            uint256 unclaimed
        ) = claimContract.getEpoch(epochId);
        
        console.log("\nEpoch Details:");
        console.log("Token:", token);
        console.log("Deadline:", claimDeadline);
        console.log("Total Allocated:", totalAllocated);
        console.log("Total Claimed:", totalClaimed);
        console.log("Unclaimed:", unclaimed);
        console.log("Active:", active);
        
        require(block.timestamp > claimDeadline, "Deadline not passed yet");
        require(active, "Epoch not active");
        require(unclaimed > 0, "Nothing to claw back");
        
        vm.startBroadcast(deployerPrivateKey);
        
        claimContract.clawback(epochId);
        
        vm.stopBroadcast();
        
        console.log("\nClawback successful!");
        console.log("Recovered:", unclaimed, "tokens");
    }
}