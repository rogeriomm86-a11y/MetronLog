import type { ReactNode } from "react";
import { Loader2, MessageCircle, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BrandMark } from "@/components/auth/brand-mark";
import { useAuth } from "@/components/auth/auth-provider";
import { InviteScreen, inviteTokenFromUrl } from "@/components/auth/invite-screen";
import { LoginScreen } from "@/components/auth/login-screen";
import { OnboardingScreen } from "@/components/auth/onboarding-screen";
import { SUPPORT_WHATSAPP_DISPLAY, whatsappLink, passwordResetMessage } from "@/lib/auth/whatsapp";

const AuthSplash = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-gradient-page">
    <BrandMark />
    <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" />
      Carregando acesso...
    </p>
  </div>
);

const ProfileMissingScreen = ({ onSignOut }: { onSignOut: () => Promise<void> }) => (
  <div className="flex min-h-screen flex-col bg-gradient-page">
    <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-5 md:px-6">
      <BrandMark size="sm" />
      <Button type="button" variant="ghost" size="sm" onClick={() => void onSignOut()}>
        Sair
      </Button>
    </div>
    <main className="flex flex-1 items-center justify-center px-4 pb-8">
      <Card className="w-full max-w-[440px] shadow-elevated">
        <CardHeader>
          <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <CardTitle className="text-[19px]">Acesso sem perfil</CardTitle>
          <CardDescription>
            Sua conta existe, mas não está liberada para usar a plataforma. Fale com o administrador para concluir a
            liberação.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            WhatsApp do suporte: <span className="font-semibold text-foreground">{SUPPORT_WHATSAPP_DISPLAY}</span>
          </p>
          <Button asChild variant="hero" className="w-full">
            <a href={whatsappLink(passwordResetMessage(""))} target="_blank" rel="noopener noreferrer">
              <MessageCircle />
              Falar com o administrador
            </a>
          </Button>
        </CardContent>
      </Card>
    </main>
  </div>
);

/** Tela simples com a marca, um título, um texto e o botão Sair. */
const NoticeScreen = ({ title, text, onSignOut }: { title: string; text: string; onSignOut: () => Promise<void> }) => (
  <div className="flex min-h-screen flex-col bg-gradient-page">
    <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-5 md:px-6">
      <BrandMark size="sm" />
    </div>
    <main className="flex flex-1 items-center justify-center px-4 pb-8">
      <Card className="w-full max-w-[440px] shadow-elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[19px]">
            <ShieldAlert className="h-5 w-5 text-muted-foreground" />
            {title}
          </CardTitle>
          <CardDescription>{text}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" variant="outline" onClick={() => void onSignOut()}>
            Sair
          </Button>
        </CardContent>
      </Card>
    </main>
  </div>
);

export const AuthGate = ({ children }: { children: ReactNode }) => {
  const { session, profile, ready, signOut } = useAuth();
  const inviteToken = inviteTokenFromUrl();

  if (!ready) return <AuthSplash />;
  if (inviteToken && !session) return <InviteScreen token={inviteToken} />;
  if (!session) return <LoginScreen />;
  if (inviteToken) {
    return (
      <NoticeScreen
        title="Convite de motorista"
        text={`Você está conectado como ${profile?.login ?? "outra conta"}. Saia desta conta e abra o link de novo para criar o acesso do motorista.`}
        onSignOut={signOut}
      />
    );
  }
  if (!profile) return <ProfileMissingScreen onSignOut={signOut} />;
  if (profile.masterId && profile.permissions.ativo === false) {
    return (
      <NoticeScreen
        title="Acesso bloqueado"
        text="O responsável pela sua frota bloqueou o seu acesso. Fale com ele para liberar."
        onSignOut={signOut}
      />
    );
  }
  if (profile.mustChangePassword) return <OnboardingScreen />;

  return <>{children}</>;
};
