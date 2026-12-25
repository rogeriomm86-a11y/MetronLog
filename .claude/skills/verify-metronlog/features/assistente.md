# Assistente de ajuda

A chat widget in the bottom-right corner on every logged-in screen. It answers questions about using Metronlog through `server/assistant` (Claude or DeepSeek, per `ASSISTANT_PROVIDER`), authenticated with the user's Supabase token.

## Sub-features

- `assistant-open-close`: floating button "Abrir assistente de ajuda" / "Fechar assistente".
- `assistant-ask`: send a question and receive a streamed answer.
- `assistant-stop`: "Parar resposta" while streaming (not yet driven).

## How to get to it (user POV)

- Log in, then press the round button in the bottom-right corner.

## Driving it with verify

`verify run assistente`. Preconditions: `.env.verify` and doctor's assistant health `ok`.

- **abrir.** Press "Abrir assistente de ajuda". The panel labelled "Assistente do MetronLog" is visible.
- **perguntar.** Type "Como faço uma cotação de frete?" in "Escreva sua dúvida…" and press "Enviar pergunta". Wait until "Digitando" disappears (up to 90 s). The last assistant bubble has more than 40 characters (excerpt in `steps.log`).
- **fechar.** Press "Fechar assistente".

## Gotchas

- Each run spends real AI tokens. Don't loop it.
- The answer is non-deterministic. Assert that it is present and has a minimum length, not its wording.
- Health `ok` with an invalid API key still passes doctor. The failure only shows up as an error bubble in this journey.
