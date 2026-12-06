# Dhaka Bites Server — Agent Notes

Express 5 API in TypeScript ESM (`"type": "module"`, `moduleResolution: NodeNext`).
Single entrypoint: `index.ts`. Shared repo notes live in `../AGENTS.md`.

## Commands (cwd `dhaka-bites_server`)

- `npx tsx index.ts` — run the API (there is no dev/start script)
- `npx tsx watch index.ts` — run with reload
- `npx tsc --noEmit` — typecheck (must stay clean)
- `npm test` is a placeholder that always exits 1; there is no test suite.

## Runtime facts

- Listens on `process.env.PORT` (default `5000`); `GET /api/health` is the smoke test.
- `dotenv.config()` loads `.env` from this folder. Supported vars: `PORT`, `CLIENT_URL`.
- CORS allows only `CLIENT_URL` (default `http://localhost:3000`) with
  `credentials: true`; client requests must send `credentials: "include"`.
- Middleware order matters: helmet → cors → json → routes → global error handler.
  Keep the error handler last and add new routes before it.

## TypeScript rules

- NodeNext requires explicit `.js` extensions on relative imports, even though the
  source is `.ts` (`import { x } from "./routes/auth.js"`).
- `verbatimModuleSyntax` is on: use `import type { ... }` for type-only imports.
- Stricter than default: `strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`.
- `zod` is installed for validation but not yet used by any route.

## Repo hygiene

- This folder has no `.gitignore`. `node_modules/` is already committed (2,206
  files) and `.env` is not ignored — never commit `.env`, and avoid broad
  `git add -A` sweeps that include dependency churn.
