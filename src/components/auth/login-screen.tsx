import { useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, LogIn, MessageCircle, ShieldAlert, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/quote/theme-toggle";
import { BrandMark } from "@/components/auth/brand-mark";
import { CreateAccountDialog } from "@/components/auth/create-account-dialog";
import { ForgotPasswordDialog } from "@/components/auth/forgot-password-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { SUPPORT_WHATSAPP_DISPLAY, whatsappLink, NEW_ACCOUNT_MESSAGE } from "@/lib/auth/whatsapp";
import { BRAND } from "@/lib/brand";

export const LoginScreen = () => {
  const { signIn, deviceNotice } = useAuth();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!login.trim() || !password) {
      setError("Informe o login e a senha.");
      return;
    }

    setLoading(true);
    try {
      await signIn(login.trim().toLowerCase(), password);
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Não foi possível entrar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-page">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-5 md:px-6">
        <BrandMark size="sm" />
        <ThemeToggle variant="outline" />
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-8">
        <div className="w-full max-w-[430px]">
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle className="text-[20px]">Entrar</CardTitle>
              <CardDescription>
                Use o login e a senha enviados pelo administrador do {BRAND.name}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {deviceNotice ? (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3.5 py-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-soft-foreground" />
                  <p className="text-[12px] leading-snug text-warning-soft-foreground">
                    {deviceNotice}
                  </p>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="login" className="mb-1.5">
                    Login
                  </Label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="login"
                      value={login}
                      placeholder="seulogin"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="pl-9"
                      onChange={(event) => setLogin(event.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="password" className="mb-1.5">
                    Senha
                  </Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      placeholder="sua senha"
                      autoComplete="current-password"
                      className="pl-9 pr-11"
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error ? (
                  <p className="rounded-md bg-destructive-soft px-3 py-2 text-[12.5px] font-medium leading-snug text-destructive">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" variant="hero" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="animate-spin" /> : <LogIn />}
                  Entrar
                </Button>
              </form>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  className="text-[12.5px] font-semibold text-primary hover:underline"
                  onClick={() => setForgotOpen(true)}
                >
                  Esqueceu a senha?
                </button>
                <button
                  type="button"
                  className="text-[12.5px] font-semibold text-primary hover:underline"
                  onClick={() => setCreateOpen(true)}
                >
                  Criar conta
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/40 px-3.5 py-3">
                <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                  As contas são criadas pelo administrador. Para solicitar acesso, fale no WhatsApp{" "}
                  <span className="font-semibold text-foreground">{SUPPORT_WHATSAPP_DISPLAY}</span>.
                </p>
                <a
                  href={whatsappLink(NEW_ACCOUNT_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-primary hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Falar no WhatsApp
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="px-4 pb-6 text-center text-[11px] leading-relaxed text-muted-foreground">
        {BRAND.name} · {BRAND.tagline}
      </footer>

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} defaultLogin={login} />
      <CreateAccountDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
};
