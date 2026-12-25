import Anthropic from "@anthropic-ai/sdk";

import type { ChatProvider, ChatRequest } from "./types.ts";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

const REFUSAL_NOTE =
  "\n\nNão consigo ajudar com essa pergunta. Se for sobre o MetronLog, tente reformular ou fale com o suporte.";

/** Claude (Anthropic) via SDK oficial. Chave em ANTHROPIC_API_KEY. */
export const createClaudeProvider = (): ChatProvider => {
  const client = new Anthropic();
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6";
  const effort = (process.env.ASSISTANT_EFFORT || "low") as Effort;

  return {
    name: "claude",
    model,

    async *stream({ knowledge, userContext, messages, signal }: ChatRequest) {
      const stream = client.beta.messages.stream(
        {
          model,
          max_tokens: 16000,
          // Se o modelo recusar por política, a API refaz no modelo de fallback
          // na mesma chamada (roteado por categoria).
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort },
          system: [
            // Manual fixo primeiro, com cache; o contexto do usuário vem depois.
            { type: "text", text: knowledge, cache_control: { type: "ephemeral" } },
            { type: "text", text: userContext },
          ],
          messages,
        },
        { signal },
      );

      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          yield event.delta.text;
        }
      }

      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") yield REFUSAL_NOTE;
    },

    describeError(error) {
      if (error instanceof Anthropic.AuthenticationError) {
        return "Assistente sem acesso à IA (chave ANTHROPIC_API_KEY inválida).";
      }
      if (error instanceof Anthropic.RateLimitError) {
        return "Muitas perguntas ao mesmo tempo. Aguarde um instante e tente de novo.";
      }
      if (error instanceof Anthropic.APIConnectionError) {
        return "Não foi possível falar com o serviço de IA. Tente novamente.";
      }
      if (error instanceof Anthropic.APIError) {
        return "O serviço de IA está instável agora. Tente novamente em instantes.";
      }
      return "Não foi possível gerar a resposta.";
    },
  };
};
