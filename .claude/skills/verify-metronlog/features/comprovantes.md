# Comprovantes (Controle de frota → Viagens realizadas → Comprovantes)

## Sub-features
- One row per cost of each trip in the selected period and plate: Diesel, Pedágio, Comissão, Desgaste, and each additional expense with a value above zero.
- "Anexar" opens a file picker. PDF, PNG or JPG up to 10 MB; anything else shows "Envie um arquivo PDF, PNG ou JPG." and uploads nothing.
- Clicking a file name opens a signed link (valid 5 min) in a new tab. The trash icon removes it, with confirmation.
- Badge "N de M custos com comprovante". Receipts whose cost was later edited or removed show under "Custos alterados depois do envio".
- Removing a trip also deletes its files from Storage.

## How to get to it
Log in → "Controle de frota" → "Viagens realizadas" → "Comprovantes". The tab has its own "Período" select (same periods as "Comparar períodos"; a custom range shows as a disabled "Datas escolhidas" item).

## Driving it with verify
`verify run comprovantes`. Needs `.env.verify` and an account with at least one saved trip that has costs. It attaches `verify-comprovante.pdf` to the first cost, checks that the signed link returns a PDF, then removes it; a `finally` block removes it again if a later step failed.

## Gotchas
- Writes to the real Supabase (table `metronlog_trip_receipts`, private bucket `metronlog-receipts`). Never leave the test file behind: the final step should show "0 de N".
- Headless Chromium downloads PDFs instead of showing them, so the journey captures the request with `?token=` and fetches it. The POST to `/object/sign/...` without a token is the call that *creates* the link, not the link.
- The app is opened by IP (not a secure context): `crypto.randomUUID` does not exist there. Use `crypto.getRandomValues`.
- The schema is applied by the Enter agent, not by git push (Enter is not connected to GitHub).
