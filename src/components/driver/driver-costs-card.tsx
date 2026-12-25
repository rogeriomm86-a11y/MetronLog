import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NumberField } from "@/components/shared/number-field";
import { formatBRL, formatDecimal } from "@/lib/freight/format";
import type { DriverCheck } from "@/hooks/use-driver-check";

export const DriverCostsCard = ({ check }: { check: DriverCheck }) => {
  const { result } = check;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Frete e custos</CardTitle>
        <CardDescription>
          Informe o valor que você recebe e o que o caminhão gasta em cada km rodado.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <NumberField
          label="Valor do frete que está recebendo"
          prefix="R$"
          value={check.freightValue}
          onChange={check.setFreightValue}
          badge={<Badge variant="money">Receita</Badge>}
          hint={
            result.ready
              ? `${formatBRL(result.revenuePerKm)} por km rodado`
              : "Valor bruto combinado com o contratante."
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Preço do diesel"
            prefix="R$"
            suffix="/L"
            value={check.dieselPrice}
            onChange={check.setDieselPrice}
            hint={
              result.km > 0
                ? `${formatDecimal(result.liters, 1)} L na viagem · ${formatBRL(result.dieselCost)}`
                : "Preço do litro na bomba."
            }
          />
          <NumberField
            label="Consumo do caminhão"
            suffix="km/L"
            value={check.kmPerLiter}
            onChange={check.setKmPerLiter}
            hint="Quantos km o caminhão faz com 1 litro."
          />
          <NumberField
            label="Comissão do motorista"
            suffix="%"
            value={check.commissionPct}
            onChange={check.setCommissionPct}
            hint={
              result.freight > 0
                ? `${formatBRL(result.commissionCost)} sobre o frete`
                : "Percentual sobre o valor do frete."
            }
          />
          <NumberField
            label="Depreciação"
            prefix="R$"
            suffix="/km"
            value={check.depreciationPerKm}
            onChange={check.setDepreciationPerKm}
            hint={
              result.km > 0
                ? `${formatBRL(result.depreciationCost)} na rota`
                : "Desgaste do caminhão por km."
            }
          />
        </div>
      </CardContent>
    </Card>
  );
};
