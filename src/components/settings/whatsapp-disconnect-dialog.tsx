import { useState } from "react";
import { Loader2, LogOut, Smartphone } from "lucide-react";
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
import { logoutSession } from "@/lib/whatsapp/waha-api";

type WhatsappDisconnectDialogProps = {
  open: boolean;
  numberLabel: string | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => Promise<void>;
};

export const WhatsappDisconnectDialog = ({
  open,
  numberLabel,
  onOpenChange,
  onDone,
}: WhatsappDisconnectDialogProps) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    setBusy(true);
    setError(null);
    try {
      await logoutSession();
      await onDone();
      toast.success("WhatsApp desconectado");
      onOpenChange(false);
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Não foi possível desconectar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-destructive-soft text-destructive">
            <Smartphone className="h-5 w-5" />
          </span>
          <DialogTitle>Desconectar o WhatsApp</DialogTitle>
          <DialogDescription>
            {numberLabel ? (
              <>
                O número <span className="font-semibold text-foreground">{numberLabel}</span> deixa de
                enviar mensagens pelo MetronLog.
              </>
            ) : (
              "O número conectado deixa de enviar mensagens pelo MetronLog."
            )}{" "}
            Para voltar, será preciso escanear o QR code de novo.
          </DialogDescription>
        </DialogHeader>

        {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancelar
          </Button>
          <Button
            type="button"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleLogout}
            disabled={busy}
          >
            {busy ? <Loader2 className="animate-spin" /> : <LogOut />}
            Desconectar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
