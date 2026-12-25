import { useState } from "react";
import { Copy, Loader2, MessageCircle, ShieldQuestion } from "lucide-react";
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
import { SUPPORT_WHATSAPP_DISPLAY, passwordResetMessage, whatsappLink } from "@/lib/auth/whatsapp";

type ForgotPasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultLogin?: string;
};

export const ForgotPasswordDialog = ({
  open,
  onOpenChange,
  defaultLogin = "",
}: ForgotPasswordDialogProps) => {
  const [login, setLogin] = useState(defaultLogin);
  // The dialog stays mounted while closed, so pick up the login typed on the
  // screen each time it opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setLogin(defaultLogin);
  }
  const message = passwordResetMessage(login);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Mensagem copiada");
    } catch {
      toast.error("Não foi possível copiar a mensagem");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Esqueceu a senha?</DialogTitle>
          <DialogDescription>
            A nova senha é gerada pelo administrador do MetronLog e enviada para você.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="forgot-login" className="mb-1.5">
              Seu login (opcional)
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

          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <ShieldQuestion className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Envie a solicitação pelo WhatsApp{" "}
              <span className="font-semibold text-foreground">{SUPPORT_WHATSAPP_DISPLAY}</span>. Ao
              receber a senha provisória, o app pedirá para você criar uma nova senha no primeiro
              acesso.
            </p>
          </div>

          <pre className="whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-3 font-sans text-[12px] leading-relaxed text-foreground">
            {message}
          </pre>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={handleCopy}>
            <Copy />
            Copiar
          </Button>
          <Button asChild>
            <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              Pedir nova senha
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
