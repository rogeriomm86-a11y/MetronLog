import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FleetDriver } from "@/lib/fleet/drivers";

const NONE = "sem-motorista";

type DriverSelectProps = {
  id: string;
  drivers: FleetDriver[];
  value: string | null;
  onChange: (driverId: string | null) => void;
  label?: string;
};

/** Motoristas ativos, mais o já escolhido (mesmo inativo), e a opção "Sem motorista". */
export const DriverSelect = ({ id, drivers, value, onChange, label = "Motorista" }: DriverSelectProps) => {
  const options = drivers.filter((driver) => driver.active || driver.id === value);
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5">
        {label}
      </Label>
      <Select value={value ?? NONE} onValueChange={(next) => onChange(next === NONE ? null : next)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-[260px]">
          <SelectItem value={NONE}>Sem motorista</SelectItem>
          {options.map((driver) => (
            <SelectItem key={driver.id} value={driver.id}>
              {driver.fullName}
              {driver.active ? "" : " (inativo)"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {drivers.length === 0 ? (
        <p className="mt-1 text-[11.5px] text-muted-foreground">
          Cadastre motoristas em Controle de frota → Motoristas.
        </p>
      ) : null}
    </div>
  );
};
