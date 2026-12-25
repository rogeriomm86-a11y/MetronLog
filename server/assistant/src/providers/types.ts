/**
 * Contrato que todo provedor de IA implementa. O resto do servidor (rotas,
 * autenticação, limites) não sabe qual provedor está por trás.
 */

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatRequest = {
  /** Manual do sistema: fixo entre requisições (bom para cache). */
  knowledge: string;
  /** Contexto da pessoa (nome, perfil): muda por usuário. */
  userContext: string;
  /** Histórico já validado: alterna user/assistant e termina com user. */
  messages: ChatTurn[];
  signal: AbortSignal;
};

export interface ChatProvider {
  readonly name: string;
  readonly model: string;
  /** Emite o texto da resposta em pedaços, conforme o modelo gera. */
  stream(request: ChatRequest): AsyncIterable<string>;
  /** Mensagem amigável (para o usuário) a partir de um erro do provedor. */
  describeError(error: unknown): string;
}
