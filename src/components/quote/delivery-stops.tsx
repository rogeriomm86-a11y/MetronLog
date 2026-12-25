import { Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CityCombobox } from "@/components/shared/city-combobox";
import type { Place } from "@/lib/freight/geo";

type DeliveryStopsProps = {
  deliveries: (Place | null)[];
  onChange: (index: number, place: Place | null) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
};

export const DeliveryStops = ({ deliveries, onChange, onAdd, onRemove }: DeliveryStopsProps) => {
  const filled = deliveries.filter((place) => place !== null).length;

  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3.5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="label-caps">Entregas no caminho</p>
        <Badge variant={filled > 0 ? "money" : "secondary"}>
          {filled} entrega{filled === 1 ? "" : "s"}
        </Badge>
      </div>

      {deliveries.length === 0 ? (
        <p className="mb-3 text-[12px] leading-snug text-muted-foreground">
          Nenhuma entrega intermediária ainda. O trajeto vai direto da origem ao destino final.
        </p>
      ) : (
        <div className="mb-3 space-y-3">
          {deliveries.map((delivery, index) => (
            <div key={index} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <CityCombobox
                  label={`Entrega ${index + 1}`}
                  placeholder="Ex.: Rondonópolis MT"
                  value={delivery}
                  onChange={(place) => onChange(index, place)}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover entrega ${index + 1}`}
                className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                onClick={() => onRemove(index)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus />
        Adicionar entrega
      </Button>
    </div>
  );
};
