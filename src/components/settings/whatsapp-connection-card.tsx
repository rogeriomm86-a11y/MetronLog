import { useState } from "react";
import { AlertTriangle, Loader2, LogOut, MessageCircle, Power, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WhatsappDisconnectDialog } from "@/components/settings/whatsapp-disconnect-dialog";
import { WhatsappQrView } from "@/components/settings/whatsapp-qr-view";
import { WhatsappStatusBadge } from "@/components/settings/whatsapp-status-badge";
import type { useWhatsappSession } from "@/hooks/use-whatsapp-session";
import { formatWhatsappId } from "@/lib/whatsapp/phone";
import { restartSession, startSession } from "@/lib/whatsapp/waha-api";

type WhatsappConnectionCardProps = { session: ReturnType<typeof useWhatsappSession> };

/** Conectar (QR code), ver o número conectado, reiniciar e desconectar. */
export const WhatsappConnectionCard = ({ session }: WhatsappConnectionCardProps) => {
  const { state, qrCode, profile, error, refresh } = session;
  const [busy, setBusy] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);

  const status = state?.status;
  const numberLabel = state?.me ? formatWhatsappId(state.me.id) : null;
  const displayName = profile?.name ?? state?.me?.pushName;

  const run = async (action: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    try {
      await action();
      if (success) toast.success(success);
      await refresh();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Ação não concluída.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
              {status ? <WhatsappStatusBadge status={status} /> : null}
            </CardTitle>
            <CardDescription>
              Número que o MetronLog usa para enviar mensagens automáticas. Conecte escaneando o QR
              code com o celular, como no WhatsApp Web.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void refresh()} disabled={busy}>
            <RefreshCw />
            Atualizar
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-soft p-3.5 text-[13px] text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <span className="font-semibold">{error}</span>
              <br />
              <span className="text-[12px]">Ele sobe junto com o projeto: docker compose up -d</span>
            </p>
          </div>
        ) : null}

        {!state && !error ? <div className="skeleton-bar h-20 animate-shimmer" /> : null}

        {status === "WORKING" ? (
          <div className="flex flex-col gap-3 rounded-lg border border-success/25 bg-success-soft p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {profile?.picture ? (
                <img src={profile.picture} alt="" className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success/15 text-success">
                  <MessageCircle className="h-5 w-5" />
                </span>
              )}
              <div>
                <p className="font-display text-[15px] font-semibold text-foreground">{numberLabel}</p>
                {displayName ? <p className="text-[12px] text-muted-foreground">{displayName}</p> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void run(restartSession, "Conexão reiniciada")}
              >
                <RotateCcw />
                Reiniciar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                disabled={busy}
                onClick={() => setDisconnectOpen(true)}
              >
                <LogOut />
                Desconectar
              </Button>
            </div>
          </div>
        ) : null}

        {status === "SCAN_QR_CODE" ? <WhatsappQrView qrCode={qrCode} /> : null}

        {status === "STARTING" ? (
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Iniciando o WhatsApp… o QR code aparece em alguns segundos.
          </p>
        ) : null}

        {status === "PASSKEY_REQUIRED" || status === "PASSKEY_CONFIRMATION_REQUIRED" ? (
          <p className="text-[13px] text-muted-foreground">
            Confirme a conexão no celular (o WhatsApp está pedindo uma verificação extra).
          </p>
        ) : null}

        {status === "MISSING" || status === "STOPPED" || status === "FAILED" ? (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-border-strong p-4">
            <p className="text-[13px] text-muted-foreground">
              {status === "FAILED"
                ? "A conexão falhou. Tente conectar de novo; se persistir, desconecte e escaneie o QR outra vez."
                : "Nenhum número conectado."}
            </p>
            <Button
              type="button"
              disabled={busy}
              onClick={() => void run(() => (status === "FAILED" ? restartSession() : startSession(status)))}
            >
              {busy ? <Loader2 className="animate-spin" /> : <Power />}
              Conectar WhatsApp
            </Button>
          </div>
        ) : null}
      </CardContent>

      <WhatsappDisconnectDialog
        open={disconnectOpen}
        numberLabel={numberLabel}
        onOpenChange={setDisconnectOpen}
        onDone={refresh}
      />
    </Card>
  );
};
