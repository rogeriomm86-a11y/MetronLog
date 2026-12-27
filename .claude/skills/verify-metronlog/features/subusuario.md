# Subusuários (motoristas convidados)

## Sub-features
- Master (any non-sub account), Controle de frota → Motoristas: key button "Acesso de <nome>". Without access: "Gerar link de convite" (`#invite-link`, 7 days, single use, a new one cancels the old). With access: badge "Acesso: <login>", switches `#perm-ativo` and `#perm-<key>` (cotacao, vale_a_pena, frota_ver, frota_incluir, comprovantes, pdf, whatsapp, assistente), "Salvar permissões", "Excluir acesso". Removing a driver also deletes their access.
- Invite link `/convite?token=…`: `#invite-login`, `#invite-password`, `#invite-confirm`, "Criar acesso e entrar" (then a full reload to /).
- Master, Controle de frota → "Aprovações" (red count): pending trips (Aprovar / Corrigir → "Salvar e aprovar" / Recusar with `#reject-note`), "Recusadas" (Remover) and pending receipts (open, Aprovar / Recusar). Only approved trips count in summaries, PDF and WhatsApp.
- Sub: only allowed top tabs (default: Vale a pena?, Controle de frota). Controle de frota → "Minhas viagens" (approved, read-only, no driver filter) and "Enviadas" ("Lançar viagem", status "Aguardando aprovação" / "Recusada" + "Motivo: …", edit = resend). `ativo` off → "Acesso bloqueado" screen.

## Driving it with verify
`verify run subusuario` (as VERIFY_LOGIN = master): pre-cleanup, registers "Verify Subusuario Teste", generates the invite (token never logged), logs out, accepts it with a random `vsub####` login, checks the sub's tabs, sends a VER2S34 trip, master rejects with a reason, sub sees it and resends, master approves and sees it in Viagens realizadas, master turns `ativo` off, sub sees "Acesso bloqueado". Cleanup (start and `finally`): deletes any `vsub*` sub of the master through `delete-subuser`, the access via the dialog, every VER2S34 trip (approved, pending or rejected) and the test driver.

## Gotchas
- Creates and deletes a real Supabase auth account each run (user approved this for testing).
- The React Router instance is created at page load, so after the invite the screen must reload; `history.replaceState` alone leaves the router on /convite (404).
- Wait for `.skeleton-bar` to disappear before counting driver cards.
- RLS: functions `metronlog_my_master`, `metronlog_my_driver`, `metronlog_sub_can`; schema changes go through the Enter agent.
