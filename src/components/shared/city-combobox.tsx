import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Loader2, MapPin, SearchX } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { searchCities, type Place } from "@/lib/freight/geo";

type CityComboboxProps = {
  label: string;
  placeholder: string;
  value: Place | null;
  onChange: (place: Place | null) => void;
};

export const CityCombobox = ({ label, placeholder, value, onChange }: CityComboboxProps) => {
  const [query, setQuery] = useState(value?.label ?? "");
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setQuery(value?.label ?? "");
  }, [value]);

  useEffect(() => {
    const term = query.trim();
    if (value && term === value.label) {
      setResults([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    if (term.length < 3) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      searchCities(term, controller.signal)
        .then((places) => {
          setResults(places);
          setHighlight(0);
          setOpen(true);
        })
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, value]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, []);

  const select = (place: Place) => {
    onChange(place);
    setQuery(place.label);
    setOpen(false);
    setResults([]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!results.length) return;
      setOpen(true);
      setHighlight((current) => (current + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!results.length) return;
      setHighlight((current) => (current - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      if (open && results[highlight]) {
        event.preventDefault();
        select(results[highlight]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  const showPanel = open && query.trim().length >= 3;
  const showEmpty = showPanel && !loading && results.length === 0;

  return (
    <div className="relative" ref={containerRef}>
      <Label htmlFor={listId} className="mb-1.5">
        {label}
      </Label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={listId}
          role="combobox"
          aria-expanded={showPanel}
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          className="pl-9 pr-9"
          onChange={(event) => {
            setQuery(event.target.value);
            if (value) onChange(null);
          }}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
        />
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
        ) : null}
      </div>

      {showPanel ? (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[290px] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-elevated animate-fade-in"
        >
          {loading && results.length === 0 ? (
            <div className="space-y-1.5 p-1">
              {[0, 1, 2].map((row) => (
                <div key={row} className="skeleton-bar h-11 animate-shimmer" />
              ))}
            </div>
          ) : null}

          {showEmpty && !loading ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong px-4 py-6 text-center">
              <SearchX className="h-4 w-4 text-muted-foreground" />
              <p className="text-[12.5px] leading-snug text-muted-foreground">
                Nenhuma cidade encontrada. Tente incluir a sigla do estado, ex.: Sorriso MT.
              </p>
            </div>
          ) : null}

          {results.map((place, index) => (
            <button
              key={place.id}
              type="button"
              role="option"
              aria-selected={index === highlight}
              onMouseEnter={() => setHighlight(index)}
              onClick={() => select(place)}
              className={cn(
                "flex h-11 w-full items-center justify-between gap-3 rounded-sm px-3 text-left text-sm transition-colors duration-150 ease-out",
                index === highlight
                  ? "bg-primary-soft text-primary-soft-foreground"
                  : "text-foreground",
              )}
            >
              <span className="truncate font-medium">{place.name}</span>
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                {place.uf || place.state}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};
