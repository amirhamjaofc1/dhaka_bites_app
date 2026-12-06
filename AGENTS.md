# Dhaka Bites — Agent Notes

University project: Next.js 16 client + Express 5 API. Two independent npm
projects in one git repo — there is no root package.json or workspace.
Run npm commands from inside the package you're changing.

## Layout

- `dhaka_bites_client/` — Next.js App Router app. Routes in `src/app`,
  `src/components/ui/` = shadcn primitives, `src/components/layout/` = Navbar/Footer.
- `dhaka-bites_server/` — Express 5 API, single entry `index.ts`.
  Defaults: port 5000, CORS origin `http://localhost:3000`, credentials enabled.
  Server-specific notes: `dhaka-bites_server/AGENTS.md`.

## Commands

Client (cwd `dhaka_bites_client`):

- `npm run dev` — dev server on http://localhost:3000
- `npm run build` — production build; also typechecks and catches prerender errors
- `npm run lint` — ESLint
- `npx tsc --noEmit` — typecheck only (no script for it)

Server (cwd `dhaka-bites_server`):

- `npx tsx index.ts` — run API (no dev/start script); `npx tsx watch index.ts` to reload
- `npx tsc --noEmit` — typecheck
- `npm test` is a placeholder that always fails; the repo has no test suite.

## Client conventions

- `cacheComponents: true` + `reactCompiler: true`. Do not call `new Date()`,
  `Math.random()`, or `crypto.randomUUID()` during render — `next build` fails
  with a prerender error. Compute at module scope or opt into request-time
  rendering (`await connection()`).
- UI kit is shadcn `base-nova` built on `@base-ui/react`, not Radix. There is no
  `asChild`. Style links as buttons with `buttonVariants` on `<Link>`, and compose
  with `render={<Component />}` (e.g. `SheetTrigger render={<Button ... />}`).
- `cn` is the `cn` npm package; `@/lib/utils` re-exports it. Primitives import
  from `"cn"` directly.
- Path alias `@/*` → `src/*`. Server components by default; add `"use client"`
  only for hooks/Base UI interactivity.
- Keep layout components in `src/components/layout/`, not in `ui/`.
- `dhaka_bites_client/AGENTS.md` is rewritten by `next dev` — don't remove its
  rules block. Consult `node_modules/next/dist/docs/` before using Next APIs.
- Navbar links to `/explore`, `/map`, `/about`, `/login`, `/signup`; those pages
  don't exist yet (phase 1), so 404s there are expected.

## Repo hygiene

- Only `dhaka_bites_client/.gitignore` exists. `dhaka-bites_server/node_modules`
  is already committed — avoid broad `git add -A` sweeps that include it.
- A server `.env` (dotenv: `PORT`, `CLIENT_URL`) would not be ignored by git;
  never commit it.
