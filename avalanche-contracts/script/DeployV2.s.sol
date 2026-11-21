// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Deploy} from "./Deploy.s.sol";
import {FreelaXEscrowV2} from "../src/FreelaXEscrowV2.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";

/// Deploys FreelaXEscrowV2 (owner decision R14, 2026-11-22) with the same chain guard, key policy and manifest format as
/// Deploy.s.sol; the manifest records contractVersion "2" and the fallback arbiter. Run with `--sig "runV2()"`.
/// Required environment: DEPLOY_ENVIRONMENT, ARBITER, FALLBACK_ARBITER, AUTH_SIGNER. Optional: PAUSER.
contract DeployV2 is Deploy {
    function runV2() external returns (FreelaXEscrowV2 escrow, address token) {
        string memory environment = vm.envString("DEPLOY_ENVIRONMENT");
        guard(environment, block.chainid);
        address arbiter = vm.envAddress("ARBITER");
        address fallbackArbiter = vm.envAddress("FALLBACK_ARBITER");
        address authSigner = vm.envAddress("AUTH_SIGNER");
        address pauser = vm.envOr("PAUSER", address(0));
        uint256 startBlock = block.number;

        vm.startBroadcast();
        (, address broadcaster,) = vm.readCallers();
        bool mock = keccak256(bytes(environment)) == LOCAL;
        token = mock ? address(new MockUSDC()) : FUJI_USDC;
        escrow = new FreelaXEscrowV2(broadcaster, IERC20(token), arbiter, fallbackArbiter);
        escrow.grantRole(escrow.AUTH_SIGNER_ROLE(), authSigner);
        if (pauser != address(0)) {
            escrow.grantRole(escrow.PAUSER_ROLE(), pauser);
        }
        vm.stopBroadcast();

        string memory key = "manifest";
        vm.serializeUint(key, "schemaVersion", 1);
        vm.serializeString(key, "environment", environment);
        vm.serializeUint(key, "chainId", block.chainid);
        vm.serializeAddress(key, "escrow", address(escrow));
        vm.serializeAddress(key, "token", token);
        vm.serializeString(key, "tokenKind", mock ? "MOCK" : "CIRCLE_FUJI_USDC");
        vm.serializeAddress(key, "admin", broadcaster);
        vm.serializeAddress(key, "arbiter", arbiter);
        vm.serializeAddress(key, "fallbackArbiter", fallbackArbiter);
        vm.serializeAddress(key, "authSigner", authSigner);
        vm.serializeString(key, "contractVersion", "2");
        string memory json = vm.serializeUint(key, "startBlock", startBlock);
        vm.writeJson(json, string.concat("./deployments/", environment, ".json"));
    }
}
