# Acesso (login)

The gate in front of the whole app: login with login + password, error on bad credentials, "Esqueceu a senha?" dialog (opens WhatsApp support), "Criar conta" request dialog, and logout from the account menu.

## Sub-features

- `login-screen`: the login form renders (`#login`, `#password`, "Entrar").
- `login-invalid`: wrong credentials show "Login ou senha inválidos." and do not enter the app.
- `forgot-password`: "Esqueceu a senha?" opens a dialog whose `#forgot-login` is prefilled with the typed login.
- `forgot-password-code`: "Receber código no WhatsApp" → always the same generic notice, then `#forgot-code` (6 digits) → "Receber senha provisória". Backend: `server/assistant/src/password-reset.ts` → edge function `metronlog-users` (`relay-lookup`, `relay-reset`) → WAHA.
- `login-valid` / `logout`: a real account reaches the main tabs; account menu → "Sair" returns to the login form.
- Not driven: "Criar conta" and "Falar no WhatsApp" open external WhatsApp links.

## How to get to it (user POV)

- Open http://localhost:8080 while logged out.
- Logout: the account button in the header (shows the login) → "Sair".

## Driving it with verify

`verify run acesso-login`. It needs no credentials for the first three steps. With `.env.verify` it also logs in and out.

- **tela-login.** Open the app. `#login` and `#password` are visible.
- **login-invalido.** Fill `verify-inexistente` / `senha-errada-123` and press "Entrar". `.bg-destructive-soft` shows the error, and there is no "Cotação" tab.
- **esqueceu-senha.** Press "Esqueceu a senha?". A dialog opens and `#forgot-login` should equal `verify-inexistente`.
- **esqueceu-senha-codigo.** Press "Receber código no WhatsApp". The generic "Se esse login tiver WhatsApp cadastrado…" notice and `#forgot-code` appear. Fill `123456` and press "Receber senha provisória": "Código inválido ou expirado. Peça um novo código." appears. `verify-inexistente` fails the login format check, so nothing reaches Supabase or WhatsApp.
- **login-valido / logout.** Only with `.env.verify`. Otherwise `steps.log` says SKIPPED.

## Gotchas

- `ForgotPasswordDialog` stays mounted while closed, so the prefill depends on it re-reading `defaultLogin` each time it opens. That broke once (fixed 2026-12-25): the field stayed empty and the WhatsApp message went out with an empty "Login:". The `esqueceu-senha` step guards against it coming back.
- The full code path (real code arriving on WhatsApp, temporary password, onboarding) resets a real password and messages the account's phone. Run it only with a test account whose phone the user controls, and only when asked. The code exists only in WhatsApp, so the user has to read it out. Codes live in the assistant container's memory: restarting it invalidates pending codes.
- Limits: 3 code requests per login per 15 min, 30 overall, 5 wrong codes per code. A 429 in a repeated run is the limit, not a bug.
- If the request step answers "Recuperação de senha indisponível agora", the edge function rejected the relay. Check that `metronlog-users` is deployed with the relay actions and that `METRONLOG_RELAY_SECRET` matches in `.env` and in the function secrets.
- The invalid-login step makes one real (failing) Supabase auth call. Don't loop it, because Supabase rate-limits auth.
- An account with `must_change_password` lands on the onboarding screen (`#new-password`), and `login()` fails with `must-change-password`. Finishing onboarding is the user's job.
