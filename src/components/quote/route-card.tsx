import { Loader2, MapPin, Package, RefreshCw, Truck, Wand2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CityCombobox } from "@/components/shared/city-combobox";
import { DeliveryStops } from "@/components/quote/delivery-stops";
import { DistanceOptions } from "@/components/shared/distance-options";
import { NumberField } from "@/components/shared/number-field";
import { formatBRL } from "@/lib/freight/format";
import { formatPhoneInput } from "@/lib/whatsapp/phone";
import type { FreightQuote } from "@/hooks/use-freight-quote";

export const RouteCard = ({ quote }: { quote: FreightQuote }) => {
  const hasRoute = Boolean(quote.origin && quote.destination);
  const stops = quote.routeLabels.length;
  const isMulti = quote.fractional;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rota e entregas</CardTitle>
        <CardDescription>
          Entrega única ou fracionada: o KM considera todo o trajeto, da origem até a última
          entrega.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[1fr,220px]">
          <div>
            <Label htmlFor="cliente" className="mb-1.5">
              Nome do cliente
            </Label>
            <Input
              id="cliente"
              value={quote.client}
              placeholder="Ex.: Cooperativa Agro Vale Verde"
              onChange={(event) => quote.setClient(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="cliente-whatsapp" className="mb-1.5">
              WhatsApp do cliente
            </Label>
            <Input
              id="cliente-whatsapp"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={quote.clientPhone}
              placeholder="(19) 99999-9999"
              onChange={(event) => quote.setClientPhone(formatPhoneInput(event.target.value))}
            />
          </div>
        </div>

        <Tabs
          value={isMulti ? "fracionado" : "unico"}
          onValueChange={(value) => quote.setFractional(value === "fracionado")}
        >
          <TabsList>
            <TabsTrigger value="unico">
              <MapPin className="h-3.5 w-3.5" />
              Entrega única
            </TabsTrigger>
            <TabsTrigger value="fracionado">
              <Truck className="h-3.5 w-3.5" />
              Múltiplas entregas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="unico" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <CityCombobox
                label="Cidade de origem"
                placeholder="Ex.: Sorriso MT"
                value={quote.origin}
                onChange={quote.setOrigin}
              />
              <CityCombobox
                label="Cidade de destino"
                placeholder="Ex.: Santos SP"
                value={quote.destination}
                onChange={quote.setDestination}
              />
            </div>
          </TabsContent>

          <TabsContent value="fracionado" className="space-y-4">
            <CityCombobox
              label="Cidade de origem"
              placeholder="Ex.: Sorriso MT"
              value={quote.origin}
              onChange={quote.setOrigin}
            />

            <DeliveryStops
              deliveries={quote.deliveries}
              onChange={quote.setDelivery}
              onAdd={quote.addDelivery}
              onRemove={quote.removeDelivery}
            />

            <CityCombobox
              label="Destino final"
              placeholder="Ex.: Santos SP"
              value={quote.destination}
              onChange={quote.setDestination}
            />

            <div className="rounded-lg border border-money/25 bg-money-soft/40 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Acréscimo por entrega"
                  value={quote.surchargePerDelivery}
                  prefix="R$"
                  onChange={(value) => quote.setSurchargePerDelivery(value ?? 0)}
                  hint="Somado ao frete final por cada entrega intermediária."
                />
                <div className="flex flex-col justify-center gap-1">
                  <p className="label-caps">Total de acréscimos</p>
                  <p className="num text-[20px] font-bold leading-tight text-money-strong">
                    {formatBRL(quote.result.deliverySurcharge)}
                  </p>
                  <p className="text-[12px] leading-snug text-muted-foreground">
                    {quote.deliveryCount} entrega(s) × {formatBRL(quote.surchargePerDelivery)}
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div className="rounded-lg border border-dashed border-border bg-muted/40 p-4">
          {quote.routeOptions ? (
            <div className="mb-3">
              <DistanceOptions
                options={quote.routeOptions}
                value={quote.distanceOption}
                auto={quote.distanceMode === "auto"}
                onSelect={quote.setDistanceOption}
              />
            </div>
          ) : null}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <NumberField
              label={isMulti && stops > 2 ? "Distância total da rota" : "Distância rodoviária"}
              className="flex-1"
              value={quote.distanceKm}
              fractionDigits={0}
              onChange={quote.setDistanceKm}
              variant={
                quote.distanceMode === "manual"
                  ? "default"
                  : hasRoute
                    ? "computed"
                    : "readonly"
              }
              disabled={!hasRoute && quote.distanceMode !== "manual"}
              placeholder="—"
              badge={
                quote.distanceMode === "manual" ? (
                  <Badge variant="secondary">Manual</Badge>
                ) : hasRoute ? (
                  <Badge variant="warning">
                    {quote.distanceSource === "estimado" ? "Estimada" : "Automática"}
                  </Badge>
                ) : (
                  <Badge variant="outline">Aguardando rota</Badge>
                )
              }
              trailing={quote.distanceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "km"}
              hint={
                quote.distanceLoading
                  ? "Calculando a rota rodoviária..."
                  : quote.distanceError ??
                    (isMulti && stops > 1
                      ? `Trajeto com ${stops} paradas na ordem informada.`
                      : quote.distanceSource === "estimado"
                        ? "Rota estimada por linha reta com fator rodoviário. Confira o valor antes de fechar."
                        : quote.distanceMode === "manual"
                          ? "Valor informado manualmente pelo usuário."
                          : hasRoute
                            ? "Distância calculada automaticamente pela malha rodoviária."
                            : "Selecione origem e destino para calcular automaticamente.")
              }
            />

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11"
                onClick={quote.recalculateRoute}
                disabled={!hasRoute || quote.distanceLoading}
              >
                <RefreshCw className={quote.distanceLoading ? "animate-spin" : undefined} />
                Recalcular
              </Button>
              {quote.distanceMode === "manual" && hasRoute ? (
                <Button type="button" variant="ghost" size="sm" className="h-11" onClick={quote.useAutoDistance}>
                  <Wand2 />
                  Automático
                </Button>
              ) : null}
            </div>
          </div>

          {isMulti && stops > 1 ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-dashed border-border pt-3">
              <Package className="h-3.5 w-3.5 text-muted-foreground" />
              {quote.routeLabels.map((label, index) => (
                <span key={`${label}-${index}`} className="flex items-center gap-1.5">
                  {index > 0 ? <span className="text-muted-foreground">→</span> : null}
                  <span className="text-[11.5px] font-medium text-foreground">{label}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
};
