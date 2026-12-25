import { BRAND } from "@/lib/brand";
import { formatBRL } from "./format";

export type ClientMessageInput = {
  client: string;
  routeLabels: string[];
  axles: number;
  implement: string;
  deliveryCount: number;
  finalClient: number;
};

/**
 * Mensagem pronta para enviar ao cliente (WhatsApp, e-mail, etc.).
 * Usa *negrito* no padrão do WhatsApp.
 */
export const buildClientMessage = (data: ClientMessageInput): string => {
  const client = data.client.trim();
  const route = data.routeLabels.length >= 2 ? data.routeLabels.join(" → ") : "a definir";

  const lines = [
    `Olá, ${client || "tudo bem"}! Segue a cotação de frete da ${BRAND.name}:`,
    "",
    `*Cliente:* ${client || "-"}`,
    `*Rota:* ${route}`,
    `*Veículo:* ${data.axles} eixos · ${data.implement}`,
  ];

  if (data.deliveryCount > 0) {
    lines.push(
      `*Entregas:* ${data.deliveryCount + 1} paradas (${data.deliveryCount} entrega${
        data.deliveryCount > 1 ? "s" : ""
      } + destino final)`,
    );
  }

  lines.push(
    `*Valor do frete:* ${formatBRL(data.finalClient)}`,
    "",
    "Fico à disposição para qualquer dúvida.",
    "",
    BRAND.name,
  );

  return lines.join("\n");
};

/** Link wa.me com a mensagem; com o número (55 + DDD + telefone) já abre a conversa certa. */
export const buildWhatsAppLink = (message: string, phone?: string): string =>
  `https://wa.me/${phone ?? ""}?text=${encodeURIComponent(message)}`;
