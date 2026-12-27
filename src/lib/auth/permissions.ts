/** O que o master pode liberar para cada subusuário (motorista). Espelha metronlog_set_subuser_permissions. */
export type PermissionKey =
  "cotacao" | "vale_a_pena" | "frota_ver" | "frota_incluir" | "comprovantes" | "pdf" | "whatsapp" | "assistente";

export type SubuserPermissions = Partial<Record<PermissionKey | "ativo", boolean>>;

export const PERMISSIONS: {
  key: PermissionKey;
  label: string;
  description: string;
}[] = [
  {
    key: "cotacao",
    label: "Cotação de frete",
    description: "Usar a calculadora de frete ANTT.",
  },
  {
    key: "vale_a_pena",
    label: "Vale a pena?",
    description: "Analisar viagens e guardar as próprias consultas.",
  },
  {
    key: "frota_ver",
    label: "Ver as viagens dele",
    description: "Resumo e lista das viagens em que ele é o motorista.",
  },
  {
    key: "frota_incluir",
    label: "Lançar viagens",
    description: "Incluir viagens realizadas. Cada uma espera a sua aprovação.",
  },
  {
    key: "comprovantes",
    label: "Enviar comprovantes",
    description: "Anexar comprovantes nas viagens dele. Cada um espera a sua aprovação.",
  },
  {
    key: "pdf",
    label: "Gerar PDF",
    description: "Relatório das viagens dele.",
  },
  {
    key: "whatsapp",
    label: "Resumo no WhatsApp",
    description: "Enviar o resumo das viagens dele.",
  },
  {
    key: "assistente",
    label: "Assistente de ajuda",
    description: "Tirar dúvidas sobre a plataforma.",
  },
];

export const toPermissions = (value: unknown): SubuserPermissions => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: SubuserPermissions = {};
  for (const [key, flag] of Object.entries(value as Record<string, unknown>)) {
    if (typeof flag === "boolean") result[key as PermissionKey] = flag;
  }
  return result;
};

/** Acesso ativo: só fica bloqueado quando o master desliga explicitamente. */
export const isActive = (permissions: SubuserPermissions): boolean => permissions.ativo !== false;
