import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, Loader2, MessageCircle, ShieldQuestion } from "lucide-react";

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
import { confirmResetCode, requestResetCode } from "@/lib/auth/password-reset-api";
import { SUPPORT_WHATSAPP_DISPLAY, passwordResetMessage, whatsappLink } from "@/lib/auth/whatsapp";

type ForgotPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLogin?: string;
};

type Step = "login" | "code" | "done";

export const ForgotPasswordDialog = ({
  open,
  onOpenChange,
  defaultLogin = "",
}: ForgotPasswordDialogProps) => {
  const [login, setLogin] = useState(defaultLogin);
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>("login");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // The dialog stays mounted while closed: start over, with the login typed on
  // the screen, each time it opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setLogin(defaultLogin);
      setCode("");
      setStep("login");
      setNotice("");
      setError(null);
    }
  }

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Não foi possível concluir.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = login.trim().toLowerCase();
    if (!trimmed) {
      setError("Informe o seu login.");
      return;
    }
    void run(async () => {
      setNotice(await requestResetCode(trimmed));
      setCode("");
      setStep("code");
    });
  };

  const handleConfirm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.length !== 6) {
      setError("O código tem 6 dígitos.");
      return;
    }
    void run(async () => {
      setNotice(await confirmResetCode(login.trim().toLowerCase(), code));
      setStep("done");
    });
  };

  const supportLink = (
    <a
      href={whatsappLink(passwordResetMessage(login))}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:underline"
    >
      <MessageCircle className="h-3.5 w-3.5" />
      Falar com o suporte ({SUPPORT_WHATSAPP_DISPLAY})
    </a>
  );

  const errorBox = error ? (
    <p className="rounded-md bg-destructive-soft px-3 py-2 text-[12.5px] font-medium leading-snug text-destructive">
      {error}
    </p>
  ) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Esqueceu a senha?</DialogTitle>
          <DialogDescription>
            Enviamos um código para o WhatsApp cadastrado na sua conta. Com ele, você recebe uma
            senha provisória no mesmo WhatsApp.
          </DialogDescription>
        </DialogHeader>

        {step === "login" ? (
          <form onSubmit={handleRequest} className="space-y-3">
            <div>
              <Label htmlFor="forgot-login" className="mb-1.5">
                Seu login
              </Label>
              <Input
                id="forgot-login"
                value={login}
                placeholder="digite seu login"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(event) => setLogin(event.target.value)}
              />
            </div>
            {errorBox}
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
              <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="space-y-1.5">
                <p className="text-[12px] leading-relaxed text-muted-foreground">
                  Sem WhatsApp cadastrado ou não recebeu? Peça a nova senha ao administrador.
                </p>
                {supportLink}
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <MessageCircle />}
                Receber código no WhatsApp
              </Button>
            </DialogFooter>
          </form>
        ) : null}

        {step === "code" ? (
          <form onSubmit={handleConfirm} className="space-y-3">
            <p className="text-[12.5px] leading-relaxed text-muted-foreground">{notice}</p>
            <div>
              <Label htmlFor="forgot-code" className="mb-1.5">
                Código de 6 dígitos
              </Label>
              <Input
                id="forgot-code"
                value={code}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                maxLength={6}
                className="num tracking-[0.3em]"
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              />
            </div>
            {errorBox}
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={() => {
                  setError(null);
                  setStep("login");
                }}
              >
                Pedir outro código
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <KeyRound />}
                Receber senha provisória
              </Button>
            </DialogFooter>
          </form>
        ) : null}

        {step === "done" ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-lg border border-success/30 bg-success-soft px-3.5 py-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-soft-foreground" />
              <p className="text-[12.5px] leading-relaxed text-success-soft-foreground">{notice}</p>
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Voltar ao login
              </Button>
            </DialogFooter>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
