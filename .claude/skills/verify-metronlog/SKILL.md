---
name: verify-metronlog
description: Drive the real Metronlog web app (freight quote calculator, "Vale a pena?" driver panel, AI help assistant, admin accounts and WhatsApp config) in a headless Chromium via Playwright in Docker, and capture screenshots, ARIA snapshots and logs as proof. Use when you need to prove a UI change works in the running app at http://localhost:8080, reproduce a UI bug, or check whether the local stack is healthy.
---

# verify-metronlog

Metronlog is a Vite + React SPA (pt-BR) backed by a **real, shared Supabase cloud project**, a real WhatsApp number (WAHA) and a real AI provider. There is no local database and no test backend. Everything below drives the live local stack the user is also using, so the rules in "Safety" are not optional.

All commands run from Git Bash in the repo root. The helper is `.claude/skills/verify-metronlog/scripts/verify` (below: `verify`).

## Safety

- One instance only: the stack uses fixed ports (8080, 3000) and fixed container names, so two copies cannot run side by side. `verify run` refuses to start while another verify container is running. Never start a second compose project.
- Never create, reset or delete accounts, never press "Enviar para ..." / "Enviar teste" / "Desconectar" / "Salvar no histórico" in a journey unless the user asked for that write. The database and WhatsApp are production-real (the WhatsApp number is the owner's).
- Never print `.env` or `.env.verify`. `docker compose config` prints secrets, so don't run it either.
- Each login takes one of the account's `max_devices` slots. Journeys always log out in `finally` (this unregisters the device). If a run is killed mid-way, the slot frees itself after ~3 min without heartbeat.

## Launch

The stack is normally already up. Check with Doctor first; only launch if it's down.

```bash
export PATH="/c/Users/Pichau/AppData/Local/Programs/DockerDesktop/resources/bin:$PATH" MSYS_NO_PATHCONV=1
docker compose up -d            # web (Vite :8080), assistant (internal :8787), waha (127.0.0.1:3000)
```

Ready means `verify doctor` prints `DOCTOR: healthy`: web 200 with `lang="pt-BR"`, `/assistant-api/health` → `{"ok":true,...}`, WAHA session readable. The first start after a fresh volume runs `pnpm install` inside `metronlog-web` and can take minutes; poll doctor, don't sleep blindly. WAHA status `WORKING` means WhatsApp is paired; anything else means WhatsApp features can't be verified (pairing needs the owner's phone, so report it rather than fix it).

Teardown: don't `docker compose down` a stack you didn't start. If you started it in this run, `docker compose stop` returns it to how you found it.

**Credentials.** Every screen except the login screen needs a real account. They come from `.env.verify` in the repo root (gitignored, created by the user, never by you):

```
VERIFY_LOGIN=<login of a dedicated test account>
VERIFY_PASSWORD=<its password>
```

The account must have finished onboarding (no forced password change). `contas-admin` and `config-whatsapp` need an admin account. Without the file, those journeys fail with `precondition unmet` — report that, don't work around it.

## Doctor

```bash
.claude/skills/verify-metronlog/scripts/verify doctor
```

Read-only. Checks the Docker daemon, the three containers, the web 200 response and app identity, assistant health and provider/model, WAHA session status, the `metronlog_default` network, the Playwright image, whether `.env.verify` has both keys (values not shown), and whether another verify run is in flight. Run it first and whenever anything looks off.

## Drive

```bash
.claude/skills/verify-metronlog/scripts/verify list                       # available journeys
.claude/skills/verify-metronlog/scripts/verify run <journey> [run-id]     # exit 0 = proved
```

`run` starts a throwaway `mcr.microsoft.com/playwright:v1.57.0-noble` container on the `metronlog_default` network, loads `.env.verify` if present, and runs `scripts/journeys/<journey>.mjs`. Playwright's npm package is cached in the Docker volume `verify-metronlog-deps` (first run installs it).

How it reaches the app: the browser opens `http://<IP of the web container>:8080`. Vite returns **403 for the hostname `web`** (allowedHosts) but accepts IP literals; `lib.mjs` resolves the IP for you.

Writing a new journey: copy one from `scripts/journeys/` and use `journey(async ({ page, step, login, logout, baseUrl, log }) => …)` from `scripts/lib.mjs`. Each `step(name, fn)` captures a screenshot and an ARIA snapshot after `fn`. Stable handles in this app:

- Login: `#login`, `#password`, button "Entrar"; errors in `.bg-destructive-soft`; "Esqueceu a senha?" → `#forgot-login`.
- Main tabs (role `tab`): "Cotação de frete", "Vale a pena?", and for admins "Contas", "Config".
- City pickers: `getByRole("combobox", { name: "Cidade de origem" | "Cidade de destino" | "Destino final" })`, then `getByRole("option", { name: /Santos/ })`. Search hits Photon (internet) after a 280 ms debounce.
- Number fields: `getByLabel("<label text>")`, for example "Valor do frete que está recebendo".
- Quote: `#cliente`, `#cliente-whatsapp`, result column `#resultado` ("Frete final ao cliente"). Driver: `#resultado-motorista` ("Sobra para o caminhão"), sub-tabs "Analisar viagem" / "Histórico".
- Assistant: button "Abrir assistente de ajuda", panel `getByLabel("Assistente do MetronLog")`, placeholder "Escreva sua dúvida…", button "Enviar pergunta", typing indicator `getByLabel("Digitando")`.
- Account menu: button whose name contains the login → menuitem "Sair".
- Config: status badge text ("Conectado", "Desligado", …), `#test-phone`, `#test-message`.

The feature map in `features/` holds the per-feature recipes. Read `features/README.md` first.

## Evidence

Each run writes `.verify-artifacts/<run-id>/` in the repo root (gitignored): `NN-<step>.png` (full page), `NN-<step>.aria.yml`, `steps.log` (timestamped actions and the values read from the page), `console-errors.log` (browser console errors, if any), `run.log` (container output plus `exit N`), `result.json` (`ok`, steps, error), and `zz-failure.png` on failure.

Proof standards:
- Drive the real user path through the UI. No Supabase calls from the journey, no test-only endpoints, no setting React state.
- Capture the action and the resulting state (one step per action), not just the final screen.
- For writes the user asked for, prove the side effect from a second view: reload, or reopen from another tab or list. For WhatsApp, confirm through the WAHA session or ask the user to look at the phone.
- Report a skipped entry point as skipped, with its unmet precondition. Never count it as verified through another path.

## Cleanup

```bash
.claude/skills/verify-metronlog/scripts/verify cleanup
```

Removes only containers labelled `verify-metronlog=1` (normally none; `run` uses `--rm`). It never touches the app containers, the `verify-metronlog-deps` cache or `.verify-artifacts/`. Proof survives cleanup. Delete old artifact folders by hand when the user is done with them.

## Helpers

- `scripts/verify`: `doctor | list | run <journey> [run-id] | cleanup`. Bash; sets the Docker PATH and `MSYS_NO_PATHCONV=1` itself.
- `scripts/lib.mjs`: `journey()`, `step()`, `login()`, `logout()`, `baseUrl()`. Runs only inside the Playwright container.
- `scripts/journeys/*.mjs`: one per feature file in `features/`.

Interactive alternative: the project's `.mcp.json` registers the `chrome-devtools` MCP server (isolated Chrome profile on the host). Use it for exploratory poking at `http://localhost:8080`. Use `verify run` for proofs, which need repeatable steps and stored artifacts.
