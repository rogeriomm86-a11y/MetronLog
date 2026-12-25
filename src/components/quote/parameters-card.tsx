import { AlertTriangle, BookOpen, Coins, Percent, Route, Sparkles, Truck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NumberField } from "@/components/shared/number-field";
import { PresetChips } from "@/components/shared/preset-chips";
import { ToggleRow } from "@/components/shared/toggle-row";
import {
  ANTT_OPERATIONS,
  ANTT_SOURCE,
  getLoadTypeLabel,
  getOperationShort,
  type AnttOperation,
} from "@/lib/freight/antt-tables";
import { DEFAULT_MARGIN_PCT, DEFAULT_TAX_PCT, TOLL_DEFAULTS } from "@/lib/freight/options";
import { formatBRL, formatDecimal } from "@/lib/freight/format";
import type { FreightQuote } from "@/hooks/use-freight-quote";

const MARGIN_PRESETS = [8, 10, 12, 15, 20, 25] as const;
const TAX_PRESETS = [4, 6, 7, 12, 17] as const;

export const ParametersCard = ({ quote }: { quote: FreightQuote }) => {
  const { result } = quote;
  const tollIsAuto = quote.tollMode === "auto";
  const ruleText = [
    `ANTT ${formatBRL(result.anttBase)}`,
    `pedágio ${formatBRL(result.toll.value)}`,
    `margem ${formatBRL(result.marginValue)}`,
    `imposto ${formatBRL(result.taxValue)}`,
    ...(result.deliverySurcharge > 0 ? [`entregas ${formatBRL(result.deliverySurcharge)}`] : []),
  ].join(" + ");

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle>Parâmetros da cotação</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="comercial">
          <TabsList>
            <TabsTrigger value="comercial">
              <Percent className="hidden h-3.5 w-3.5 sm:block" />
              <span className="sm:hidden">Margem</span>
              <span className="hidden sm:inline">Margem e imposto</span>
            </TabsTrigger>
            <TabsTrigger value="pedagio">
              <Route className="hidden h-3.5 w-3.5 sm:block" />
              Pedágio
            </TabsTrigger>
            <TabsTrigger value="antt">
              <BookOpen className="hidden h-3.5 w-3.5 sm:block" />
              <span className="sm:hidden">ANTT</span>
              <span className="hidden sm:inline">Tabela ANTT</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="comercial" className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2.5">
                <NumberField
                  label="Margem de lucro"
                  value={quote.marginPct}
                  fractionDigits={2}
                  suffix="%"
                  onChange={(value) => quote.setMarginPct(value ?? 0)}
                  hint="Aplicada sobre o subtotal (ANTT + pedágio)."
                />
                <PresetChips
                  options={MARGIN_PRESETS}
                  value={quote.marginPct}
                  onSelect={quote.setMarginPct}
                />
              </div>

              <div className="space-y-2.5">
                <NumberField
                  label="Impostos"
                  value={quote.taxPct}
                  fractionDigits={2}
                  suffix="%"
                  onChange={(value) => quote.setTaxPct(value ?? 0)}
                  hint="ICMS, Simples ou carga tributária total somada."
                />
                <PresetChips
                  options={TAX_PRESETS}
                  value={quote.taxPct}
                  onSelect={quote.setTaxPct}
                />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-4">
              <p className="label-caps mb-2">Regra aplicada</p>
              <p className="num text-[13px] leading-relaxed text-muted-foreground">
                Frete = {ruleText}
              </p>
              <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">
                O motorista recebe apenas ANTT + pedágio, sem margem e sem impostos.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="pedagio" className="space-y-4">
            <ToggleRow
              title="Calcular pedágio automaticamente"
              description="Estima as praças pela distância e multiplica pela tarifa por eixo."
              checked={tollIsAuto}
              onCheckedChange={(checked) => quote.setTollMode(checked ? "auto" : "manual")}
            />

            {tollIsAuto ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Tarifa média por eixo"
                  value={quote.tollRate}
                  prefix="R$"
                  onChange={(value) => quote.setTollRate(value ?? 0)}
                  hint="Valor médio cobrado por eixo em cada praça."
                />
                <NumberField
                  label="Uma praça a cada"
                  value={quote.tollSpacing}
                  suffix="km"
                  fractionDigits={0}
                  onChange={(value) => quote.setTollSpacing(value ?? 0)}
                  hint="Distância média entre praças na rota."
                />
              </div>
            ) : (
              <NumberField
                label="Valor do pedágio"
                value={quote.tollManual}
                prefix="R$"
                onChange={quote.setTollManual}
                placeholder={formatDecimal(result.toll.auto, 2)}
                hint="Informe o valor real da rota. Ele substitui a estimativa."
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
              <div>
                <p className="label-caps">Estimativa automática</p>
                <p className="num mt-1 text-[15px] font-semibold text-foreground">
                  {formatBRL(result.toll.auto)}
                </p>
                <p className="text-[12px] leading-snug text-muted-foreground">
                  {result.toll.plazas} praça(s) estimada(s) x {quote.axles} eixos x{" "}
                  {formatBRL(quote.tollRate)}
                </p>
              </div>
              <Badge variant={tollIsAuto ? "warning" : "secondary"}>
                {tollIsAuto ? "Pedágio automático" : "Pedágio manual"}
              </Badge>
            </div>
          </TabsContent>

          <TabsContent value="antt" className="space-y-4">
            <div>
              <Label className="mb-1.5">Tabela e tipo de operação</Label>
              <Select
                value={quote.operation}
                onValueChange={(value) => quote.setOperation(value as AnttOperation)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ANTT_OPERATIONS.map((operation) => (
                    <SelectItem key={operation.key} value={operation.key}>
                      {operation.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1.5 text-[12px] leading-snug text-muted-foreground">
                {ANTT_OPERATIONS.find((operation) => operation.key === quote.operation)?.description}
              </p>
            </div>

            <ToggleRow
              title="Incluir retorno vazio"
              description="Cobra o trecho de volta sem carga: o coeficiente por km incide sobre a distância dobrada."
              checked={quote.returnEmpty}
              onCheckedChange={quote.setReturnEmpty}
            />

            <div className="rounded-lg border border-border bg-muted/40 p-4">
              <p className="label-caps mb-2">Coeficientes aplicados</p>
              {result.unavailable || !result.coefficient ? (
                <div className="flex items-start gap-2 text-warning-soft-foreground">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="text-[12.5px] leading-snug">
                    A combinação de {getLoadTypeLabel(quote.loadType)} com {quote.axles} eixos não
                    consta na {getOperationShort(quote.operation)}. Escolha outra quantidade de
                    eixos ou outra tabela.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border border-border bg-card px-3 py-2.5">
                    <p className="label-caps">CCD - deslocamento</p>
                    <p className="num mt-1 text-[17px] font-semibold text-foreground">
                      {formatBRL(result.coefficient.ccd)}
                      <span className="text-[12px] font-medium text-muted-foreground">/km</span>
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-card px-3 py-2.5">
                    <p className="label-caps">CC - carga e descarga</p>
                    <p className="num mt-1 text-[17px] font-semibold text-foreground">
                      {formatBRL(result.coefficient.cc)}
                    </p>
                  </div>
                </div>
              )}
              <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-snug text-muted-foreground">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {ANTT_SOURCE.resolution} - {ANTT_SOURCE.update}, vigente desde{" "}
                {ANTT_SOURCE.validFrom}.
              </p>
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="chip chip-muted">
              <Percent className="h-3 w-3" />
              Margem {formatDecimal(quote.marginPct, 2)}%
            </span>
            <span className="chip chip-muted">
              <Percent className="h-3 w-3" />
              Imposto {formatDecimal(quote.taxPct, 2)}%
            </span>
            <span className="chip chip-money">
              <Coins className="h-3 w-3" />
              Pedágio {formatBRL(result.toll.value)}
            </span>
            {result.deliverySurcharge > 0 ? (
              <span className="chip chip-money">
                <Truck className="h-3 w-3" />
                {result.deliveryCount} entrega(s) {formatBRL(result.deliverySurcharge)}
              </span>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              quote.setMarginPct(DEFAULT_MARGIN_PCT);
              quote.setTaxPct(DEFAULT_TAX_PCT);
              quote.setTollMode("auto");
              quote.setTollManual(null);
              quote.setTollRate(TOLL_DEFAULTS.ratePerAxle);
              quote.setTollSpacing(TOLL_DEFAULTS.spacingKm);
            }}
          >
            Restaurar padrões
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
