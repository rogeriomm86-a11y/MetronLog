# Contas (admin)

Admin-only tab to manage access accounts: list with role, onboarding status, device limit and presence. Actions: create an account (sends login and password by WhatsApp), reset password, change the device limit, delete.

## Sub-features

- `accounts-list`: the "Contas cadastradas" list with presence badges.
- `accounts-create`: dialog with `#account-name`, `#account-login`, `#account-phone`, `#account-email`. **Creates a real user and sends a real WhatsApp.** Out of scope.
- `accounts-reset`, `accounts-device-limit` (`#device-limit`), `accounts-delete`: real writes, out of scope.

## How to get to it (user POV)

- Log in as an admin, then open the "Contas" tab (hidden for regular users).

## Driving it with verify

`verify run contas-admin`. Preconditions: `.env.verify` with an **admin** login.

- **lista-contas.** Open "Contas". "Contas cadastradas" is visible and the list includes `VERIFY_LOGIN`.

## Gotchas

- With a non-admin login there is no "Contas" tab, and the journey fails with `precondition unmet: ... not an admin`. Report it as skipped.
- The list shows real customer data (names, phones, emails). Screenshots under `.verify-artifacts/` therefore hold personal data: keep them local and never attach them anywhere public.
