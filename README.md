# Keel Deploy button test

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/jojomensah89/keel-test-deploy-button)

**The repository is private. This button only works once the owner makes the
repository public.** Keep it private until the owner decides otherwise.

A small TypeScript Worker testing Keel's D1 provisioning and migrations, KV,
plain settings, secret discovery/rotation, logs, and the standard Cloudflare
Deploy button metadata. `package.json` describes every binding and secret.

| Binding | Purpose |
| --- | --- |
| `DB` | D1 visits table, with SQL in `migrations/` |
| `CACHE` | KV record of the most recent visit |
| `GREETING` | Public setting returned by the status API |
| `APP_SECRET` | Required secret authorizing test writes |

Copy `.dev.vars.example` to `.dev.vars` and choose a random value for `APP_SECRET`.
This is an application credential, not a Cloudflare API token. Keel and the Deploy
button prompt for it from the example file. Never send it in a URL.

- `GET /api/health`: readiness response without a database query.
- `GET /` or `/api/status`: greeting, visit count, latest KV value.
- `POST /api/visit`: insert a D1 visit and write KV; send
  `Authorization: Bearer <your APP_SECRET>` in a request header.
- An unauthorized write returns 401; a missing app secret returns 503.

D1 and KV both support Workers Free within their quotas. Space test writes at
least a second apart because they update the same KV key. KV reads can lag writes
on the deployed service.

## Workers Builds settings

| Setting | Value |
| --- | --- |
| Build command | Leave blank (no separate build step) |
| Deploy command | `npm run deploy` |
| Root directory | `/` |

`npm run deploy` first runs `wrangler d1 migrations apply DB --remote`, then
`wrangler deploy`, following Cloudflare's D1 Deploy button recommendation. The
migration uses the **binding name**, so a renamed database works. These commands
write to Cloudflare; the fixture's creation checks used local commands only.
Keel applies the packaged D1 migrations itself; it does not run this deploy script.

## Install through Keel

This private repository exercises **Catalog > From a repository**, not catalog
publication. Add a fine-grained GitHub token with Contents: Read-only (and Metadata:
Read-only) for this repository in **Settings > Building apps > GitHub access**.
Keel needs sandbox builds enabled, **Workers Paid and R2** for its build container.
That is separate from this application's Free-compatible runtime.

The root `wrangler.jsonc`, `package.json`, and committed `package-lock.json` are
sufficient: no `keel.jsonc` or catalog manifest is needed. Keel derives a manifest,
reads plain vars as settings and `.dev.vars.example` entries as secrets, installs
locked dependencies with lifecycle scripts disabled, runs the chosen build, and
packs a Wrangler dry run. Review precedes resource creation. Repository installs
are unsigned, marked unreviewed, and do not update automatically.

Keel's catalog path is different: a manifest lives in the catalog repository,
pins a source commit and declares packaging metadata; catalog CI signs release
artifacts. These private test fixtures are not submissions to the public catalog.
Keel docs currently call that file `keel.jsonc`; the upstream Appflare catalog
still calls it `appflare.jsonc`.

## Local checks

Use Node 22.12+ (Node 24 was used when creating this fixture).

```sh
npm install
npm run types
npm run typecheck
```

No account or resource IDs are committed. Wrangler generates
`worker-configuration.d.ts`; regenerate it after changing bindings. Ignore local
state, build output and `.dev.vars`. Do not commit a real secret.

For local development, apply migrations before starting the Worker:

```sh
npm run db:migrate:local
npm run dev
```

The bundle-only validation command (does not run the remote deploy script) is:

```sh
npx wrangler deploy --dry-run --outdir dist-check
```

Delete `dist-check` after checking. No `npm run build` is needed; Wrangler bundles
TypeScript directly. Initial provisioning omits D1/KV IDs as supported by Wrangler 4.

Sources: [Deploy button requirements](https://developers.cloudflare.com/workers/platform/deploy-buttons/),
[D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/),
[KV limits](https://developers.cloudflare.com/kv/platform/limits/).

## Validation at creation

On 2026-12-03, `npm install`, clean `npm ci --ignore-scripts`, generated types, typecheck and Wrangler
dry-run bundling passed locally. Keel's existing local packer also produced an unsigned artifact with no unsupported
bindings (using an ignored test manifest, without deploying). Local D1 migration plus health, status, unauthorized write (401), authenticated visit insert (201), D1 count and KV readback passed.

The compatibility date is pinned to 2026-11-30, supported by the installed local
runtime. These are local checks,
not authenticated Keel or Cloudflare acceptance. No live deployment was performed.
