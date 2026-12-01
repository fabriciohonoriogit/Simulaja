import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import { VitrineOfertasMagalu } from "@/components/VitrineOfertasMagalu";
import HowItWorks from "@/components/HowItWorks";
import Testimonials from "@/components/Testimonials";
import Footer from "@/components/Footer";
import { StickySimulatorCTA } from "@/components/StickySimulatorCTA";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { BlackFridayBanner } from "@/components/BlackFridayBanner";
import { NatalCampaignBanner } from "@/components/NatalCampaignBanner";
import { isBlackFridayActive } from "@/utils/blackFridayTheme";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";
import { initAdTracking, trackSimulationLead } from "@/utils/adTracking";
import { getEvolutionConfig, sendWhatsAppMessage } from "@/services/evolutionApiService";

const Index = () => {
  const { toast } = useToast();
  const [utmParams, setUtmParams] = useState({ origem: "", meio: "", campanha: "" });

  useEffect(() => {
    initAdTracking();
    const params = new URLSearchParams(window.location.search);
    setUtmParams({
      origem: params.get("utm_source") || "",
      meio: params.get("utm_medium") || "",
      campanha: params.get("utm_campaign") || "",
    });

    const segParam = (params.get("segmento") || params.get("categoria") || "").toLowerCase();
    const creditoParam = Number(params.get("credito") || 0);
    const validCategories = ["imovel", "veiculo", "pesados", "servicos"];
    if (validCategories.includes(segParam) || creditoParam > 0) {
      const cat = validCategories.includes(segParam) ? segParam : "imovel";
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("select-simulator-category", {
            detail: {
              categoryId: cat,
              targetCredit: creditoParam > 0 ? creditoParam : undefined,
            },
          })
        );
      }, 250);
    }
  }, []);

  const handleSimulateSubmit = async (leadData: any) => {
    const { nome, celular, categoriaLabel, credito, prazo, leadScoreValor, parcela } = leadData;

    const fmt = (v: number) =>
      v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 });

    const origemLabel = utmParams.campanha
      ? `${utmParams.origem || "Anúncio"}: ${utmParams.campanha}`
      : utmParams.origem || "Simulador Web";

    trackSimulationLead({
      value: Number(credito) || 0,
      category: categoriaLabel || "consorcio",
      campaign: utmParams.campanha,
      source: utmParams.origem,
    });

    try {
      console.log("Sincronizando lead com o CRM...", { nome, celular });
      const { error: dbError } = await supabase.from("leads").insert({
        nome: nome,
        celular: celular.replace(/\D/g, ""),
        tipo_consorcio: categoriaLabel,
        valor_credito: credito,
        prazo_meses: prazo,
        status: "novo_lead",
        lead_score_valor: leadScoreValor,
        lead_temperatura: "quente",
        origem: origemLabel,
      });

      if (dbError) {
        console.error("❌ ERRO CRM:", dbError);
        toast({
          title: "Erro ao sincronizar CRM",
          description: dbError.message || "Ocorreu um erro ao salvar o lead no banco de dados.",
          variant: "destructive"
        });
      } else {
        console.log("✅ Lead salvo no CRM!");
        toast({ title: "✅ Sua simulação foi registrada com sucesso!" });
      }
    } catch (e: any) {
      console.error("🚨 EXCEÇÃO CRM:", e);
      toast({ title: "Erro Crítico", description: e.message, variant: "destructive" });
    }

    // Boas-vindas automáticas no WhatsApp (não-bloqueante quando Evolution API estiver configurada)
    try {
      const evoCfg = getEvolutionConfig();
      const digits = String(celular || "").replace(/\D/g, "");
      if (evoCfg.apiUrl && evoCfg.apiKey && digits.length >= 10) {
        const primeiroNome = String(nome || "").trim().split(" ")[0] || "Olá";
        const parcelaTxt = parcela ? ` com meia parcela (50/50) de *${fmt(parcela)}/mês*` : "";
        const msg =
          `Olá, *${primeiroNome}*! Tudo bem? 😊\n\n` +
          `Recebemos sua simulação no *Consórcio Magalu* para *${categoriaLabel}* no valor de *${fmt(credito)}*${parcelaTxt} (${prazo} meses).\n\n` +
          `Para eu montar a estratégia mais rápida para você: você pretende usar *FGTS/lance* ou prefere focar na *menor parcela* até a contemplação?`;
        sendWhatsAppMessage({ number: digits, text: msg }).catch(() => { });
      }
    } catch {
      // ignora silenciosamente se não configurado
    }

    try {
      const response = await fetch("https://hook.us2.make.com/t71aks5bg9zhk7briz86yxfeq98n65a1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          celular,
          valor_credito: fmt(credito),
          tipo_consorcio: categoriaLabel,
          pagina: window.location.href,
          origem: utmParams.origem || "Simulador Web",
          score: leadScoreValor,
        }),
      });

      if (response.ok) {
        console.log("✅ Webhook capturado!");
      }
    } catch (e) {
      console.error("Webhook Error:", e);
    }
  };

  const campaignTheme = getActiveCampaignTheme();
  const isFestiveCampaign = campaignTheme.id === "natal" || campaignTheme.id === "virada";

  return (
    <main
      className={`min-h-screen relative selection:bg-amber-400/30 ${isFestiveCampaign
        ? "bg-[#0B2E26] text-white selection:text-amber-100"
        : "bg-[#FAF9F5] text-slate-800 selection:text-blue-900"
        }`}
    >
      {isFestiveCampaign && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-15"
          style={{ backgroundImage: "url('/images/natal-bg-luxury.webp')" }}
        />
      )}
      {isBlackFridayActive() && <BlackFridayBanner compact={true} className="sticky top-0 z-50" />}
      {!isBlackFridayActive() && isFestiveCampaign && (
        <NatalCampaignBanner compact={true} className="sticky top-0 z-50" />
      )}
      <StickySimulatorCTA />
      <Header />

      {/* 1ª DOBRA - Hero Futurista Magalu com Planeta Holográfico e Simulador à Direita */}
      <div id="simulator" className="scroll-mt-20">
        <Hero onSimulateSubmit={handleSimulateSubmit} />
      </div>

      {/* 2ª SEÇÃO - Vitrine de Conquistas Magalu (Cardápio das Maiores Ofertas) */}
      <VitrineOfertasMagalu />

      {/* 3ª SEÇÃO - Como Funciona em 4 Etapas Simples */}
      <HowItWorks />

      {/* 4ª SEÇÃO - Depoimentos de Clientes Contemplados */}
      <Testimonials />

      {/* Footer */}
      <Footer />
    </main>
  );
};

export default Index;
