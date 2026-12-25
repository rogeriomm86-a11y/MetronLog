import { WhatsappConnectionCard } from "@/components/settings/whatsapp-connection-card";
import { WhatsappTestMessageCard } from "@/components/settings/whatsapp-test-message-card";
import { useWhatsappSession } from "@/hooks/use-whatsapp-session";

/** Aba "Config" (somente administradores). */
export const SettingsPanel = () => {
  const session = useWhatsappSession();

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <WhatsappConnectionCard session={session} />
      </div>
      <div className="lg:col-span-5">
        <WhatsappTestMessageCard connected={session.state?.status === "WORKING"} />
      </div>
    </div>
  );
};
