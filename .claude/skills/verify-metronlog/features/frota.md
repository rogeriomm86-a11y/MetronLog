# Controle de frota

## Sub-features
- Top tab "Controle de frota" (next to "Vale a pena?"), sub-tabs "Viagens realizadas" and "Motoristas".
- Viagens realizadas: everything the old history had (closing/custom period, summary, comparison, trip list, Comprovantes, WhatsApp) plus "Incluir viagem" (manual entry: dates, plate, driver, route, km, freight = revenue, diesel, toll, depreciation, commission, extras), a "Motorista" chip filter (with "Sem motorista") and "Gerar PDF" (browser print → "Salvar como PDF"; the report shows the driver per trip and the driver filter).
- Motoristas: "Cadastrar motorista" form (`#driver-name` required, `#driver-cpf` with check digits, `#driver-rg`, `#driver-cnh`, `#driver-cnh-category`, `#driver-cnh-expires`, `#driver-phone`, `#driver-email`, `#driver-address`, `#driver-city`, `#driver-state`, `#driver-zip`, `#driver-notes`, "Motorista ativo", photo PNG/JPG/WEBP ≤ 5 MB). List masks the CPF (***.982.247-**) and flags "CNH vencida" / "CNH vence em N dias" (≤ 30).
- From "Vale a pena?": "Incluir no controle de frota" (current analysis) or the truck icon on a saved query open the same dialog (`#trip-plate`, `#trip-driver`, `#load-date`, `#unload-date`).

## How to get to it
Log in → "Controle de frota".

## Driving it with verify
`verify run frota` creates "Verify Motorista Teste" (valid test CPF 529.982.247-25, photo), a manual trip and a trip from a saved Sorriso → Santos query, both with plate VER1F23; checks the invalid-CPF message, the masked CPF, the CNH warning, the photo, the driver filter (1 trip), the PDF (`#print-driver` select; the journey reads the hidden print iframe: header "Motorista: …" and "Total geral … 1 viagem(ns)" only when filtered); opens the WhatsApp dialog (`#history-driver` select, preview only: "Motorista: …", then "Todos os motoristas"; never sends), then removes every VER1F23 trip, the query and the driver. The `finally` block repeats the cleanup and logs `cleanup: {...}`: all false means nothing was left.

## Gotchas
- Writes to the real Supabase (tables `metronlog_fleet_drivers`, `metronlog_driver_trips`, `metronlog_route_queries`, bucket `metronlog-driver-photos`). Remove test trips by the test plate, not by route name: a trip from a query carries full labels like "Sorriso - MT", so the remove button is "Remover viagem Sorriso - MT - Santos - SP".
- The result panel shows "Sobra para o caminhão" twice: use `.first()`.
- The DB trigger `metronlog_check_trip_driver` refuses a driver from another account.
- Schema changes go through the Enter agent (Enter is not connected to GitHub).
