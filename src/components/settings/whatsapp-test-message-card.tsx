import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendText } from "@/lib/whatsapp/waha-api";

const DEFAULT_MESSAGE = "Olá! Esta é uma mensagem de teste do MetronLog. ✅";

/** Envia uma mensagem de teste para conferir que o número conectado está funcionando. */
export const WhatsappTestMessageCard = ({ connected }: { connected: boolean }) => {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [sending, setSending] = useState(false);

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    try {
      await sendText(phone, message);
      toast.success("Mensagem enviada");
    } catch (sendError) {
      toast.error(sendError instanceof Error ? sendError.message : "Não foi possível enviar.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mensagem de teste</CardTitle>
        <CardDescription>
          {connected
            ? "Envie uma mensagem para conferir se o número conectado está funcionando."
            : "Conecte um número acima para enviar mensagens."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={handleSend}>
          <div>
            <Label htmlFor="test-phone" className="mb-1.5">
              Enviar para (DDD + número)
            </Label>
            <Input
              id="test-phone"
              inputMode="tel"
              placeholder="(19) 99999-9999"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={!connected}
            />
          </div>
          <div>
            <Label htmlFor="test-message" className="mb-1.5">
              Mensagem
            </Label>
            <Textarea
              id="test-message"
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              disabled={!connected}
            />
          </div>
          <Button
            type="submit"
            disabled={!connected || sending || phone.replace(/\D/g, "").length < 10 || !message.trim()}
          >
            {sending ? <Loader2 className="animate-spin" /> : <Send />}
            Enviar teste
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
