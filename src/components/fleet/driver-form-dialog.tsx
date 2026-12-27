import { useRef, useState } from "react";
import { Camera, Loader2, Save, UserRound } from "lucide-react";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  BR_STATES,
  CNH_CATEGORIES,
  emptyDriverInput,
  formatCpf,
  formatPhone,
  formatZip,
  onlyDigits,
  PHOTO_ACCEPT,
  validateDriver,
  validatePhoto,
  type DriverInput,
  type FleetDriver,
} from "@/lib/fleet/drivers";

type DriverFormDialogProps = {
  open: boolean;
  driver: FleetDriver | null;
  photoUrl: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: DriverInput, existing: FleetDriver | null, photo: File | null) => Promise<unknown>;
};

const toInput = (driver: FleetDriver | null): DriverInput => {
  if (!driver) return emptyDriverInput();
  const { id: _id, photoPath: _photo, createdAt: _created, ...input } = driver;
  return input;
};

const Field = ({ id, label, children, hint }: { id: string; label: string; children: React.ReactNode; hint?: string }) => (
  <div>
    <Label htmlFor={id} className="mb-1.5">
      {label}
    </Label>
    {children}
    {hint ? <p className="mt-1 text-[11.5px] text-muted-foreground">{hint}</p> : null}
  </div>
);

export const DriverFormDialog = ({ open, driver, photoUrl, onOpenChange, onSave }: DriverFormDialogProps) => {
  const [form, setForm] = useState<DriverInput>(() => toInput(driver));
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);

  // Reabre limpo a cada abertura, com os dados do motorista escolhido.
  const [openedFor, setOpenedFor] = useState<{ open: boolean; id: string | null }>({ open, id: driver?.id ?? null });
  if (open !== openedFor.open || (driver?.id ?? null) !== openedFor.id) {
    setOpenedFor({ open, id: driver?.id ?? null });
    if (open) {
      setForm(toInput(driver));
      setPhoto(null);
      setPreview(null);
      setError(null);
    }
  }

  const patch = (values: Partial<DriverInput>) => setForm((current) => ({ ...current, ...values }));

  const pickPhoto = (file: File | undefined) => {
    if (photoRef.current) photoRef.current.value = "";
    if (!file) return;
    const problem = validatePhoto(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    const problem = validateDriver(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(form, driver, photo);
      onOpenChange(false);
    } catch (saveError) {
      console.error(saveError);
      setError("Não foi possível salvar o motorista. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const shownPhoto = preview ?? photoUrl;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{driver ? "Editar motorista" : "Cadastrar motorista"}</DialogTitle>
          <DialogDescription>
            Só o nome é obrigatório. Os dados ficam na sua conta e ninguém de outra conta vê.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-muted">
              {shownPhoto ? (
                <img src={shownPhoto} alt="Foto do motorista" className="h-full w-full object-cover" />
              ) : (
                <UserRound className="h-9 w-9 text-muted-foreground" />
              )}
            </span>
            <div className="space-y-1">
              <input
                ref={photoRef}
                type="file"
                accept={PHOTO_ACCEPT}
                className="hidden"
                aria-label="Foto do motorista"
                onChange={(event) => pickPhoto(event.target.files?.[0])}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => photoRef.current?.click()}>
                <Camera />
                {shownPhoto ? "Trocar foto" : "Adicionar foto"}
              </Button>
              <p className="text-[11.5px] text-muted-foreground">PNG, JPG ou WEBP de até 5 MB.</p>
            </div>
          </div>

          <section className="space-y-3">
            <p className="label-caps">Identificação</p>
            <Field id="driver-name" label="Nome completo">
              <Input id="driver-name" value={form.fullName} maxLength={120} onChange={(e) => patch({ fullName: e.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="driver-cpf" label="CPF">
                <Input
                  id="driver-cpf"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  value={formatCpf(form.cpf)}
                  onChange={(e) => patch({ cpf: onlyDigits(e.target.value).slice(0, 11) || null })}
                />
              </Field>
              <Field id="driver-rg" label="RG">
                <Input id="driver-rg" maxLength={20} value={form.rg ?? ""} onChange={(e) => patch({ rg: e.target.value || null })} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <p className="label-caps">CNH</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field id="driver-cnh" label="Número da CNH">
                <Input
                  id="driver-cnh"
                  inputMode="numeric"
                  value={form.cnhNumber ?? ""}
                  onChange={(e) => patch({ cnhNumber: onlyDigits(e.target.value).slice(0, 11) || null })}
                />
              </Field>
              <Field id="driver-cnh-category" label="Categoria">
                <Select value={form.cnhCategory ?? ""} onValueChange={(value) => patch({ cnhCategory: value || null })}>
                  <SelectTrigger id="driver-cnh-category">
                    <SelectValue placeholder="Escolha" />
                  </SelectTrigger>
                  <SelectContent>
                    {CNH_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="driver-cnh-expires" label="Validade">
                <Input
                  id="driver-cnh-expires"
                  type="date"
                  value={form.cnhExpiresAt ?? ""}
                  onChange={(e) => patch({ cnhExpiresAt: e.target.value || null })}
                />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <p className="label-caps">Contato</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="driver-phone" label="Telefone / WhatsApp">
                <Input
                  id="driver-phone"
                  inputMode="tel"
                  placeholder="(19) 99999-9999"
                  value={formatPhone(form.phone)}
                  onChange={(e) => patch({ phone: onlyDigits(e.target.value).slice(0, 11) || null })}
                />
              </Field>
              <Field id="driver-email" label="E-mail">
                <Input
                  id="driver-email"
                  type="email"
                  maxLength={160}
                  value={form.email ?? ""}
                  onChange={(e) => patch({ email: e.target.value || null })}
                />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <p className="label-caps">Endereço</p>
            <Field id="driver-address" label="Rua, número e bairro">
              <Input id="driver-address" maxLength={240} value={form.address ?? ""} onChange={(e) => patch({ address: e.target.value || null })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_110px_140px]">
              <Field id="driver-city" label="Cidade">
                <Input id="driver-city" maxLength={120} value={form.city ?? ""} onChange={(e) => patch({ city: e.target.value || null })} />
              </Field>
              <Field id="driver-state" label="UF">
                <Select value={form.state ?? ""} onValueChange={(value) => patch({ state: value || null })}>
                  <SelectTrigger id="driver-state">
                    <SelectValue placeholder="UF" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[260px]">
                    {BR_STATES.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field id="driver-zip" label="CEP">
                <Input
                  id="driver-zip"
                  inputMode="numeric"
                  placeholder="00000-000"
                  value={formatZip(form.zipCode)}
                  onChange={(e) => patch({ zipCode: onlyDigits(e.target.value).slice(0, 8) || null })}
                />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <Field id="driver-notes" label="Observações">
              <Textarea id="driver-notes" maxLength={1000} rows={3} value={form.notes ?? ""} onChange={(e) => patch({ notes: e.target.value || null })} />
            </Field>
            <label className="flex items-center gap-2.5 text-[13px] text-foreground">
              <Switch checked={form.active} onCheckedChange={(checked) => patch({ active: checked })} aria-label="Motorista ativo" />
              Motorista ativo (aparece na hora de incluir viagens)
            </label>
          </section>

          {error ? <p className="text-[12.5px] font-medium text-destructive">{error}</p> : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            Salvar motorista
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
