import { Loader2, RefreshCw, Wand2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AxleSelector } from "@/components/shared/axle-selector";
import { CityCombobox } from "@/components/shared/city-combobox";
import { DistanceOptions } from "@/components/shared/distance-options";
import { NumberField } from "@/components/shared/number-field";
import { formatBRL } from "@/lib/freight/format";
import type { DriverCheck } from "@/hooks/use-driver-check";

export const DriverRouteCard = ({ check }: { check: DriverCheck }) => {
  const hasRoute = Boolean(check.origin && check.destination);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rota e pedágio</CardTitle>
        <CardDescription>
          Mesmo cálculo da cotação: KM pela malha rodoviária e pedágio estimado por praça e eixo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <CityCombobox
            label="Cidade de origem"
            placeholder="Ex.: Sorriso MT"
            value={check.origin}
            onChange={check.setOrigin}
          />
          <CityCombobox
            label="Cidade de destino"
            placeholder="Ex.: Santos SP"
            value={check.destination}
            onChange={check.setDestination}
          />
        </div>

        <AxleSelector
          label="Eixos do veículo"
          hint="Usado para calcular quantas tarifas de pedágio o caminhão paga por praça."
          value={check.axles}
          onChange={check.setAxles}
        />

        <DistanceOptions
          options={check.routeOptions}
          value={check.distanceOption}
          auto={check.distanceMode === "auto"}
          onSelect={check.setDistanceOption}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            label="Distância rodoviária"
            value={check.distanceKm}
            fractionDigits={0}
            onChange={check.setDistanceKm}
            variant={
              check.distanceMode === "manual" ? "default" : hasRoute ? "computed" : "readonly"
            }
            disabled={!hasRoute && check.distanceMode !== "manual"}
            placeholder="—"
            badge={
              check.distanceMode === "manual" ? (
                <Badge variant="secondary">Manual</Badge>
              ) : hasRoute ? (
                <Badge variant="warning">
                  {check.distanceSource === "estimado" ? "Estimada" : "Automática"}
                </Badge>
              ) : (
                <Badge variant="outline">Aguardando rota</Badge>
              )
            }
            trailing={check.distanceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "km"}
            hint={
              check.distanceLoading
                ? "Calculando a rota rodoviária..."
                : check.distanceError ??
                  (hasRoute
                    ? "Distância calculada automaticamente pela malha rodoviária."
                    : "Selecione origem e destino para calcular automaticamente.")
            }
          />

          <NumberField
            label="Pedágio da viagem"
            value={check.tollValue}
            prefix="R$"
            onChange={check.setTollManual}
            variant={check.tollMode === "manual" ? "default" : "computed"}
            badge={
              check.tollMode === "manual" ? (
                <Badge variant="secondary">Manual</Badge>
              ) : (
                <Badge variant="warning">Automático</Badge>
              )
            }
            hint={`${check.result.tollPlazas} praça(s) × ${check.axles} eixos × ${formatBRL(check.tollRate)} · estimativa`}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={check.recalculateRoute}
            disabled={!hasRoute || check.distanceLoading}
          >
            <RefreshCw className={check.distanceLoading ? "animate-spin" : undefined} />
            Recalcular rota
          </Button>
          {check.tollMode === "manual" ? (
            <Button type="button" variant="ghost" size="sm" onClick={check.useAutoToll}>
              <Wand2 />
              Pedágio automático
            </Button>
          ) : null}
          {check.distanceMode === "manual" && hasRoute ? (
            <Button type="button" variant="ghost" size="sm" onClick={check.useAutoDistance}>
              <Wand2 />
              KM automático
            </Button>
          ) : null}
        </div>

        <div className="rounded-lg border border-dashed border-border bg-muted/40 p-4">
          <p className="label-caps mb-1">Trechos sem carga</p>
          <p className="mb-3 text-[12px] leading-snug text-muted-foreground">
            O deslocamento vazio até o carregamento e a volta sem carga entram no diesel, na
            depreciação e no pedágio.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              label="KM vazio (ida)"
              value={check.emptyKm}
              fractionDigits={0}
              suffix="km"
              onChange={(value) => check.setEmptyKm(value ?? 0)}
              hint="Quantos km o caminhão rodou vazio para buscar a carga."
            />
            <NumberField
              label="Pedágio da ida vazia"
              value={check.emptyToll}
              prefix="R$"
              onChange={(value) => check.setEmptyToll(value ?? 0)}
              hint="Pedágio pago no percurso vazio (deixe 0 se não houve)."
            />
            <NumberField
              label="KM de volta vazia"
              value={check.returnKm}
              fractionDigits={0}
              suffix="km"
              onChange={(value) => check.setReturnKm(value ?? 0)}
              hint="Distância da volta sem carga, quando o caminhão retorna vazio."
            />
            <NumberField
              label="Pedágio da volta"
              value={check.returnToll}
              prefix="R$"
              onChange={(value) => check.setReturnToll(value ?? 0)}
              hint="Pedágio pago no retorno vazio (deixe 0 se não houve)."
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
