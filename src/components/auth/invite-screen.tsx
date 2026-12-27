import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, ShieldAlert, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/auth/brand-mark";
import { useAuth } from "@/components/auth/auth-provider";
import { acceptInvite, previewInvite } from "@/lib/auth/subusers";

const LOGIN_PATTERN = /^[a-z][a-z0-9]{4,8}$/;

export const inviteTokenFromUrl = (): string | null => {
  if (window.location.pathname !== "/convite") return null;
  return new URLSearchParams(window.location.search).get("token");
};

/** Tela do link de convite: o motorista escolhe login e senha e entra como subusuário. */
export const InviteScreen = ({ token }: { token: string }) => {
  const { signIn } = useAuth();
  const [invite, setInvite] = useState<{
    masterName: string;
    driverName: string;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    previewInvite(token)
      .then(setInvite)
      .catch((previewError: unknown) =>
        setLoadError(previewError instanceof Error ? previewError.message : "Convite inválido."),
      );
  }, [token]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanLogin = login.trim().toLowerCase();
    if (!LOGIN_PATTERN.test(cleanLogin)) {
      setError("O login deve ter de 5 a 9 caracteres, começar com letra e usar apenas letras e números.");
      return;
    }
    if (password.length < 6 || password.length > 10) {
      setError("A senha deve ter de 6 a 10 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await acceptInvite(token, cleanLogin, password);
      window.history.replaceState(null, "", "/");
      await signIn(cleanLogin, password);
      // O roteador nasceu com /convite: recarrega na página inicial, já com a sessão salva.
      window.location.replace("/");
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : "Não foi possível criar o acesso.");
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-page">
      <div className="mx-auto flex w-full max-w-[1180px] items-center px-4 py-5 md:px-6">
        <BrandMark size="sm" />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-8">
        <Card className="w-full max-w-[430px] shadow-elevated">
          <CardHeader>
            <CardTitle className="text-[20px]">Criar seu acesso</CardTitle>
            <CardDescription>
              {invite
                ? `${invite.masterName} convidou você (${invite.driverName}) para lançar suas viagens.`
                : "Confirmando o convite..."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadError ? (
              <div className="space-y-4">
                <p className="flex items-start gap-2 text-[13px] font-medium text-destructive">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  {loadError}
                </p>
                <Button type="button" variant="outline" onClick={() => window.location.assign("/")}>
                  Ir para o login
                </Button>
              </div>
            ) : !invite ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : (
              <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
                <div>
                  <Label htmlFor="invite-login" className="mb-1.5">
                    Escolha um login
                  </Label>
                  <Input
                    id="invite-login"
                    value={login}
                    autoComplete="username"
                    autoCapitalize="none"
                    placeholder="ex.: joao2025"
                    onChange={(event) => setLogin(event.target.value.toLowerCase())}
                  />
                  <p className="mt-1 text-[11.5px] text-muted-foreground">5 a 9 caracteres, começando com letra.</p>
                </div>
                <div>
                  <Label htmlFor="invite-password" className="mb-1.5">
                    Senha
                  </Label>
                  <div className="relative">
                    <Input
                      id="invite-password"
                      type={show ? "text" : "password"}
                      value={password}
                      autoComplete="new-password"
                      maxLength={10}
                      className="pr-10"
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={show ? "Esconder senha" : "Mostrar senha"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShow((value) => !value)}
                    >
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="invite-confirm" className="mb-1.5">
                    Repita a senha
                  </Label>
                  <Input
                    id="invite-confirm"
                    type={show ? "text" : "password"}
                    value={confirm}
                    autoComplete="new-password"
                    maxLength={10}
                    onChange={(event) => setConfirm(event.target.value)}
                  />
                  <p className="mt-1 text-[11.5px] text-muted-foreground">6 a 10 caracteres.</p>
                </div>
                {error ? <p className="text-[12.5px] font-medium text-destructive">{error}</p> : null}
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? <Loader2 className="animate-spin" /> : <UserPlus />}
                  Criar acesso e entrar
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};
