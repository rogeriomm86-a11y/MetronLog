import { createClaudeProvider } from "./claude.ts";
import { createDeepseekProvider } from "./deepseek.ts";
import type { ChatProvider } from "./types.ts";

/** Para adicionar um provedor: crie o adaptador e registre aqui. */
const PROVIDERS = {
  claude: { create: createClaudeProvider, keyEnv: "ANTHROPIC_API_KEY" },
  deepseek: { create: createDeepseekProvider, keyEnv: "DEEPSEEK_API_KEY" },
} as const;

type ProviderName = keyof typeof PROVIDERS;

export type ProviderSetup =
  | { ok: true; provider: ChatProvider }
  | { ok: false; reason: string };

/** Escolhe o provedor por ASSISTANT_PROVIDER (padrão: claude). */
export const setupProvider = (): ProviderSetup => {
  const name = (process.env.ASSISTANT_PROVIDER || "claude").toLowerCase();
  if (!(name in PROVIDERS)) {
    return {
      ok: false,
      reason: `ASSISTANT_PROVIDER="${name}" desconhecido. Use: ${Object.keys(PROVIDERS).join(", ")}.`,
    };
  }
  const entry = PROVIDERS[name as ProviderName];
  if (!process.env[entry.keyEnv]) {
    return { ok: false, reason: `Defina ${entry.keyEnv} no .env para usar o provedor "${name}".` };
  }
  return { ok: true, provider: entry.create() };
};
