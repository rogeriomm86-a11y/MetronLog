import { useEffect, useState } from "react";
import { Copy, Loader2, MessageCircle, UserPlus } from "lucide-react";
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
import { createAccount, type AdminAccount } from "@/lib/auth/admin-api";
import {
  isValidLogin,
  loginHint,
  sanitizeLogin,
  suggestLogin,
} from "@/lib/auth/credentials";
import { whatsappLink } from "@/lib/auth/whatsapp";

type AdminCreateAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
};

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

  useEffect(() => {
    if (!open) return;
    setFullName("");
    setLogin("");
    setLoginTouched(false);
    setPhone("");
    setEmail("");
    setError(null);
    setCreated(null);
  }, [open]);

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
      await onCreated();
      toast.success("Conta criada");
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
                  Telefone
                </Label>
                <Input
                  id="account-phone"
                  value={phone}
                  placeholder="(19) 99999-0000"
                  onChange={(event) => setPhone(event.target.value)}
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
              <Button asChild>
                <a
                  href={whatsappLink(credentialsMessage(created))}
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
