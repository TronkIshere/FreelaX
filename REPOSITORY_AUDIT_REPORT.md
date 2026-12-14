# FreelaX repository audit report (2026-12-14)

Scope: the whole FreelaX repository, run on the owner's "master prompt" (documentation-first engineering, framework-native
optimization, physical dead code deletion, semantic naming, frontend reconstruction against a reference frontend,
Tailwind-only styling, regression verification). Owner adjustments given in the session:
- FreelaX is the target.
- The rise-ai frontend (`D:\MiniProject\rise-ai\rise-ai-frontend`) is the reference whose architecture is learned. It was not
  modified in this run.
- All modules are covered.
- The result is one commit on `master` with no Claude co-author line.

Baseline: `origin/master` `445bdbf`. Simulation scope (`docs/SIMULATION_SCOPE.md`) and the hard stops of
`docs/avalanche-migration/CLAUDE.md` section 6 were kept, except where the owner's instruction is recorded in
`PROJECT_STATUS.md` ("Owner decision (2026-12-14)").

## 1. What changed

### Frontend (`frontend/`)
- **Layered source tree learned from rise-ai.** 93 files moved with `git mv`; every import was rewritten to the `@/` alias.
  - `app/` holds `App.tsx`.
  - `pages/` holds one screen per file plus its tests.
  - `components/ui/` holds `PageBlocks`, `JobRowIdentity`, `kinetic/`, `job-thumbnails/` and `classNames.ts`.
  - `api/` holds `client.ts`, the wire types and the wallet adapters.
  - `auth/` holds `session.tsx`.
  - `lib/` holds the pure presentation helpers.
  - `styles/global.css` is the only stylesheet.
  - The `@/` alias is configured in `tsconfig.json` and `vite.config.ts`.
- **`npm run arch:check`** (`scripts/check-architecture.mjs`, adapted from rise-ai) enforces:
  - the layer import rules; `lib` and `components/ui` may reach `api` only through `import type`;
  - HTTP only in `api/`;
  - no raw hex colours outside `components/ui/kinetic/palette.ts`;
  - no stylesheet other than `styles/global.css`.
- **ESLint 9** with typescript-eslint, react-hooks and react-refresh: the same configuration and versions as rise-ai.
- **New npm scripts:** `typecheck`, `lint`, `arch:check`, `verify` (runs all of them, then test and build).
- **Tailwind CSS 4 only** (`tailwindcss` and `@tailwindcss/vite` 4.3.5, exact pins). `styles.css` (1,985 lines, 189,789 B) and
  `kinetic.css` (50 lines) are deleted. `styles/global.css` (75 lines, 3.1 kB) keeps only:
  - **Theme:** 28 colours, 17 of them former off-palette hex values now named; plus 8 type sizes.
  - **12 breakpoint variants:** `upto-1120` to `upto-520` and `from-761-upto-1120`, which reproduce the original media
    queries exactly.
  - **4 keyframes.**
  - **The element defaults** that existed before. There is no preflight, so browser defaults are unchanged.
- **How the CSS became utilities** (a one-off migration tool; the tool is not committed):
  - **Anchoring.** Each rule became utilities on the element it styles. The rule's rightmost class becomes `&`, and the rest of
    the selector becomes an arbitrary variant. For example, `.ku-card .button` becomes `[.ku-card_&]:bg-cream` on the
    button. Specificity is exactly preserved.
  - **Ordering.** Where two equal-specificity rules met on one element, the later rule was ordered after the earlier one, so
    the stylesheet's cascade order still decides. This was done by wrapping a selector part in `:is()`, which keeps
    specificity, in 87 places.
  - **Which pairs were ordered.** Only pairs that occur together in one of the DOM states the test suite renders.
  - **Component props.** A page's `className` passed into a component is ordered after the component's own utilities,
    because `kinetic.css` used to load first.
  - **Hooks.** Plain class names stay in the markup only where tests, e2e scripts or contextual variants select them. 285
    tokens with no remaining role were removed, and 96 selectors that matched nothing in the code were dropped.
- **Tone and state classes now come from lookup maps of full class names** instead of concatenated fragments, so Tailwind can
  see every class: `surfaceClasses`, `financeColorClasses`, `stageClasses`, `taxToneClasses`, `reconClasses`, plus the existing
  `jobTones` and `applicationTones`.
- **Shared class strings.** The 28 class strings used in 3 or more places are named constants in
  `components/ui/classNames.ts`, replacing 341 copies.
- **SVG colours.** The Overview illustration's SVG `fill`/`stroke` values now reference theme variables
  (`var(--color-ink)` and so on) instead of the removed `--ink` names.
- **Dead code:** 3 unused functions and variables in `scripts/unified-browser-edge-e2e.mjs` (`env`, `applyAndAssign`, `shot`).
  `env` read the repository `.env` and was never used.
- **Lint fixes:** `prefer-const` in `AvalanchePanel.test.tsx`; an ambiguous multi-line call in `Polish.test.tsx`.
- **Test assertions** that compared exact `className` strings (5 tests) now check the hook classes. No assertion was removed.
- **Documentation:** `frontend/README.md` gained "Source layout" and "Styling". `docs/ui/START_HERE_UI.md` and
  `UI_DEVELOPMENT_MEMORY.md` have a dated note that their paths and selectors predate this change. Historical text is kept.
- **CI:** `.github/workflows/avalanche-ci.yml` path allowlist updated to `frontend/src/api/evmWallet.test.ts`.

### Backend and contracts
The runs used `clean test`, pinned images and capped memory, as `docs/avalanche-migration/CLAUDE.md` section 7 requires.
- **payment-backend:**
  - **Dead PayPal clients deleted.** `BofaCheckoutClient` and `BofaPayoutClient` were `@Component`s injected nowhere;
    `application-prod.yml` pointed them at `api-m.paypal.com`. Their `BofaCheckoutProperties` and `RestTemplateConfiguration`
    went with them.
  - **Unscanned classes deleted:** `PaypalCheckoutProperties` and the `paypal` `CreateCheckoutOrderRequest`. Both declare a
    package outside the component scan.
  - **Redundant `JdbcConfig` deleted.** Spring Boot already creates the same `JdbcTemplate`.
  - **Unused beans and settings removed:** the `redisTemplate` bean, YAML `bofa.checkout.*` and `bofa.fee.*`.
  - **9 `ErrorCode` constants that are never thrown** removed. The codes are explicit numbers, never persisted and not read
    by the frontend.
  - **Also removed:** 1 repository method with no caller and 1 unused import.
  - **`docs/README.en.md` corrected:** it claimed the service calls PayPal, which it never did.
- **marketplace-backend:**
  - Same `JdbcConfig` and `redisTemplate` removal as payment-backend.
  - **5 methods with no callers removed:** `PaymentBackendClient.createCheckoutOrder`, `NeutralEscrowStatus.isSettled`, and 3
    repository finders.
  - **YAML `certificate-pdf.*` removed:** only misa-backend binds it.
  - **5 unused imports** removed.
  - **Two opt-in MySQL tests renamed.** Their names only encoded a Flyway version:
    - `AvalancheV7MySqlIT` became `EvmWalletAndPendingAuthorizationMySqlIT`.
    - `AvalancheV8MySqlIT` became `AvalanchePayoutRequestMySqlIT`.
- **misa-backend:**
  - Same `JdbcConfig` and `redisTemplate` removal.
  - **4 `ErrorCode` constants that are never thrown** removed.
  - **Also removed:** 2 repository methods with no caller and 1 unused import.
- **avalanche-integration:** `AvalancheProperties.signersEnabled()` removed; it had no caller.
- **avalanche-contracts:**
  - **Test rename:** `test_F14_lostArbiterKey_...` became `test_lostArbiterKey_...`. The ticket prefix carried no meaning.
  - **`src/` is unchanged:** escrow v1 and v2 and the deployment scripts were not touched.
- **Kept on purpose:**
  - **Production code used only by tests**, such as `EscrowReconciler`. Removing it would delete working tests.
  - **Contract-version names** (`FreelaXEscrowV2`, `DeployV2`), which are legitimate technical versioning.
  - **`RedisConfiguration`.** It fails fast when the password is missing.
  - **The Solana-era Base58 copies.** Merging them is a refactor with no behaviour gain.
  - **Foundry fuzz handlers.**

## 2. Verification

### Visual equivalence (frontend), browser-based
The harness:
- **DOM capture.** Every DOM state the Vitest suite renders was captured: 1,060 states from 743 tests.
- **Comparison.** Each state was rendered in system Chrome under the old CSS (`445bdbf`) and the new Tailwind CSS, at 1440,
  768 and 390 px.
- **Properties compared.** Every computed property of every element and of its `::before`/`::after` was compared, with
  animations paused at 0.

| Run | Differing property values |
|---|---|
| Layer move only (noise baseline) | 72 (sub-pixel text widths) |
| First Tailwind build | 212,379 |
| Final | **416** |

The final 416 come from two places:
- **A test-only fixture:** `PageBlocks.test.tsx` renders raw `<button className="button">` markup, which no longer carries
  utilities. 3 states.
- **One `span.metadata`:** text width differs by 0.6 px. 9 states.

No production screen differs. The harness covers rendered test states, not every reachable state; see section 5.

### Suites (all on this machine)
| Suite | Baseline | Final |
|---|---|---|
| Frontend `tsc -b` | clean | clean |
| Frontend Vitest (Node 24, jsdom) | 33 files, 903 pass | 33 files, **903 pass** |
| Frontend `arch:check` | (did not exist) | PASS |
| Frontend ESLint | (no config) | 0 errors, 31 warnings: 21 `exhaustive-deps`, 10 `only-export-components`. All pre-existing patterns; ratchet `--max-warnings 31` |
| Frontend `vite build` | built | built |
| payment-backend (JDK 17, `clean test`) | 72/72 | **72/72** |
| marketplace-backend (JDK 17) | 472/472 | **472/472** |
| misa-backend (JDK 17) | 26/26 | **26/26** |
| avalanche-integration (JDK 21, Testcontainers ran) | 132 run, 129 pass, 3 opt-in skipped | **132 run, 129 pass, 3 skipped** |
| Foundry 1.8.7 | 99 run: run 1 had 1 flaky failure, run 2 98 pass, 1 skipped | **98 pass, 1 skipped** (`UsdcFork`, no `FUJI_RPC`) |
| `EvmWalletAndPendingAuthorizationMySqlIT`, `AvalanchePayoutRequestMySqlIT` (throwaway MySQL 8.4) | n/a | 2/2, 1/1 |
| Temporary Spring context start-up test per legacy module (H2; deleted after the run) | n/a | payment 477 beans, misa 449, marketplace 616: PASS |

**Not executed:**
- the compose drivers (A2 harness, browser, outage);
- `PaymentFlowMySqlConcurrencyIT`;
- a full application run with real MySQL and Redis;
- the browser e2e scripts in `frontend/scripts/`, which need the running stack.

No test was weakened. The only test edits are the 5 className assertions and 2 lint fixes described in section 1.

## 3. Metrics (`445bdbf` to this commit)

| Metric | Before | After |
|---|---|---|
| Tracked files | 1,294 | 1,287 |
| Directories holding files | 230 | 234 (new layers) |
| Source lines (java, ts, tsx, sol, css, mjs, js; vendored `lib/` excluded) | 85,234 | 83,034 |
| Diff | | +6,534 / -6,607 lines, 161 files |
| Frontend `src` lines | 18,568 | 16,723 |
| Traditional CSS files | 2 | 0 (`global.css` is Tailwind entry and theme) |
| Authored CSS | 2,035 lines, 194.6 kB | 75 lines, 3.1 kB |
| CSS rules migrated | | 1,867 |
| Production CSS (minified, gzip) | 171.5 kB, 28.6 kB | 326.8 kB, 46.3 kB |
| Production JS (minified, gzip) | 953.5 kB, 281.2 kB | 1,240.9 kB, 327.7 kB |
| Java classes deleted | | 11 (PayPal clients and properties, 3 `JdbcConfig`, `RestTemplateConfiguration`, unscanned DTO) |
| Dead methods, beans and constants removed | | 3 `redisTemplate` beans, 13 `ErrorCode`s, 9 methods, 1 accessor |
| Dead config keys removed | | `bofa.checkout.*`, `bofa.fee.*`, `certificate-pdf.*` (marketplace) |
| Meaningless versioned or ticket names corrected | | 3 (two `V7`/`V8` ITs, one `F14_` test) |
| Dependencies removed / added | | 0 / 8 dev (Tailwind 2, ESLint 6) |

**Bundle size grew.** Contextual rules became arbitrary variants on each element, so the class strings are longer than the
selectors they replace. This is the main cost of the migration; see the exceptions below.

## 4. Exceptions and limits (stated, not hidden)
- **Very long class lists.** Up to about 110 tokens on one element. This is a direct translation of the old cascade; splitting
  the screens into smaller components would shorten them but is a redesign, not done here. Repeated strings are already
  constants.
- **`components/ui/kinetic/palette.ts` keeps raw hex values,** because rough.js draws on canvas or SVG at runtime and needs
  literal colours. The kinetic components keep inline `style` for motion and transforms (Motion library), as before.
- **Kept CSS in `global.css`:** `:root` custom properties used by arbitrary values, element defaults (button cursor and
  disabled state, `:focus-visible` outline, `box-sizing`), the reduced-motion `scroll-behavior` rule, and the keyframes.
- **54 exports are used only inside their own file.** They are left exported; they are not dead code.
- **31 ESLint warnings are left.** Fixing `exhaustive-deps` blindly changes effect timing; it needs a reviewed change per
  screen.
- **The Foundry flake** (`Deploy.t.sol:79`, `DeployV2Test` and `DeployTest` share `./deployments/LOCAL_SIMULATION.json` while
  forge runs in parallel) is reported, not fixed. The fix touches `script/` behaviour.

## 5. Acceptance gates
| Gate | Result | Note |
|---|---|---|
| 1 Repository and documentation coverage | PASS | every module inspected; CLAUDE.md and status docs read; versions identified from lockfiles and poms |
| 2 Framework-native optimization | PASS | `JdbcConfig` replaced by Boot auto-configuration; Tailwind theme and variants instead of custom CSS |
| 3 Physical dead code elimination | PASS | deletions listed in section 1; nothing commented out |
| 4 Canonical implementation consistency | PASS | one styling system; escrow v1 and v2 are legitimate contract versions and stay |
| 5 Semantic naming | PASS | V7/V8/F14 names corrected; layer folders by responsibility |
| 6 Dependency and infrastructure hygiene | PASS | dead clients, beans and config removed; CI path fixed; no unused dependency found |
| 7 Reference alignment (rise-ai as reference) | PASS | layout, alias, Tailwind 4, ESLint and arch check adopted; FreelaX visuals kept; rise-ai not modified in this run |
| 8 Tailwind-only compliance | PASS with documented exceptions | section 4 |
| 9 Functional and visual verification | PASS for the rendered test states; NOT VERIFIED for states the tests do not render and for the running stack (no browser drive against the live app) | |
| 10 Full-system regression verification | PASS for all unit and integration suites; NOT VERIFIED for the compose drivers | section 2 |
| 11 Minimal complexity | PASS | no new runtime dependency or abstraction; one constants file |
| 12 Final repository integrity | PASS | diff reviewed; IDE folders left untracked; no backup or audit artefacts committed (the migration tooling stayed outside the repo) |

## 6. Follow-up pass (2026-12-14): the four exceptions of section 4
Sections 1 to 5 describe commit `0079014` and keep their text. This pass works on the four weaknesses listed in section 4.

| Item | Before (`0079014`) | After |
|---|---|---|
| ESLint | 0 errors, 31 warnings, ratchet `--max-warnings 31` | **0 problems**, `--max-warnings 0` |
| Foundry | 99 tests, 1 flaky (`Deploy.t.sol:79`) | **97 pass, 1 skipped (98)**, 10 suites; 3 runs in a row green |
| Longest `className` | 112 tokens; 20 literals with 60 or more tokens, 43 with 40 or more | **99 tokens**; 3 with 60 or more, 21 with 40 or more |
| Class tokens in `frontend/src` | 11,179 tokens, 293.1 k chars | **9,933 tokens, 215.2 k chars** |
| Ancestor-context tokens `[.x_&]:` | 2,702, 98 k chars | **400, 17.3 k chars** |
| Descendant tokens `[&_tag]:` | 2,074, 47 k chars | **889, 21.6 k chars** |
| Production CSS (minified, gzip) | 326.8 kB, 46.3 kB | **284.3 kB, 41.1 kB** |
| Production JS (minified, gzip) | 1,240.9 kB, 327.7 kB | **1,172.3 kB, 322.4 kB** |

What was done:
- **Lint.**
  - `only-export-components`: non-component exports moved to `auth/useSession.ts`, `components/ui/stateTones.ts`,
    `lib/paymentJourney.ts`, `pages/reviewOpportunity.ts`, `lib/workflowContracts.ts`, `lib/avalanchePresentation.ts` and
    `lib/avalancheActions.ts`.
  - `exhaustive-deps`: `load` functions became `useCallback` and effects depend on them. The values an effect reads are
    named locals.
  - Funding reads the latest job status through a ref, so a status change alone does not restart reconciliation.
    `onJobUpdated` is a stable state setter.
- **Foundry.**
  - Root cause: the V1 and V2 local deploy tests both write `./deployments/LOCAL_SIMULATION.json`, and forge runs test
    contracts in parallel.
  - Fix: one test now runs both deployments in sequence.
  - `test_v2RefusesMainnet` sets the same `DEPLOY_ENVIRONMENT` as every other test.
  - `script/` and `src/` are unchanged.
- **Class strings,** by static analysis of the JSX component graph against the Tailwind design system, not by hand:
  - removed contextual tokens whose ancestor or descendant can never exist (1,219);
  - removed utilities that always lose to another utility on the same element;
  - stripped ancestor contexts that are always true;
  - moved `[&_tag]:x` onto the descendant elements themselves (1,137);
  - rewrote tokens into Tailwind's canonical spelling, for example `[transform-origin:top]` to `origin-top`.

  A rewrite was kept only if, for every overlapping rival utility, the winner (importance, specificity, order, media range)
  stays the same.
- **Visual check.**
  - Method: the browser harness of section 2 compared all 1,060 test-rendered DOM states against `0079014`, at 12 widths
    (1440 to 390 px).
  - Result: **0 differing computed properties**.
  - Not compared: 4 `kinetic.test.tsx` states, whose snapshot count varies from run to run.
- **Bundle.** It is smaller than in `0079014` but still larger than before Tailwind (28.6 kB CSS gzip). Per-element arbitrary
  values are the cost of Tailwind-only styling. Route-level code splitting would shrink the first load, but it changes loading
  behaviour and is not done.

Still open:
- 21 class lists have 40 or more tokens. Most are in `PageBlocks.tsx` (shared shells), `ContractLifecycle.tsx` and
  `App.tsx`. Shortening them further means splitting components, which is a redesign.
- The analysis and harness scripts are working tools and are not committed. The visual check covers only states that the
  tests render.
