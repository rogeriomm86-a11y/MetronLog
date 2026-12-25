import { useState } from "react";
import { Eye, EyeOff, Loader2, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/auth/brand-mark";
import { useAuth } from "@/components/auth/auth-provider";
import { isValidPassword, passwordHint } from "@/lib/auth/credentials";

export const OnboardingScreen = () => {
  const { profile, changePassword, finishOnboarding, signOut } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isValidPassword(password)) {
      setError(`Senha inválida. ${passwordHint}`);
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não conferem.");
      return;
    }

    setLoading(true);
    try {
      await changePassword(password);
      await finishOnboarding();
      toast.success("Senha criada. Bem-vindo!");
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Não foi possível salvar a senha.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-page">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-5 md:px-6">
        <BrandMark size="sm" />
        <Button type="button" variant="ghost" size="sm" onClick={() => void signOut()}>
          <LogOut />
          Sair
        </Button>
      </div>

      <main className="flex flex-1 items-center justify-center px-4 pb-8">
        <div className="w-full max-w-[440px]">
          <Card className="shadow-elevated">
            <CardHeader>
              <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-money-soft text-money-soft-foreground">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <CardTitle className="text-[20px]">Crie sua senha</CardTitle>
              <CardDescription>
                Olá, {profile?.fullName ?? "bem-vindo"}! Sua senha atual é provisória. Defina a senha
                que você vai usar no acesso.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="new-password" className="mb-1.5">
                    Nova senha
                  </Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      autoComplete="new-password"
                      className="pl-9 pr-11"
                      placeholder="••••••"
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Ocultar senhas" : "Mostrar senhas"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-snug text-muted-foreground">
                    {passwordHint}
                  </p>
                </div>

                <div>
                  <Label htmlFor="confirm-password" className="mb-1.5">
                    Confirmar senha
                  </Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirm-password"
                      type={showPassword ? "text" : "password"}
                      value={confirmation}
                      autoComplete="new-password"
                      className="pl-9"
                      placeholder="••••••"
                      onChange={(event) => setConfirmation(event.target.value)}
                    />
                  </div>
                </div>

                {error ? (
                  <p className="rounded-md bg-destructive-soft px-3 py-2 text-[12.5px] font-medium leading-snug text-destructive">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" variant="hero" className="w-full" disabled={loading}>
                  {loading ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                  Salvar senha e entrar
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};
