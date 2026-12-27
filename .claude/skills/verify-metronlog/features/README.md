# Metronlog verification map

This directory is the maintained list of Metronlog's user-facing features and how to prove each one. Read this index, then use the matching file as the recipe. Each file has a journey of the same name in `../scripts/journeys/`, run with `verify run <name>`.

| Feature | File | Needs login | Needs admin | Writes real data |
| --- | --- | --- | --- | --- |
| Login, invalid login, forgot password, logout | [acesso-login.md](acesso-login.md) | only for login/logout | no | no |
| Freight quote calculator | [cotacao-frete.md](cotacao-frete.md) | yes | no | no |
| "Vale a pena?" trip analysis and saved route queries | [vale-a-pena.md](vale-a-pena.md) | yes | no | no |
| Fleet control: realized trips, drivers, driver filter, PDF, query → fleet | [frota.md](frota.md) | yes | no | yes: test driver, trips (plate VER1F23) and a query, always removed |
| Custom period (Controle de frota → Viagens realizadas) | [vale-a-pena.md](vale-a-pena.md#custom-period-fechamento-e-períodos) | yes | no | no |
| Receipts tab (Controle de frota → Viagens realizadas → Comprovantes) | [comprovantes.md](comprovantes.md) | yes | no | yes: one test PDF, always removed |
| Driver subusers: invite, permissions, approvals, blocking | [subusuario.md](subusuario.md) | yes | no | yes: test driver, a real test sub account (login vsub*), trips (plate VER2S34), always removed |
| AI help assistant | [assistente.md](assistente.md) | yes | no | no (spends AI tokens) |
| Account management (admin) | [contas-admin.md](contas-admin.md) | yes | yes | no |
| WhatsApp connection (admin) | [config-whatsapp.md](config-whatsapp.md) | yes | yes | no |

## Baseline preconditions

- `verify doctor` prints `DOCTOR: healthy`.
- `.env.verify` holds `VERIFY_LOGIN` / `VERIFY_PASSWORD` of a dedicated test account that has finished onboarding.
- No other verify run is in flight. The stack is a single shared instance.
- Internet access from Docker: city search (Photon), routing (OSRM) and Supabase are all remote.

## Driving conventions

- Prefer ids, ARIA roles and accessible names (see SKILL.md, Drive) over CSS classes or positions.
- Journeys are read-only against the shared Supabase project and the real WhatsApp, except `comprovantes`, `frota` and `subusuario`, which write test data and always remove it. Any new write needs an explicit request from the user and its own cleanup.
- Every journey logs out at the end, which frees the device slot.

## Proof and skip reporting

- Proof = `result.json` with `ok: true` plus the per-step screenshots and ARIA snapshots in `.verify-artifacts/<run-id>/`.
- Report an unmet precondition (no `.env.verify`, non-admin account, WAHA not `WORKING`) as skipped, with the message from `steps.log`.
- Don't weaken an assertion to make a journey pass. A failure that exposes an app bug goes into that feature's Gotchas.
