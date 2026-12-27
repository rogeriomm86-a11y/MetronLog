import { useRef, useState } from "react";
import { Copy, KeyRound, Link2, Loader2, MessageCircle, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { Switch } from "@/components/ui/switch";
import { PERMISSIONS, isActive, type PermissionKey, type SubuserPermissions } from "@/lib/auth/permissions";
import { createDriverInvite, deleteSubuser, saveSubuserPermissions, type Subuser } from "@/lib/auth/subusers";
import type { FleetDriver } from "@/lib/fleet/drivers";

type DriverAccessDialogProps = {
  driver: FleetDriver | null;
  subuser: Subuser | null;
  onOpenChange: (open: boolean) => void;
  /** Depois de salvar ou excluir o acesso: recarrega a lista de subusuários. */
  onChanged: () => void;
};

const whatsappTo = (phone: string | null, message: string): string | null => {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length !== 10 && digits.length !== 11) return null;
  return `https://wa.me/55${digits}?text=${encodeURIComponent(message)}`;
};

const InviteSection = ({ driver }: { driver: FleetDriver }) => {
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const generate = () => {
    setBusy(true);
    createDriverInvite(driver.id)
      .then(setLink)
      .catch((error: unknown) => {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "Não foi possível gerar o convite.");
      })
      .finally(() => setBusy(false));
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copiado");
    } catch {
      // Fora de HTTPS o navegador não libera a área de transferência: seleciona para copiar à mão.
      inputRef.current?.select();
      toast.message("Selecionei o link: copie com Ctrl+C");
    }
  };

  const message = link
    ? `Olá, ${driver.fullName.split(" ")[0]}! Crie o seu acesso ao MetronLog para lançar as suas viagens: ${link}\nO link vale por 7 dias e só pode ser usado uma vez.`
    : "";
  const whatsapp = link ? whatsappTo(driver.phone, message) : null;

  return (
    <div className="space-y-3">
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        {driver.fullName} ainda não tem acesso. Gere um link e envie para ele: ao abrir, ele escolhe um login e uma
        senha e entra só com o que você liberar. O link vale por 7 dias e funciona uma vez.
      </p>
      {link ? (
        <div className="space-y-2">
          <Label htmlFor="invite-link">Link do convite</Label>
          <Input id="invite-link" ref={inputRef} readOnly value={link} onFocus={(event) => event.target.select()} />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
              <Copy />
              Copiar link
            </Button>
            {whatsapp ? (
              <Button type="button" variant="outline" size="sm" asChild>
                <a href={whatsapp} target="_blank" rel="noreferrer">
                  <MessageCircle />
                  Enviar pelo WhatsApp
                </a>
              </Button>
            ) : null}
          </div>
          <p className="text-[11.5px] text-muted-foreground">Gerar de novo cancela o link anterior.</p>
        </div>
      ) : null}
      <Button type="button" size="sm" onClick={generate} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Link2 />}
        {link ? "Gerar outro link" : "Gerar link de convite"}
      </Button>
    </div>
  );
};

const PermissionsSection = ({
  subuser,
  onSaved,
  onDeleted,
}: {
  subuser: Subuser;
  onSaved: () => void;
  onDeleted: () => void;
}) => {
  const [draft, setDraft] = useState<SubuserPermissions>(subuser.permissions);
  const [saving, setSaving] = useState(false);


  const toggle = (key: PermissionKey | "ativo", value: boolean) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const save = () => {
    setSaving(true);
    // Grava todas as chaves: o que não estiver ligado fica explicitamente desligado.
    const full: SubuserPermissions = { ativo: isActive(draft) };
    for (const item of PERMISSIONS) full[item.key] = draft[item.key] === true;
    saveSubuserPermissions(subuser.userId, full)
      .then(() => {
        toast.success("Permissões salvas");
        onSaved();
      })
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível salvar as permissões");
      })
      .finally(() => setSaving(false));
  };

  const remove = () => {
    deleteSubuser(subuser.userId)
      .then(() => {
        toast.success("Acesso excluído");
        onDeleted();
      })
      .catch((error: unknown) => {
        console.error(error);
        toast.error(error instanceof Error ? error.message : "Não foi possível excluir o acesso");
      });
  };

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted-foreground">
        Login <span className="font-semibold text-foreground">{subuser.login}</span>
        {subuser.lastLoginAt ? ` · último acesso ${new Date(subuser.lastLoginAt).toLocaleString("pt-BR")}` : ""}
      </p>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
        <div>
          <Label htmlFor="perm-ativo" className="text-[13px] font-semibold">
            Acesso liberado
          </Label>
          <p className="text-[11.5px] text-muted-foreground">Desligado, ele não entra na plataforma.</p>
        </div>
        <Switch id="perm-ativo" checked={isActive(draft)} onCheckedChange={(value) => toggle("ativo", value)} />
      </div>

      <ul className="divide-y divide-border rounded-lg border border-border">
        {PERMISSIONS.map((item) => (
          <li key={item.key} className="flex items-center justify-between gap-3 px-3 py-2.5">
            <div>
              <Label htmlFor={`perm-${item.key}`} className="text-[13px]">
                {item.label}
              </Label>
              <p className="text-[11.5px] text-muted-foreground">{item.description}</p>
            </div>
            <Switch
              id={`perm-${item.key}`}
              checked={draft[item.key] === true}
              disabled={!isActive(draft)}
              onCheckedChange={(value) => toggle(item.key, value)}
            />
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap justify-between gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="text-destructive hover:text-destructive">
              <Trash2 />
              Excluir acesso
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir o acesso de {subuser.login}?</AlertDialogTitle>
              <AlertDialogDescription>
                A conta dele é apagada e ele não entra mais. As viagens já aprovadas continuam no controle; as que
                estavam esperando aprovação ficam na sua lista. Você pode convidar de novo depois.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={remove}
              >
                Excluir acesso
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button type="button" size="sm" onClick={save} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}
          Salvar permissões
        </Button>
      </div>
    </div>
  );
};

export const DriverAccessDialog = ({ driver, subuser, onOpenChange, onChanged }: DriverAccessDialogProps) => (
  <Dialog open={driver !== null} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4" />
          Acesso de {driver?.fullName}
        </DialogTitle>
        <DialogDescription>
          O motorista entra com login próprio e só vê as viagens dele. Tudo o que ele lançar espera a sua aprovação.
        </DialogDescription>
      </DialogHeader>
      {driver ? (
        subuser ? (
          <PermissionsSection
            // Recarregar a lista não pode desfazer o que está sendo editado: só reinicia ao trocar de pessoa.
            key={subuser.userId}
            subuser={subuser}
            onSaved={onChanged}
            onDeleted={() => {
              onChanged();
              onOpenChange(false);
            }}
          />
        ) : (
          <InviteSection driver={driver} />
        )
      ) : null}
      <DialogFooter />
    </DialogContent>
  </Dialog>
);
