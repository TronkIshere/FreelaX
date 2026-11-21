# R14 items 12, 13, 15: feasibility notes (no code)

Owner decision 2026-11-22: items 12 (eERC), 13 (Data API webhooks) and 15 (FreelaX L1) are feasibility notes only. No code,
no allow-list or provider change. Sources were read on 2026-11-22; re-check them before any proposal, because these products
change quickly. Status of each item: **NOT IMPLEMENTED** (research only).

## 12. Confidential amounts with eERC (Encrypted ERC-20)
What the documentation says:
- eERC keeps balances and transfer amounts encrypted (zk-SNARK proofs, Groth16, BabyJubJub ElGamal); sender, receiver and
  timestamps stay public. An **auditor key** can decrypt all amounts; it is rotatable and managed by a registrar contract.
- Two modes: **standalone** (a new private token) and **converter** (wraps an existing ERC-20: deposit to encrypt, withdraw to
  decrypt). A confidential transfer costs about 947,000 gas, roughly 15 times a plain ERC-20 transfer.

Fit for FreelaX:
- The converter mode is the only one compatible with the "Circle USDC, identified by (chainId, address)" rule (asset policy):
  USDC would be wrapped into an encrypted balance and unwrapped at payout. The escrow would hold encrypted balances, which means a
  new escrow design whose release/refund logic works on ciphertexts plus proofs. That is a contract and asset-model change (O-2,
  D2) and needs its own owner decision and audit (O-13).
- Who holds the auditor key is a governance question (the backend must never hold it). The tax certificate needs amounts; with
  eERC the marketplace would read them from its own records, not from the chain.
- Parties, counterparties and timing stay visible, so eERC hides prices and budgets but not who works with whom.

Recommended next step if pursued: a LOCAL_SIMULATION-only prototype in an isolated folder (outside `avalanche-contracts/src`)
of a converter-mode payout leg only (Freelancer receives an encrypted balance), measuring gas and UX, before any escrow change.

Sources: [Encrypted ERC (eERC)](https://docs.avax.network/integrations/encrypted-erc),
[ERC-20 vs eERC](https://build.avax.network/academy/blockchain/encrypted-erc/03-encrypted-tokens/02-comparison),
[eERC contracts flow](https://docs.avax.network/academy/blockchain/encrypted-erc/05-eerc-contracts-flow/01-step-by-step),
[Encrypted ERC console overview](https://docs.avax.network/console/encrypted-erc/overview), repository `github.com/ava-labs/EncryptedERC`.

## 13. Avalanche Data API webhooks as a second reconciliation source
What the documentation says:
- The Webhooks API (C-Chain, L1s, P-Chain) registers an endpoint for an event type such as `address_activity`, optionally
  filtered by event signatures; addresses can be added later. Creation needs an API key from the Avalanche builder console.
- Each delivery carries a `messageId` (deduplication) and an `x-signature` header verified with a shared secret obtained from
  the API. The exact signature algorithm must be read from the signature page before implementation.

Fit for FreelaX:
- Webhooks would only be a wake-up signal and a cross-check: state is still accepted only from a `finalized` receipt and a
  `getEscrow()` read (O-10, O-17). A missing or divergent webhook raises an operator alert (item 8), never a ledger change.
- It is a new external provider (O-8, deferred), needs a public HTTPS endpoint reaching the gateway (today every port binds
  127.0.0.1), an API key and a shared secret held by the operator. All three are owner and environment decisions.

Recommended next step if pursued: an O-8 proposal comparing the webhook service with the existing dual-RPC cursor scan, including
the inbound endpoint design (signature check, replay window, `messageId` dedup).

Sources: [Webhooks API](https://docs.avax.network/docs/api-reference/webhook-api),
[Webhook signature](https://docs.avax.network/docs/api-reference/webhook-api/webhooks-signature),
[Create a webhook](https://docs.avax.network/docs/api-reference/webhook-api/webhooks/createWebhook),
[Add addresses](https://docs.avax.network/docs/api-reference/webhook-api/webhooks/addAddressesToWebhook).

## 15. A FreelaX L1
What the documentation says:
- ACP-77 (activated with Etna, 2024-12-16) separates L1 validators from Primary Network validators, lets the L1 manage its own
  validator set, and charges a continuous P-Chain fee in AVAX per L1 validator; validators only sync the P-Chain.
- Subnet-EVM precompiles give an L1 allow lists (Admin, Manager, Enabled roles) for transactions and contract deployment, a
  native minter, and fee and reward configuration (fees can be burned or routed to validators).
- Interchain Messaging (ICM) and Interchain Token Transfer (ICTT) move tokens between C-Chain and an L1; the ICTT details were
  not confirmed in this search and must be read in full before a proposal.

Fit for FreelaX:
- Benefits: gas in a stable token (no AVAX needed by users), an allow list so only verified linked wallets transact, fees
  independent of C-Chain load.
- Costs and conflicts: it reverses D1 (C-Chain only) and the chain allow-list (31337/43113 only), adds validator operations and a
  continuous AVAX fee, and USDC on the L1 would be a bridged representation unless Circle supports the L1 natively, which conflicts
  with the "native Circle USDC only, USDC.e rejected" rule. Each point is an owner decision.

Recommended next step if pursued: after the Fuji v2 deployment (item 6) and the audit (item 10), a written study on a testnet L1
(validator count and fee, ICTT USDC representation and its asset-policy treatment, allow-list operations), still without code.

Sources: [ACP-77: Reinventing Subnets](https://docs.avax.network/docs/acps/77-reinventing-subnets),
[Allowlist interface](https://build.avax.network/docs/avalanche-l1s/evm-configuration/allowlist),
[Native Minter precompile](https://docs.avax.network/docs/avalanche-l1s/precompiles/native-minter),
[Reward Manager](https://docs.avax.network/docs/avalanche-l1s/precompiles/reward-manager),
[Validator Manager contracts](https://build.avax.network/docs/quick-start/validator-manager).
