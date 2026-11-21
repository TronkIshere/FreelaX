# FreelaXEscrowV2 on Fuji: deployment by the owner

Owner decisions 2026-11-22 (PROJECT_STATUS "Owner decision (2026-11-22, second)"): the owner signs the deployment with their own
keystore; ARBITER is the owner's deploy wallet; FALLBACK_ARBITER and AUTH_SIGNER are two further wallets the owner creates; the
gateway may load the AUTH_SIGNER keystore on AVALANCHE_FUJI only (M2 amended for that role only). Claude never sees a key, a
password or a mnemonic. Testnet only: chain 43113, testnet AVAX, Circle test USDC `0x5425890298aed601595a70AB815c96711a31Bc65`.

Run every command that asks for a password **in your own terminal** (Git Bash), not through the Claude session: the prompts
need a real terminal, and the password must not land in the conversation. Commands without a secret can be run with `! <command>`.

## 0. Variables (Git Bash, from the repository root)
```bash
export MSYS_NO_PATHCONV=1
FOUNDRY=ghcr.io/foundry-rs/foundry:v1.8.7
KS="$HOME/.freelax-fuji-keystores"          # outside the repository, never committed
RPC=https://api.avax-test.network/ext/bc/C/rpc
mkdir -p "$KS"
```

## 1. Wallets (your terminal)
```bash
# deploy wallet = admin + ARBITER: import the testnet account you already hold in MetaMask (you paste its private key at the
# prompt, it is stored encrypted in $KS; or skip this and create a new one with "cast wallet new" as below)
docker run -it --rm -v "$KS:/keystores" $FOUNDRY "cast wallet import deployer --keystore-dir /keystores --interactive"
# FALLBACK_ARBITER and AUTH_SIGNER: new random wallets, encrypted with a password you choose
docker run -it --rm -v "$KS:/keystores" $FOUNDRY "cast wallet new /keystores fallback-arbiter"
docker run -it --rm -v "$KS:/keystores" $FOUNDRY "cast wallet new /keystores auth-signer"
# public addresses only (no secret): each asks for the keystore password
for k in deployer fallback-arbiter auth-signer; do docker run -it --rm -v "$KS:/keystores" $FOUNDRY "cast wallet address --keystore /keystores/$k"; done
```
Paste the three **public** addresses into the session. Fund the deploy wallet with testnet AVAX from the Fuji faucet
(https://core.app/tools/testnet-faucet/, C-Chain). About 0.2 AVAX is plenty.

## 2. Deploy (your terminal)
```bash
ARBITER=<deployer address>; FALLBACK=<fallback-arbiter address>; AUTH=<auth-signer address>
docker run -it --rm -v "$PWD/avalanche-contracts:/work" -w /work -v "$KS:/keystores" \
  -e DEPLOY_ENVIRONMENT=AVALANCHE_FUJI -e ARBITER=$ARBITER -e FALLBACK_ARBITER=$FALLBACK -e AUTH_SIGNER=$AUTH $FOUNDRY \
  "forge script script/DeployV2.s.sol --sig 'runV2()' --rpc-url $RPC --keystore /keystores/deployer --broadcast"
```
The script refuses any chain other than 43113 for AVALANCHE_FUJI (and Mainnet always), and writes
`avalanche-contracts/deployments/AVALANCHE_FUJI.json` (addresses only). Tell the session when it is done.

## 3. Verify on Snowtrace (no secret; `! ...` is fine)
Snowtrace's API is served by Routescan; the key is a placeholder (Routescan does not require one for verification).
```bash
ESCROW=$(grep -o '"escrow": *"0x[0-9a-fA-F]*"' avalanche-contracts/deployments/AVALANCHE_FUJI.json | grep -o '0x[0-9a-fA-F]*')
ARGS=$(docker run --rm $FOUNDRY "cast abi-encode 'constructor(address,address,address,address)' $ARBITER 0x5425890298aed601595a70AB815c96711a31Bc65 $ARBITER $FALLBACK")
docker run --rm -v "$PWD/avalanche-contracts:/work" -w /work $FOUNDRY \
  "forge verify-contract $ESCROW src/FreelaXEscrowV2.sol:FreelaXEscrowV2 --chain-id 43113 --verifier etherscan \
   --verifier-url https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api --etherscan-api-key verifyContract \
   --constructor-args $ARGS --watch"
```
(The constructor is `(admin, token, defaultArbiter, defaultFallbackArbiter)`; admin and ARBITER are both the deploy wallet.)
The verified page is `https://testnet.snowtrace.io/address/<ESCROW>/contract/43113/code`.

## 4. Gateway on Fuji
The gateway reads the committed manifest, verifies code, token and decimals at startup, and loads only the AUTH_SIGNER keystore:
```bash
AVALANCHE_ENVIRONMENT=AVALANCHE_FUJI
AVALANCHE_RPC_PRIMARY_URL=https://api.avax-test.network/ext/bc/C/rpc
AVALANCHE_RPC_SECONDARY_URL=https://avalanche-fuji-c-chain-rpc.publicnode.com
AVALANCHE_DEPLOYMENT_MANIFEST=<path to avalanche-contracts/deployments/AVALANCHE_FUJI.json>
AVALANCHE_FUJI_AUTHORIZATION_ENABLED=true
AVALANCHE_FUJI_AUTHORIZATION_KEYSTORE_PATH=<path to $KS/auth-signer, mounted read-only>
AVALANCHE_FUJI_AUTHORIZATION_KEYSTORE_PASSWORD=<typed into your own shell or secret store, never committed>
AVALANCHE_SIGNERS_ENABLED=false     # mutually exclusive with the Fuji authorization keystore
```
On Fuji the Client and the Freelancer sign every transaction in MetaMask; the gateway only prepares calldata and signs EIP-712
terms. The arbiter decides with the deploy wallet (`cast send ... resolveDispute(...)` from your terminal, or MetaMask).
Evidence of a Fuji run is labelled FUJI-OBS and kept apart from LOCAL-SIM results.
