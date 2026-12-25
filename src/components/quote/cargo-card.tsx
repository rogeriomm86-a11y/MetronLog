import { Package, Weight } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AxleSelector } from "@/components/shared/axle-selector";
import { LOAD_TYPES, type LoadTypeKey } from "@/lib/freight/antt-tables";
import { IMPLEMENTS, PACKAGINGS } from "@/lib/freight/options";
import type { FreightQuote } from "@/hooks/use-freight-quote";

const CONVENTIONAL = LOAD_TYPES.filter((item) => item.group === "Convencional");
const HAZARDOUS = LOAD_TYPES.filter((item) => item.group === "Carga perigosa");

export const CargoCard = ({ quote }: { quote: FreightQuote }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Carga e veículo</CardTitle>
        <CardDescription>
          O tipo de carga e o número de eixos definem o coeficiente aplicado pela tabela ANTT.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5">Tipo de carga</Label>
            <Select
              value={quote.loadType}
              onValueChange={(value) => quote.setLoadType(value as LoadTypeKey)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo de carga" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Carga convencional</SelectLabel>
                  {CONVENTIONAL.map((item) => (
                    <SelectItem key={item.key} value={item.key}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>Carga perigosa</SelectLabel>
                  {HAZARDOUS.map((item) => (
                    <SelectItem key={item.key} value={item.key}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="mb-1.5">Tipo de implemento</Label>
            <Select value={quote.implement} onValueChange={quote.setImplement}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o implemento" />
              </SelectTrigger>
              <SelectContent>
                {IMPLEMENTS.map((implement) => (
                  <SelectItem key={implement} value={implement}>
                    <span className="flex items-center gap-2">
                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                      {implement}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label className="mb-1.5">Tipo de embalagem</Label>
          <Select value={quote.packaging} onValueChange={quote.setPackaging}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione a embalagem" />
            </SelectTrigger>
            <SelectContent>
              {PACKAGINGS.map((packaging) => (
                <SelectItem key={packaging} value={packaging}>
                  <span className="flex items-center gap-2">
                    <Weight className="h-3.5 w-3.5 text-muted-foreground" />
                    {packaging}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <AxleSelector value={quote.axles} onChange={quote.setAxles} />
      </CardContent>
    </Card>
  );
};
