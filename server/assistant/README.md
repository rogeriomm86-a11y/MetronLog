# Assistente do MetronLog

Servidor do chat de ajuda (o botão no canto inferior direito do app). Roda no container `assistant` do `docker-compose` e só é acessível pelo proxy `/assistant-api` do Vite.

## Configurar

No `.env` da raiz do projeto:

```
ASSISTANT_PROVIDER=claude        # ou deepseek
ANTHROPIC_API_KEY=...            # se claude
DEEPSEEK_API_KEY=...             # se deepseek
```

Opcionais: `ANTHROPIC_MODEL` (padrão `claude-sonnet-5-6`), `ASSISTANT_EFFORT` (padrão `low`), `DEEPSEEK_MODEL` (padrão `deepseek-flash`).

Depois: `docker compose up -d assistant`. Para conferir: `curl localhost:8080/assistant-api/health`.

## Como funciona

- `src/server.ts`: `POST /chat` valida o token do Supabase, lê o nome/perfil da pessoa, limita o uso (30 perguntas a cada 10 min por pessoa, últimas 20 mensagens) e devolve a resposta em streaming (SSE).
- `src/knowledge.ts`: manual do sistema que o assistente usa. **Atualize sempre que uma tela mudar.**
- `src/providers/`: um adaptador por provedor com a mesma interface (`types.ts`). Para adicionar outro, crie o adaptador e registre em `index.ts`.

Editou algo em `src/`? `docker compose restart assistant`. Checagem de tipos: `pnpm typecheck`.
