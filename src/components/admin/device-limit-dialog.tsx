import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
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
import { PresetChips } from "@/components/shared/preset-chips";
import { setDeviceLimit } from "@/lib/auth/admin-api";
import type { AccountRow } from "@/lib/auth/accounts";

const PRESETS = [1, 2, 3, 5, 10] as const;

type DeviceLimitDialogProps = {
  account: AccountRow | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
};

export const DeviceLimitDialog = ({ account, onOpenChange, onSaved }: DeviceLimitDialogProps) => {
  const [value, setValue] = useState("1");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!account) return;
    setValue(String(account.maxDevices));
    setError(null);
  }, [account]);

  const parsed = Number(value);

  const handleSave = async () => {
    if (!account) return;
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) {
      setError("Informe um número inteiro entre 1 e 999.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await setDeviceLimit(account.userId, parsed);
      await onSaved();
      toast.success("Limite de dispositivos atualizado");
      onOpenChange(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Não foi possível salvar o limite.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(account)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Dispositivos simultâneos</DialogTitle>
          <DialogDescription>
            Defina quantos aparelhos podem ficar conectados ao mesmo tempo na conta{" "}
            <span className="font-semibold text-foreground">{account?.login}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="device-limit" className="mb-1.5">
              Limite de dispositivos (1 a 999)
            </Label>
            <Input
              id="device-limit"
              type="number"
              min={1}
              max={999}
              inputMode="numeric"
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <p className="label-caps">Atalhos</p>
            <PresetChips
              options={PRESETS}
              value={parsed}
              suffix=""
              onSelect={(preset) => setValue(String(preset))}
            />
          </div>

          <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-3">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              Com <span className="font-semibold text-foreground">1 dispositivo</span>, ao entrar em
              um aparelho novo o acesso mais antigo é encerrado automaticamente. Ao reduzir o limite,
              os aparelhos excedentes também são desconectados.
            </p>
          </div>

          {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            Salvar limite
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
