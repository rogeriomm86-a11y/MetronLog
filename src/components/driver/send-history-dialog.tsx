import { useEffect, useState } from "react";
import { CheckCheck, Copy, FileText, ListTree, Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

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
import { useAuth } from "@/components/auth/auth-provider";
import { useWhatsappConnected } from "@/hooks/use-whatsapp-connected";
import { buildWhatsAppLink } from "@/lib/freight/client-message";
import { summarizePeriod } from "@/lib/history/periods";
import { buildHistoryMessage, type SummaryMessageMode } from "@/lib/history/whatsapp-summary";
import { formatPhoneInput, isValidPhone, toInternational } from "@/lib/whatsapp/phone";
import { sendText } from "@/lib/whatsapp/waha-api";
import { cn } from "@/lib/utils";
import type { TripHistory } from "@/hooks/use-trip-history";

type SendHistoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  history: TripHistory;
};

const LAST_PHONE_KEY = "metronlog-history-whatsapp";

const readLastPhone = (): string => {
  try {
    return localStorage.getItem(LAST_PHONE_KEY) ?? "";
  } catch {
    return "";
  }
};

const rememberPhone = (phone: string) => {
  try {
    localStorage.setItem(LAST_PHONE_KEY, phone);
  } catch {
    // Sem localStorage (modo privado): só não lembra o número.
  }
};

const FORMATS: { mode: SummaryMessageMode; title: string; icon: typeof FileText }[] = [
  { mode: "resumo", title: "Resumo", icon: FileText },
  { mode: "detalhado", title: "Com as viagens", icon: ListTree },
];

const ALL_DRIVERS = "todos";
/** O Select não aceita valor vazio: "Sem motorista" (id "") usa esta chave. */
const NO_DRIVER = "sem-motorista";

const timeLabel = (date: Date) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(date);

export const SendHistoryDialog = ({ open, onOpenChange, history }: SendHistoryDialogProps) => {
  const { isAdmin } = useAuth();
  // Envio automático usa o número da empresa (WAHA): só para administradores.
  const connected = useWhatsappConnected(open && isAdmin);
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<SummaryMessageMode>("resumo");
  const [sending, setSending] = useState(false);
  const [lastSent, setLastSent] = useState<{ key: string; at: Date } | null>(null);

  // "" = viagens sem motorista; ALL_DRIVERS = todos. Abre com o filtro da tela.
  const [driverId, setDriverId] = useState<string>(ALL_DRIVERS);

  useEffect(() => {
    if (!open) return;
    setPhone(formatPhoneInput(readLastPhone()));
    setLastSent(null);
    setDriverId(history.selectedDriver ?? ALL_DRIVERS);
  }, [open, history.selectedDriver]);

  const driverName =
    driverId === ALL_DRIVERS ? null : (history.driverOptions.find((option) => option.id === driverId)?.name ?? null);
  const trips = history.allPeriodTrips.filter(
    (trip) =>
      (history.selectedPlate === null || (trip.vehiclePlate ?? "").toUpperCase() === history.selectedPlate) &&
      (driverId === ALL_DRIVERS || (trip.driverId ?? "") === driverId),
  );
  const summary = history.selectedPeriod ? summarizePeriod(history.selectedPeriod.period, trips) : null;
  const message = summary
    ? buildHistoryMessage({
        mode,
        summary,
        trips,
        plate: history.selectedPlate,
        driver: driverName,
      })
    : "";

  const phoneOk = isValidPhone(phone);
  const canAutoSend = isAdmin && connected === true && phoneOk;
  const sendKey = `${toInternational(phone)}|${message}`;
  const alreadySent = lastSent?.key === sendKey;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Resumo copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const handleSend = async () => {
    setSending(true);
    try {
      await sendText(phone, message);
      rememberPhone(phone);
      setLastSent({ key: sendKey, at: new Date() });
      toast.success(`Resumo enviado para ${phone}`);
    } catch (sendError) {
      toast.error(sendError instanceof Error ? sendError.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  };

  const hint = !phoneOk
    ? "Informe o WhatsApp de quem vai receber o resumo."
    : isAdmin && connected === false
      ? "Envio automático desligado: conecte o número da empresa na aba Config. O botão abre o WhatsApp com a mensagem pronta."
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enviar resumo no WhatsApp</DialogTitle>
          <DialogDescription>{summary?.period.label}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="history-phone" className="mb-1.5">
              WhatsApp
            </Label>
            <Input
              id="history-phone"
              value={phone}
              inputMode="tel"
              placeholder="(19) 99999-0000"
              onChange={(event) => setPhone(formatPhoneInput(event.target.value))}
            />
          </div>

          {history.driverOptions.length > 0 ? (
            <div>
              <Label htmlFor="history-driver" className="mb-1.5">
                Motorista
              </Label>
              <Select
                value={driverId === "" ? NO_DRIVER : driverId}
                onValueChange={(value) => setDriverId(value === NO_DRIVER ? "" : value)}
              >
                <SelectTrigger id="history-driver">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[260px]">
                  <SelectItem value={ALL_DRIVERS}>Todos os motoristas</SelectItem>
                  {history.driverOptions.map((option) => (
                    <SelectItem key={option.id || NO_DRIVER} value={option.id || NO_DRIVER}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div>
            <p className="label-caps mb-2">Formato</p>
            <div className="flex gap-1.5">
              {FORMATS.map((format) => {
                const active = format.mode === mode;
                const Icon = format.icon;
                return (
                  <button
                    key={format.mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMode(format.mode)}
                    className={cn(
                      "chip gap-1 transition-colors duration-150 ease-out",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-primary-soft hover:text-primary-soft-foreground",
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {format.title}
                  </button>
                );
              })}
            </div>
          </div>

          <pre className="max-h-[260px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/50 p-3 font-sans text-[12px] leading-relaxed text-foreground">
            {message}
          </pre>

          {alreadySent && lastSent ? (
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-success">
              <CheckCheck className="h-3.5 w-3.5" />
              Enviado para {phone} às {timeLabel(lastSent.at)}
            </p>
          ) : hint ? (
            <p className="text-[11.5px] leading-snug text-muted-foreground">{hint}</p>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={handleCopy} disabled={!message}>
            <Copy />
            Copiar
          </Button>
          {canAutoSend ? (
            <Button type="button" onClick={handleSend} disabled={sending || !message}>
              {sending ? <Loader2 className="animate-spin" /> : <Send />}
              {alreadySent ? "Reenviar" : "Enviar"}
            </Button>
          ) : (
            <Button asChild>
              <a
                href={buildWhatsAppLink(message, phoneOk ? toInternational(phone) : undefined)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (phoneOk) rememberPhone(phone);
                }}
              >
                <MessageCircle />
                Abrir no WhatsApp
              </a>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
