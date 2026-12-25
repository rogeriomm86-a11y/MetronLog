import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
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
import { deleteAccount } from "@/lib/auth/admin-api";
import type { AccountRow } from "@/lib/auth/accounts";

type DeleteAccountDialogProps = {
  account: AccountRow | null;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => Promise<void>;
};

export const DeleteAccountDialog = ({
  account,
  onOpenChange,
  onDeleted,
}: DeleteAccountDialogProps) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [account]);

  const handleDelete = async () => {
    if (!account) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount(account.userId);
      await onDeleted();
      toast.success("Conta excluída");
      onOpenChange(false);
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "Não foi possível excluir a conta.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={Boolean(account)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-destructive-soft text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <DialogTitle>Excluir conta</DialogTitle>
          <DialogDescription>
            A conta <span className="font-semibold text-foreground">{account?.login}</span> perde o
            acesso imediatamente e o histórico de viagens dessa conta também é apagado.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-destructive/25 bg-destructive-soft px-3.5 py-3">
          <p className="text-[12px] leading-relaxed text-destructive">
            Esta ação não pode ser desfeita. Se quiser apenas bloquear o acesso, redefina a senha.
          </p>
        </div>

        {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button
            type="button"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Excluir conta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
