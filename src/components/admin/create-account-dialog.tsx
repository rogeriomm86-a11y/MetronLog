import { useEffect, useState } from "react";
import { CheckCheck, Copy, Loader2, MessageCircle, Send, UserPlus } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWhatsappConnected } from "@/hooks/use-whatsapp-connected";
import { createAccount, type AdminAccount } from "@/lib/auth/admin-api";
import {
  isValidLogin,
  loginHint,
  sanitizeLogin,
  suggestLogin,
} from "@/lib/auth/credentials";
import { buildWhatsAppLink } from "@/lib/freight/client-message";
import { formatPhoneInput, isValidPhone, toInternational } from "@/lib/whatsapp/phone";
import { sendText } from "@/lib/whatsapp/waha-api";

type AdminCreateAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
};

/** Envio das credenciais pelo número da empresa (WAHA). */
type SendState =
  | { status: "idle" }
  | { status: "sending" }
  | { status: "sent"; at: Date }
  | { status: "failed"; message: string };

const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(date);

const credentialsMessage = (account: AdminAccount): string =>
  [
    "MetronLog - acesso liberado",
    "",
    `Login: ${account.login}`,
    `Senha provisória: ${account.password}`,
    "",
    "No primeiro acesso o app vai pedir para você criar uma nova senha (6 a 10 caracteres).",
  ].join("\n");

export const AdminCreateAccountDialog = ({
  open,
  onOpenChange,
  onCreated,
}: AdminCreateAccountDialogProps) => {
  const [fullName, setFullName] = useState("");
  const [login, setLogin] = useState("");
  const [loginTouched, setLoginTouched] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<AdminAccount | null>(null);
  const [sendState, setSendState] = useState<SendState>({ status: "idle" });
  // O painel é só de admin: com o número da empresa conectado, as credenciais vão direto.
  const connected = useWhatsappConnected(open);

  const phoneOk = isValidPhone(phone);
  const canAutoSend = connected === true && phoneOk;

  useEffect(() => {
    if (!open) return;
    setFullName("");
    setLogin("");
    setLoginTouched(false);
    setPhone("");
    setEmail("");
    setError(null);
    setCreated(null);
    setSendState({ status: "idle" });
  }, [open]);

  const sendCredentials = async (account: AdminAccount, to: string) => {
    setSendState({ status: "sending" });
    try {
      await sendText(to, credentialsMessage(account));
      setSendState({ status: "sent", at: new Date() });
      toast.success(`Acesso enviado no WhatsApp para ${to}`);
    } catch (sendError) {
      const message =
        sendError instanceof Error ? sendError.message : "Não foi possível enviar no WhatsApp.";
      setSendState({ status: "failed", message });
      toast.error(message);
    }
  };

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (!loginTouched) setLogin(suggestLogin(value));
  };

  const handleSubmit = async () => {
    const normalized = sanitizeLogin(login);

    if (fullName.trim().length < 3) {
      setError("Informe o nome completo da pessoa ou da empresa.");
      return;
    }
    if (!isValidLogin(normalized)) {
      setError(`Login inválido. ${loginHint}`);
      return;
    }
    if (phone.trim() && !phoneOk) {
      setError("WhatsApp inválido. Use DDD + número, ex.: (19) 99999-0000.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const account = await createAccount({
        fullName: fullName.trim(),
        login: normalized,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      setCreated(account);
      toast.success("Conta criada");
      // Envio automático: falha no WhatsApp não desfaz a conta, só é avisada.
      if (canAutoSend) void sendCredentials(account, phone.trim());
      await onCreated();
    } catch (createError) {
      setError(
        createError instanceof Error ? createError.message : "Não foi possível criar a conta.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(credentialsMessage(created));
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
            Enviando o acesso no WhatsApp para {phone}…
          </p>
        );
      case "sent":
        return (
          <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
            <CheckCheck className="h-3.5 w-3.5" />
            Login e senha enviados no WhatsApp para {phone} às {timeLabel(sendState.at)}
          </p>
        );
      case "failed":
        return (
          <p className="text-[12px] font-medium text-destructive">
            Não foi enviado no WhatsApp: {sendState.message}
          </p>
        );
      default:
        if (!phoneOk) {
          return (
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Sem WhatsApp informado: copie as credenciais e envie para o cliente.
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{created ? "Conta criada" : "Nova conta de acesso"}</DialogTitle>
          <DialogDescription>
            {created
              ? "Envie o login e a senha provisória para o cliente. No primeiro acesso ele cria a própria senha."
              : "O login é gerado a partir do nome, com 5 a 9 caracteres. A senha inicial é aleatória."}
          </DialogDescription>
        </DialogHeader>

        {created ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-money/30 bg-money-soft/50 p-3.5">
              <p className="label-caps">Login</p>
              <p className="num text-[15px] font-bold text-foreground">{created.login}</p>
              <p className="label-caps mt-2.5">Senha provisória</p>
              <p className="num text-[15px] font-bold text-foreground">{created.password}</p>
            </div>
            {sendStatus}
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Guarde ou envie esta senha agora: ela não fica visível depois.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <Label htmlFor="account-name" className="mb-1.5">
                Nome completo ou empresa
              </Label>
              <Input
                id="account-name"
                value={fullName}
                placeholder="Ex.: João Pereira / Transportes Alfa"
                onChange={(event) => handleNameChange(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="account-login" className="mb-1.5">
                Login
              </Label>
              <Input
                id="account-login"
                value={login}
                placeholder="joaopereira"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(event) => {
                  setLoginTouched(true);
                  setLogin(sanitizeLogin(event.target.value));
                }}
              />
              <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">{loginHint}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="account-phone" className="mb-1.5">
                  WhatsApp
                </Label>
                <Input
                  id="account-phone"
                  value={phone}
                  inputMode="tel"
                  placeholder="(19) 99999-0000"
                  onChange={(event) => setPhone(formatPhoneInput(event.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="account-email" className="mb-1.5">
                  E-mail
                </Label>
                <Input
                  id="account-email"
                  value={email}
                  placeholder="cliente@empresa.com"
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </div>

            {phoneOk ? (
              <p className="text-[11.5px] leading-snug text-muted-foreground">
                {connected === true
                  ? "Ao criar, o login e a senha provisória vão automaticamente para esse WhatsApp."
                  : "Envio automático desligado: conecte o número da empresa na aba Config."}
              </p>
            ) : null}

            {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
          </div>
        )}

        <DialogFooter className="gap-2">
          {created ? (
            <>
              <Button type="button" variant="outline" onClick={handleCopy}>
                <Copy />
                Copiar credenciais
              </Button>
              {canAutoSend ? (
                <Button
                  type="button"
                  onClick={() => void sendCredentials(created, phone.trim())}
                  disabled={sendState.status === "sending"}
                >
                  {sendState.status === "sending" ? <Loader2 className="animate-spin" /> : <Send />}
                  {sendState.status === "idle" ? "Enviar no WhatsApp" : "Reenviar no WhatsApp"}
                </Button>
              ) : (
                <Button asChild>
                  <a
                    href={buildWhatsAppLink(
                      credentialsMessage(created),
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
              <Button type="button" onClick={handleSubmit} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : <UserPlus />}
                Criar conta
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
