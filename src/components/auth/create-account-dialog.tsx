import { Copy, MessageCircle } from "lucide-react";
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
import {
  NEW_ACCOUNT_MESSAGE,
  SUPPORT_WHATSAPP_DISPLAY,
  whatsappLink,
} from "@/lib/auth/whatsapp";

type CreateAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const CreateAccountDialog = ({ open, onOpenChange }: CreateAccountDialogProps) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(NEW_ACCOUNT_MESSAGE);
      toast.success("Mensagem copiada");
    } catch {
      toast.error("Não foi possível copiar a mensagem");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Criar conta</DialogTitle>
          <DialogDescription>
            O acesso é liberado pelo administrador. Envie seus dados pelo WhatsApp e receba o login
            e a senha de acesso.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-[12px] leading-relaxed text-muted-foreground">
            Preencha a mensagem abaixo com seus dados e envie para{" "}
            <span className="font-semibold text-foreground">{SUPPORT_WHATSAPP_DISPLAY}</span>.
          </p>

          <pre className="whitespace-pre-wrap break-words rounded-lg border border-border bg-card p-3 font-sans text-[12px] leading-relaxed text-foreground">
            {NEW_ACCOUNT_MESSAGE}
          </pre>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={handleCopy}>
            <Copy />
            Copiar
          </Button>
          <Button asChild>
            <a
              href={whatsappLink(NEW_ACCOUNT_MESSAGE)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle />
              Enviar no WhatsApp
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
