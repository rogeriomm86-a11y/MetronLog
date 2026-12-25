# Config: WhatsApp (admin)

Admin-only tab that pairs the company's WhatsApp number with WAHA (QR code or pairing code), shows the connection status, sends a test message, and disconnects.

## Sub-features

- `whatsapp-status`: status badge (Conectado, Desligado, Aguardando leitura do QR, …).
- `whatsapp-pair`: QR / `#pairing-phone`. Needs the owner's phone. Out of scope.
- `whatsapp-test-message`: `#test-phone` + `#test-message` → "Enviar teste". Sends a real message. Only to a number the user names.
- `whatsapp-disconnect`: logs the shared number out. **Never** do this in a journey.

## How to get to it (user POV)

- Log in as an admin, then open the "Config" tab.

## Driving it with verify

`verify run config-whatsapp`. Preconditions: `.env.verify` with an admin login.

- **status.** Open "Config". A status badge is visible (its text is logged) and `#test-phone` is rendered.
- Cross-check: doctor's `waha session default` status should match the badge (`WORKING` ↔ "Conectado").

## Gotchas

- The badge reflects the live WAHA session, which the user's real WhatsApp also uses. Don't restart the `waha` container during verification.
- Non-admin login: no "Config" tab, and the journey reports `precondition unmet`.
