#!/usr/bin/env bash
# One-command LOCAL_SIMULATION deployment against an Anvil node using Anvil's UNLOCKED account (no key is passed or stored).
# Usage: ARBITER=<addr> AUTH_SIGNER=<addr> scripts/deploy-local.sh http://host.docker.internal:8545
set -euo pipefail
RPC="${1:?usage: ARBITER=<addr> AUTH_SIGNER=<addr> scripts/deploy-local.sh <anvil rpc url>}"
: "${ARBITER:?}" "${AUTH_SIGNER:?}"
cd "$(dirname "$0")/.."
# Escrow v2 (owner decision R14). FALLBACK_ARBITER defaults to Anvil account 1 (LOCAL only).
FALLBACK_ARBITER="${FALLBACK_ARBITER:-0x70997970C51812dc3A010C7d01b50e0d17dc79C8}"
DOCKER_EXTRA="-e DEPLOY_ENVIRONMENT=LOCAL_SIMULATION -e ARBITER=$ARBITER -e FALLBACK_ARBITER=$FALLBACK_ARBITER -e AUTH_SIGNER=$AUTH_SIGNER" \
  ./scripts/forge.sh "forge script script/DeployV2.s.sol --sig 'runV2()' --rpc-url $RPC --unlocked --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --broadcast"
echo "manifest: deployments/LOCAL_SIMULATION.json"
