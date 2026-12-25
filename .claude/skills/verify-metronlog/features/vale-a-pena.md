# Vale a pena? (painel do motorista)

The driver enters a route, the freight being offered and the truck costs, and sees what is left over ("Sobra para o caminhão"). Trips can be saved to a history with monthly closing, period comparison, print, and a WhatsApp summary.

## Sub-features

- `driver-analyze`: route + freight value → result panel.
- `driver-extra-costs`: empty km, tolls, additional expenses (not yet driven).
- `driver-save-trip`: "Salvar no histórico" → dialog with plate and dates. **Writes to the real Supabase**, so it is out of scope unless asked.
- `history-view`: sub-tab "Histórico" with period, plate filter, "WhatsApp" (sends a real message) and "Imprimir".

## How to get to it (user POV)

- Log in, then go to the "Vale a pena?" tab. Sub-tabs: "Analisar viagem" and "Histórico".

## Driving it with verify

`verify run vale-a-pena`. Preconditions: `.env.verify`.

- **analisar-viagem.** Pick origin Sorriso and destination Santos SP, and fill "Valor do frete que está recebendo" = 18000. `#resultado-motorista` shows "Sobra para o caminhão". The first lines are logged.
- **historico.** Open the "Histórico" sub-tab. Either the period summary or the empty-state hint renders.

## Gotchas

- The history is per account and comes from Supabase, so its content depends on the test account. Assert structure, not numbers.
- If saving is ever requested: also prove the trip appears in "Histórico" after a reload, then delete it in the UI and record that.
- `history-phone` in the WhatsApp dialog sends a real message. Never use a third party's number.
