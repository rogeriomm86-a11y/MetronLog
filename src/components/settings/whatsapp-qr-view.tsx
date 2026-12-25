import { useState } from "react";
import { KeyRound, Loader2, QrCode } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPairingCode } from "@/lib/whatsapp/waha-api";

/** QR code para escanear no celular, com a alternativa de código de pareamento. */
export const WhatsappQrView = ({ qrCode }: { qrCode: string | null }) => {
  const [usePhone, setUsePhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestCode = async () => {
    setLoading(true);
    setError(null);
    try {
      setCode(await requestPairingCode(phone));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível gerar o código.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-5 rounded-lg border border-border bg-card p-4 sm:grid-cols-[auto,1fr]">
      <div className="flex h-[232px] w-[232px] items-center justify-center self-center rounded-lg border border-border bg-white p-2 justify-self-center">
        {qrCode ? (
          <img src={qrCode} alt="QR code para conectar o WhatsApp" className="h-full w-full" />
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        )}
      </div>

      <div className="space-y-3 text-[13px] leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">Conecte o número que vai enviar as mensagens</p>
        <ol className="list-decimal space-y-1 pl-4">
          <li>Abra o WhatsApp no celular.</li>
          <li>
            Toque em <span className="font-medium text-foreground">Mais opções ⋮</span> ou{" "}
            <span className="font-medium text-foreground">Configurações</span>.
          </li>
          <li>
            Toque em <span className="font-medium text-foreground">Dispositivos conectados</span> →{" "}
            <span className="font-medium text-foreground">Conectar dispositivo</span>.
          </li>
          <li>Aponte a câmera para este QR code. Ele se renova sozinho a cada ~20 segundos.</li>
        </ol>

        {usePhone ? (
          <div className="space-y-2 border-t border-border pt-3">
            <Label htmlFor="pairing-phone">Número com DDD (com o 55 na frente)</Label>
            <div className="flex gap-2">
              <Input
                id="pairing-phone"
                inputMode="tel"
                placeholder="5519999999999"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
              <Button type="button" onClick={handleRequestCode} disabled={loading || phone.length < 12}>
                {loading ? <Loader2 className="animate-spin" /> : <KeyRound />}
                Gerar código
              </Button>
            </div>
            {code ? (
              <p className="text-foreground">
                No celular, toque em <span className="font-medium">Conectar com número de telefone</span>{" "}
                e digite: <span className="font-display text-[18px] font-semibold tracking-[0.2em]">{code}</span>
              </p>
            ) : null}
            {error ? <p className="text-[12px] font-medium text-destructive">{error}</p> : null}
          </div>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setUsePhone(true)}>
            <QrCode />
            Não consegue escanear? Conectar com código
          </Button>
        )}
      </div>
    </div>
  );
};
