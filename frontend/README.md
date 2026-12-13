# FreelaX browser frontend

The browser talks only to Marketplace through same-origin `/api/v1`. Payment, MISA, Solana, MySQL, Redis, and signing services stay behind Marketplace.

## Local development

Set the required runtime credentials in the ignored repository-root `.env` (see `.env.example`). Demo Client, Freelancer, Payment test user, and MISA platform passwords must be distinct random values of at least 24 characters. On service startup, existing seed-account password hashes are updated to these values and their previous refresh sessions are revoked.

Run Marketplace, then from `frontend/`:

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Vite proxies `/api/v1` to Marketplace. The browser uses the HttpOnly refresh cookie and resolves CLIENT/FREELANCER through `GET /auth/me`.

## Local production build

`frontend/Dockerfile` builds static assets and serves them with Caddy. The default `VITE_MARKETPLACE_API_ORIGIN` is blank, so all browser API calls stay on the current origin. Caddy proxies only `/api/v1/*` to `marketplace-backend:9191` and serves `index.html` for React Router deep links.

Set `VITE_SOLANA_CLUSTER=localnet` for local testing or `devnet` for a devnet escrow demo. The Finance page shows Solana Explorer transaction links only when the build is explicitly labeled `devnet` or `mainnet-beta`.

```bash
docker compose --profile deploy config --quiet
docker compose --profile deploy up -d
```

The preview is `http://localhost:8080`; `/healthz` is a local health check. All Compose host ports bind to `127.0.0.1`. Containers created before this binding change must be recreated to apply it. Keep the validator private as well. No internal service port should be forwarded or published.

## Source layout

`src/` is split by layer (the same layout as the rise-ai frontend); `npm run arch:check` enforces the import rules.

| Folder | Holds | May import |
|---|---|---|
| `app/` | `App.tsx`: shell, navigation, routes | everything below |
| `pages/` | one screen per file, with its tests | `api`, `auth`, `components/ui`, `lib` |
| `components/ui/` | shared building blocks: `PageBlocks`, `JobRowIdentity`, `kinetic/`, `job-thumbnails/`, `classNames.ts` | `lib` (and `api` types) |
| `api/` | the only HTTP code (`client.ts`), wire types, wallet adapters | `api` |
| `auth/` | session context | `api`, `lib` |
| `lib/` | pure presentation helpers | `lib` (and `api` types) |
| `styles/global.css` | the only stylesheet | |

Imports use the `@/` alias for `src/` (`tsconfig.json`, `vite.config.ts`).

## Styling

Styling is Tailwind CSS 4 utilities written in the markup. `src/styles/global.css` holds only what utilities cannot express:
- the theme (colours and type sizes, so `bg-cream`, `text-ink`, `text-meta` exist; raw hex is refused by `arch:check` outside `components/ui/kinetic/palette.ts`, which rough.js needs at runtime);
- the breakpoint variants (`upto-760:`, `from-761-upto-1120:` and so on), which reproduce the original media queries;
- the keyframes;
- a few element defaults.

There is no preflight, so elements keep browser defaults unless a utility says otherwise. Contextual rules are arbitrary variants on the element they style, for example `[.ku-card_&]:bg-cream` ("inside a `.ku-card`"). Plain class names such as `button` or `ku-card` stay in the markup only as hooks: tests, e2e scripts and those variants select by them. Class strings used in several places live in `components/ui/classNames.ts`. Tone and state classes come from lookup maps of full class names (`surfaceClasses`, `taxToneClasses`, ...), never from concatenated fragments, so Tailwind can see every class.

## Safety and validation

Keep all real passwords, JWT signing secrets, internal API keys, and Solana signer material in ignored `.env` or a secret manager. Never put them in any `VITE_` variable. Marketplace is the only browser-facing API. Payment, MISA, Solana Gateway, MySQL, Redis, and validator ports remain local.

```bash
cd frontend
npm run verify   # arch:check, lint, typecheck, test, build
```

Check Client and Freelancer login, role from `/auth/me`, refresh, all five navigation areas, SPA deep links, financial/tax views, and accepted-certificate PDF/XML through `http://localhost:8080`.
