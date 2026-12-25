import { Badge } from "@/components/ui/badge";
import type { WahaSessionState } from "@/lib/whatsapp/waha-api";

type BadgeVariant = "success" | "warning" | "secondary" | "destructive" | "default";

const STATUS_LABEL: Record<WahaSessionState["status"], { label: string; variant: BadgeVariant }> = {
  MISSING: { label: "Não configurado", variant: "secondary" },
  STOPPED: { label: "Desligado", variant: "secondary" },
  STARTING: { label: "Iniciando…", variant: "default" },
  SCAN_QR_CODE: { label: "Aguardando leitura do QR", variant: "warning" },
  PASSKEY_REQUIRED: { label: "Confirmação no celular", variant: "warning" },
  PASSKEY_CONFIRMATION_REQUIRED: { label: "Confirmação no celular", variant: "warning" },
  WORKING: { label: "Conectado", variant: "success" },
  FAILED: { label: "Falhou", variant: "destructive" },
};

export const WhatsappStatusBadge = ({ status }: { status: WahaSessionState["status"] }) => {
  const { label, variant } = STATUS_LABEL[status];
  return <Badge variant={variant}>{label}</Badge>;
};
