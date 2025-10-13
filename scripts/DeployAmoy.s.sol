// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../contracts/MerkleEpochClaim.sol";

contract DeployAmoyScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("AMOY_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("Deploying to Polygon Amoy testnet...");
        console.log("Deployer address:", deployer);
        console.log("Deployer balance:", deployer.balance / 1e18, "MATIC");
        
        vm.startBroadcast(deployerPrivateKey);
        
        MerkleEpochClaim claimContract = new MerkleEpochClaim(deployer);
        
        vm.stopBroadcast();
        
        console.log("\n=== DEPLOYMENT SUCCESSFUL ===");
        console.log("MerkleEpochClaim deployed to:", address(claimContract));
        console.log("Network: Polygon Amoy Testnet");
        console.log("Chain ID: 80002");
        console.log("Explorer: https://amoy.polygonscan.com/address/", vm.toString(address(claimContract)));
        
        console.log("\n=== VERIFICATION COMMAND ===");
        console.log("npx hardhat verify --network amoy", vm.toString(address(claimContract)), vm.toString(deployer));
        
        console.log("\n=== FRONTEND CONFIG ===");
        console.log("Add to your .env.local:");
        console.log("NEXT_PUBLIC_CONTRACT_ADDRESS=", vm.toString(address(claimContract)));
        console.log("NEXT_PUBLIC_CHAIN_ID=80002");
    }
}
