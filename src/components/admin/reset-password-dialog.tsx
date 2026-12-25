import { useEffect, useState } from "react";
import { Copy, MessageCircle, RotateCcw } from "lucide-react";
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
import { resetAccountPassword, type AdminAccount } from "@/lib/auth/admin-api";
import type { AccountRow } from "@/lib/auth/accounts";
import { whatsappLink } from "@/lib/auth/whatsapp";

type ResetPasswordDialogProps = {
  account: AccountRow | null;
  onOpenChange: (open: boolean) => void;
  onDone: () => Promise<void>;
};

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

  useEffect(() => {
    setResult(null);
    setError(null);
  }, [account]);

  const handleReset = async () => {
    if (!account) return;
    setSaving(true);
    setError(null);
    try {
      const response = await resetAccountPassword(account.userId);
      setResult(response);
      await onDone();
      toast.success("Senha redefinida");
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
            <p className="text-[11.5px] leading-snug text-muted-foreground">
              Envie agora: a senha não fica visível depois.
            </p>
          </div>
        ) : (
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            A senha atual será substituída imediatamente. As viagens salvas continuam no histórico.
          </p>
        )}

        {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2">
          {result ? (
            <>
              <Button type="button" variant="outline" onClick={handleCopy}>
                <Copy />
                Copiar credenciais
              </Button>
              <Button asChild>
                <a
                  href={whatsappLink(resetMessage(account?.login ?? "", result.password))}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle />
                  Enviar no WhatsApp
                </a>
              </Button>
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
