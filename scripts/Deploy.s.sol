// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../contracts/MerkleEpochClaim.sol";

contract DeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("Deploying contracts with the account:", deployer);
        console.log("Account balance:", deployer.balance);
        
        vm.startBroadcast(deployerPrivateKey);
        
        MerkleEpochClaim claimContract = new MerkleEpochClaim(deployer);
        
        vm.stopBroadcast();
        
        console.log("MerkleEpochClaim deployed to:", address(claimContract));
        console.log("\nSave this address for verification!");
        console.log("\nTo verify on Etherscan:");
        console.log(string.concat(
            "npx hardhat verify --network <network> ",
            vm.toString(address(claimContract)),
            " ",
            vm.toString(deployer)
        ));
    }
}