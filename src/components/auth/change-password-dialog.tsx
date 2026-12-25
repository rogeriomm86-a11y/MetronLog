import { useEffect, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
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
import { useAuth } from "@/components/auth/auth-provider";
import { isValidPassword, passwordHint } from "@/lib/auth/credentials";

type ChangePasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ChangePasswordDialog = ({ open, onOpenChange }: ChangePasswordDialogProps) => {
  const { changePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword("");
      setConfirmation("");
      setError(null);
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!isValidPassword(password)) {
      setError(`Senha inválida. ${passwordHint}`);
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não conferem.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await changePassword(password);
      toast.success("Senha alterada");
      onOpenChange(false);
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Não foi possível alterar a senha.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar senha</DialogTitle>
          <DialogDescription>{passwordHint}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="change-password" className="mb-1.5">
              Nova senha
            </Label>
            <Input
              id="change-password"
              type="password"
              value={password}
              autoComplete="new-password"
              placeholder="••••••"
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="change-password-confirm" className="mb-1.5">
              Confirmar senha
            </Label>
            <Input
              id="change-password-confirm"
              type="password"
              value={confirmation}
              autoComplete="new-password"
              placeholder="••••••"
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </div>
          {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <KeyRound />}
            Salvar senha
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
