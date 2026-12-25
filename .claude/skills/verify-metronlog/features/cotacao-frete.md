# Cotação de frete

The default tab. The user fills in the client, the route (single or multiple deliveries), the cargo and the parameters. The app computes distance (OSRM), toll and the ANTT floor, and shows the final client freight next to the driver payout. It can also build a WhatsApp message to the client.

## Sub-features

- `quote-single-route`: origin + destination → automatic distance → result hero.
- `quote-multi-delivery`: tab "Múltiplas entregas" with intermediate stops and surcharge per delivery (not yet driven).
- `quote-cargo-params`: cargo type, implement, packaging, axles, return-empty toggle (not yet driven).
- `quote-client-message`: "Mensagem para o cliente" card. "Enviar para <phone>" sends a real WhatsApp. Out of scope unless asked.

## How to get to it (user POV)

- Log in. The "Cotação de frete" tab opens by default.

## Driving it with verify

`verify run cotacao-frete`. Preconditions: `.env.verify`.

- **login.** Logs in through the form.
- **rota.** Fill `#cliente` with `Cliente Verificação`. Pick "Cidade de origem" = Sorriso and "Cidade de destino" = Santos SP from the combobox options. A distance badge "Automática" (or "Estimada" when OSRM is down) appears.
- **resultado.** `#resultado` shows "Frete final ao cliente", the route `Sorriso → Santos`, the client name, and a non-zero `R$` value (logged in `steps.log`).

## Gotchas

- City search and routing are remote (Photon, OSRM). Slow or offline internet shows "Estimada" or a distance error instead of "Automática".
- Leave `#cliente-whatsapp` empty in journeys, so the send button stays inert.
- On narrow viewports the result moves to a bottom bar ("Ver detalhes do resultado"). The journey uses 1366×900.
