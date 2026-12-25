import { useEffect, useState } from "react";
import { CheckCheck, Copy, Loader2, MessageCircle, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWhatsappConnected } from "@/hooks/use-whatsapp-connected";
import { resetAccountPassword, type AdminAccount } from "@/lib/auth/admin-api";
import type { AccountRow } from "@/lib/auth/accounts";
import { buildWhatsAppLink } from "@/lib/freight/client-message";
import { formatPhoneInput, isValidPhone, toInternational } from "@/lib/whatsapp/phone";
import { sendText } from "@/lib/whatsapp/waha-api";

type ResetPasswordDialogProps = {
  account: AccountRow | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => Promise<void>;
};

/** Envio da nova senha pelo número da empresa (WAHA). */
type SendState =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent"; at: Date }
  | { status: "failed"; message: string };

const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(date);

const resetMessage = (login: string, password: string): string =>
  [
    "MetronLog - nova senha",
    "",
    `Login: ${login}`,
    `Senha provisória: ${password}`,
    "",
    "No próximo acesso o app vai pedir para você criar uma nova senha (6 a 10 caracteres).",
  ].join("\n");

export const ResetPasswordDialog = ({
  account,
  onOpenChange,
  onDone,
}: ResetPasswordDialogProps) => {
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<AdminAccount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sendState, setSendState] = useState<SendState>({ status: "idle" });
  // O painel é só de admin: com o número da empresa conectado, a nova senha vai direto.
  const connected = useWhatsappConnected(Boolean(account));

  const phone = account?.phone ?? "";
  const phoneOk = isValidPhone(phone);
  const phoneLabel = formatPhoneInput(phone);
  const canAutoSend = connected === true && phoneOk;

  useEffect(() => {
    setResult(null);
    setError(null);
    setSendState({ status: "idle" });
  }, [account]);

  const sendPassword = async (login: string, password: string) => {
    setSendState({ status: "sending" });
    try {
      await sendText(phone, resetMessage(login, password));
      setSendState({ status: "sent", at: new Date() });
      toast.success(`Nova senha enviada no WhatsApp para ${phoneLabel}`);
    } catch (sendError) {
      const message =
        sendError instanceof Error ? sendError.message : "Não foi possível enviar no WhatsApp.";
      setSendState({ status: "failed", message });
      toast.error(message);
    }
  };

  const handleReset = async () => {
    if (!account) return;
    setSaving(true);
    setError(null);
    try {
      const response = await resetAccountPassword(account.userId);
      setResult(response);
      toast.success("Senha redefinida");
      // Envio automático: falha no WhatsApp não desfaz a nova senha, só é avisada.
      if (canAutoSend) void sendPassword(account.login, response.password);
      await onDone();
    } catch (resetError) {
      setError(
        resetError instanceof Error ? resetError.message : "Não foi possível redefinir a senha.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!result || !account) return;
    try {
      await navigator.clipboard.writeText(resetMessage(account.login, result.password));
      toast.success("Credenciais copiadas");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const sendStatus = (() => {
    switch (sendState.status) {
      case "sending":
        return (
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Enviando a nova senha no WhatsApp para {phoneLabel}…
          </p>
        );
      case "sent":
        return (
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
            <CheckCheck className="h-3.5 w-3.5" />
            Nova senha enviada no WhatsApp para {phoneLabel} às {timeLabel(sendState.at)}
          </p>
        );
      case "failed":
        return (
          <p className="text-[12px] font-medium text-destructive">
            Não foi enviada no WhatsApp: {sendState.message}
          </p>
        );
      default:
        if (!phoneOk) {
          return (
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Conta sem WhatsApp cadastrado: copie as credenciais e envie para o usuário.
            </p>
          );
        }
        if (connected === false) {
          return (
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Envio automático desligado: conecte o número da empresa na aba Config. O botão abre o
              WhatsApp com a mensagem pronta.
            </p>
          );
        }
        return null;
    }
  })();

  return (
    <Dialog open={Boolean(account)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Redefinir senha</DialogTitle>
          <DialogDescription>
            Uma nova senha provisória será gerada para {account?.login}. O usuário precisará criar
            outra senha no próximo acesso.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-money/30 bg-money-soft/50 p-3.5">
              <p className="label-caps">Login</p>
              <p className="num text-[15px] font-bold text-foreground">{account?.login}</p>
              <p className="label-caps mt-2.5">Nova senha provisória</p>
              <p className="num text-[15px] font-bold text-foreground">{result.password}</p>
            </div>
            {sendStatus}
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Envie agora: a senha não fica visível depois.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">
              A senha atual será substituída imediatamente. As viagens salvas continuam no histórico.
            </p>
            {phoneOk ? (
              <p className="text-[11.5px] leading-snug text-muted-foreground">
                {connected === true
                  ? `A nova senha vai automaticamente para o WhatsApp ${phoneLabel}.`
                  : "Envio automático desligado: conecte o número da empresa na aba Config."}
              </p>
            ) : null}
          </div>
        )}

        {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2">
          {result ? (
            <>
              <Button type="button" variant="outline" onClick={handleCopy}>
                <Copy />
                Copiar credenciais
              </Button>
              {canAutoSend ? (
                <Button
                  type="button"
                  onClick={() => void sendPassword(account?.login ?? "", result.password)}
                  disabled={sendState.status === "sending"}
                >
                  {sendState.status === "sending" ? <Loader2 className="animate-spin" /> : <Send />}
                  {sendState.status === "idle" ? "Enviar no WhatsApp" : "Reenviar no WhatsApp"}
                </Button>
              ) : (
                <Button asChild>
                  <a
                    href={buildWhatsAppLink(
                      resetMessage(account?.login ?? "", result.password),
                      phoneOk ? toInternational(phone) : undefined,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle />
                    Abrir no WhatsApp
                  </a>
                </Button>
              )}
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={handleReset} disabled={saving}>
                <RotateCcw className={saving ? "animate-spin" : undefined} />
                Gerar nova senha
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
