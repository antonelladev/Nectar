# Phase 1 audit — 2026-12-17

## Environment
- Cloud dev container: Node 22.23, npm 10.9, Docker 29 (daemon started manually), Postgres 16 client.
- Owner's Mac (`macbook-air-de-linda`), folder `~/Documents/Drinks` granted read-only.
- Repository: `antonelladev/Nectar` (created empty by the owner on 2026-12-17). No prior code existed.

## Integrations
| Service | Status | Detail |
|---|---|---|
| GitHub | ✅ push access to `antonelladev/Nectar` | New repos cannot be created from this session. |
| Cloudflare | ✅ connected as the owner | Zone `antonella.cloud` (id 6dd1980a…): apex A → 3.173.23.236, `www` CNAME → antonella-cloud.amplify.app, 2 ACM validation CNAMEs, 2 `_amplify-challenge` TXT. **`nectar` is free.** Nothing modified. |
| Supabase (cloud) | ❌ not connected | No connector/credentials. Local stack (CLI 3.7, Postgres 17) used for real development and tests. |
| AWS / Amplify | ❌ blocked | Environment `AWS_ACCESS_KEY_ID`/`SECRET` rejected (`InvalidClientTokenId`). AWS MCP connector exists in the org but is not enabled in this chat. Existing Amplify app `antonella-cloud` inferred from DNS only. |
| Gemini | n/a | Owner generates images separately; Higgsfield is not used. |

## Decisions needing the owner
1. Connect Supabase (or provide project URL + publishable key + DB password via environment secrets).
2. Provide working AWS credentials (or enable the AWS connector) before Phase 6.
3. Generate the missing assets listed in `ASSET_INVENTORY.md` (Midnight Mocha is the blocker).
4. Confirm Vanilla Cloud as a seasonal product (currently integrated) and replacement of the Strawberry Crush image.
