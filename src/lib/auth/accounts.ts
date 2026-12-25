import { supabase } from "@/integrations/supabase/client";

/** Um dispositivo é considerado online se enviou sinal nos últimos 3 minutos. */
const ONLINE_WINDOW_MS = 3 * 60 * 1000;

export type AccountPresence = {
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  isOnline: boolean;
  activeDevices: number;
};

export type AccountRow = {
  userId: string;
  login: string;
  fullName: string;
  role: "admin" | "user";
  mustChangePassword: boolean;
  maxDevices: number;
  createdAt: string;
  phone: string | null;
  email: string | null;
  presence: AccountPresence;
};

type SessionEntry = { lastSeenAt: string; isActive: boolean };

export const listAccounts = async (): Promise<AccountRow[]> => {
  const [profilesResult, devicesResult] = await Promise.all([
    supabase
      .from("metronlog_profiles")
      .select(
        "user_id, login, full_name, role, must_change_password, max_devices, created_at, phone, email, last_login_at",
      )
      .order("created_at", { ascending: true }),
    supabase.from("metronlog_devices").select("user_id, last_seen_at"),
  ]);

  if (profilesResult.error) throw profilesResult.error;
  if (devicesResult.error) throw devicesResult.error;

  const now = Date.now();
  const sessionsByUser = new Map<string, SessionEntry[]>();

  for (const device of devicesResult.data ?? []) {
    const lastSeen = new Date(device.last_seen_at).getTime();
    const entry: SessionEntry = {
      lastSeenAt: device.last_seen_at,
      isActive: Number.isFinite(lastSeen) && now - lastSeen <= ONLINE_WINDOW_MS,
    };
    sessionsByUser.set(device.user_id, [...(sessionsByUser.get(device.user_id) ?? []), entry]);
  }

  return (profilesResult.data ?? []).map((row) => {
    const sessions = sessionsByUser.get(row.user_id) ?? [];
    const activeDevices = sessions.filter((session) => session.isActive).length;
    const lastSeenAt = sessions.reduce<string | null>(
      (latest, session) => (!latest || session.lastSeenAt > latest ? session.lastSeenAt : latest),
      null,
    );

    return {
      userId: row.user_id,
      login: row.login,
      fullName: row.full_name,
      role: row.role === "admin" ? "admin" : "user",
      mustChangePassword: row.must_change_password,
      maxDevices: row.max_devices,
      createdAt: row.created_at,
      phone: row.phone,
      email: row.email,
      presence: {
        lastLoginAt: row.last_login_at,
        lastSeenAt,
        isOnline: activeDevices > 0,
        activeDevices,
      },
    };
  });
};
