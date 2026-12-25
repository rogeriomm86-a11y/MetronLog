import OpenAI from "openai";

import type { ChatProvider, ChatRequest } from "./types.ts";

/**
 * DeepSeek via API compatível com OpenAI (https://api-docs.deepseek.com).
 * Chave em DEEPSEEK_API_KEY.
 */
export const createDeepseekProvider = (): ChatProvider => {
  const client = new OpenAI({
    baseURL: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY,
  });
  const model = process.env.DEEPSEEK_MODEL || "deepseek-flash";

  return {
    name: "deepseek",
    model,

    async *stream({ knowledge, userContext, messages, signal }: ChatRequest) {
      const stream = await client.chat.completions.create(
        {
          model,
          stream: true,
          messages: [{ role: "system", content: `${knowledge}\n\n${userContext}` }, ...messages],
        },
        { signal },
      );

      for await (const chunk of stream) {
        // Só o texto final; o raciocínio (reasoning_content) não vai para o usuário.
        const text = chunk.choices[0]?.delta?.content;
        if (text) yield text;
      }
    },

    describeError(error) {
      if (error instanceof OpenAI.AuthenticationError) {
        return "Assistente sem acesso à IA (chave DEEPSEEK_API_KEY inválida).";
      }
      if (error instanceof OpenAI.RateLimitError) {
        return "Muitas perguntas ao mesmo tempo. Aguarde um instante e tente de novo.";
      }
      if (error instanceof OpenAI.APIConnectionError) {
        return "Não foi possível falar com o serviço de IA. Tente novamente.";
      }
      if (error instanceof OpenAI.APIError) {
        return "O serviço de IA está instável agora. Tente novamente em instantes.";
      }
      return "Não foi possível gerar a resposta.";
    },
  };
};
