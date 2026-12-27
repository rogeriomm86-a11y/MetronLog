import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  IdCard,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Trash2,
  UserPlus,
  UserRound,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth/auth-provider";
import { DriverAccessDialog } from "@/components/fleet/driver-access-dialog";
import { DriverFormDialog } from "@/components/fleet/driver-form-dialog";
import { isActive } from "@/lib/auth/permissions";
import { deleteSubuser, listSubusers, type Subuser } from "@/lib/auth/subusers";
import type { FleetDrivers } from "@/hooks/use-fleet-drivers";
import { cnhDaysLeft, formatPhone, maskCpf, type FleetDriver } from "@/lib/fleet/drivers";
import { formatTripDate } from "@/lib/history/periods";

const CnhBadge = ({ driver }: { driver: FleetDriver }) => {
  const days = cnhDaysLeft(driver.cnhExpiresAt);
  if (days === null) return null;
  if (days < 0) return <Badge variant="destructive">CNH vencida</Badge>;
  if (days <= 30)
    return (
      <Badge variant="secondary">
        CNH vence em {days} dia{days === 1 ? "" : "s"}
      </Badge>
    );
  return null;
};

export const DriversView = ({ fleet }: { fleet: FleetDrivers }) => {
  const [editing, setEditing] = useState<FleetDriver | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [accessFor, setAccessFor] = useState<FleetDriver | null>(null);
  const [subusers, setSubusers] = useState<Subuser[]>([]);
  const { profile } = useAuth();
  const masterId = profile?.userId ?? null;

  const loadSubusers = useCallback(() => {
    if (!masterId) return;
    listSubusers(masterId)
      .then(setSubusers)
      .catch((error: unknown) => console.error(error));
  }, [masterId]);

  useEffect(loadSubusers, [loadSubusers]);

  const subuserOf = (driverId: string) => subusers.find((item) => item.fleetDriverId === driverId) ?? null;

  const openForm = (driver: FleetDriver | null) => {
    setEditing(driver);
    setFormOpen(true);
  };

  const handleSave = async (...args: Parameters<FleetDrivers["save"]>) => {
    const saved = await fleet.save(...args);
    toast.success(args[1] ? "Motorista atualizado" : "Motorista cadastrado");
    return saved;
  };

  const handleDelete = (driver: FleetDriver) => {
    // Sem o motorista, o acesso dele ficaria sem viagens e sem como ser gerenciado: exclui junto.
    const access = subuserOf(driver.id);
    (access ? deleteSubuser(access.userId) : Promise.resolve())
      .then(() => fleet.remove(driver))
      .then(() => {
        if (access) loadSubusers();
        toast.success(access ? "Motorista e acesso removidos" : "Motorista removido");
      })
      .catch((error: unknown) => {
        console.error(error);
        toast.error("Não foi possível remover o motorista");
      });
  };

  return (
    <Card className="animate-fade-up">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>Motoristas</CardTitle>
            <CardDescription>Cadastro dos motoristas da sua frota, para escolher em cada viagem.</CardDescription>
          </div>
          <Button type="button" size="sm" onClick={() => openForm(null)}>
            <UserPlus />
            Cadastrar motorista
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {fleet.error ? (
          <div className="mb-3 flex flex-col items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2.5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {fleet.error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void fleet.refresh()}>
              <RefreshCw />
              Tentar novamente
            </Button>
          </div>
        ) : null}

        {fleet.loading ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {[0, 1].map((item) => (
              <div key={item} className="skeleton-bar h-24 animate-shimmer" />
            ))}
          </div>
        ) : fleet.drivers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border-strong px-4 py-8 text-center">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Nenhum motorista cadastrado. Use{" "}
              <span className="font-semibold text-foreground">Cadastrar motorista</span> para começar.
            </p>
          </div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {fleet.drivers.map((driver) => {
              const photo = fleet.photoUrls[driver.id];
              const access = subuserOf(driver.id);
              return (
                <li key={driver.id} className="flex gap-3 rounded-lg border border-border bg-card p-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
                    {photo ? (
                      <img src={photo} alt={`Foto de ${driver.fullName}`} className="h-full w-full object-cover" />
                    ) : (
                      <UserRound className="h-6 w-6 text-muted-foreground" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13.5px] font-semibold text-foreground">{driver.fullName}</p>
                      {!driver.active ? <Badge variant="secondary">Inativo</Badge> : null}
                      <CnhBadge driver={driver} />
                      {access ? (
                        <Badge variant={isActive(access.permissions) ? "money" : "secondary"}>
                          {isActive(access.permissions) ? `Acesso: ${access.login}` : "Acesso bloqueado"}
                        </Badge>
                      ) : null}
                    </div>
                    {driver.cpf || driver.cnhNumber ? (
                      <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <IdCard className="h-3.5 w-3.5" />
                        {driver.cpf ? `CPF ${maskCpf(driver.cpf)}` : ""}
                        {driver.cpf && driver.cnhCategory ? " · " : ""}
                        {driver.cnhCategory ? `CNH ${driver.cnhCategory}` : ""}
                        {driver.cnhExpiresAt ? ` até ${formatTripDate(driver.cnhExpiresAt)}` : ""}
                      </p>
                    ) : null}
                    {driver.phone ? (
                      <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <Phone className="h-3.5 w-3.5" />
                        {formatPhone(driver.phone)}
                      </p>
                    ) : null}
                    {driver.email ? (
                      <p className="flex items-center gap-1.5 truncate text-[11.5px] text-muted-foreground">
                        <Mail className="h-3.5 w-3.5" />
                        {driver.email}
                      </p>
                    ) : null}
                    {driver.city ? (
                      <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        {driver.city}
                        {driver.state ? ` - ${driver.state}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Acesso de ${driver.fullName}`}
                      title={access ? "Permissões do acesso" : "Convidar para acessar"}
                      className="h-8 w-8 text-muted-foreground"
                      onClick={() => {
                        loadSubusers();
                        setAccessFor(driver);
                      }}
                    >
                      <KeyRound />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${driver.fullName}`}
                      className="h-8 w-8 text-muted-foreground"
                      onClick={() => openForm(driver)}
                    >
                      <Pencil />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remover ${driver.fullName}`}
                          className="h-8 w-8 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover {driver.fullName}?</AlertDialogTitle>
                          <AlertDialogDescription>
                            O cadastro e a foto serão apagados{access ? `, e o acesso ${access.login} também` : ""}. As
                            viagens dele continuam no controle, sem motorista.
                            Para só tirar da lista de escolha, edite e desmarque "Motorista ativo".
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => handleDelete(driver)}
                          >
                            Remover
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>

      <DriverAccessDialog
        driver={accessFor}
        subuser={accessFor ? subuserOf(accessFor.id) : null}
        onOpenChange={(open) => {
          if (!open) setAccessFor(null);
        }}
        onChanged={loadSubusers}
      />

      <DriverFormDialog
        open={formOpen}
        driver={editing}
        photoUrl={editing ? (fleet.photoUrls[editing.id] ?? null) : null}
        onOpenChange={setFormOpen}
        onSave={handleSave}
      />
    </Card>
  );
};
