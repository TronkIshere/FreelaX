# FUJI-OBS: FreelaXEscrowV2 deployment on Fuji (2026-11-22)

Owner-signed (owner's keystore, deploy wallet), procedure [../fuji-v2-deployment.md](../fuji-v2-deployment.md). Testnet only
(chain 43113, testnet AVAX from the Builder Hub faucet). Claude did not hold or see any key.

| Item | Value |
|---|---|
| Escrow (FreelaXEscrowV2) | `0x8Ce84118F145183E7F1076626438393C0Cc4Ae81` |
| Verified source | https://testnet.snowtrace.io/address/0x8Ce84118F145183E7F1076626438393C0Cc4Ae81/contract/43113/code?chainid=43113 ("Contract Source Code Verified (Exact Match)", Routescan verifier) |
| Token | Circle Fuji USDC `0x5425890298aed601595a70AB815c96711a31Bc65` |
| Admin and ARBITER (owner deploy wallet) | `0x3Fa7BA8E7397F37B5d0B83446b0522b40C8329BE` |
| FALLBACK_ARBITER | `0x28a5c6a491aE4Dad697764aeB28FC5322e1728c4` |
| AUTH_SIGNER | `0x903663cCBf201628bcC96E8A131B62E8d42a814b` |
| Deployment tx | `0x6b31dd44776be1b6ae34d679d3a30162744a14e0e57ed040c0d9a9261d116049` (status 1, block 61440270) |
| grantRole(AUTH_SIGNER_ROLE) tx | `0xb3dd318a4de778e034b23603ffc812cb3b69a237314cd086004fc12d35e07159` (status 1, block 61440270) |

Read back by Claude on 2026-11-22 (read-only `eth_call` to `api.avax-test.network`, chain id 43113): code size 14,658 bytes;
`token()` = Circle Fuji USDC; `defaultArbiter()` and `defaultFallbackArbiter()` as above; `DISPUTE_WINDOW()` = 1,209,600 s
(14 days); `paused()` = false; `hasRole(AUTH_SIGNER_ROLE, AUTH_SIGNER)` = true; `hasRole(DEFAULT_ADMIN_ROLE, deploy wallet)` = true.
Manifest: `avalanche-contracts/deployments/AVALANCHE_FUJI.json` (addresses only). Not done yet: a gateway run on Fuji with the
AUTH_SIGNER keystore and a human-signed escrow lifecycle (MetaMask), which needs Fuji test USDC from the Circle faucet.
