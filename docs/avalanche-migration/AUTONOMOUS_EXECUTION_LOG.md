# Avalanche migration: autonomous execution log

Rules for this file: [CLAUDE.md](CLAUDE.md) section 9. Status source of truth: [PROJECT_STATUS.md](PROJECT_STATUS.md); this log
records *what was done, why, and on what authority*, and the resume point. One entry per meaningful task or decision. When
new evidence changes an entry's status, edit its **Status** line and add a dated "Update" line under it; do not delete the
original reasoning. Do not add routine progress entries.

## Current state (updated 2026-11-06, after L-033)
- **Branch:** `avalanche/phase1-closure-phase3-proposal`; pushed to `origin` on owner instruction 2026-11-05 (`5b75208`); later
  commits are local. Commit messages carry **no** Claude attribution trailer (owner instruction 2026-11-05).
- **Owner decisions 2026-11-05:** R6 Phase 3 APPROVED; R12 option (1) adopted; R1/C1 and R2 remainder: the owner signs (keystore),
  funds and is the DB operator; payout: mock partner only, fee and tax by the Solana-rail rules (simulated).
- **Phase 1:** PARTIAL. E1 FUJI EVIDENCE OBTAINED, PENDING OWNER REVIEW (owner-run, 2026-11-05). E2 BLOCKED until the owner runs
  X2 (which database is "development" still to be confirmed; compose MySQL was not running). E3 DEFERRED. E4 DOCUMENTED
  LIMITATION. E5/E6 partly observed, rest INCONCLUSIVE: **R4 asked** (options a limitation, recommended; b waiver; c targeted
  Fuji re-run). E7 PARTIAL.
- **Phase 2:** engineering complete; B7 (real browser wallet) external; the owner has MetaMask with the testnet wallet.
- **Phase 3:** approved. Done: R12 settlement, payout fee/tax (V9), notifications, stuck-escrow reporting, scanner health,
  drills, clone lab. Open: A2 harness re-run with a settlement (engineering, next), MISA record for Avalanche payouts (NOT
  IMPLEMENTED), Fuji escrow deployment (B2/X3, owner signs), CI result of the 2026-11-05 push (unknown, no `gh` here).
- **Last measured (2026-11-05, L-030):** see PROJECT_STATUS "Validation results (final)". MySQL ITs V7 to V9 (3/3 earlier on 2026-11-05) not re-run: no schema change since.
- **L-033 (structural refactoring, 2026-11-06):** the gateway and the marketplace Avalanche code now follow a layered layout (controller, dto, service and impl, repository, entity, error definitions); see [module-structure.md](module-structure.md). No behaviour, API, JSON, error-code or schema change. The Solana modules were removed from `master` earlier the same day (kept on branch `solana`). Last measured: reactor payment 72 / marketplace 456 / misa 20 (the 10 `solana-integration` tests now belong to branch `solana`), gateway 122 (3 skipped), MySQL ITs 6, compose drive 45 steps and outage PASS.
- **L-032 (final local completion):** the Avalanche profile runs through Docker Compose with images built by compose; drive, browser and outage drivers PASS in one run (evidence `phase-2/evidence/compose-avalanche-20261105/`); MySQL ITs 6/6; findings 7, 8 fixed, 9 analysed and kept; Vietnamese vocabulary unified. Last measured: reactor 72 / 456 / 20 / 10, gateway 122 / 3 skipped, frontend 32 files / 883, Foundry 77 / 1 (not re-run). Remaining: owner and third-party items listed in PROJECT_STATUS.
- **L-031 (local-first completion):** R4 option (a) recorded as instructed; E1 reviewed (24/24 checkable claims); E2 synthetic validation PASS (not the owner's X2); B7 local equivalent PASS (test-double wallet, not MetaMask); B9 local validation PASS; C10 AI-assisted review done; partner completion guard tested; compose stack and the project's partner-mock E2E scripts PASS on a throwaway env; security review written. Last measured: reactor 72 / 455 / 20 / 10, frontend 31 files / 881. Six defects found and fixed (see L-031).
- **L-030 (final validation executed):** every suite of `validation-matrix.md` ran on `f9398d0` with no failure: Foundry 77/1, gateway 119/0/3, reactor 72 / 453 / 20 / 10, frontend 30 files / 877 (Node 24.19.0), tooling 13, A2 PASS including the administrator and arbiter flow. LOCAL-SIM only.
- **A2 with R12:** PASS on 2026-11-05 (LOCAL-SIM, L-027); re-baselined on this machine in L-028. Open engineering gaps (not owner-gated): a unit test for the partner-escrow COMPLETION guard only.
- **Next executable task:** owner answers R4 and X2; owner browser-wallet check (B7); Fuji escrow deployment (B2/X3, owner signs).

## Entries

### L-001: Phase 0 to Phase 2 execution (summary of prior record)
- **Date:** 2026-11-01 to 2026-11-02. **Phase / task:** Phase 0, Phase 1, P2-M0 to P2-M12.
- **Action:** research and architecture (D1 to D4); Phase 1 experiments; Phase 2 implementation M1 to M12 executed
  sequentially without per-milestone stops.
- **Reasoning / alternatives:** recorded in [README](README.md), [07](07-open-questions.md), [phase-2/README.md](phase-2/README.md)
  and each `phase-2/M*-validation-report.md`; not repeated here. The repository milestone numbering was followed where the
  execution prompt numbered milestones differently (PROJECT_STATUS "Roadmap note").
- **Authorization:** owner decisions of 2026-11-01 (O-1 to O-18, M1 review, M2 instructions); owner authorization to run M4 to
  M12 sequentially; owner request of 2026-11-02 to commit and push.
- **Files:** `avalanche-integration/`, `avalanche-contracts/`, Avalanche parts of `marketplace-backend/` and `frontend/`,
  root additive changes (O-16), `docs/avalanche-migration/`.
- **Tests / evidence:** [phase-2/M12-validation-report.md](phase-2/M12-validation-report.md).
- **Status:** DONE; pushed to `origin/master` (`1ef0af7`). Classification: IMPLEMENTATION COMPLETE WITH EXTERNAL VALIDATION
  PENDING.
- **Remaining dependencies:** register sections A to G.

### L-002: Owner response, audit and Phase 2 fixes (2026-11-03)
- **Date:** 2026-11-03. **Phase / task:** Phase 2 residuals F8, F9, G1, G2; register A8, B8, B10; Phase 1 E1 tooling.
- **Action:** recorded the owner response; audited the runtime paths; fixed `EscrowActionService.statusByHash` to report
  UNKNOWN for non-manifest targets (F9); exposed reconcile and scan intervals in compose and `.env.example` with defaults
  unchanged at 0 (F8); added `test_dispute_changesOnlyItsOwnEscrow` (G1, test only); committed Slither, gas and forge
  evidence (G2); built keyless human-signed E1 tooling validated on LOCAL_SIMULATION only; recorded A8 (EVM wallet linking
  missing) and filed R9; re-validated all suites on this machine.
- **Reasoning / alternatives:** F9: the plan 06 section 4 target check was missing, so a foreign receipt could read as
  CONFIRMED; reporting UNKNOWN was chosen over rejecting outright because UNKNOWN already means "needs reconciliation" (O-10).
  F8: enabling the loops by default was rejected (changes current behaviour). E1: a backend Fuji signer was rejected (M2);
  keyless tooling where a human signs was the only compliant option.
- **Authorization:** owner response 2026-11-03 section 10 (fix inconsistencies, implement approved Phase 2 tasks, local
  tests, docs, local commits).
- **Files:** commits `e823a4a`, `bfb1421`, `14683cf`, `de4c6ac`.
- **Tests / evidence:** baselines in "Current state"; `phase-2/evidence/*-2026-11-03.txt`;
  `phase-1/evidence/live/LOCAL_SIMULATION-human-signed-chain31337-20261103T150927.json`.
- **Status:** DONE, committed locally, **not pushed**.
- **Remaining dependencies:** E1 execution needs R1 and X1; F12 (forge-std pin) waits for R10.

### L-003: Phase 1 closure tracking, Phase 3 proposal, CI proposal, owner requests (2026-11-03)
- **Date:** 2026-11-03. **Phase / task:** Phase 1 closure; C9; D1.
- **Action:** item-by-item Phase 1 closure tracking; Phase 3 proposal; CI proposal; DB operator output format; explorer
  verification procedure; [decision-and-evidence-requests.md](decision-and-evidence-requests.md) R1 to R10, X1 to X3.
- **Reasoning / alternatives:** the owner asked for a proposal rather than Phase 3 work, so all Phase 3 content is marked
  PROPOSED. Waiving E4 to E7 was not proposed as a blanket; each has its own request (owner response section 4).
- **Authorization:** owner response 2026-11-03 section 1 and section 10.
- **Files:** `phase-1/phase-1-acceptance-report.md`, `phase-3/00-phase-3-proposal.md`, `ci-proposal.md`,
  `decision-and-evidence-requests.md`, `phase-1/db-rail-evidence-request.md`, `PROJECT_STATUS.md` (commit `de4c6ac`).
- **Tests / evidence:** documentation only.
- **Status:** DONE. Proposal **NOT APPROVED** (R6); CI proposal **NOT APPROVED** (R10).
- **Remaining dependencies:** owner answers R1 to R10.

### L-004: Owner decision update recorded (2026-11-03)
- **Date:** 2026-11-03. **Phase / task:** R2, R7 (O-2/C2, O-6/C5), R8 (C3 placement).
- **Action:** recorded the decisions verbatim in PROJECT_STATUS "Owner decision update" and synchronized the register,
  requests page, Phase 3 proposal, Phase 1 report and roadmap documents. No code, contract, configuration or database change;
  no clone prototype built.
- **Reasoning / alternatives:** decisions recorded as stated, not expanded; questions they leave unanswered (C3 treatment,
  C4, A5 placement, DB operator) kept open rather than inferred.
- **Authorization:** owner decision update 2026-11-03 (authoritative).
- **Files:** commit `d98aec2`.
- **Status:** DONE, committed locally, not pushed.
- **Remaining dependencies:** R8 remainder; R2 remainder; R6 (the decisions fix proposal inputs but do not approve it).

### L-005: Persistent instructions and execution log (2026-11-04)
- **Date:** 2026-11-04. **Phase / task:** governance (no register ID).
- **Action:** created [CLAUDE.md](CLAUDE.md) (standing rules) and this log; created a minimal repository-root `CLAUDE.md`
  that imports this directory's `CLAUDE.md` (no root `CLAUDE.md` existed; the only other `CLAUDE.md` in the tree is vendored
  OpenZeppelin code under `avalanche-contracts/lib/` and is not a project instruction).
- **Reasoning / alternatives:** instructions point to PROJECT_STATUS instead of duplicating the register, so there is one
  status source; decisions are summarized with "PROJECT_STATUS wins" to avoid drift. A large root instruction file was
  rejected (task constraint; other root instructions may be added later by the team).
- **Authorization:** project lead request of 2026-11-04 (governance setup; no source or contract change; no push).
- **Files:** `CLAUDE.md` (root, new), `docs/avalanche-migration/CLAUDE.md` (new), this file (new).
- **Tests / evidence:** consistency check against PROJECT_STATUS, decision-and-evidence-requests and the Phase 3 proposal
  (no contradiction found; R6 left NOT APPROVED); root import verified by path.
- **Status:** DONE, committed locally, not pushed.
- **Remaining dependencies:** none.

### L-006: Next authorized Phase 2 residuals (resume point)
- **Date:** 2026-11-04. **Phase / task:** Phase 2 A7, A1, A3 (A6 optional).
- **Planned action, in order:** A7 (Solana-literal clean-up in MISA/tax flows and explorer labelling; smallest, no owner
  gate; must not change Solana behaviour or persisted values); A1 (frontend action screens: submit, revise, dispute, resolve
  (admin), extension-request, mutual-refund; legacy Solana labelling), reusing the M10 adapter and M11 panel; A3 (combined
  fault-injection scenario at marketplace level against a mocked or Testcontainers gateway).
- **Reasoning / alternatives:** these are the only approved residuals without an owner gate; A8 and A2 wait for R9; A5 for
  C4; A4 is Phase 3. A7 first because it is bounded and reduces wording risk before more UI is added.
- **Authorization:** owner response 2026-11-03 section 10 ("implement approved Phase 2 tasks").
- **Status:** CLOSED 2026-11-04 (executed as L-007 A1, L-008 A7 blocked, L-009 A3 gateway half).
  - Original status: NEXT (not started).
  - Update 2026-11-04: order changed to A1 first (largest user-visible residual; A7 inspection showed its MISA part sits in Java 17
    legacy code tied to A4, see L-008). A1 done as L-007.
- **Remaining dependencies:** none for A7/A1/A3; Vietnamese copy review stays C10.

### L-007: A1 frontend action screens (2026-11-04)
- **Date:** 2026-11-04. **Phase / task:** Phase 2 A1.
- **Action:** added `frontend/src/avalancheActions.ts`, a pure rule set that mirrors marketplace
  `AvalancheEscrowService.authorize` and offers only actions the recorded data supports: submit (latest submission in review),
  revise (latest submission REVISION_REQUESTED), dispute (recorded open dispute opened by the user), extension-request (date
  input, epoch seconds), extension-approve, release, resolve (non-participant administrator, decision pending), mutual refund.
  Panel rewired to it; mounted on the admin dispute case page as arbiter (hidden for participant admins and for contracts not
  on the Avalanche rail). Chain snapshot display: amount (exact 6-decimal string arithmetic), revisions, deadlines, with the
  scope token label ("USDC mô phỏng" / "Testnet USDC").
- **Reasoning / alternatives:** the UI passes only recorded ids (submission, dispute) and a date; the backend still builds all
  calldata and typed data (M11 rule "UI cannot bypass backend authorization"). Free selection of submissions or disputes was
  rejected. Admin participants are excluded in the UI to match the existing admin page rule; the **backend `resolve` check does
  not exclude participant admins** (recorded here; the on-chain arbiter snapshot O-3 still limits who can resolve on chain).
  Mutual refund by wallet was **not** built: the two signatures must cover the same deadline and there is no exchange for the
  first one (F13, new register row); offering it would produce transactions that revert. Legacy Solana labelling not done: the
  Avalanche view has no rail field and inventing one would change the API.
- **Authorization:** owner response 2026-11-03 section 10 (approved Phase 2 task A1); project lead instruction 2026-11-04.
- **Files:** `frontend/src/avalancheActions.ts` (new), `avalancheActions.test.ts` (new), `AvalancheEscrowPanel.tsx`,
  `avalanchePresentation.ts`, `AvalanchePanel.test.tsx`, `ContractLifecycle.tsx`, `AdminDisputes.tsx`; `PROJECT_STATUS.md`
  (A1, F13).
- **Tests / evidence:** Node 24.19.0: `npx tsc -b` clean; `npx vitest run` **29 files, 859 tests pass** (baseline 28 / 841;
  +10 rule tests, +8 panel/helper tests); `npx vite build` built. No browser or wallet-extension run (B7).
- **Status:** PARTIAL (A1): implemented items tested; mutual-refund wallet path and legacy labelling outstanding.
- **Remaining dependencies:** F13 (Phase 3 proposal item); B7 for a real browser check; C10 Vietnamese copy review.

### L-008: A7 and the marketplace half of A3 blocked by the Java 17 instruction (2026-11-04)
- **Date:** 2026-11-04. **Phase / task:** Phase 2 A7, A3.
- **Action:** inspected A7. The `"solana"` literals are in `marketplace-backend` `SettlementTaxService` (line 80) and
  `TaxCertificateServiceImpl` (`TAX_RECORD_BLOCKCHAIN`), and in `misa-backend` `CreatePayoutTransactionRequest` and
  `PayoutTransaction`; they run only for Solana-rail settlements, because an Avalanche release creates no tax record (A4).
  Per-record chain labels in existing finance screens need `paymentNetworkId` in the marketplace contract DTO (not exposed
  today). No code changed. Filed owner request **R11** and added the rule to `CLAUDE.md` section 6.
- **Reasoning / alternatives:** the 2026-11-04 instruction says "do not modify Java 17 legacy modules". Reading
  `marketplace-backend` as exempt (it already holds the M8/M9 Avalanche code) was rejected as an over-broad reading of an
  explicit restriction. A frontend-only guess of the rail was rejected (it would invent data). A3 was split instead: the
  gateway half is in the Java 21 module (L-009).
- **Authorization:** the restriction itself; the request R11 is the owner's call.
- **Status:** BLOCKED (R11). A7 NOT IMPLEMENTED; the MISA part is functionally inert until A4 (Phase 3).
- **Recommended next action:** owner answers R11; option (c) moves A7 to Phase 3 together with A4.

### L-010: R6 approval package (2026-11-04)
- **Date:** 2026-11-04. **Phase / task:** Phase 3 preparation (R6/C9), no implementation.
- **Action:** wrote [phase-3/01-r6-approval-package.md](phase-3/01-r6-approval-package.md): one-page summary; target
  architecture; seven capability designs (settlement records A4, primary rail, quality gates, stuck-escrow reporting under
  O-6, F13 wallet mutual refund, LOCAL-only clone measurement, Fuji demonstration) with purpose, scope, existing and missing
  code, owner module, proposed contracts, transitions, failures, security, LOCAL tests, dependencies and acceptance; the
  failure matrix; test plans; the mapping of remaining Phase 2 items; a dependency-ordered backlog (about 31 to 47
  engineer-days of LOCAL work, estimates); and decisions D-A to D-H. Linked from the proposal.
- **Reasoning / alternatives:** O-2, O-6, R8 and M2 were treated as fixed inputs. Found while writing: Phase 3 O1/O2 work sits
  mainly in Java 17 modules, so R6 cannot be acted on without D-A; MockUSDC has a blacklist but emits no `Blacklisted` event,
  so LOCAL issuer-event reporting needs a mock change or revert-based detection (recorded as a P3-M0 choice, not decided).
- **Authorization:** project lead instruction 2026-11-04 section 3 (prepare, do not approve).
- **Status:** DONE (documentation). **R6 remains PENDING; Phase 3 NOT APPROVED.**
- **Remaining dependencies:** owner decision on R6 with D-A to D-H.

### L-009: A3 gateway half and Phase 1 E1/E2/E4 work (2026-11-04)
- **Date:** 2026-11-04. **Phase / task:** Phase 2 A3 (gateway half); Phase 1 E1, E2, E4 (E3, E5 to E7 reviewed).
- **Action:** (A3) new `avalanche-integration/src/test/.../tx/CombinedFaultScenarioTest.java`: one sequence, one signer, one
  fault proxy, real Anvil and MySQL: timeout after send, impatient duplicate, revert, 429 storm, null lookups, restart,
  duplicate after restart. Test only; no production code changed. (E1) `check_evidence.mjs` and 6 tests; runbook step 4 uses
  it. (E2) `phase-1/scripts/db_query_validate.sh` and its LOCAL output. (E4) desk re-check, see the Phase 1 report addendum.
- **Reasoning / alternatives:** A3: the marketplace half needs Java 17 test code (blocked, L-008), so the gateway half was
  done separately rather than waiting. First run failed: the test asserted CONFIRMED after the restart, but the record was
  FINALIZED because the later reverting transaction had mined a block on top; that is correct tracker behaviour (depth
  reached), so the **test** assumption was wrong. The assertion was changed to "CONFIRMED or FINALIZED, and FINALIZED only
  with a later block" (stricter than just accepting either); no production code was touched to make it pass. E2: running the
  queries on an empty local schema was chosen over static reading because V2 to V6 had never been checked; labelled not
  evidence. E4: a search summary claimed a Circle help page names `0xA7D7...c664`; the page did not render, so it is not cited.
- **Authorization:** owner response 2026-11-03 section 10; project lead instruction 2026-11-04 sections 4 and 5. No Fuji
  transaction, no key, no database other than a throwaway local container.
- **Files:** `CombinedFaultScenarioTest.java` (new); `phase-1/prototypes/human-signed/check_evidence.mjs`,
  `check_evidence.test.mjs` (new), `README.md`; `phase-1/scripts/db_query_validate.sh` (new);
  `phase-1/evidence/db-validation/LOCAL_SIMULATION-e2-query-validation-20261104.txt` (new);
  `phase-1/db-rail-evidence-request.md`; `phase-1/phase-1-acceptance-report.md` (addendum).
- **Tests / evidence:** JDK 21 module run 105 tests: 101 pass, 3 skipped, 1 failure (the new test, explained above); new
  class re-run after the fix 1/1 pass; **full module re-run after the fix 105 run, 0 failures, 3 optional skipped**; human-signed `node --test` 11/11; E2 script output committed.
- **Status:** A3 PARTIAL (gateway half DONE); E1 BLOCKED (tooling complete); E2 BLOCKED (queries validated); E3 DEFERRED;
  E4 OPEN; E5, E6 INCONCLUSIVE; E7 PARTIAL. Phase 1 PARTIAL.
- **Remaining dependencies:** R11 (marketplace half of A3); R1/X1 (E1); DB operator/X2 (E2); R3, R4, R5.

### L-011: Delegated decisions; A7 and A3 marketplace half (2026-11-04, second update)
- **Decision:** classified every open decision (PROJECT_STATUS "Delegated decision classification"); R11/D-A, D-D, R9/D-E, D-H,
  C11, D-C, R10, R3, R5 ENGINEERING DECIDED; R1, R2 remainder, R4, C10, C8 EXTERNAL; O-8, O-13 kept OWNER DEFERRED; R6 **not
  owner approved**. Implemented A7 (rail-aware MISA label, additive `paymentNetworkId` in the contract summary, chain label in
  finance rows) and the marketplace half of A3.
- **Authority:** Lead instruction 2026-11-04 (delegation of engineering decisions); it superseded the same Lead's earlier
  "no Java 17 changes" rule (L-008), now resolved as R11 option (a).
- **Rationale:** A7: the label is derived from the V6 network id, so every legacy row and every existing caller keeps
  `solana`; misa-backend needs no change because it stores the label it receives. A3: the marketplace scenario chains the faults
  the per-fault tests cover one at a time, on the same contract, through `AvalancheEscrowService`.
- **Alternatives:** changing misa-backend's default label (rejected: would change old callers); a rail enum on the DTO
  (rejected: the network id already exists and is additive); a live single-stack fault run (that is A2, not done).
- **Risks:** a contract whose network id starts with "avalanche" but is not the configured network would be labelled
  avalanche (acceptable: such contracts can only come from the Avalanche rail); the refresh throws if the chain read fails after
  FINALIZED (pinned by the test; transactional rollback, retried next refresh).
- **Files:** `TaxRecordBlockchain.java` (new), `SettlementTaxService`, `TaxCertificateServiceImpl`, `ContractSummaryResponse`,
  `JobServiceImpl`, tests; `Finance.tsx`, `types.ts`, `avalanchePresentation.ts`. Commit `355e019`.
- **Tests:** JDK 17 legacy reactor: payment 72, marketplace 385, misa 20, solana-integration 10, all pass (before: 381).
- **Result:** A7 IMPLEMENTED; A3 IMPLEMENTED (with L-009).

### L-012: A8 EVM wallet linking and F13 wallet mutual refund, end to end (2026-11-04)
- **Decision:** A8: EIP-191 personal_sign challenge, verified by the Java 21 gateway, stored in a new `evm_wallets` table.
  F13: gateway reuses a supplied deadline bounded by the TTL; marketplace holds the first signature in
  `avalanche_pending_authorizations`; both tables in V7.
- **Authority:** delegated (R9/D-E, D-D); design as planned in `phase-2/04` section 3 and the R6 package section 2.5.
- **Rationale:** verifying secp256k1 in the gateway avoids new crypto dependencies in a Java 17 module; a separate EVM table
  keeps every Solana service that reads a user's first `wallets` row unchanged; the challenge is consumed even when rejected
  (`noRollbackFor`), so a challenge cannot be retried with other signatures; the marketplace re-derives the typed-data digest
  from the gateway for the signed deadline, so a party can only sign what the escrow expects; each party writes only its own
  column; a new deadline resets the pair.
- **Alternatives:** EVM rows in `wallets` (rejected: could change which wallet Solana flows pick); web3j in the marketplace
  (rejected: dependency risk on Java 17); refusing a new deadline while a pair is pending (rejected: could deadlock after expiry).
- **Risks:** the marketplace does not itself verify the typed-data signature (the escrow contract does; a bad signature only
  makes the refund revert); linking needs the gateway up (an outage rolls back and is retryable); no real-browser check (B7).
- **Files:** gateway `WalletSignatureVerifier`, `AvalancheController`, `Dtos`, `EscrowActionService` (+tests); marketplace V7,
  `EvmWallet`, `AvalanchePendingAuthorization`, repositories, `EvmWalletLinkService`, `EvmWalletLinkController`,
  `AvalancheClient`, `AvalancheEscrowService`, `AvalancheEscrowController` (+tests, `AvalancheV7MySqlIT`); frontend panel,
  `evmWallet.ts` (`personalSign`), `api.ts`, types (+tests). Commits `2b857ca`, `4d4da3a`.
- **Tests:** gateway JDK 21 110 run, 0 failures, 3 optional skipped (F13 Anvil regression mines blocks between signatures);
  marketplace JDK 17 400 pass; V7 on MySQL 8.4 (Flyway V1 to V7, Hibernate validate) IT 2/2; frontend 865 pass. Two compile
  errors in the first gateway test runs (a newline in a string literal written by a shell heredoc; an undeclared checked
  exception) were fixed in the test code only.
- **Result:** A8 IMPLEMENTED; F13 FIXED; A1 complete apart from B7.

### L-013: Phase 3 under delegated authority: settlement notifications and primary rail (2026-11-04)
- **Decision:** D-B option (b) (existing stages and rules, flag default off); built only the notification part. P3-C2:
  `PrimaryRailPolicy` (`marketplace.primary-rail`, default SOLANA) applied at the single contract-creation point.
- **Authority:** delegated; reversible, simulation-only, default to current behaviour; R6 itself still not owner approved.
- **Rationale:** notifications reuse existing types (no enum or schema change) and fire exactly once when the business effect
  is applied; the primary rail affects new contracts only and fails closed (unknown value stops startup; AVALANCHE without the
  gateway refuses creation, no silent fallback).
- **Alternatives:** new notification types (rejected: needs a migration for nothing); applying the rail at enable time
  (rejected: that is the existing opt-in); a fallback to Solana when the gateway is down (rejected by the scope rules).
- **Risks:** fee, tax and payout are not wired (A4 remains PARTIAL); with AVALANCHE as primary and a unified-flow job, the
  existing unified Solana draft is still created (same as today's opt-in path).
- **Files:** `AvalancheGatewayProperties`, `application.yml`, `AvalancheEscrowService` (+3 tests); `PrimaryRailPolicy` (new),
  `JobServiceImpl`, `PrimaryRailPolicyTest`, `JobAccessAndDiscoveryServiceImplTest`. Commit `a81bced` (notifications); primary
  rail in the commit after the final reactor run.
- **Tests:** marketplace 403 pass after notifications; primary rail: see L-015 (not a clean single full-reactor pass yet).
- **Result:** notifications IMPLEMENTED (default off); primary rail IMPLEMENTED (default SOLANA).

### L-014: CI workflow and forge-std pin (2026-11-04)
- **Decision:** R10 accepted as proposed; workflow written locally; F12 pinned.
- **Authority:** delegated (R10). Nothing pushed, so no runner executed the workflow.
- **Rationale / alternatives:** pin by full hash fetched with `git fetch <sha>` (a tag does not exist for that commit); the
  Slither job of the proposal was left out of the first workflow (needs solc-select setup; recorded as next CI step).
- **Risks:** the workflow is unexecuted; the first real run may need small fixes.
- **Files:** `.github/workflows/avalanche-ci.yml`, `avalanche-contracts/scripts/install-deps.sh`. Commit `61cb35a`.
- **Tests:** both hygiene checks pass locally; the pinned fetch resolved `dc647cc030d9d65910d8f1172a0cde48d7106e32` in the
  Foundry image.
- **Result:** D1 WORKFLOW ADDED (not executed); F12 FIXED.

### L-015: Final regression state and an interrupted run (2026-11-04)
- **What happened:** the first full JDK 17 reactor run after the primary-rail change failed with 49 errors in marketplace (408
  run): 48 because the `ContractCancellationServiceTest` `@DataJpaTest` slice imports `JobServiceImpl` explicitly and lacked the
  new `PrimaryRailPolicy` (plus `AvalancheGatewayProperties`) bean; 1 because the new primary-rail test lacked the deliverable
  and acceptance-criterion stubs that `assignFreelancer` requires. Both were caused by this change; both fixed in **test code
  only** (no production change, no assertion weakened). The three classes re-ran **66/66**.
- **Interrupted:** the second full reactor run was stopped by Claude Code because the host was critically low on memory
  (after payment-backend 72/72). The orphaned Maven container was stopped. Not restarted automatically.
- **Status:** primary rail IMPLEMENTED; **verification PARTIAL**: per-class evidence only for the final state. Next session:
  run `mvn -B -ntp test` on `maven:3.9-eclipse-temurin-17` once memory allows and record the counts (expected marketplace 408).
- **Also not run on 2026-11-04:** Foundry (no contract change).
- **Update 2026-11-04 (resolved):** host had 15.4 GB RAM, 3.8 GB free (browser about 2 GB); Docker VM 8 GB, no running or
  orphaned containers. Diagnosis: without a surefire configuration each JVM sized its heap at 25 % of the 8 GB Docker VM. Re-run
  detached and capped (`--memory=2560m`, `MAVEN_OPTS=-Xmx384m`, `-DargLine=-Xmx1g`; no project file changed): **BUILD SUCCESS,
  exit 0, payment 72, marketplace 408, misa 20, solana-integration 10, 0 failures/errors/skips**, not OOM-killed, about 7 min.
  **Status: primary rail VERIFIED.**

### L-016: A2 single LOCAL stack, and the integration gap it found (2026-11-04)
- **Decision:** A2 runs as a self-contained harness (`phase-2/a2-local-stack/run.sh` + `drive.mjs`): its own Docker network,
  memory-capped containers (MySQL 8.4, Redis 7, Anvil 1.8.7, gateway JDK 21, marketplace JDK 17), per-run throwaway secrets,
  never the owner's `.env`. Party wallets are throwaway LOCAL keys inside the Anvil container (Phase 1 precedent), redacted
  from every error and refused in the evidence. F3: deploy first with Anvil's unlocked account as placeholder roles, start the
  gateway, read its ephemeral signers from the startup log, grant `AUTH_SIGNER_ROLE` and set the default arbiter.
- **Authority:** delegated engineering (A2 approved Phase 2 residual; LOCAL_SIMULATION only).
- **Alternatives:** `docker compose up` (rejected: needs the owner's `.env`, B9); simulated-account execution (rejected:
  marketplace users cannot link the gateway's ephemeral wallets, so it would not test A8); deterministic gateway signers
  (rejected: M2 keeps them ephemeral).
- **Findings (each fixed and documented in the harness README):** (1) **an Avalanche-funded contract could not accept a work
  submission** (`ContractSubmissionService` required a Solana escrow or fiat funding record; the job stayed
  `AWAITING_PAYMENT`): fixed by making the job follow the applied escrow outcome exactly as on the Solana rail and by accepting
  an Avalanche-rail milestone that reached FUNDED through the verified path; legacy rails unchanged; (2) the escrow releases
  only from `Submitted` (D4): the driver submits and anchors first; (3) freelancer registration needs tax and bank details:
  fake demonstration values; (4) **a failed `cast` call echoed a throwaway key into a scratch log and evidence file** (outside
  the repository; the key belonged to a destroyed Anvil chain): redacted in place, and the driver now redacts every error and
  checks the evidence against the generated keys; (5) Windows path and manifest-ordering issues in the harness.
- **Risks:** the harness depends on log-line formats for the signer addresses; the freelancer details are placeholders.
- **Files:** `phase-2/a2-local-stack/{run.sh,drive.mjs,README.md}`; evidence
  `phase-2/evidence/LOCAL_SIMULATION-a2-local-stack-20261104.json`; `ContractSubmissionService`, `AvalancheEscrowService` and
  tests. Commit `3c83392`.
- **Tests:** A2 run **PASS** (wallet links with replay refused; fund, submit, release FINALIZED with contract COMPLETED, job
  COMPLETED and notifications; F13 mutual refund with blocks mined between signatures, contract CANCELLED, signatures spent).
  Marketplace JDK 17 **412 pass** (memory-capped run). Full legacy reactor before the fix: 72 / 408 / 20 / 10 (L-015).
- **Result:** A2 IMPLEMENTED and PASSING.

### L-017: P3-C4, A6, drills, D-B analysis (2026-11-04)
- **Done:** P3-C4 stuck-escrow reporting (gateway issuer-control reader, `/escrows/{id}/alerts`, marketplace view, panel banner;
  read-only, O-6); A6 scanner health endpoint; drill report `phase-3/02-simulation-drills-2026-11-04.md`. Commit `ecd94e8`
  plus the drill commit.
- **Tests:** gateway JDK 21 115/0/3; marketplace JDK 17 414 pass; frontend 867; Foundry 55 pass 1 skipped; A2 with live
  blacklist reported and lifted: PASS.
- **Findings:** F14 arbiter loss on a Disputed escrow (owner request R12). D-B fee/tax/payout needs an Avalanche off-ramp,
  a new custody path: EXTERNAL decision, not built.
- **Not done (usage limit reached):** P3-C6 LOCAL clone measurement (optional); refreshing the CLAUDE.md state lines.
- **Next:** R12 and the D-B off-ramp decision (owner); P3-C6 (engineering, optional); external items unchanged (R1, X1 to X3, B7, R6).

### L-018: P3-C6 LOCAL clone measurement (2026-11-04)
- **Decision:** a Foundry lab in `phase-3/prototypes/escrow-clone-lab` (outside `avalanche-contracts/src`, no script, no
  manifest) measuring EIP-1167 per-escrow vault cost and blacklist blast radius. Authority: O-2 (owner) permits it LOCAL only;
  engineering decided under delegation.
- **Alternatives:** a full initializable copy of the escrow (rejected: duplicates the audited baseline for a measurement).
- **Results:** clone create + init 123,573 gas per escrow (baseline fund about 225k); deposit 62,268; payout 71,755; a
  blacklisted vault blocks only its escrow; a blacklisted shared holder blocks all. 4 tests passed.
- **Result:** P3-C6 DONE (evidence only); baseline unchanged.

### L-019: R6 delegated execution; R12 mutual-settlement variant (2026-11-04)
- **Decision:** R6 recorded as ENGINEERING EXECUTION AUTHORIZED UNDER DELEGATED AUTHORITY — OWNER APPROVAL PENDING (not owner
  approved). R12: the Lead's target design (two-party settlement of a Disputed escrow, no arbiter reassignment, no privileged
  withdrawal) built as `mutualSettleDispute` in an **isolated LOCAL-only variant** (`phase-3/prototypes/escrow-mutual-settlement`).
- **Authority:** Lead instruction 2026-11-04 "R6, R12 and Avalanche payout" (delegated engineering). Its own rule: "if the
  change conflicts with an existing explicit business rule, isolate the change and document the exact conflict".
- **Inspection before the change:** contract `FreelaXEscrow.sol` (seven escrow statuses; `mutualRefund` refuses Disputed at
  line 249; `resolveDispute` arbiter-only) and the ten transaction states (O-10/O-17: a settlement is one more user-relayed
  transaction, no new state). **Conflicts found:** O-5 (owner, 2026-11-01) preserved question 8 "mutual refund unavailable
  once Disputed" (direct conflict); O-2 shared immutable baseline (a new function needs a new contract version and
  deployment); CLAUDE.md section 6 (no change to `avalanche-contracts/src` without an owner decision). Hence a variant;
  the baseline was not touched. Kept: O-3, O-5 question 6 (binary outcome), O-6, D3, D4.
- **Design choices:** Disputed only (other states already have release/mutual refund); binary outcome (no split rule
  invented); message binds escrow id, outcome, amount, non-zero settlement hash, `disputedAt`, nonce, deadline, domain; a new
  type hash (no cross-type replay); separate `DisputeSettledByParties` event (indexers cannot confuse it with an arbiter
  decision); anyone may relay; pause does not block it. Rejected: allowing `mutualRefund` from Disputed in place (loses the
  outcome choice and silently widens an existing function), a partial split (new business rule), arbiter replacement (O-3,
  forbidden by the instruction).
- **Tests:** `run.sh` re-runs the baseline Core, Lifecycle and Invariant suites against the variant plus 20 adversarial tests,
  a reentrancy test and a settlement invariant suite: **72 passed, 0 failed, 0 skipped** (Foundry 1.8.7). First run: 3 failures
  in the new tests (stale `block.timestamp`/`block.chainid` reads after `vm.warp`/`vm.chainId` under `via_ir`); fixed in the
  test code (`vm.getBlockTimestamp()`, constant chain id), no contract change; the invariant handler gained a
  fund-submit-dispute action because the first run never reached a settleable escrow.
- **Result:** F14 OPEN on the baseline; variant IMPLEMENTED and TESTED, NOT ADOPTED; adoption is owner request R12.

### L-020: Non-custodial Avalanche payout adapter (2026-11-04)
- **Decision:** an independent payout adapter for the Avalanche rail (Lead instruction section 3), not a reuse of the Solana
  `SettlementDownstreamService` stages: the freelancer's own wallet transfers the released USDC to a partner deposit address;
  the gateway proves it from the receipt; the partner reports the fiat payout. Default `avalanche-payout.enabled=false`,
  partner `none` (explicit `UNSUPPORTED_RAIL`); a labelled `local-mock` partner for LOCAL_SIMULATION only.
- **Authority:** Lead instruction 2026-11-04 (delegated engineering; R6 owner approval pending). It supersedes, for interfaces,
  mocks and simulation only, the L-017 note "do not build" the off-ramp: no custody is created and no real partner or
  financial execution is enabled, which stays external.
- **Rationale:** the Solana pipeline starts with a Solana withdrawal, so reuse would fake steps or route value across chains.
  Verification by receipt logs (exactly one `Transfer(from, deposit, amount)` of the manifest token, FINALIZED) rather than
  trusting the reported hash; backend-built calldata (M11 rule: the UI builds none); capability by `(chainId, token address)`,
  never symbol; partner-reported fee/rate stored verbatim, FreelaX computes neither; `taxTreatment = NOT_DEFINED`.
- **Alternatives rejected:** routing through `SettlementDownstreamService` (Solana-bound, would fake an on-ramp); FreelaX
  collecting the funds and paying the partner (custody); summing several transfers to reach the amount (ambiguous proof,
  refused as AMOUNT_MISMATCH/AMBIGUOUS); confirming on CONFIRMED (not final); treating "no receipt" as failure.
- **Security review:** gateway endpoint read-only, input-validated, no signer; marketplace endpoints freelancer-only; mock
  fenced at startup (network id) and per request (gateway environment); unknown partner ids stop startup; one payout per
  milestone, per transfer hash and per partner order (V8 unique keys); a rejected hash cannot be resubmitted; a partner change
  is never silently followed. **Residual:** two concurrent first requests for the same milestone end with the second hitting
  the unique key (generic error, not `EXISTING`); harmless, not fixed.
- **Files:** gateway `TokenTransferMatcher`, `ChainClient.receiptLogs`, `EscrowActionService.verifyTokenTransfer`,
  `AvalancheController`, `Dtos` (+`TokenTransferMatcherTest`, `AvalancheApiTest` case); marketplace V8 and package
  `payout.avalanche` (status, entity, repository, port, disabled and mock partners, configuration, properties, service,
  controller), `AvalancheClient`, `AvalancheResults`, `application.yml` (+4 test classes); frontend `AvalanchePayoutSection`,
  panel, `api.ts`, types (+test); A2 harness flow 1b; `phase-3/03-avalanche-payout-adapter.md`.
- **Tests:** gateway JDK 21 **119/0/3**; legacy JDK 17 reactor **72 / 433 / 20 / 10**, BUILD SUCCESS; V7+V8 MySQL ITs **3/3**;
  frontend **30 files, 873**; A2 **PASS** with the payout flow (transfer FINALIZED + MATCHED, then simulated fiat PAID; reuse
  refused; before-release, client and refunded-escrow requests refused). Failures on the way, all in the new code and fixed:
  a record factory named like its accessor (compile error); three Mockito stubs that invoked a spy or a throwing stub (test
  code); a line-continuation slip in `run.sh` (cosmetic).
- **Result:** A4 payout part IMPLEMENTED (simulation, default off); real partner NOT IMPLEMENTED (external); fee and tax NOT
  DEFINED (owner).

### L-021: Push to origin on owner instruction (2026-11-04)
- **Decision:** push branch `avalanche/phase1-closure-phase3-proposal` (all local commits after `1ef0af7`) to `origin` as a new
  remote branch. `master` unchanged, no merge, no PR.
- **Authority:** owner instruction in the session, recorded in PROJECT_STATUS "Owner push decision (2026-11-04)"; covers this
  push only.
- **Checks before the push:** working tree clean; audit of `origin/master..HEAD` found no secrets, no Mainnet configuration,
  no change to `avalanche-contracts/src` or the Solana and legacy modules.
- **Effect:** the CI workflow runs on GitHub for the first time (D1); result to be recorded when known.

### L-022: Owner decisions R6 and payout recorded (2026-11-05)
- **Decision:** the owner answered the recommendation questions in the session: R6 **APPROVED as proposed**; payout = mock
  partner only, fee and tax reuse the existing Solana-rail rules, labelled simulated (real partner out of scope).
- **Not decided:** R12 (owner asked for more explanation); R1/C1 and the DB operator (owner asked for a more detailed
  proposal); R4 waits for E1.
- **Files:** PROJECT_STATUS (new section "Owner decisions (2026-11-05)", R6 row), decision-and-evidence-requests, CLAUDE.md
  section 5 and 10. Documentation only; no code, contract or configuration change.
- **Next:** fee/tax wiring for an Avalanche release reusing the Solana-rail rules (default off), after the Solana coupling of
  `SettlementDownstreamService` is analysed.
- **Addendum (same session):** owner chose **R12 option (1)**: adopt the mutual-settlement variant; O-5 question 8 amended for
  the two-party path; new contract version under O-2. Implementation not started.
- **Addendum 2:** owner answered R1/C1 and the R2 remainder: the owner is signer, funding owner and DB operator; device =
  encrypted keystore via `cast --keystore` on the owner's machine, new testnet-only wallet. E1/E2 stay BLOCKED until X1/X2 run.

### L-023: E1 plan gaps #25 and #16 closed in tooling; E2 dry run on V1 to V8; document fixes (2026-11-05)
- **Task:** P1-1 to P1-4 of the 2026-11-05 Phase 1 closure audit (owner said "làm thôi nào").
- **Action:** `broadcast_signed.mjs` reads USDC `balanceOf(sender)` and `decimals()` by `eth_call` (Fuji token pinned to
  Circle test USDC; LOCAL optional `USDC_TOKEN`) and, for plan entries with `probeLogs`, polls `eth_getLogs` for the lab
  contract from acceptance until the receipt (counts only); `sign_plan.sh` sets `probeLogs` on the E2 entry;
  `check_evidence.mjs` refuses a Fuji file without either. README: #25 text replaces "test USDC not needed"; E7 sample names
  corrected (six samples). Requests page: R3, R5, R9, R10, R11 status rows aligned with the 2026-11-04 delegated decisions.
- **Tests / evidence:** human-signed network-free tests **13 pass, 0 fail** (was 11); LOCAL run 19/19, checker OK
  (`phase-1/evidence/live/LOCAL_SIMULATION-human-signed-chain31337-20261105T035109Z.json`); E2 dry run on marketplace V1 to V8
  and payment migrations: six queries ran, writes refused (`phase-1/evidence/db-validation/...-20261105.txt`; not evidence).
- **Status:** DONE locally. E1/E2 stay BLOCKED on X1/X2 (owner). No Fuji request was made.

### L-024: R12 adopted: two-party settlement of a Disputed escrow in the baseline contract (2026-11-05)
- **Authority:** owner decision R12 option (1), 2026-11-05 (O-5 question 8 amended for this path; new contract version under
  O-2; no deployment of the previous version exists). Owner said "làm thôi nào".
- **Contract:** `mutualSettleDispute`, `mutualSettlementDigest`, `MUTUAL_SETTLEMENT_TYPEHASH` copied from the lab into
  `avalanche-contracts/src/FreelaXEscrow.sol`; `DisputeSettledByParties` and the function added to `IFreelaXEscrow`; EIP-712
  domain unchanged (`FreelaXEscrow` / `1`); lab tests moved to `avalanche-contracts/test/MutualSettlement.t.sol`; ABI and test
  bytecode re-exported with `scripts/export-artifacts.sh` (MockUSDC metadata-only churn reverted).
- **Gateway (Java 21):** event signature and decoding, calldata, typed data, `mutual-settle` action (prepare: two-signature
  flow as F13, 409 `ESCROW_NOT_DISPUTED`; LOCAL execute signs with the development buyer and freelancer wallets),
  issuer-control alerts list `mutual-settle`.
- **Marketplace (Java 17, additive):** `mutual-settle` action; engineering decisions (reversible): settlement hash derived as
  `sha256("avalanche-settlement:" + disputeId + ":" + RELEASE|REFUND)`; requires a recorded dispute in OPEN, UNDER_REVIEW or
  DECISION_PENDING_*; proposals held per outcome in the V7 table under `mutual-settle:release` / `mutual-settle:refund` (no
  schema change); `POST /contracts/{id}/avalanche/mutual-settle/signatures`; FINALIZED effect follows the chain outcome and
  marks the dispute RESOLVED_RELEASE / RESOLVED_REFUND. `ContractView.mutualSettlements` added (old constructors kept).
- **Frontend:** both outcomes offered to each party while the chain status is DISPUTED; wallet two-signature flow; simulated
  accounts in LOCAL only.
- **Tests:** Foundry **77 pass, 1 skipped** (was 55/1); gateway JDK 21 **119 run, 0 failed, 3 skipped** (new assertions inside
  existing tests: digest parity, Anvil settlement with swapped-signature revert, scanned event, API flow); legacy JDK 17 reactor
  **72 / 436 / 20 / 10, BUILD SUCCESS** (marketplace +3); frontend **30 files, 876 tests** (+3); `tsc -b` clean. First gateway
  run failed on a test bug (dispute opened before a submission; the contract refuses that), fixed in the test.
- **Not done:** A2 single-stack harness not re-run with a settlement; no Fuji deployment (B2 blocked).

### L-025: Avalanche payout fee and taxable income with the Solana-rail rules (2026-11-05)
- **Authority:** owner decision 2026-11-05 (payout: mock partner only; fee and tax as on the Solana rail, labelled simulated).
- **Action:** V9 (additive, nullable columns); `SolanaRailFeeTaxRules` restates the existing formulas with their sources;
  `AvalanchePayoutService.request` records fee, rate, source, observation time, taxable income and the treatment label;
  `PayoutView` exposes them (old rows: `NOT_DEFINED`); frontend payout section shows them as simulated figures.
- **Engineering choices (reversible):** the contract budget (the escrowed amount) is the base for both figures (the Solana
  rail uses the contract budget for the fee and the job budget for the taxable income; on the Avalanche rail both equal the
  escrowed amount, checked at funding); no MISA submission for this rail (the Solana tax stage is coupled to
  `ContractSettlement` and the off-ramp; wiring it would need a new stage, left NOT IMPLEMENTED).
- **Tests:** payout unit tests +3; MySQL ITs V7+V8 with V9 **3/3**; legacy JDK 17 reactor **72 / 439 / 20 / 10, BUILD SUCCESS** (marketplace +3; a first run failed on a test fixture without a contract budget, fixed in the test); frontend 877 (+1).
- **Status:** DONE locally. Not pushed.

### L-026: Phase 1 E1 human-signed Fuji run by the owner (2026-11-05)
- **Who:** owner signed (keystore) and broadcast; engineering: read-only balance/nonce/fee reads before the run, evidence
  review, `check_evidence.mjs` OK. No key, password or keystore content was ever seen by engineering.
- **Issues on the way:** faucet limits (Chainlink needs mainnet LINK; Builder Hub 24 h cooldown); `sign_plan.sh` failed with
  CRLF line endings (fixed with `.gitattributes`, commit `ff15885`); E7 wait cap too short (fixed after the run).
- **Result:** see the FUJI-OBS report; E1 PENDING OWNER REVIEW; E5/E6 partly observed, rest INCONCLUSIVE (R4).
- **Next:** owner reviews E1 and decides R4; X2 (six read-only queries on the development DB) is the remaining Phase 1 blocker.

### L-027: A2 harness covers the R12 two-party settlement; dispute recording fixed for the Avalanche rail (2026-11-05)
- **Authority:** the owner-approved next task (R12 adopted 2026-11-05; A2 re-run); the fix is additive in `marketplace-backend` (R11).
- **Action:** `drive.mjs` flows 3 and 4 (RELEASE, REFUND): fund, submit, marketplace dispute record, wallet `dispute` action, negative
  checks, both parties' wallet signatures, settlement, outcome and balances. LOCAL_SIMULATION only (Anvil 31337, MockUSDC); no Fuji, no
  key beyond throwaway Anvil keys.
- **Finding and fix:** the first run failed with `DISPUTE_INELIGIBLE`: `ContractDisputeService.open` had no Avalanche path (fiat funding
  proof or Solana escrow only), so a dispute could not be recorded on the Avalanche rail outside unit tests. Fixed by skipping the fiat
  funding proof for `paymentNetworkId` starting with `avalanche` (milestone state is the proof); state checks unchanged; legacy rails
  unchanged; +3 tests (`ContractDisputeServiceTest` 17/17).
- **Environment (not defects):** stale `MockOnRampProvider.class` in ignored `target/` made the marketplace jar fail to start (`clean
  package` fixed it); stale gateway jar rebuilt; evidence path must be `D:/...` for Node on Windows; Node here is 22.10.
- **Tests / evidence:** harness PASS (rc 0), `phase-2/evidence/LOCAL_SIMULATION-a2-local-stack-r12-20261105.json`; legacy reactor 72 / 442
  / 20 / 10 BUILD SUCCESS; human-signed tooling 13/13. Not re-run (no change): gateway, Foundry, frontend.
- **Limits:** the "mutual refund while Disputed" check shows only that nothing can be prepared without signatures (contract refusal is a
  Foundry test); the forged-signature rejection is seen as a refused send at gas estimation (no revert reason recorded). LOCAL-SIM is not
  Fuji evidence.

### L-028: Dispute lifecycle review on the Avalanche rail; legacy funding paths close the mixed-rail gap (2026-11-05)
- **Authority:** the owner's instruction to review the `6cca328` patch and finish the executable scope; additive marketplace changes (R11).
- **Findings and fixes:** see PROJECT_STATUS "Change note (2026-11-05, Avalanche dispute lifecycle review)": (1) a mixed-rail contract
  could reach FUNDED through a legacy funding path, so the dispute patch now requires an applied Avalanche `fund` row and the three
  legacy funding services refuse a contract with an Avalanche network id; (2) the administrator decision now has an Avalanche branch;
  (3) `dispute` is applied only when the chain reads DISPUTED and an arbiter `resolve` closes the dispute.
- **Tests:** targeted runs (security-sensitive): `ContractDisputeServiceTest` 19/19, `AvalancheEscrowServiceTest` 35/35,
  `FundingServiceTest` 9/9. The full coordinated validation is recorded in PROJECT_STATUS "Validation results".
- **Gaps recorded, not closed:** no unit test for the Solana-escrow and partner-escrow funding guards; the administrator decision is not
  driven on the live single stack. `validation-matrix.md` tracks them.

### L-029: Technical gap closure without test execution (2026-11-05, second session)
- **Instruction:** finish the remaining executable gaps; do not run any test, suite or harness in this session.
- **Gap A (legacy rail isolation):** completion guards added to the fiat and partner funding completion points (race with `enable`);
  helper trims its input; mock-based tests added for the Solana and partner entry guards, a race test for the fiat completion and a helper
  test. All **IMPLEMENTED, NOT EXECUTED**.
- **Gap B (admin decision and arbiter resolution end to end):** A2 `run.sh` seeds a throwaway dev-profile administrator; `drive.mjs` gains
  `arbiterResolveEscrow` (REFUND and RELEASE) and a shared `openDisputedEscrow`; the arbiter `resolve` now refuses a party that holds the
  administrator role. **IMPLEMENTED, NOT EXECUTED**.
- **Gap C (cross-module review by code reading):** `ContractCancellationService` and `SettlementService` fail closed for a funded Avalanche
  contract (they need a fiat funding record); the arbiter outcome follows the recorded decision (the caller cannot choose it); the decision
  is idempotent for the same key and conflicts for another; DB state moves before the chain only for the administrator decision
  (`DECISION_PENDING_*`, milestone `RELEASE_PENDING` / `REFUND_PENDING`, as on the Solana escrow) and the final states follow the chain read.
  No further defect found by reading; a pre-funding cancellation racing an already prepared `fund` transaction is recorded as an edge case
  (the escrow's own funding expiry applies), not changed.
- **No test, build, harness or CI was executed.** Commands for the final validation: `validation-matrix.md`.

### L-030: Final validation executed (2026-11-05)
- **Scope:** the coordinated validation of `validation-matrix.md`, in its order, on `f9398d0`; no feature work.
- **Result:** all suites passed on the first run; no source, test or harness file was changed. Foundry 77 passed / 1 skipped; gateway 119 run /
  3 skipped; reactor payment 72, marketplace 453, misa 20, solana-integration 10; frontend 877 in 30 files (`tsc -b` clean); tooling 13; A2
  PASS with the R12 settlement flows and the new administrator decision and arbiter resolution flows (evidence
  `phase-2/evidence/LOCAL_SIMULATION-a2-local-stack-final-20261105.json`).
- **Test strength:** a mutation check removed four guards one at a time; each was caught by its intended test; source restored, jar rebuilt.
- **Environment (not defects):** none new; Node 22.10 on the host is not used for the frontend (a Node 24.19.0 image is).
- **Classification:** LOCAL-SIM. Nothing here validates anything on Fuji; B2, B7, E2 and R4 are unchanged.

### L-031: Local-first completion of the external-pending items (2026-11-05, third session)
- **Instruction:** close the remaining items by LOCAL procedures; no Fuji or Mainnet deployment; R4 by documented limitation (recorded as stated; owner confirmation pending if the sender was not the owner).
- **Done and executed:** partner completion guard + tests; E1 evidence review script and report; E2 synthetic validation script and output; environment validator, runbook; AI-assisted Vietnamese review; browser wallet validation (Playwright + Edge, EIP-1193 test double); compose build and start from a throwaway env with the project's partner-mock E2E and administrator E2E scripts (run from copies next to a throwaway `.env`; the repository `.env` was never read); security review (`security-review-2026-11-05.md`).
- **Defects found and fixed (each with a test or a re-run):** the UI could not choose the Avalanche rail; wallet errors shown in English; partner completion reached the partner backend before the guard; the marketplace service did not receive the Avalanche settings in compose; the frontend image had no Avalanche flag; `.env.example` lacked the JWT secret (64+ characters) and password (72 bytes) limits.
- **Mistakes of mine, corrected:** the first compose attempts failed because my throwaway env had too-short JWT secrets and then 74-character passwords (bcrypt limit); a killed harness run left a manifest backup file, which I restored by hand; `curl -o /dev/null` does not work with the Windows curl (use a shell redirect).
- **Not done / outside:** MetaMask itself; disconnect and account-change events; the compose `avalanche` profile run; `partner-mock-outage-e2e.mjs`; the owner's X2 and `.env` check; native Vietnamese review; Fuji anything.
- **Tests:** reactor 72 / 455 / 20 / 10; frontend 31 files / 881; A2 PASS; browser PASS; environment 11/11; E2 6/6.

### L-032: Final local completion (2026-11-05, fourth session)
- **Done and executed:** Compose Avalanche stack (`phase-2/compose-avalanche/`: override file for Anvil with a state volume, throwaway env generator, orchestration script, outage driver); the three drivers PASS in one run on images built by compose; MySQL integration tests 6/6 on a throwaway MySQL 8.4; commit message of `d0bf156` corrected (message only, tree identical, now `c7f769d`).
- **Defects found by running the stack (each fixed):** empty chain answer gave HTTP 500 (now 502 `CHAIN_STATE_UNREADABLE`); compose Anvil lost its state on restart (root user for the volume); wallet panel did not check the account; missing-wallet error was generic; keyless execute used a count-based key; compose lacked the gateway RPC pacing variables.
- **Mistakes of mine, corrected:** the first outage script switched interval mining off again when undoing manual mining (Anvil's modes are exclusive; the last call wins), so blocks stopped and a transaction stayed CONFIRMED; it also did not hand the escrow roles over to the gateway's new ephemeral signers after restarting the gateway (F3), so later authorizations were refused with `InvalidAuthorization` (correct fail-closed behaviour). Both were script errors, found through diagnostics added to the script, not product defects. The failed runs are kept as history (`compose-avalanche-20261105-run1`, `-run3`).
- **Decisions:** finding 9 left unchanged (authentication policy; see the security review); Vietnamese role terms are Client and Freelancer; loanwords unified inside Vietnamese text (mechanical, then read and tested).
- **Not done / outside:** MetaMask, wallet event subscriptions in the UI (verified not needed because every action re-queries the wallet), a native Vietnamese review, X2, Fuji. The compose-built frontend image of the earlier compose run predated the vocabulary change; the final run used the final image.
- **Tests:** reactor 72 / 456 / 20 / 10; gateway 122 (3 skipped); frontend 32 files / 883; MySQL ITs 6; compose drivers PASS (45 + 15 + 9 recorded steps); environment validator 12 checks.

### L-033: Structural refactoring of the two Avalanche modules (2026-11-06)
- **Scope:** `avalanche-integration` and the Avalanche classes of `marketplace-backend`. Not touched: Solana code, payment and MISA backends, frontend, contracts, compose and deployment files, the legacy marketplace services (they only contain Avalanche guard lines), Flyway migrations.
- **Gateway:** `api.Dtos` split into 3 request and 15 response types; `EscrowActionService` (469 lines) split into `EscrowActionService` and `EscrowQueryService` with implementations; `SubmissionService` and `TxTracker` became `TransactionSubmissionService` and `TransactionReconcileService` with implementations; repositories, entities and exceptions moved to their packages; the controllers only delegate; error codes live in `AvalancheErrorDefinitions` (API) and `EnvironmentErrorDefinitions` (startup guards) instead of string literals; the substring parsing of exception messages in the exception handler is gone; fully qualified names replaced by imports.
- **Marketplace:** `AvalancheResults` and the nested types of the services and controllers became one file each; `AvalancheEscrowService` (742 lines) became an interface, `AvalancheEscrowServiceImpl` and `AvalancheActionAuthorizer`; `EvmWalletLinkService` and `AvalanchePayoutService` got interfaces and implementations; payout entity, repository, controller and properties moved to the standard packages; action names are the enum `AvalancheAction`, recorded error classes `AvalancheErrorClass` (values unchanged).
- **Found and handled:** an uncommitted dependency edit in `avalanche-integration/pom.xml` (explicit `okhttp 4.12.0`) put `okio 3.6.0` next to web3j's `okhttp-jvm 5.5.0` and made 49 gateway tests fail with `NoSuchMethodError okio.Okio.socket`; the edit was reverted to the committed pom (the gateway builds and passes without it). Stale classes in `target/` after package moves cause duplicate-bean failures; use `clean`.
- **Reported, not changed:** non-numeric `amount` on `fund` still ends in HTTP 500 (`new BigInteger`); `WalletSignatureRequest` is lenient about unknown properties (the strict annotation sat on another type in the source); legacy marketplace services keep fully qualified names in Avalanche guard lines.
- **Tests (this machine, LOCAL-SIM):** gateway 122 run, 0 failures, 3 skipped (same as before); legacy JDK 17 reactor payment 72, marketplace 456, misa 20, all passing; MySQL ITs 6/6 on a throwaway MySQL 8.4; compose Avalanche run on images built from the refactored sources: `drive.mjs` PASS (45 steps), `outage.mjs` PASS (setup, O1 to O7b). Not re-run (code untouched): Foundry, frontend, the browser driver.

### L-034: Owner decision on the Solana removal; new work branch (2026-11-12)
- **Sync:** the local `avalanche/phase1-closure-phase3-proposal` was reset to `origin` (`a700c29`; the local push-note commit
  `b543b65` was superseded and kept only as local branch `local-backup/push-note-b543b65`); local `master` fast-forwarded to
  `origin/master` (`6f47900`); new branch **`avalanche/next`** from `master`.
- **Decision recorded:** the owner confirmed the removal of the Solana modules from `master` as an official decision; backup
  = branch `solana` (`a700c29`, verified). CLAUDE.md rules that still said "Solana stays intact" were updated.
- **Open (owner):** the default primary rail is still SOLANA in code while the Solana gateway is gone from `master`.
- **Status:** documentation only, committed locally on `avalanche/next`, not pushed.

### L-035: Default rail AVALANCHE and rail on by default (2026-11-12)
- **Authority:** owner decision 2026-11-12 (option a; "change the rail and enable the gateway").
- **Changed:** `marketplace.primary-rail` default AVALANCHE, `avalanche-gateway.enabled` default true (application.yml,
  `PrimaryRailPolicy`, docker-compose.yml, .env.example). Compose profile `avalanche` kept (see PROJECT_STATUS); partner
  fiat-mock rail needs `MARKETPLACE_PRIMARY_RAIL=SOLANA` for new contracts.
- **Tests:** JDK 17 reactor of master (clean build) payment 72, marketplace 456, misa 20, BUILD SUCCESS, same as the 2026-11-06 baseline (a first run without clean failed with 34 InstantiationError from a stale AvalancheEscrowServiceTest.class left in target/ by the previous branch; environment, not code).
- **Not run:** compose drivers and partner-mock end-to-end scripts (need the full stack; the partner scripts now need the
  explicit SOLANA setting).

### L-036: Stabilisation after the default-rail change (2026-11-12)
- **Authority:** owner "bắt đầu đi" on steps 1 to 5 proposed in the session; container clean-up approved by the owner.
- **Done:** see PROJECT_STATUS change note (2026-11-12, stabilisation). Results: Foundry 77/1, gateway 122/0/3, reactor
  72/456/20, frontend 32/883, compose drivers drive/browser/outage PASS on one run. `start-dev.sh`/`stop-dev.sh` added and used.
- **Environment issues (not code):** Docker Desktop had to be started twice; stopped containers of an older compose project
  `freelax` held the names `shared-mysql`/`shared-redis` (containers removed with approval, volumes kept); port 8080 is held by
  a Windows `svchost` service (frontend moved to 8088 for the run); a session end interrupted one run (stack torn down with
  `stop-dev.sh` and re-run). The evidence was scanned against the run's own throwaway env values before committing.
- **Open:** R13 (Solana code paths); partner-mock flows not re-run; the dev stack is left running (stop with `stop-dev.sh`).

### L-037: R13 option (a): Solana rail switch, default off (2026-11-12)
- **Authority:** owner "chọn a" on R13.
- **Change:** `solana-cpr.enabled` (default false at runtime); single guard in `SolanaCprClient.execute` (every HTTP call to
  the Solana gateway passes there) throwing the existing non-definitive `SolanaCprException` with `SOLANA_RAIL_DISABLED`;
  Solana escrow scheduler idle when disabled; compose and `.env.example` pass-through.
- **Tests:** clean JDK 17 reactor of master 72 / 460 / 20, 0 failures, 0 skipped (marketplace +4: SolanaCprClientDisabledTest 2, SolanaEscrowTimeoutSchedulerTest 2; baseline 456).
- **Runtime check (same day):** dev stack rebuilt from `2f49efa` (`start-dev.sh drive.mjs`, `SOLANA_CPR_ENABLED` unset, so false): marketplace started normally; `drive` **PASS** (Avalanche flows incl. R12 settlement and arbiter paths). Evidence kept local in `.avalanche-dev/evidence/` (not committed).

### L-038: B7 with a real MetaMask (2026-11-20)
- **Authority:** owner "bạn thử test trên trình duyệt thật kèm meta mask đi"; owner approved every MetaMask prompt.
- **Before:** remote checked (no new branches; `master` = merge of PR #10); dev stack rebuilt; `drive` PASS and `browser` PASS
  (15 steps) on `master` `0315c15` (first browser attempt lacked `PLAYWRIGHT_CORE`, environment only).
- **Run:** see PROJECT_STATUS change note (2026-11-20) and `phase-2/evidence/LOCAL_SIMULATION-b7-metamask-20261120.json`:
  link, fund, release with MetaMask PASS; contract COMPLETED, escrow RELEASED, freelancer 5 USDC (simulated).
- **Open:** two UI observations (Solana opt-in button visible with the rail off; legacy payout panel wording); MetaMask
  account-change/disconnect and dispute paths not exercised.

### L-039: Solana controls hidden in the UI (2026-11-20)
- **Authority:** owner "cái râu ria còn liên quan đến Solana thì ẩn đi để giao diện nhìn sạch sẽ".
- **Change:** `frontend/src/solanaUi.ts` (`VITE_SOLANA_ENABLED`, default false); Solana opt-in button, Solana wallet panel on
  the simulated path and the sign-in auto Solana wallet call gated; payout wording without "Solana"; build pass-through.
- **Tests:** frontend 32 files / 885 (+2 in `Funding.test.tsx`), `tsc -b` clean.

### L-040: Legacy money sections hidden on Avalanche-rail contracts (2026-11-20)
- **Authority:** owner "tập trung sửa lại hai cái giao diện kia cho đúng" (observations of L-038).
- **Change:** `financeStatus.ts` helpers (`avalancheContract`, `avalancheFunded`, `avalancheReleased`); `ContractLifecycle.tsx`
  hides the legacy funding panel and settlement section; `financeSpine.ts` / `Finance.tsx` chain-based labels and
  not-applicable legacy stages; `Workflow.tsx` partner-mock sentence hidden on Avalanche contracts.
- **Tests:** frontend 32 files / 890 (+5 in `ContractFinancial.test.tsx`), `tsc -b` clean; verified in Chrome on the dev stack.

### L-041: Avalanche panel offers by on-chain state (2026-11-20)
- **Authority:** owner "có đồng ý làm luôn mấy cái đó" (open points of L-040).
- **Change:** `offersForChainState` in `frontend/src/avalancheActions.ts`, used by `AvalancheEscrowPanel.tsx` (replaces the
  single R12 mutual-settle filter); the action group is not rendered when no action applies.
- **Tests:** frontend 32 files / 894 (+4 in `avalancheActions.test.ts`; `AvalanchePanel.test.tsx` fixtures given a chain state),
  `tsc -b` clean; verified in Chrome.

### L-042: B7 notification observation corrected (2026-11-20)
- The "freelancer notifications empty" observation of L-038 was wrong: the checking script read the page wrapper, not
  `data.data`. Re-read: RELEASE_CONFIRMED, FUNDING_CONFIRMED, JOB_ASSIGNED present for the freelancer; release notification
  visible to the client on the Hoạt động page. Evidence file corrected with a dated note. No code change.

### L-043: Avalanche contracts approved by the on-chain release only (2026-11-21)
- **Authority:** owner "có tôi đồng ý luôn" on the proposed fix.
- **Change:** backend `ContractSubmissionService` (APPROVE refused, auto-review skipped on Avalanche contracts); frontend
  `ContractLifecycle.tsx` (no approve button, release hint). Tests: `ContractSubmissionServiceTest` +1,
  `ContractLifecycle.test.tsx` +1.
- **Results:** JDK 17 reactor (clean) 72 / 461 / 20; frontend 32 / 895, `tsc -b` clean.
- **Local data:** demo contract "Landing page…" reverted from RELEASE_PENDING/APPROVED to SUBMITTED in the dev stack database.

### L-044: Simulated-account buttons removed for the parties (2026-11-21)
- **Authority:** owner "có tôi đồng ý luôn" (fix of the simulated-account buttons reported during demo preparation).
- **Change:** `AvalancheEscrowPanel.tsx` `simulatedFor` (arbiter, or release by a non-client); `AvalanchePanel.test.tsx` updated
  (+1 test; the extension-request test now uses the wallet path).
- **Results:** frontend 32 / 896, `tsc -b` clean. Probe on the dev stack (2026-11-20): party `execute` of `fund` REVERTED
  with linked wallets, as explained above.

### L-045: MISA Decree 117 withholding scheme (2026-11-21)
- **Authority:** owner decision 2026-11-21 (PROJECT_STATUS "Owner decision (2026-11-21)"): step 05 option (a), PIT 2% + VAT 5%.
- **Change:** `misa-backend` `TaxScheme`, `TaxEngineService` default methods, payout/certificate entities, request/response
  DTOs, PDF and XML. Tests: `CertificateRecoveryTest` +2, `PayoutTransactionServiceImplTest` +2.
- **Results:** misa-backend (JDK 17, clean) 24 / 24 pass.

### L-046: MISA certificate for released Avalanche escrows (2026-11-21)
- **Authority:** owner decision 2026-11-21 (step 05 option (a), Decree 117).
- **Change:** `AvalancheTaxCertificatePreparer`, `AvalancheTaxCertificateScheduler`, `TaxCertificateServiceImpl`
  (`exportForAvalancheRelease`, Avalanche completion check, scheme-aware payout record, VAT from MISA), `MisaBackendClient`
  (scheme overload, `income.vatWithheld`), `WorkContractRepository` query, V10 migration, config flag. Test:
  `AvalancheTaxCertificateTest` (4).
- **Results:** JDK 17 reactor (clean) 72 / 465 / 24.

### L-047: Avalanche finance stages 03 to 05 (2026-11-21)
- **Authority:** owner decision 2026-11-21.
- **Change:** `financeSpine.ts` (`contractMoneyStages` with the payout view), `financeStatus.ts` (refresh until the
  certificate exists), `Finance.tsx` (payout read, VAT on the tax page), `types.ts`. Tests: `ContractFinancial.test.tsx`
  (stage test rewritten, +2).
- **Results:** frontend 32 / 898, `tsc -b` clean.

### L-048: VND payouts in progress advance automatically (2026-11-21)
- **Authority:** owner "có luôn bạn" (offer to remove the manual "Làm mới chi trả" step).
- **Change:** `AvalanchePayoutRefreshScheduler`, `AvalanchePayoutRequestRepository.findTop20ByStatusInOrderByUpdatedAtAsc`,
  config `avalanche-payout.auto-refresh`; frontend `AvalanchePayoutSection.tsx` polling, `contractFinanceNeedsRefresh` payout
  argument. Tests: `AvalanchePayoutRefreshSchedulerTest` (1), `AvalanchePayoutSection.test.tsx` +1.
- **Results:** JDK 17 reactor (clean) 72 / 466 / 24; frontend 32 / 899, `tsc -b` clean.

### L-049: README section on how FreelaX uses Avalanche (2026-11-21)
- **Authority:** owner "Ghi vào luôn đi", then "commit và push đi" (push of branch `avalanche/readme-avalanche-section`).
- **Change:** `README.md` new section after "Kiến trúc nhanh"; PROJECT_STATUS owner push decision and change note.
- **Results:** documentation only; no suite affected, none run.

### L-050: README restructured for the judges (2026-11-21)
- **Authority:** owner request in session (Vietnamese README showing the strengths; no simulation section; Fuji phrased as human-signed by design).
- **Change:** `README.md` rewritten; relative links checked to exist. Branch `avalanche/readme-judges` (from `avalanche/readme-avalanche-section`), not pushed.
- **Results:** documentation only; no suite affected, none run.

### L-051: README end-to-end guide for the judges (2026-11-21)
- **Authority:** owner request in session.
- **Change:** README "Dành cho ban giám khảo" rewritten (start, accounts, MetaMask, manual E2E, branches, drivers); relative links checked. Branch `avalanche/readme-e2e-guide`, not pushed.
- **Results:** documentation only; the walk-through and the funding commands were not executed in this change.

### L-052: Fee and tax single source, upgrade proposal filed (2026-11-22)
- **Authority:** owner session (15-item upgrade proposal; item 9 marked "làm ngay, không cần quyết định mới"); section 8 rules.
- **Change:** dated notes in `docs/business/README.md` and `PAYMENT_FLOW.md` (Solana-rail 10% vs Avalanche-rail TNCN 2% + GTGT 5%);
  golden tests `TaxEngineServiceDecree117Test` (misa) and `goldenFiguresOfTheAvalancheTaxCertificateScreenshot` (marketplace);
  Javadoc on `SolanaRailFeeTaxRules.storedTaxRate`. The other items filed as R14. Branch `avalanche/fee-tax-single-source`, not pushed.
- **Results:** JDK 17 reactor `mvn -B -ntp clean test` (maven:3.9-eclipse-temurin-17): payment 72, marketplace 467, misa 26, 0 failures, 0 skipped.
- **Not done:** item 8 (alerts, engineering, not started); gateway, Foundry and frontend suites not affected, not run.

### L-053: Business docs rewritten for the Avalanche rail (2026-11-22)
- **Authority:** owner instruction in session.
- **Change:** `docs/business/README.md`, `PAYMENT_FLOW.md` rewritten from the code; links checked to exist.
- **Results:** documentation only; no suite affected, none run.

### L-054: Operator alerts in the gateway (2026-11-22)
- **Authority:** owner "Bắt đầu làm luôn mục 8 đi"; delegated authority (default off, report-only).
- **Change:** `alert/OperatorAlertMonitor`, `config/AlertProperties`, `config/AlertConfig`, `dto/response/AlertsResponse`,
  `StatusController` `GET /alerts`, `application.yml` keys. Tests: `OperatorAlertMonitorTest` (3), `WebContextStubTest` +1,
  `TxSpringWiringTest` (alerts enabled in the tx context, healthy stack quiet).
- **Results:** gateway `mvn -B -ntp -pl avalanche-integration -am clean test` (maven:3.9-eclipse-temurin-21, Testcontainers):
  126 run, 0 failures, 3 skipped (the optional ones; `TxSpringWiringTest` ran). Other suites not affected, not run.
- **Next:** marketplace part of item 8 (stuck-escrow sweep, reconciliation mismatch alert), behind its own flag.

### L-055: Owner decision R14 recorded; Solana documents removed (2026-11-22)
- **Authority:** owner decision 2026-11-22 (PROJECT_STATUS "Owner decision (2026-11-22): upgrade proposal R14").
- **Change:** deleted `docs/business/` BROWSER_DEMO_GUIDE, CUTOVER_RUNBOOK, PAYMENT_FLOW_REBUILD_CHECKLIST, SOLANA_ARCHITECTURE,
  UNIFIED_FLOW_LOCAL_TERMS, VERIFICATION, `archive/`, `images/` and the screenshot script that only fed them; root README Solana
  paragraph and links removed; references in `.env.example` and `docs/ui` handoff fixed.
- **Results:** documentation only. Code names containing "Solana" (`SolanaRailFeeTaxRules`, `SOLANA_*` variables) are unchanged.

### L-056: Escrow v2, Fuji authorization signer, content-addressed evidence, permit funding (2026-11-22)
- **Authority:** owner decisions 2026-11-22 (PROJECT_STATUS "upgrade proposal R14" and "(2026-11-22, second)").
- **Change:** `avalanche-contracts`: `FreelaXEscrowV2.sol`, `IFreelaXEscrowV2.sol`, `DeployV2.s.sol`, MockUSDC EIP-2612 permit +
  `version()`, tests (`FreelaXEscrowV2.t.sol` incl. 2 invariants, `DeployV2Test`); local stacks and `deploy-local.sh` deploy v2.
  Gateway: v2 bindings (terms, typed data, 22-word state, `TermsAnchored`, `fundWithPermit`, permit typed data), manifest v2
  check, `KeystoreAuthorizationSigner` (AVALANCHE_FUJI only, AUTHORIZATION only, `AVALANCHE_FUJI_AUTHORIZATION_*`).
  Marketplace: `termsHash` from the accepted fingerprint, funding mismatch on a different on-chain hash, V11 evidence files
  (upload/download, hash bound into the payload hash), permit pass-through. Frontend: terms-hash check, evidence upload and
  hash check, permit funding. Docs: `phase-3/fuji-v2-deployment.md`, `phase-3/r14-feasibility-12-13-15.md`.
- **Results (clean builds):** Foundry 98 pass (fork suite excluded); gateway 132 run, 0 failures, 3 skipped (the optional ones);
  JDK 17 reactor payment 72, marketplace 472, misa 26, 0 failures; frontend Node 24.19.0 `tsc -b` clean, 33 files / 903 tests.
- **Not run:** compose `drive` with v2 (next), MySQL ITs (V11 not validated against MySQL yet), Fuji (owner deploys).

### L-057: Compose drive on escrow v2 (2026-11-22)
- **Run:** `compose-avalanche/run.sh <out> drive.mjs` on `7a1f495`: images built by compose, escrow **v2** deployed by `DeployV2.s.sol`,
  marketplace migrated by Flyway through V11 with `ddl-auto=validate` against MySQL 8.4. Result **PASS** (46 driver lines: link,
  fund, submit, release, payout, mutual refund, stuck escrow, R12 settlements, administrator and arbiter flows).
- **Evidence:** `phase-2/evidence/compose-avalanche-20261122-v2/LOCAL-SIM-drive.json` (LOCAL-SIM). The permit path and the
  evidence upload are covered by unit tests only; the driver does not exercise them.

### L-058: FreelaXEscrowV2 deployed and verified on Fuji (2026-11-22)
- **Authority:** owner decisions 2026-11-22; the owner signed the deployment with their keystore; Claude requested testnet AVAX
  from the Builder Hub faucet in the owner's browser at the owner's request (connected wallet = deploy wallet) and ran the
  keyless verification.
- **Result:** escrow `0x8Ce84118F145183E7F1076626438393C0Cc4Ae81`, source verified on Snowtrace (Exact Match); configuration read
  back on chain. Evidence `phase-3/evidence/FUJI-OBS-escrow-v2-deployment-20261122.md`; manifest committed (addresses only).

### L-059: Documentation of the Fuji deployment and the R14 changes (2026-11-22)
- **Authority:** owner request in session. **Change:** `README.md`, `CHANGELOG.md` (new), `docs/business/README.md`,
  `docs/business/PAYMENT_FLOW.md`; relative links checked to exist. **Results:** documentation only; no suite affected, none run.

### L-060: Full E2E of every step, one defect fixed (2026-11-22)
- **Authority:** owner "test E2E toàn bộ các khâu, và vá lại lỗi vặt nếu có", then one commit pushed to `master`.
- **Change:** `drive.mjs` flow 1c (permit funding with one transaction, on-chain terms hash equal to the contract fingerprint,
  content-addressed evidence with negative checks, release). Defect: with `payment-flow.cutover-enabled=false` (the Avalanche
  stacks) a contract stored no terms fingerprint, so the anchored hash covered price and dates only and the UI had nothing to
  compare. Fix: `JobServiceImpl` records `escrowTermsFingerprint(job)` (domain `FREELAX_ESCROW_TERMS|v1`, deliverables and criteria
  included) on every non-unified contract at assignment; `ContractSummaryResponse.termsFingerprint`; the panel compares it.
- **Results:** JDK 17 reactor payment 72 / marketplace 472 / misa 26, 0 failures; frontend 33 files / 903; compose
  `drive` (52 lines) `browser` (16) `outage` (10) **PASS** (evidence `phase-2/evidence/compose-avalanche-20261122-e2e/`).

### L-061: README guide to switch the running stack to the Fuji escrow (2026-11-22)
- **Authority:** owner "Ghi thêm hướng dẫn đổi môi trường đó nữa, ở chỗ phù hợp trong readme rồi push".
- **Change:** new overlay `phase-2/compose-avalanche/docker-compose.fuji.yml` (gateway only: AVALANCHE_FUJI, the two allow-listed
  RPC hosts, manifest `AVALANCHE_FUJI.json`, dev signers off, owner's auth-signer keystore mounted read-only, password from the
  owner's shell, compose refuses to start without it); README "Dành cho ban giám khảo" section 7. Same settings as
  `phase-3/fuji-v2-deployment.md` section 4. No code change.
- **Results:** `docker compose config` with the overlay and dummy values renders the Fuji gateway settings and fails closed without
  the password. **NOT VALIDATED:** the gateway was not started against Fuji (needs the owner's keystore password); no Job run on Fuji.

### L-062: Repository audit: frontend layers and Tailwind, dead code in all modules (2026-12-14)
- **Authority:** owner master prompt and instructions in session (PROJECT_STATUS "Owner decision (2026-12-14)"): all modules,
  one commit without Claude attribution, push `master`.
- **Change:** see [REPOSITORY_AUDIT_REPORT.md](../../REPOSITORY_AUDIT_REPORT.md).
  - The frontend moved to layered `src/`, with arch check and ESLint.
  - The CSS was translated rule by rule into Tailwind utilities (specificity kept; cascade order kept by ordering
    variants; pairs chosen from the DOM states the tests render).
  - Dead code was removed in payment, marketplace, misa, avalanche-integration and the Foundry tests.
- **Results:** frontend tsc clean, 33 files / 903, arch PASS, lint 0 errors; payment 72, marketplace 472, misa 26 (JDK 17,
  `clean test`); gateway 132 / 129 / 3 skipped (JDK 21, Testcontainers ran); Foundry 98 pass / 1 skipped; renamed MySQL ITs
  2/2 and 1/1.
  - **Visual comparison against `445bdbf`:** 416 differing property values out of 1,060 states x 3 widths, none on a production
    screen.
  - **NOT VALIDATED:** compose drivers; full app with real MySQL/Redis.

### L-063: Audit follow-up: lint to zero, Foundry flake, shorter class strings (2026-12-14)
- **Authority:** owner request in session ("sửa tiếp cái này", the four exceptions of the audit report); engineering decided
  under section 8. Pushed to `origin/master` on owner instruction "Push đi" (2026-12-14).
- **Change:**
  - ESLint 31 warnings to 0, gate `--max-warnings 0`.
  - `Deploy.t.sol`: V1 and V2 local deploys run in one test, because both write the same manifest file.
  - Class strings rewritten by component-graph analysis checked against the Tailwind cascade: dead and dominated tokens
    removed, always-true contexts stripped, descendant rules moved onto their elements, canonical spelling.
- **Results:**
  - frontend `npm run verify` PASS (arch, lint 0, tsc, 33 files / 903, build);
  - Foundry 97 pass / 1 skipped, 3 runs in a row;
  - visual harness against `0079014`: 0 differences on 1,060 states at 12 widths.
  - **NOT RE-RUN:** Java suites (no Java change).
