# Vale a pena? (painel do motorista)

The driver enters a route, the freight being offered and the truck costs, and sees what is left over ("Sobra para o caminhão"). "Salvar consulta" keeps the analysis in the "Histórico" sub-tab (route queries only); "Incluir no controle de frota" sends it as a realized trip to the Controle de frota tab (see [frota.md](frota.md)), which now holds the period closing, comparison, PDF and WhatsApp summary.

## Sub-features

- `driver-analyze`: route + freight value → result panel.
- `driver-extra-costs`: empty km, tolls, additional expenses (not yet driven).
- `driver-save-trip`: "Salvar no histórico" → dialog with plate and dates. **Writes to the real Supabase**, so it is out of scope unless asked.
- `history-view`: sub-tab "Histórico" = "Histórico de consultas": saved queries with search (more than 3), a truck icon "Incluir … no controle de frota" and "Remover consulta …".

## How to get to it (user POV)

- Log in, then go to the "Vale a pena?" tab. Sub-tabs: "Analisar viagem" and "Histórico".

## Driving it with verify

`verify run vale-a-pena`. Preconditions: `.env.verify`.

- **analisar-viagem.** Pick origin Sorriso and destination Santos SP, and fill "Valor do frete que está recebendo" = 18000. `#resultado-motorista` shows "Sobra para o caminhão". The first lines are logged.
- **historico.** Checks the result has "Salvar consulta" and "Incluir no controle de frota", then opens "Histórico" and expects the "Histórico de consultas" card without the load error.

## Gotchas

- The history is per account and comes from Supabase, so its content depends on the test account. Assert structure, not numbers.
- Saving a query or a trip is covered by `verify run frota`, which cleans up after itself.
- `history-phone` in the WhatsApp dialog sends a real message. Never use a third party's number.

## Custom period (Fechamento e períodos)
Now lives in Controle de frota → Viagens realizadas.
- Chips "Por fechamento" / "Escolher datas". With dates: `#periodo-inicio` (required) and `#periodo-fim` (optional; empty = until today, label "dd/mm/aaaa – hoje (…)").
- Summary, trip list, Comprovantes tab, print and WhatsApp all follow the chosen range; summary badge "Datas escolhidas". Clicking a period in "Comparar períodos" goes back to "Por fechamento".
- `verify run periodo-personalizado` (read-only) expects trips on 2026-12-01 and 2026-12-04, as in rogerfrib.
- Use the "Viagens do período" card badge to count trips: "Total geral" in the summary card counts every trip.
- The container's Chromium is en-US, so date inputs show mm/dd/yyyy; `fill("yyyy-MM-dd")` works regardless.
