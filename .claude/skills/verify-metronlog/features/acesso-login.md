# Acesso (login)

The gate in front of the whole app: login with login + password, error on bad credentials, "Esqueceu a senha?" dialog (opens WhatsApp support), "Criar conta" request dialog, and logout from the account menu.

## Sub-features

- `login-screen`: the login form renders (`#login`, `#password`, "Entrar").
- `login-invalid`: wrong credentials show "Login ou senha inválidos." and do not enter the app.
- `forgot-password`: "Esqueceu a senha?" opens a dialog whose `#forgot-login` is prefilled with the typed login.
- `login-valid` / `logout`: a real account reaches the main tabs; account menu → "Sair" returns to the login form.
- Not driven: "Criar conta" and "Falar no WhatsApp" open external WhatsApp links.

## How to get to it (user POV)

- Open http://localhost:8080 while logged out.
- Logout: the account button in the header (shows the login) → "Sair".

## Driving it with verify

`verify run acesso-login`. It needs no credentials for the first three steps. With `.env.verify` it also logs in and out.

- **tela-login.** Open the app. `#login` and `#password` are visible.
- **login-invalido.** Fill `verify-inexistente` / `senha-errada-123` and press "Entrar". `.bg-destructive-soft` shows the error, and there is no "Cotação" tab.
- **esqueceu-senha.** Press "Esqueceu a senha?". A dialog opens and `#forgot-login` should equal `verify-inexistente`. Escape closes it.
- **login-valido / logout.** Only with `.env.verify`. Otherwise `steps.log` says SKIPPED.

## Gotchas

- `ForgotPasswordDialog` stays mounted while closed, so the prefill depends on it re-reading `defaultLogin` each time it opens. That broke once (fixed 2026-12-25): the field stayed empty and the WhatsApp message went out with an empty "Login:". The `esqueceu-senha` step guards against it coming back.
- The invalid-login step makes one real (failing) Supabase auth call. Don't loop it, because Supabase rate-limits auth.
- An account with `must_change_password` lands on the onboarding screen (`#new-password`), and `login()` fails with `must-change-password`. Finishing onboarding is the user's job.
