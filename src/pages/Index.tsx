import { useState } from "react";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import { AppHeader } from "@/components/quote/app-header";
import { RouteCard } from "@/components/quote/route-card";
import { CargoCard } from "@/components/quote/cargo-card";
import { ParametersCard } from "@/components/quote/parameters-card";
import { ResultsPanel } from "@/components/quote/results-panel";
import { MobileSummaryBar } from "@/components/quote/mobile-summary-bar";
import { DriverPanel } from "@/components/driver/driver-panel";
import { FleetPanel } from "@/components/fleet/fleet-panel";
import { AdminPanel } from "@/components/admin/admin-panel";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { AssistantWidget } from "@/components/assistant/assistant-widget";
import { useAuth } from "@/components/auth/auth-provider";
import { PageModeTabs, type PageMode } from "@/components/shared/page-mode-tabs";
import { useFreightQuote } from "@/hooks/use-freight-quote";
import { ANTT_SOURCE } from "@/lib/freight/antt-tables";
import { BRAND } from "@/lib/brand";

const PAGE_COPY: Record<PageMode, { title: string; description: string }> = {
  cotacao: {
    title: "Calculadora de frete rodoviário",
    description:
      "Calcule o KM pela rota, o pedágio automático (editável quando precisar) e o piso mínimo ANTT. No fim, veja o frete final ao cliente e o valor do motorista lado a lado.",
  },
  motorista: {
    title: "O frete vale a pena?",
    description:
      "Painel do motorista: coloque a rota, o frete que está recebendo e os custos da viagem para ver quanto sobra de verdade.",
  },
  frota: {
    title: "Controle de frota",
    description:
      "Viagens realizadas com receitas e gastos, comprovantes, PDF por período, filtros por veículo e motorista, e o cadastro dos motoristas.",
  },
  contas: {
    title: "Contas de acesso",
    description:
      "Crie e gerencie os acessos da sua equipe e dos clientes. Cada conta recebe um login e uma senha provisória.",
  },
  config: {
    title: "Configurações",
    description:
      "Conecte o número de WhatsApp que envia as mensagens automáticas e acompanhe o status da conexão.",
  },
};

const Index = () => {
  const [mode, setMode] = useState<PageMode>("cotacao");
  const quote = useFreightQuote();
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-full bg-gradient-page">
      <AppHeader />

      <main className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-6 md:px-6 md:pt-8 lg:pb-16 xl:px-8">
        <Tabs value={mode} onValueChange={(value) => setMode(value as PageMode)}>
          <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1.5">
              <h1 className="font-display text-[25px] font-semibold tracking-[-0.02em] text-foreground md:text-[30px]">
                {PAGE_COPY[mode].title}
              </h1>
              <p className="max-w-3xl text-[13.5px] leading-relaxed text-muted-foreground">
                {PAGE_COPY[mode].description}
              </p>
            </div>
            <PageModeTabs className="w-full shrink-0 md:w-auto" showAdmin={isAdmin} />
          </div>

          <TabsContent value="cotacao" className="mt-0">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <RouteCard quote={quote} />
                <CargoCard quote={quote} />
                <ParametersCard quote={quote} />
              </div>

              <div className="lg:col-span-5" id="resultado">
                <div className="lg:sticky lg:top-6">
                  <ResultsPanel quote={quote} />
                </div>
              </div>
            </div>
            <MobileSummaryBar quote={quote} />
          </TabsContent>

          <TabsContent value="motorista" className="mt-0">
            <DriverPanel />
          </TabsContent>

          <TabsContent value="frota" className="mt-0">
            <FleetPanel />
          </TabsContent>

          {isAdmin ? (
            <TabsContent value="contas" className="mt-0">
              <AdminPanel />
            </TabsContent>
          ) : null}

          {isAdmin ? (
            <TabsContent value="config" className="mt-0">
              <SettingsPanel />
            </TabsContent>
          ) : null}
        </Tabs>

        <p className="mt-10 text-center text-[11.5px] leading-relaxed text-muted-foreground">
          {BRAND.name} · {BRAND.tagline} · coeficientes {ANTT_SOURCE.update}
        </p>
      </main>

      <AssistantWidget />
    </div>
  );
};

export default Index;
