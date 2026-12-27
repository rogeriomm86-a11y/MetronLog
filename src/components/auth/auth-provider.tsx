import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { toAuthEmail } from "@/lib/auth/credentials";
import { getDeviceId } from "@/lib/auth/device";
import { heartbeatDevice, registerDevice, unregisterDevice } from "@/lib/auth/devices-api";
import { isActive, toPermissions, type PermissionKey, type SubuserPermissions } from "@/lib/auth/permissions";

const DEVICE_CHECK_INTERVAL = 60_000;

export type AuthProfile = {
  userId: string;
  login: string;
  fullName: string;
  role: "admin" | "user";
  mustChangePassword: boolean;
  /** Conta master; preenchido só para subusuários (motoristas convidados). */
  masterId: string | null;
  /** Motorista do cadastro do master que este subusuário é. */
  fleetDriverId: string | null;
  permissions: SubuserPermissions;
};

type AuthContextValue = {
  session: Session | null;
  profile: AuthProfile | null;
  ready: boolean;
  isAdmin: boolean;
  /** Subusuário de uma conta master. */
  isSubuser: boolean;
  /** Pode usar a função? Contas normais podem tudo; subusuários, o que o master liberou. */
  can: (permission: PermissionKey) => boolean;
  deviceNotice: string | null;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<void>;
  finishOnboarding: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const authErrorMessage = (message: string): string => {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login")) return "Login ou senha inválidos.";
  if (normalized.includes("email not confirmed")) return "Conta pendente de confirmação.";
  if (normalized.includes("rate limit")) return "Muitas tentativas. Aguarde um instante.";
  if (normalized.includes("password should be")) return "Senha fora do padrão permitido.";
  return "Não foi possível concluir. Tente novamente.";
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [ready, setReady] = useState(false);
  const [deviceNotice, setDeviceNotice] = useState<string | null>(null);

  const deviceIdRef = useRef<string | null>(null);
  const registeredRef = useRef<string | null>(null);
  const userId = session?.user?.id ?? null;

  const ensureDeviceId = useCallback((): string => {
    if (!deviceIdRef.current) deviceIdRef.current = getDeviceId();
    return deviceIdRef.current;
  }, []);

  const loadProfile = useCallback(async (targetUserId: string) => {
    const { data, error } = await supabase
      .from("metronlog_profiles")
      .select("user_id, login, full_name, role, must_change_password, master_id, fleet_driver_id, permissions")
      .eq("user_id", targetUserId)
      .maybeSingle();

    if (error) {
      console.error("profile load failed", error);
      setProfile(null);
      return;
    }

    setProfile(
      data
        ? {
            userId: data.user_id,
            login: data.login,
            fullName: data.full_name,
            role: data.role === "admin" ? "admin" : "user",
            mustChangePassword: data.must_change_password,
            masterId: data.master_id ?? null,
            fleetDriverId: data.fleet_driver_id ?? null,
            permissions: toPermissions(data.permissions),
          }
        : null,
    );
  }, []);

  const resolveSession = useCallback(
    async (nextSession: Session | null) => {
      if (nextSession?.user?.is_anonymous) {
        await supabase.auth.signOut();
        setSession(null);
        setProfile(null);
        setReady(true);
        return;
      }

      // Carrega o perfil antes de guardar a sessão: com a sessão sem perfil, o AuthGate
      // mostraria "Acesso sem perfil" por um instante a cada login.
      if (nextSession?.user) await loadProfile(nextSession.user.id);
      setSession(nextSession);

      if (!nextSession?.user) {
        setProfile(null);
        registeredRef.current = null;
      }

      setReady(true);
    },
    [loadProfile],
  );

  useEffect(() => {
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setTimeout(() => {
        void resolveSession(nextSession);
      }, 0);
    });

    void supabase.auth.getSession().then(({ data }) => resolveSession(data.session));

    return () => subscription.subscription.unsubscribe();
  }, [resolveSession]);

  /* Registra o dispositivo no login e monitora se esta sessão continua ativa. */
  useEffect(() => {
    if (!userId || !profile) return;

    const deviceId = ensureDeviceId();
    const registrationKey = `${userId}:${deviceId}`;
    let stopped = false;

    const sync = async () => {
      if (stopped) return;

      try {
        if (registeredRef.current !== registrationKey) {
          const registration = await registerDevice(deviceId);
          if (stopped) return;
          if (registration.ok === false) {
            console.error("device registration rejected", registration.error);
            return;
          }
          registeredRef.current = registrationKey;
          return;
        }

        const heartbeat = await heartbeatDevice(deviceId);
        if (stopped) return;

        if (heartbeat.active === false) {
          registeredRef.current = null;
          setDeviceNotice(
            "Esta conta atingiu o limite de dispositivos simultâneos. Entre novamente para liberar este aparelho.",
          );
          await supabase.auth.signOut();
        }
      } catch (error) {
        console.error("device sync failed", error);
      }
    };

    void sync();

    const interval = window.setInterval(() => {
      void sync();
    }, DEVICE_CHECK_INTERVAL);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopped = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [userId, profile, ensureDeviceId]);

  const signIn = useCallback(async (login: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: toAuthEmail(login),
      password,
    });
    if (error) throw new Error(authErrorMessage(error.message));
    setDeviceNotice(null);
  }, []);

  const signOut = useCallback(async () => {
    const deviceId = deviceIdRef.current;
    if (deviceId) {
      try {
        await unregisterDevice(deviceId);
      } catch (error) {
        console.error("device unregister failed", error);
      }
    }
    registeredRef.current = null;
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }, []);

  const changePassword = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(authErrorMessage(error.message));
  }, []);

  const finishOnboarding = useCallback(async () => {
    if (!session?.user) return;
    const { error } = await supabase
      .from("metronlog_profiles")
      .update({ must_change_password: false })
      .eq("user_id", session.user.id);

    if (error) {
      console.error("finish onboarding failed", error);
      throw new Error("Não foi possível concluir a troca de senha.");
    }

    await loadProfile(session.user.id);
  }, [session, loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (session?.user) await loadProfile(session.user.id);
  }, [session, loadProfile]);

  const can = useCallback(
    (permission: PermissionKey) =>
      !profile?.masterId || (isActive(profile.permissions) && profile.permissions[permission] === true),
    [profile],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      ready,
      isAdmin: profile?.role === "admin" && !profile.masterId,
      isSubuser: Boolean(profile?.masterId),
      can,
      deviceNotice,
      signIn,
      signOut,
      changePassword,
      finishOnboarding,
      refreshProfile,
    }),
    [session, profile, ready, can, deviceNotice, signIn, signOut, changePassword, finishOnboarding, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth precisa estar dentro de AuthProvider");
  return context;
};
