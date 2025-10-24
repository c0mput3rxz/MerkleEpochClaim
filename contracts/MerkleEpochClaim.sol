// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * 
 *  ?+:? +=                           ~?:=~??                                                                             
 *=+?? =?  ,?                       ?+  ?+,?~?+                                                                           
 *?+,??      ,~                    ?      +?,=?,                                                                          
 *==?         ,+                 ~~         ?++                                                                           
 *+            ~:               ,~            I                                                                           
 * ?  ++        ?               ?        +~  ?                                                                            
 *  ?  ++       ?               ?       ?+  ?                                                                             
 *    ?  ??,=+  +   ?+,    ??:  +  ?  ?I  +I                                                                              
 *     ,?,      ,?             ?=       ++                                                                                
 *         ,  ??,       :       ,=?,+?:                                                                                   
 *            +    ,   =,I        I         +++??+                        ++      ??????~    ??+    =????+      
 *           ~    +,, ?  ~+  ?=,   ?        ?~   II ,~ ==,    :==    ~,~= ??  =~  ??    ?   +?~+    ?    +?     
 *           ?   ?, +?     ?I?+I   =        ++I,    :?+ ~?+  ??:~+?  ???I ?? ??   ??    +   +I +?   ?    ~?     
 *          ,, :~   ?   ,   I   +   :          ~?+, :?   ~? ~+   +?  ?:   ++???   ??    ?  ??  =?   ?    ~?     
 *          : =  =??+?: ? +I ?,  ?  =       ?,   ?? :?,  ?? ,?   ??  ?:   ??  ?=  ??    ?  +????+?  ?    ??     
 *         ,?I,   +    ?    ++ ?+? ,        +?+?+?  :??++?,  +?++?   ?:   ??  :?  ?++++?: ?+    :+  ~+????      
 *           ?    +? ?= + =? ==    ?                :?                                                          
 *            :    ~,?  ? ~?~,    ~                 ,?                                                          
 *            ,:    ~  ~?  ?     =,                                                                                       
 *             =?    +  = ?,    ??                                                                                        
 *            ?   +,  ::~+    +=  I:                                                                                      
 *          :?  ,?   ++?+?++    ?   +                                                                                     
 *         ?   +,                ?   ?,                                                                                   
 *       ,?   +                    +  ,I                                                                                  
 *       ?  ?:                      +=,?                                                                                  
 *        :~                                                                                                              
 *    @author penguin@ntfa.io
 * 
**/

 /**
 * @title SecureMerkleProof
 * @dev Secure Merkle proof verification library that prevents intermediate node attacks
 * @notice This library extends OpenZeppelin's MerkleProof with additional security measures
 */
library SecureMerkleProof {
    /**
     * @dev Verifies a Merkle proof with additional security measures
     * @param proof The Merkle proof
     * @param root The Merkle root
     * @param leaf The leaf to verify (will be hashed internally for security)
     * @return True if the proof is valid, false otherwise
     * @notice This function prevents intermediate node attacks by double-hashing leafs
     */
    function secureVerify(
        bytes32[] memory proof,
        bytes32 root,
        bytes32 leaf
    ) internal pure returns (bool) {
        // Double hash the leaf to prevent intermediate node attacks
        bytes32 hashedLeaf = keccak256(abi.encodePacked(leaf));
        return MerkleProof.verify(proof, root, hashedLeaf);
    }
    
    /**
     * @dev Verifies a Merkle proof for a leaf that's already been properly hashed
     * @param proof The Merkle proof
     * @param root The Merkle root
     * @param hashedLeaf The properly hashed leaf (keccak256(abi.encode(user, amount)))
     * @return True if the proof is valid, false otherwise
     * @notice Use this when you have already properly hashed the leaf data
     */
    function verifyHashedLeaf(
        bytes32[] memory proof,
        bytes32 root,
        bytes32 hashedLeaf
    ) internal pure returns (bool) {
        // Apply additional hashing to prevent intermediate node attacks
        bytes32 secureLeaf = keccak256(abi.encodePacked(hashedLeaf));
        return MerkleProof.verify(proof, root, secureLeaf);
    }
}

/**
 * @title MerkleEpochClaim
 * @notice Allows users to claim ERC20 tokens using Merkle proofs across multiple epochs
 * @dev Each epoch can distribute a different ERC20 token and has a deadline for clawback.
 *      The contract supports fault-tolerant epoch creation, role-based access control,
 *      and comprehensive view functions for enhanced safety and user experience.
 * @author SporkDAO
 * @custom:security-contact security@sporkdao.com
 */
contract MerkleEpochClaim is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ============ ROLE DEFINITIONS ============
    
    /// @notice Role that can create new epochs (drops)
    bytes32 public constant CREATOR_ROLE = keccak256("CREATOR_ROLE");
    
    /// @notice Role that can manage creators and perform admin functions (can also create epochs)
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    // ============ STATE VARIABLES ============

    /**
     * @notice Represents a single token distribution epoch
     * @param token The ERC20 token address being distributed
     * @param merkleRoot The Merkle tree root for this epoch's distribution
     * @param claimDeadline Unix timestamp when claims expire
     * @param totalAllocated Total amount of tokens allocated for this epoch
     * @param totalClaimed Total amount of tokens claimed so far
     * @param active Whether this epoch is currently active
     */
    struct Epoch {
        address token;           // 20 bytes
        bool active;             // 1 byte
        // 11 bytes padding
        bytes32 merkleRoot;      // 32 bytes
        uint256 claimDeadline;   // 32 bytes
        uint256 totalAllocated;  // 32 bytes
        uint256 totalClaimed;    // 32 bytes
    }
    
    /// @notice Maps epoch ID to epoch data
    mapping(uint256 => Epoch) public epochs;

    /// @notice Maps sequential index (1-based) to epoch ID for ordered iteration
    /// @dev Index 1 = first created epoch, index 2 = second created epoch, etc.
    mapping(uint256 => uint256) public epochIndex;

    /// @notice Maps epoch ID and user address to claimed amount
    mapping(uint256 => mapping(address => uint256)) public claimed;
    
    /// @notice Current number of epochs created (1-based counter)
    uint256 public currentEpochIndex;
    
    /// @notice Maps epoch ID to the creator address
    mapping(uint256 => address) public epochCreators;

    // ============ ROLE TRACKING MAPPINGS ============
    
    /// @notice Maps role to array of addresses that have that role
    mapping(bytes32 => address[]) public roleHolders;
    
    /// @notice Maps role to mapping of address to index in roleHolders array
    mapping(bytes32 => mapping(address => uint256)) public roleHolderIndex;
    
    /// @notice Maps role to count of holders
    mapping(bytes32 => uint256) public roleHolderCount;

    // ============ ROLE TRACKING HELPER FUNCTIONS ============
    
    /**
     * @notice Internal function to add a role holder to tracking
     * @param role The role to add
     * @param account The account to add
     */
    function _addRoleHolder(bytes32 role, address account) internal {
        if (roleHolderIndex[role][account] == 0) {
            roleHolders[role].push(account);
            roleHolderIndex[role][account] = roleHolders[role].length;
            roleHolderCount[role]++;
        }
    }
    
    /**
     * @notice Internal function to remove a role holder from tracking
     * @param role The role to remove
     * @param account The account to remove
     */
    function _removeRoleHolder(bytes32 role, address account) internal {
        uint256 index = roleHolderIndex[role][account];
        if (index > 0) {
            uint256 lastIndex = roleHolders[role].length;
            if (index != lastIndex) {
                address lastAccount = roleHolders[role][lastIndex - 1];
                roleHolders[role][index - 1] = lastAccount;
                roleHolderIndex[role][lastAccount] = index;
            }
            roleHolders[role].pop();
            roleHolderIndex[role][account] = 0;
            roleHolderCount[role]--;
        }
    }



    /**
     * @notice Emitted when a new epoch is created
     * @param epochId The unique identifier for this epoch
     * @param creator The address that created this epoch
     * @param token The ERC20 token being distributed
     * @param merkleRoot The Merkle tree root for this epoch
     * @param claimDeadline When claims expire for this epoch
     * @param totalAllocated Total tokens allocated for this epoch
     */
    event EpochCreated(
        uint256 indexed epochId, 
        address indexed creator,
        address indexed token,
        bytes32 merkleRoot, 
        uint256 claimDeadline, 
        uint256 totalAllocated
    );
    
    /**
     * @notice Emitted when a user successfully claims tokens
     * @param epochId The epoch from which tokens were claimed
     * @param user The address that claimed the tokens
     * @param amount The amount of tokens claimed
     */
    event Claimed(uint256 indexed epochId, address indexed user, uint256 amount);
    event EpochDeactivated(uint256 indexed epochId, address indexed token);
    event TokensClawedBack(uint256 indexed epochId, address indexed token, uint256 amount);
    event DustRecovered(address indexed token, uint256 dustAmount);
    event EmergencyRecoveryCompleted(
        address indexed token, 
        uint256 totalRecovered, 
        uint256 dustRecovered
    );
    
    /**
     * @notice Emitted when a creator role is granted
     * @param account The account that was granted the creator role
     * @param granter The account that granted the role
     */
    event CreatorRoleGranted(address indexed account, address indexed granter);
    
    /**
     * @notice Emitted when a creator role is revoked
     * @param account The account that had the creator role revoked
     * @param revoker The account that revoked the role
     */
    event CreatorRoleRevoked(address indexed account, address indexed revoker);
    
    /**
     * @notice Emitted when an admin role is granted
     * @param account The account that was granted the admin role
     * @param granter The account that granted the role
     */
    event AdminRoleGranted(address indexed account, address indexed granter);

    /**
     * @notice Emitted when an Admin role is revoked
     * @param account The account that had the admin role revoked
     * @param revoker The account that revoked the role
     */
    event AdminRoleRevoked(address indexed account, address indexed revoker);
    
    /**
     * @notice Emitted when ownership is transferred
     * @param previousOwner The previous owner address
     * @param newOwner The new owner address
     */
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    
    /**
     * @notice Emitted when epoch deadline is updated
     * @param epochId The epoch ID
     * @param oldDeadline The previous deadline
     * @param newDeadline The new deadline
     */
    event EpochDeadlineUpdated(uint256 indexed epochId, uint256 oldDeadline, uint256 newDeadline);
    
    /**
     * @notice Emitted when epoch allocation is updated
     * @param epochId The epoch ID
     * @param oldAllocation The previous allocation
     * @param newAllocation The new allocation
     */
    event EpochAllocationUpdated(uint256 indexed epochId, uint256 oldAllocation, uint256 newAllocation);
    
    /**
     * @notice Emitted when an epoch is paused
     * @param epochId The epoch ID
     * @param token The token address
     */
    event EpochPaused(uint256 indexed epochId, address indexed token);
    
    /**
     * @notice Emitted when an epoch is unpaused
     * @param epochId The epoch ID
     * @param token The token address
     */
    event EpochUnpaused(uint256 indexed epochId, address indexed token);

    /**
     * @notice Initializes the contract with role-based access control
     * @param initialOwner The address that will be the owner and have all roles initially
     */
    constructor(address initialOwner) {
        if (initialOwner == address(0)) {
            revert("Invalid initial owner");
        }
        
        // Grant all roles to the initial owner
        _grantRole(DEFAULT_ADMIN_ROLE, initialOwner);
        _grantRole(ADMIN_ROLE, initialOwner);
        _grantRole(CREATOR_ROLE, initialOwner);
        
        // Add to role tracking
        _addRoleHolder(DEFAULT_ADMIN_ROLE, initialOwner);
        _addRoleHolder(ADMIN_ROLE, initialOwner);
        _addRoleHolder(CREATOR_ROLE, initialOwner);
    }

    /**
     * @notice Creates a new token distribution epoch
     * @dev Transfers tokens from the caller to the contract and sets up the epoch
     * @param epochId Unique identifier for this epoch
     * @param token ERC20 token address to distribute
     * @param merkleRoot Merkle tree root for claim validation
     * @param claimDeadline Unix timestamp when claims expire
     * @param totalAllocated Total amount of tokens to allocate for this epoch
     * @custom:requirement caller must have CREATOR_ROLE
     * @custom:requirement token must not be zero address
     * @custom:requirement merkleRoot must not be zero
     * @custom:requirement claimDeadline must be in the future
     * @custom:requirement totalAllocated must be greater than zero
     * @custom:requirement epochId must not already exist
     * @custom:requirement caller must have sufficient token allowance and balance
     */
    function createEpoch(
        uint256 epochId,
        address token,
        bytes32 merkleRoot,
        uint256 claimDeadline,
        uint256 totalAllocated
    ) public {
        // Allow both CREATOR_ROLE and ADMIN_ROLE to create epochs
        require(
            hasRole(CREATOR_ROLE, msg.sender) || hasRole(ADMIN_ROLE, msg.sender),
            "Must have creator or admin role"
        );
        require(token != address(0), "Invalid token address");
        require(merkleRoot != bytes32(0), "Invalid merkle root");
        require(claimDeadline > block.timestamp, "Deadline must be in future");
        require(totalAllocated > 0, "Must allocate tokens");
        require(epochs[epochId].merkleRoot == bytes32(0), "Epoch already exists");

        // Check allowance and balance before proceeding
        uint256 allowance = IERC20(token).allowance(msg.sender, address(this));
        uint256 balance = IERC20(token).balanceOf(msg.sender);
        
        require(allowance >= totalAllocated, "Insufficient allowance");
        require(balance >= totalAllocated, "Insufficient balance");

        currentEpochIndex++;
        epochIndex[currentEpochIndex] = epochId;
        
        epochs[epochId] = Epoch({
            token: token,
            merkleRoot: merkleRoot,
            claimDeadline: claimDeadline,
            totalAllocated: totalAllocated,
            totalClaimed: 0,
            active: true
        });
        
        // Track the creator of this epoch
        epochCreators[epochId] = msg.sender;

        IERC20(token).safeTransferFrom(msg.sender, address(this), totalAllocated);

        emit EpochCreated(epochId, msg.sender, token, merkleRoot, claimDeadline, totalAllocated);
    }

    /**
     * @notice Claims tokens from an active epoch using Merkle proof
     * @dev Validates the Merkle proof and transfers tokens to the caller
     * @param epochId The epoch ID to claim from
     * @param amount The amount of tokens to claim
     * @param merkleProof The Merkle proof validating the claim
     * @custom:requirement epoch must be active
     * @custom:requirement epoch must exist
     * @custom:requirement claim must be within deadline
     * @custom:requirement user must not have already claimed
     * @custom:requirement Merkle proof must be valid
     * @custom:requirement claim amount must not exceed available allocation
     */
    function claim(
        uint256 epochId,
        uint256 amount,
        bytes32[] calldata merkleProof
    ) public nonReentrant {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.active, "Epoch not active");
        require(epoch.merkleRoot != bytes32(0), "Epoch not created");
        require(block.timestamp <= epoch.claimDeadline, "Claim period expired");
        require(claimed[epochId][msg.sender] == 0, "Already claimed");
        
        // Create properly hashed leaf to prevent intermediate node attacks
        bytes32 hashedLeaf = keccak256(abi.encode(msg.sender, amount));
        require(SecureMerkleProof.verifyHashedLeaf(merkleProof, epoch.merkleRoot, hashedLeaf), "Invalid proof");
        require(epoch.totalClaimed + amount <= epoch.totalAllocated, "Claim amount exhausted");
        
        claimed[epochId][msg.sender] = amount;
        epoch.totalClaimed += amount;
        
        IERC20(epoch.token).safeTransfer(msg.sender, amount);
        
        emit Claimed(epochId, msg.sender, amount);
    }

    /**
     * @notice Claws back unclaimed tokens from an inactive epoch
     * @dev Transfers unclaimed tokens back to the epoch creator
     * @param epochId The epoch ID to claw back from
     * @custom:requirement epoch must be inactive
     * @custom:requirement epoch must exist
     * @custom:requirement there must be unclaimed tokens to claw back
     */
    function clawback(uint256 epochId) public onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(!epoch.active, "Epoch is still active");
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        
        uint256 unclaimedAmount = epoch.totalAllocated - epoch.totalClaimed;
        require(unclaimedAmount > 0, "Nothing to claw back");
        
        // Transfer tokens back to the epoch creator
        address creator = epochCreators[epochId];
        IERC20(epoch.token).safeTransfer(creator, unclaimedAmount);
        
        // Update totalClaimed to prevent double clawback
        epoch.totalClaimed = epoch.totalAllocated;
        
        emit TokensClawedBack(epochId, epoch.token, unclaimedAmount);
    }

    /**
     * @notice Deactivates an epoch after its deadline has passed
     * @dev Sets the epoch as inactive, preventing further claims
     * @param epochId The epoch ID to deactivate
     * @custom:requirement epoch must be currently active
     * @custom:requirement claim deadline must have passed
     * @custom:requirement epoch must exist
     */
    function deactivateEpoch(uint256 epochId) public onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];

        require(epoch.active, "Epoch already inactive");
        require(block.timestamp > epoch.claimDeadline, "Deadline not passed");
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");

        epochs[epochId].active = false;

        emit EpochDeactivated(epochId, epoch.token);
    }

    /**
     * @notice Deactivates an epoch and immediately claws back unclaimed tokens
     * @dev Combines deactivateEpoch and clawback operations
     * @param epochId The epoch ID to deactivate and claw back from
     * @custom:requirement epoch must be active and deadline must have passed
     * @custom:requirement epoch must exist
     * @custom:requirement there must be unclaimed tokens to claw back
     */
    function deactivateEpochAndClawback(uint256 epochId) public onlyRole(ADMIN_ROLE) {
        deactivateEpoch(epochId);
        clawback(epochId);  
    }

    /**
     * @notice Deactivates and claws back all active epochs for a specific token
     * @dev Iterates through all epochs and processes those using the specified token
     * @param token The token address to process epochs for
     * @custom:requirement token must not be zero address
     * @custom:requirement epochs must be active and deadline must have passed
     */
    function deactivateEpochAndClawbackByToken(address token) public onlyRole(ADMIN_ROLE) {
        require(token != address(0), "Invalid token address");

        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            uint256 eid = epochIndex[i];
            Epoch storage ep = epochs[eid];
            if (ep.active && ep.token == token) {
                deactivateEpochAndClawback(eid);
            }
        }
    }

    /**
     * @notice Returns comprehensive information about a specific epoch
     * @param epochId The epoch ID to query
     * @return token The token address for this epoch
     * @return merkleRoot The Merkle root for claim validation
     * @return claimDeadline Unix timestamp when claims expire
     * @return totalAllocated Total amount of tokens allocated
     * @return totalClaimed Total amount of tokens claimed so far
     * @return active Whether the epoch is currently active
     * @return unclaimed Amount of unclaimed tokens remaining
     */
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

    /**
     * @notice Checks if a user has claimed from a specific epoch
     * @param epochId The epoch ID to check
     * @param user The user address to check
     * @return True if the user has claimed from this epoch
     */
    function hasClaimed(uint256 epochId, address user) external view returns (bool) {
        return claimed[epochId][user] > 0;
    }

    /**
     * @notice Returns the amount a user has claimed from a specific epoch
     * @param epochId The epoch ID to check
     * @param user The user address to check
     * @return The amount of tokens claimed by the user (0 if not claimed)
     */
    function getClaimedAmount(uint256 epochId, address user) external view returns (uint256) {
        return claimed[epochId][user];
    }

    /**
     * @notice Returns the token address for a specific epoch
     * @param epochId The epoch ID to query
     * @return The token address used in this epoch
     */
    function getEpochToken(uint256 epochId) external view returns (address) {
        return epochs[epochId].token;
    }

    /**
     * @notice Returns the current number of epochs created
     * @return The total number of epochs created (1-based counter)
     */
    function getCurrentEpochIndex() external view returns (uint256) {
        return currentEpochIndex;
    }

    /**
     * @notice Returns the next available epoch ID for creation
     * @dev Fault-tolerant function that finds the next available ID even with out-of-order creation
     * @return The next available epoch ID
     */
    function getNextEpochId() external view returns (uint256) {
        if (currentEpochIndex == 0) {
            return 1;
        }
        
        // Start from the highest epoch ID + 1 for fault tolerance
        // Check for overflow
        uint256 highestEpochId = epochIndex[currentEpochIndex];
        if (highestEpochId == type(uint256).max) {
            return 0; // No available ID due to overflow
        }
        uint256 nextEpochId = highestEpochId + 1;
        
        // Find the next available ID (fault-tolerant for out-of-order creation)
        // Add safety limit to prevent infinite loops
        uint256 maxIterations = 10000;
        uint256 iterations = 0;
        
        while (epochs[nextEpochId].merkleRoot != bytes32(0) && iterations < maxIterations) {
            nextEpochId++;
            iterations++;
        }
        
        // If we hit the limit, return 0 to indicate no available ID
        if (iterations >= maxIterations) {
            return 0;
        }
        
        return nextEpochId;
    }

    /**
     * @notice Emergency function to deactivate an epoch regardless of deadline
     * @dev Emergency deactivation that bypasses deadline restrictions
     * @param epochId The epoch ID to emergency deactivate
     * @custom:requirement epoch must be currently active
     * @custom:requirement epoch must exist
     * @custom:requirement caller must have ADMIN_ROLE
     */
    function emergencyDeactivateEpoch(uint256 epochId) public onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];

        require(epoch.active, "Epoch already inactive");
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");

        epochs[epochId].active = false;

        emit EpochDeactivated(epochId, epoch.token);
    }

    /**
     * @notice Emergency function to deactivate and clawback an epoch regardless of deadline
     * @dev Emergency deactivation and clawback that bypasses deadline restrictions
     * @param epochId The epoch ID to emergency deactivate and clawback
     * @custom:requirement epoch must be currently active
     * @custom:requirement epoch must exist
     * @custom:requirement caller must have ADMIN_ROLE
     */
    function emergencyDeactivateEpochAndClawback(uint256 epochId) public onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        
        // Emergency deactivate if active (bypasses deadline)
        if (epoch.active) {
            epochs[epochId].active = false;
            emit EpochDeactivated(epochId, epoch.token);
        }
        
        // Clawback regardless of whether it was active or inactive
        uint256 unclaimedAmount = epoch.totalAllocated - epoch.totalClaimed;
        if (unclaimedAmount > 0) {
            // Transfer tokens back to the epoch creator
            address creator = epochCreators[epochId];
            IERC20(epoch.token).safeTransfer(creator, unclaimedAmount);
            epochs[epochId].totalClaimed = epoch.totalAllocated; // Prevent double clawback
            emit TokensClawedBack(epochId, epoch.token, unclaimedAmount);
        }
    }

    /**
     * @notice Emergency function to deactivate and clawback all epochs for a specific token
     * @dev Handles both active and inactive epochs in a single transaction
     * @param token The token address to process epochs for
     * @custom:requirement token must not be zero address
     * @custom:requirement caller must have ADMIN_ROLE
     */
    function emergencyDeactivateEpochAndClawbackByToken(address token) public onlyRole(ADMIN_ROLE) {
        require(token != address(0), "Invalid token address");

        // Add gas limit protection
        uint256 maxIterations = 100; // Limit to prevent gas limit attacks
        uint256 iterations = 0;
        
        for (uint256 i = 1; i <= currentEpochIndex && iterations < maxIterations; i++) {
            uint256 eid = epochIndex[i];
            Epoch storage ep = epochs[eid];
            
            // Only process epochs that exist and match the token
            if (ep.merkleRoot != bytes32(0) && ep.token == token) {
                // If epoch is active, emergency deactivate it (bypasses deadline)
                if (ep.active) {
                    epochs[eid].active = false;
                    emit EpochDeactivated(eid, ep.token);
                }
                
                // Now clawback regardless of whether it was active or inactive
                uint256 unclaimedAmount = ep.totalAllocated - ep.totalClaimed;
                if (unclaimedAmount > 0) {
                    // Transfer tokens back to the epoch creator
                    address creator = epochCreators[eid];
                    IERC20(ep.token).safeTransfer(creator, unclaimedAmount);
                    epochs[eid].totalClaimed = ep.totalAllocated; // Prevent double clawback
                    emit TokensClawedBack(eid, ep.token, unclaimedAmount);
                }
            }
            iterations++;
        }
    }

    /**
     * @notice Emergency function to recover all tokens of a specific type
     * @dev Deactivates and claws back all active epochs for the token, then recovers any remaining dust
     * @param token The token address to recover
     * @custom:requirement token must not be zero address
     * @custom:requirement caller must be the owner
     */
    function emergencyTokenRecovery(address token) external nonReentrant onlyRole(ADMIN_ROLE) {
        require(token != address(0), "Invalid token");
        
        uint256 balanceBefore = IERC20(token).balanceOf(address(this));
        
        // First pass: emergency deactivate and clawback all active epochs with this token
        emergencyDeactivateEpochAndClawbackByToken(token);
        
        // Second pass: collect any remaining dust (bad bookkeeping)
        uint256 balanceAfter = IERC20(token).balanceOf(address(this));
        uint256 dustRecovered = balanceAfter;
        
        if (dustRecovered > 0) {
            IERC20(token).safeTransfer(msg.sender, dustRecovered);
            emit DustRecovered(token, dustRecovered);
        }
        
        uint256 totalRecovered = balanceBefore - balanceAfter + dustRecovered;
        emit EmergencyRecoveryCompleted(token, totalRecovered, dustRecovered);
    }

    // ============ SAFETY & USABILITY VIEW FUNCTIONS ============

    /**
     * @notice Check if a user can claim from an epoch (pre-claim validation)
     * @dev Validates all claim conditions without executing the claim
     * @param epochId The epoch ID to check
     * @param user The user address to check
     * @param amount The amount they want to claim
     * @return canUserClaim True if user can claim
     * @return reason Reason why they can't claim (if applicable)
     */
    function canClaim(uint256 epochId, address user, uint256 amount) external view returns (bool canUserClaim, string memory reason) {
        Epoch memory epoch = epochs[epochId];
        
        if (epoch.merkleRoot == bytes32(0)) {
            return (false, "Epoch does not exist");
        }
        if (!epoch.active) {
            return (false, "Epoch not active");
        }
        if (block.timestamp > epoch.claimDeadline) {
            return (false, "Claim period expired");
        }
        if (claimed[epochId][user] > 0) {
            return (false, "Already claimed");
        }
        if (epoch.totalClaimed + amount > epoch.totalAllocated) {
            return (false, "Claim amount exhausted");
        }
        
        return (true, "");
    }

    /**
     * @notice Validate Merkle proof without claiming (dry run)
     * @dev Tests if a Merkle proof is valid for a specific claim without executing it
     * @param epochId The epoch ID to validate against
     * @param user The user address
     * @param amount The amount to validate
     * @param merkleProof The Merkle proof to validate
     * @return isValid True if proof is valid
     */
    function validateMerkleProof(
        uint256 epochId,
        address user,
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external view returns (bool isValid) {
        Epoch memory epoch = epochs[epochId];
        
        if (epoch.merkleRoot == bytes32(0)) {
            return false;
        }
        
        // Create properly hashed leaf to prevent intermediate node attacks
        bytes32 hashedLeaf = keccak256(abi.encode(user, amount));
        return SecureMerkleProof.verifyHashedLeaf(merkleProof, epoch.merkleRoot, hashedLeaf);
    }

    /**
     * @notice Get comprehensive claim eligibility information for a user and epoch
     * @dev Returns all relevant status information in a single call
     * @param epochId The epoch ID to check
     * @param user The user address to check
     * @return exists True if epoch exists
     * @return active True if epoch is active
     * @return deadlinePassed True if deadline has passed
     * @return alreadyClaimed True if user already claimed
     * @return canUserClaim True if user can claim
     * @return timeRemaining Seconds until deadline (0 if passed)
     */
    function getClaimEligibility(uint256 epochId, address user) external view returns (
        bool exists,
        bool active,
        bool deadlinePassed,
        bool alreadyClaimed,
        bool canUserClaim,
        uint256 timeRemaining
    ) {
        Epoch memory epoch = epochs[epochId];
        
        exists = epoch.merkleRoot != bytes32(0);
        active = epoch.active;
        deadlinePassed = block.timestamp > epoch.claimDeadline;
        alreadyClaimed = claimed[epochId][user] > 0;
        
        canUserClaim = exists && active && !deadlinePassed && !alreadyClaimed;
        timeRemaining = deadlinePassed ? 0 : (epoch.claimDeadline - block.timestamp);
    }

    /**
     * @notice Get all active epoch IDs
     * @dev Returns an array of all currently active epoch IDs
     * @return activeEpochIds Array of active epoch IDs
     */
    function getActiveEpochs() external view returns (uint256[] memory activeEpochIds) {
        // Use a single loop to avoid race conditions
        uint256[] memory tempArray = new uint256[](currentEpochIndex);
        uint256 count = 0;
        
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochs[epochIndex[i]].active) {
                tempArray[count] = epochIndex[i];
                count++;
            }
        }
        
        // Create final array with correct size
        activeEpochIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            activeEpochIds[i] = tempArray[i];
        }
    }

    /**
     * @notice Get all epochs a user can claim from
     * @dev Returns epochs that are active, within deadline, and user hasn't claimed from
     * @param user The user address to check
     * @return claimableEpochs Array of epoch IDs user can claim from
     */
    function getClaimableEpochs(address user) external view returns (uint256[] memory claimableEpochs) {
        uint256 count = 0;
        
        // Count claimable epochs
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            uint256 epochId = epochIndex[i];
            Epoch memory epoch = epochs[epochId];
            
            if (epoch.active && 
                block.timestamp <= epoch.claimDeadline && 
                claimed[epochId][user] == 0) {
                count++;
            }
        }
        
        // Populate array
        claimableEpochs = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            uint256 epochId = epochIndex[i];
            Epoch memory epoch = epochs[epochId];
            
            if (epoch.active && 
                block.timestamp <= epoch.claimDeadline && 
                claimed[epochId][user] == 0) {
                claimableEpochs[index] = epochId;
                index++;
            }
        }
    }

    /**
     * @notice Get time remaining until epoch deadline
     * @dev Returns seconds until deadline, or 0 if deadline has passed or epoch doesn't exist
     * @param epochId The epoch ID to check
     * @return timeRemaining Seconds until deadline (0 if passed or epoch doesn't exist)
     */
    function getTimeUntilDeadline(uint256 epochId) external view returns (uint256 timeRemaining) {
        Epoch memory epoch = epochs[epochId];
        
        if (epoch.merkleRoot == bytes32(0)) {
            return 0; // Epoch doesn't exist
        }
        
        if (block.timestamp >= epoch.claimDeadline) {
            return 0; // Deadline passed
        }
        
        return epoch.claimDeadline - block.timestamp;
    }

    // ============ ROLE MANAGEMENT FUNCTIONS ============

    /**
     * @notice Grants creator role to an account
     * @dev Only accounts with ADMIN_ROLE can grant creator roles
     * @param account The account to grant the creator role to
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement account must not be zero address
     */
    function grantCreatorRole(address account) external onlyRole(ADMIN_ROLE) {
        if (account == address(0)) {
            revert("Invalid account address");
        }
        _grantRole(CREATOR_ROLE, account);
        _addRoleHolder(CREATOR_ROLE, account);
        emit CreatorRoleGranted(account, msg.sender);
    }

    /**
     * @notice Revokes creator role from an account
     * @dev Only accounts with ADMIN_ROLE can revoke creator roles
     * @param account The account to revoke the creator role from
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement account must not be zero address
     */
    function revokeCreatorRole(address account) external onlyRole(ADMIN_ROLE) {
        if (account == address(0)) {
            revert("Invalid account address");
        }
        _revokeRole(CREATOR_ROLE, account);
        _removeRoleHolder(CREATOR_ROLE, account);
        emit CreatorRoleRevoked(account, msg.sender);
    }

    /**
     * @notice Grants admin role to an account
     * @dev Only accounts with DEFAULT_ADMIN_ROLE can grant admin roles
     * @param account The account to grant the admin role to
     * @custom:requirement caller must have DEFAULT_ADMIN_ROLE
     * @custom:requirement account must not be zero address
     */
    function grantAdminRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == address(0)) {
            revert("Invalid account address");
        }
        _grantRole(ADMIN_ROLE, account);
        _addRoleHolder(ADMIN_ROLE, account);
        emit AdminRoleGranted(account, msg.sender);  

    }

    /**
     * @notice Revokes admin role from an account
     * @dev Only accounts with DEFAULT_ADMIN_ROLE can revoke admin roles
     * @param account The account to revoke the admin role from
     * @custom:requirement caller must have DEFAULT_ADMIN_ROLE
     * @custom:requirement account must not be zero address
     */
    function revokeAdminRole(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == address(0)) {
            revert("Invalid account address");
        }
        _revokeRole(ADMIN_ROLE, account);
        _removeRoleHolder(ADMIN_ROLE, account);
        emit AdminRoleRevoked(account, msg.sender);
    }

    /**
     * @notice Transfers ownership to a new address
     * @dev Transfers DEFAULT_ADMIN_ROLE from caller to new owner
     * @param newOwner The address to transfer ownership to
     * @custom:requirement caller must have DEFAULT_ADMIN_ROLE
     * @custom:requirement newOwner must not be zero address
     * @custom:requirement newOwner must not be the current owner
     */
    function transferOwnership(address newOwner) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newOwner == address(0)) {
            revert("Invalid new owner address");
        }
        if (newOwner == msg.sender) {
            revert("Cannot transfer to self");
        }
        
        // Grant DEFAULT_ADMIN_ROLE to new owner
        _grantRole(DEFAULT_ADMIN_ROLE, newOwner);
        _addRoleHolder(DEFAULT_ADMIN_ROLE, newOwner);
        
        // Revoke DEFAULT_ADMIN_ROLE from current owner
        _revokeRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _removeRoleHolder(DEFAULT_ADMIN_ROLE, msg.sender);
        
        emit OwnershipTransferred(msg.sender, newOwner);
    }

    // ============ EPOCH MANAGEMENT FUNCTIONS ============

    /**
     * @notice Updates the deadline for an existing epoch
     * @dev Allows admin to extend or reduce claim deadline
     * @param epochId The epoch ID to update
     * @param newDeadline The new deadline timestamp
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement epoch must exist
     * @custom:requirement new deadline must be in the future
     */
    function updateEpochDeadline(uint256 epochId, uint256 newDeadline) external onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        require(newDeadline > block.timestamp, "New deadline must be in future");
        
        uint256 oldDeadline = epoch.claimDeadline;
        epoch.claimDeadline = newDeadline;
        
        emit EpochDeadlineUpdated(epochId, oldDeadline, newDeadline);
    }

    /**
     * @notice Updates the total allocated amount for an existing epoch
     * @dev Allows admin to increase allocation (cannot decrease below claimed amount)
     * @param epochId The epoch ID to update
     * @param newTotalAllocated The new total allocated amount
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement epoch must exist
     * @custom:requirement new total must be >= current claimed amount
     */
    function updateEpochAllocation(uint256 epochId, uint256 newTotalAllocated) external onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        require(newTotalAllocated > epoch.totalAllocated, "Can only increase allocation");
        require(newTotalAllocated > 0, "Allocation must be greater than zero");
        
        uint256 oldAllocation = epoch.totalAllocated;
        uint256 difference = newTotalAllocated - oldAllocation;
        
        // If increasing allocation, transfer additional tokens from admin
        if (difference > 0) {
            IERC20(epoch.token).safeTransferFrom(msg.sender, address(this), difference);
        }
        
        epoch.totalAllocated = newTotalAllocated;
        
        emit EpochAllocationUpdated(epochId, oldAllocation, newTotalAllocated);
    }

    /**
     * @notice Pauses an active epoch (temporarily stops claims)
     * @dev Sets epoch as inactive without affecting deadline
     * @param epochId The epoch ID to pause
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement epoch must exist and be active
     */
    function pauseEpoch(uint256 epochId) external onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        require(epoch.active, "Epoch already inactive");
        
        epoch.active = false;
        
        emit EpochPaused(epochId, epoch.token);
    }

    /**
     * @notice Unpauses an inactive epoch (resumes claims)
     * @dev Sets epoch as active if deadline hasn't passed
     * @param epochId The epoch ID to unpause
     * @custom:requirement caller must have ADMIN_ROLE
     * @custom:requirement epoch must exist and be inactive
     * @custom:requirement deadline must not have passed
     */
    function unpauseEpoch(uint256 epochId) external onlyRole(ADMIN_ROLE) {
        Epoch storage epoch = epochs[epochId];
        
        require(epoch.merkleRoot != bytes32(0), "Epoch does not exist");
        require(!epoch.active, "Epoch already active");
        require(block.timestamp <= epoch.claimDeadline, "Deadline has passed");
        
        epoch.active = true;
        
        emit EpochUnpaused(epochId, epoch.token);
    }

    // ============ VIEW FUNCTIONS FOR ROLE MANAGEMENT ============

    /**
     * @notice Returns the creator of a specific epoch
     * @param epochId The epoch ID to query
     * @return The address that created this epoch
     */
    function getEpochCreator(uint256 epochId) external view returns (address) {
        return epochCreators[epochId];
    }

    /**
     * @notice Returns all epochs created by a specific address
     * @param creator The creator address to query
     * @return epochIds Array of epoch IDs created by this address
     */
    function getEpochsByCreator(address creator) external view returns (uint256[] memory epochIds) {
        // Use a single loop to avoid race conditions
        uint256[] memory tempArray = new uint256[](currentEpochIndex);
        uint256 count = 0;
        
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochCreators[epochIndex[i]] == creator) {
                tempArray[count] = epochIndex[i];
                count++;
            }
        }
        
        // Create final array with correct size
        epochIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            epochIds[i] = tempArray[i];
        }
    }

    /**
     * @notice Returns the number of epochs created by a specific address
     * @param creator The creator address to query
     * @return The number of epochs created by this address
     */
    function getEpochCountByCreator(address creator) external view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochCreators[epochIndex[i]] == creator) {
                count++;
            }
        }
        return count;
    }

    // ============ ROLE LOOKUP FUNCTIONS ============

    /**
     * @notice Returns all addresses that have the admin role
     * @return adminAddresses Array of addresses with ADMIN_ROLE
     */
    function getAdminAddresses() external view returns (address[] memory adminAddresses) {
        return roleHolders[ADMIN_ROLE];
    }

    /**
     * @notice Returns all addresses that have the creator role
     * @return creatorAddresses Array of addresses with CREATOR_ROLE
     */
    function getCreatorAddresses() external view returns (address[] memory creatorAddresses) {
        return roleHolders[CREATOR_ROLE];
    }

    /**
     * @notice Returns all addresses that have the owner role
     * @return ownerAddresses Array of addresses with DEFAULT_ADMIN_ROLE
     */
    function getOwnerAddresses() external view returns (address[] memory ownerAddresses) {
        return roleHolders[DEFAULT_ADMIN_ROLE];
    }

    /**
     * @notice Checks if an address has admin role
     * @param account The address to check
     * @return True if the address has ADMIN_ROLE
     */
    function isAdmin(address account) external view returns (bool) {
        return hasRole(ADMIN_ROLE, account);
    }

    /**
     * @notice Checks if an address has creator role
     * @param account The address to check
     * @return True if the address has CREATOR_ROLE
     */
    function isCreator(address account) external view returns (bool) {
        return hasRole(CREATOR_ROLE, account);
    }

    /**
     * @notice Checks if an address has default admin role (owner)
     * @param account The address to check
     * @return True if the address has DEFAULT_ADMIN_ROLE
     */
    function isOwner(address account) external view returns (bool) {
        return hasRole(DEFAULT_ADMIN_ROLE, account);
    }

    /**
     * @notice Returns comprehensive role information for an address
     * @param account The address to check
     * @return isAdminRole True if has ADMIN_ROLE
     * @return isCreatorRole True if has CREATOR_ROLE
     * @return isOwnerRole True if has DEFAULT_ADMIN_ROLE
     * @return epochCount Number of epochs created by this address
     */
    function getRoleInfo(address account) external view returns (
        bool isAdminRole,
        bool isCreatorRole,
        bool isOwnerRole,
        uint256 epochCount
    ) {
        isAdminRole = hasRole(ADMIN_ROLE, account);
        isCreatorRole = hasRole(CREATOR_ROLE, account);
        isOwnerRole = hasRole(DEFAULT_ADMIN_ROLE, account);
        
        // Calculate epoch count inline to avoid forward reference
        uint256 count = 0;
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochCreators[epochIndex[i]] == account) {
                count++;
            }
        }
        epochCount = count;
    }

    /**
     * @notice Returns all role holders for a specific role
     * @param role The role to query (ADMIN_ROLE, CREATOR_ROLE, DEFAULT_ADMIN_ROLE)
     * @return roleHoldersArray Array of addresses with the specified role
     */
    function getRoleHolders(bytes32 role) external view returns (address[] memory roleHoldersArray) {
        return roleHolders[role];
    }

    /**
     * @notice Returns the count of addresses with a specific role
     * @param role The role to query
     * @return count Number of addresses with the specified role
     */
    function getRoleHolderCount(bytes32 role) external view returns (uint256 count) {
        return roleHolderCount[role];
    }

    /**
     * @notice Returns role information for all roles
     * @return adminCount Number of admin addresses
     * @return creatorCount Number of creator addresses  
     * @return ownerCount Number of owner addresses
     * @return totalEpochs Total number of epochs created
     */
    function getGlobalRoleInfo() external view returns (
        uint256 adminCount,
        uint256 creatorCount,
        uint256 ownerCount,
        uint256 totalEpochs
    ) {
        adminCount = roleHolderCount[ADMIN_ROLE];
        creatorCount = roleHolderCount[CREATOR_ROLE];
        ownerCount = roleHolderCount[DEFAULT_ADMIN_ROLE];
        totalEpochs = currentEpochIndex;
    }

    // ============ CRITICAL QUALITY OF LIFE FUNCTIONS ============

    /**
     * @notice Get contract version and basic info
     * @return version Contract version
     * @return totalEpochs Total epochs created
     * @return totalAdmins Number of admins
     * @return totalCreators Number of creators
     */
    function getContractInfo() external view returns (
        string memory version,
        uint256 totalEpochs,
        uint256 totalAdmins,
        uint256 totalCreators
    ) {
        version = "1.0.0";
        totalEpochs = currentEpochIndex;
        totalAdmins = roleHolderCount[ADMIN_ROLE];
        totalCreators = roleHolderCount[CREATOR_ROLE];
    }

    /**
     * @notice Check if contract is paused (no epochs can be created)
     * @dev This is a placeholder for future pause functionality
     * @return isPaused Always returns false (no pause functionality implemented)
     */
    function paused() external pure returns (bool isPaused) {
        return false; // No pause functionality implemented
    }

    /**
     * @notice Get all epochs for a specific token
     * @param token The token address to query
     * @return epochIds Array of epoch IDs using this token
     */
    function getEpochsByToken(address token) external view returns (uint256[] memory epochIds) {
        // Use a single loop to avoid race conditions
        uint256[] memory tempArray = new uint256[](currentEpochIndex);
        uint256 count = 0;
        
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochs[epochIndex[i]].token == token) {
                tempArray[count] = epochIndex[i];
                count++;
            }
        }
        
        // Create final array with correct size
        epochIds = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            epochIds[i] = tempArray[i];
        }
    }

    /**
     * @notice Get total value locked across all epochs for a token
     * @param token The token address to query
     * @return totalAllocated Total tokens allocated across all epochs
     * @return totalClaimed Total tokens claimed across all epochs
     * @return totalUnclaimed Total unclaimed tokens across all epochs
     */
    function getTokenStats(address token) external view returns (
        uint256 totalAllocated,
        uint256 totalClaimed,
        uint256 totalUnclaimed
    ) {
        for (uint256 i = 1; i <= currentEpochIndex; i++) {
            if (epochs[epochIndex[i]].token == token) {
                totalAllocated += epochs[epochIndex[i]].totalAllocated;
                totalClaimed += epochs[epochIndex[i]].totalClaimed;
            }
        }
        totalUnclaimed = totalAllocated - totalClaimed;
    }
}