import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, MonitorSmartphone, RefreshCw, RotateCcw, Trash2, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminCreateAccountDialog } from "@/components/admin/create-account-dialog";
import { DeleteAccountDialog } from "@/components/admin/delete-account-dialog";
import { DeviceLimitDialog } from "@/components/admin/device-limit-dialog";
import { ResetPasswordDialog } from "@/components/admin/reset-password-dialog";
import { useAuth } from "@/components/auth/auth-provider";
import { listAccounts, type AccountRow } from "@/lib/auth/accounts";
import { formatDateLabel, formatDateTimeLabel } from "@/lib/auth/format";

export const AdminPanel = () => {
  const { profile } = useAuth();
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<AccountRow | null>(null);
  const [limitTarget, setLimitTarget] = useState<AccountRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AccountRow | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const rows = await listAccounts();
      setAccounts(rows);
      setError(null);
    } catch (loadError) {
      console.error(loadError);
      if (!silent) setError("Não foi possível carregar as contas.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      void load(true);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <CardTitle>Contas cadastradas</CardTitle>
              <CardDescription>
                Cada conta recebe um login de 5 a 9 caracteres e uma senha provisória. Aqui você
                define quantos dispositivos podem ficar conectados ao mesmo tempo.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void load()}
                disabled={loading}
              >
                <RefreshCw className={loading ? "animate-spin" : undefined} />
                Atualizar
              </Button>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <UserPlus />
                Nova conta
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((row) => (
                <div key={row} className="skeleton-bar h-16 animate-shimmer" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/30 bg-destructive-soft p-4">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {error}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
                Tentar novamente
              </Button>
            </div>
          ) : accounts.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border-strong px-4 py-6 text-center text-[13px] text-muted-foreground">
              Nenhuma conta cadastrada ainda. Crie a primeira em “Nova conta”.
            </p>
          ) : (
            <ul className="space-y-2">
              {accounts.map((account) => (
                <li
                  key={account.userId}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-[13px] font-semibold text-foreground">
                        {account.login}
                      </span>
                      <Badge variant={account.role === "admin" ? "solid" : "secondary"}>
                        {account.role === "admin" ? "Administrador" : "Cliente"}
                      </Badge>
                      <Badge variant={account.mustChangePassword ? "warning" : "success"}>
                        {account.mustChangePassword ? "Senha provisória" : "Senha definida"}
                      </Badge>
                      <Badge variant="outline">
                        {account.maxDevices === 1
                          ? "1 dispositivo"
                          : `${account.maxDevices} dispositivos`}
                      </Badge>
                      <Badge variant={account.presence.isOnline ? "success" : "secondary"}>
                        {account.presence.isOnline ? "Online agora" : "Offline"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] leading-snug text-muted-foreground">
                      {account.fullName}
                      {account.phone ? ` · ${account.phone}` : ""}
                    </p>
                    <p className="truncate text-[11px] leading-snug text-muted-foreground">
                      Último acesso:{" "}
                      {account.presence.lastLoginAt
                        ? formatDateTimeLabel(account.presence.lastLoginAt)
                        : "nunca acessou"}
                      {account.presence.isOnline
                        ? ` · ${account.presence.activeDevices} dispositivo(s) ativo(s)`
                        : account.presence.lastSeenAt
                          ? ` · visto ${formatDateTimeLabel(account.presence.lastSeenAt)}`
                          : ""}
                    </p>
                    <p className="truncate text-[11px] leading-snug text-muted-foreground">
                      Criada em {formatDateLabel(account.createdAt)}
                      {account.email ? ` · ${account.email}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLimitTarget(account)}
                    >
                      <MonitorSmartphone />
                      Dispositivos
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setResetTarget(account)}
                    >
                      <RotateCcw />
                      Redefinir
                    </Button>
                    {account.userId !== profile?.userId ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => setDeleteTarget(account)}
                      >
                        <Trash2 />
                        Excluir
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AdminCreateAccountDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={load} />
      <ResetPasswordDialog
        account={resetTarget}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
        onDone={load}
      />
      <DeviceLimitDialog
        account={limitTarget}
        onOpenChange={(open) => {
          if (!open) setLimitTarget(null);
        }}
        onSaved={load}
      />
      <DeleteAccountDialog
        account={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onDeleted={load}
      />
    </div>
  );
};
