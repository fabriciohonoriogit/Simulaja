import React from "react";
import { CheckCircle2, ShieldCheck, Sparkles, Gift } from "lucide-react";
import { OrbitalAssetShowcase } from "@/components/OrbitalAssetShowcase";
import ConsortiumSimulator from "@/components/ConsortiumSimulator";
import { NatalVideoSpotlight } from "@/components/NatalVideoSpotlight";
import { BlueParticlesBackground } from "@/components/BlueParticlesBackground";
import { SantaHatIcon, SantaSleighSilhouette } from "@/components/NatalDecorations";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";
import magaluLogo from "@/assets/logo-consorcio-magalu-transparent.png";

interface HeroProps {
  onSimulateSubmit?: (leadData: any) => Promise<void>;
}

export const Hero: React.FC<HeroProps> = ({ onSimulateSubmit }) => {
  const theme = getActiveCampaignTheme();
  const isNatal = theme.id === "natal";
  const isVirada = theme.id === "virada";
  const isFestive = isNatal || isVirada;

  return (
    <section
      className="relative w-full text-slate-900 pt-8 sm:pt-12 pb-8 overflow-hidden border-b border-amber-300/60"
      style={{
        background: isFestive
          ? "linear-gradient(135deg, #EFE5CE 0%, #FAF4E4 48%, #E4EEFB 100%)"
          : "#FAF9F5",
        backgroundImage: isFestive
          ? `linear-gradient(135deg, #EFE5CE 0%, #FAF4E4 48%, #E4EEFB 100%)`
          : `
            linear-gradient(to right, rgba(0, 80, 220, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 80, 220, 0.035) 1px, transparent 1px)
          `,
        backgroundSize: isFestive ? "100% 100%" : "36px 36px",
      }}
    >
      {/* Flocos de gelo sutis no Natal (sobre fundo champagne quente) */}
      {isFestive && <BlueParticlesBackground variant="light" />}

      {/* Silhueta sutil do Papai Noel no trenó no topo direito */}
      {isNatal && (
        <div className="hidden lg:block absolute top-14 right-8 pointer-events-none z-0 opacity-[0.12]">
          <SantaSleighSilhouette className="w-72 h-20 text-[#0B1E4D]" />
        </div>
      )}
      {/* Luzes decorativas ambientais sutis (sem comprometer o contraste do texto) */}
      <div className="absolute top-0 right-10 w-[550px] h-[450px] bg-gradient-to-bl from-blue-200/35 via-sky-100/20 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
      <div className="absolute bottom-0 left-10 w-[450px] h-[350px] bg-gradient-to-tr from-amber-100/35 via-orange-50/20 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
      <div
        className={`absolute inset-x-0 top-0 h-[3px] ${
          isFestive
            ? "bg-gradient-to-r from-[#0050DC] via-amber-500 to-[#0050DC]"
            : "bg-gradient-to-r from-transparent via-[#0086FF]/30 to-transparent"
        }`}
      />

      <div className="container max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* SELO DE AUTORIDADE INSTITUCIONAL NO TOPO */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200/80">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-900 text-xs font-black tracking-wider uppercase shadow-sm">
            <div className="bg-[#0050DC] px-2 py-0.5 rounded-md flex items-center shadow-xs">
              <img src={magaluLogo} alt="Consórcio Magalu" className="h-3.5 w-auto object-contain" />
            </div>
            <span className="text-[#0050DC] text-[11px]">Representante Autorizado</span>
            <span className="hidden sm:inline text-slate-400">•</span>
            <span className="hidden sm:inline text-slate-800 text-[11px]">O Especialista Consórcio</span>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-bold text-slate-700">
            <a
              href="https://www.bcb.gov.br/estabilidadefinanceira/consorcios"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-[#0050DC] transition-colors"
              title="Fiscalizado pelo Banco Central do Brasil"
            >
              <img src="/logo-bacen.svg" alt="Banco Central" className="h-4 w-auto object-contain" />
              <span>Fiscalizado Bacen</span>
            </a>
            <span className="text-slate-400">•</span>
            <a
              href="https://www.abac.org.br"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-[#0050DC] transition-colors"
              title="Filiado à ABAC"
            >
              <img src="/logo-abac.svg" alt="ABAC" className="h-4 w-auto object-contain" />
              <span>Filiado ABAC</span>
            </a>
          </div>
        </div>

        {/* HERO EM 2 COLUNAS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* COLUNA ESQUERDA */}
          <div className="lg:col-span-6 flex flex-col justify-start space-y-5 pt-1">
            <div>
              {/* Badge de Campanha com alto contraste (Azul Marinho + Texto Branco/Dourado) */}
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider mb-3 shadow-sm ${
                  isFestive
                    ? "bg-[#0B1E4D] text-amber-300 border border-amber-400"
                    : "bg-blue-50 border border-blue-300 text-[#0050DC]"
                }`}
              >
                {isFestive ? (
                  <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                )}
                <span>{theme.badgeText}</span>
              </div>

              {/* Headline com contraste máximo (Slate 900 + Azul Royal Magalu acessível para daltônicos) */}
              <h1 className="text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight text-slate-900 leading-tight">
                {isNatal ? (
                  <>
                    <span className="block text-slate-900">Transforme seu 13º</span>
                    <span className="text-[#0050DC] relative inline-block mt-1">
                      em Patrimônio Real
                      <span className="absolute bottom-0 left-0 w-full h-[4px] bg-gradient-to-r from-[#0050DC] via-amber-500 to-[#0050DC] rounded-full" />
                    </span>
                  </>
                ) : isVirada ? (
                  <>
                    <span className="block text-slate-900">Comece 2027 na Frente</span>
                    <span className="text-[#0050DC] relative inline-block mt-1">
                      com Zero Juros
                      <span className="absolute bottom-0 left-0 w-full h-[4px] bg-gradient-to-r from-[#0050DC] to-amber-500 rounded-full" />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block text-slate-900">O Futuro do seu Patrimônio</span>
                    <span className="text-[#0050DC] relative inline-block mt-1">
                      com Planejamento
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#0050DC] to-cyan-500 rounded-full" />
                    </span>
                  </>
                )}
              </h1>

              <p className="text-slate-700 text-sm sm:text-base font-medium leading-relaxed mt-3 max-w-xl">
                {isNatal ? (
                  <>
                    Neste Natal, dê o passo certo para conquistar sua casa, carro, moto ou caminhão{" "}
                    <strong className="text-slate-950 underline decoration-amber-500 decoration-2 underline-offset-2">
                      pagando meia parcela (50/50)
                    </strong>{" "}
                    até a contemplação.
                  </>
                ) : (
                  <>
                    Planeje seu carro, moto, casa ou caminhão com inteligência financeira e taxas reduzidas. Condição
                    exclusiva de <strong className="text-slate-950">meia parcela até a contemplação</strong>.
                  </>
                )}
              </p>
            </div>

            {/* DESTAQUE DE NATAL COM VÍDEO VERTICAL + CARDS DE ALTO CONTRASTE */}
            {isFestive ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                <div className="sm:col-span-5 flex justify-center sm:justify-start">
                  <NatalVideoSpotlight className="w-[190px] sm:w-full max-w-[220px]" />
                </div>

                <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-3 rounded-2xl bg-white border border-slate-300 shadow-xs hover:border-[#0050DC] transition-colors">
                      <div className="text-xs font-black text-[#0050DC]">Plano 50/50</div>
                      <div className="text-xs text-slate-700 font-medium mt-0.5">
                        Meia parcela até a contemplação
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-white border border-slate-300 shadow-xs hover:border-amber-600 transition-colors">
                      <div className="text-xs font-black text-amber-800">Use seu 13º Salário</div>
                      <div className="text-xs text-slate-700 font-medium mt-0.5">
                        Entrada planejada sem juros bancários
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#0B1E4D] border border-[#0B1E4D] shadow-xs text-white">
                      <div className="text-xs font-black text-amber-300">Assembleia 23/12</div>
                      <div className="text-xs text-slate-100 font-medium mt-0.5">
                        Última do ano • Vagas limitadas
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl p-3.5 bg-white border border-slate-300 space-y-2 shadow-xs">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0050DC] shrink-0" />
                      <span>Vantagens Exclusivas Magalu</span>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-800 font-medium">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Lance embutido de até 50%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Poder de compra à vista</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Assessoria completa em assembleias</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="relative">
                  <OrbitalAssetShowcase />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200/80 text-center">
                  <div className="p-2.5 rounded-2xl bg-white border border-slate-300 shadow-xs">
                    <div className="text-xs font-black text-[#0050DC]">Plano 50/50</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">Meia parcela até contemplar</div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white border border-slate-300 shadow-xs">
                    <div className="text-xs font-black text-slate-900">Poder de Compra</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">Desconto à vista no bem</div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white border border-slate-300 shadow-xs">
                    <div className="text-xs font-black text-amber-800">Sem Entrada</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">Planejamento 100% puro</div>
                  </div>
                </div>

                <div className="rounded-2xl p-4 bg-white border border-slate-300 space-y-2.5 shadow-sm">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0050DC]" />
                      <span>Diferenciais Estratégicos Magalu</span>
                    </div>
                    <span className="text-[10px] text-[#0050DC] font-mono font-bold">100% Regulamentado</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">Meia parcela até contemplar</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">Lance embutido de até 50%</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">Poder de compra à vista</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">Assessoria em assembleias</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {isFestive && (
              <div className="relative pt-1">
                <OrbitalAssetShowcase />
              </div>
            )}
          </div>

          {/* COLUNA DIREITA: O SIMULADOR NO TOPO */}
          <div className="lg:col-span-6 flex flex-col justify-start relative pt-1">
            {isNatal && (
              <div className="absolute -top-5 -left-4 z-30 pointer-events-none drop-shadow-md">
                <SantaHatIcon className="w-11 h-11 -rotate-12" />
              </div>
            )}
            <div className="absolute -inset-1.5 bg-[#0050DC]/10 rounded-3xl blur-2xl pointer-events-none" />

            <div
              className={`relative z-10 w-full rounded-3xl overflow-hidden shadow-xl bg-white text-slate-900 ${
                isFestive
                  ? "border-2 border-[#0B1E4D] shadow-blue-900/15"
                  : "border border-blue-200 shadow-blue-100/50"
              }`}
            >
              {/* Header do Simulador — Azul Marinho/Royal sólido (alto contraste, acessível para daltônicos) */}
              <div
                className={`px-5 py-3.5 flex items-center justify-between ${
                  isFestive
                    ? "bg-[#0B1E4D] border-b-2 border-amber-400"
                    : "bg-[#0050DC]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400"></span>
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {isNatal ? "Simulador Especial de Natal Magalu" : "Simulador Especialista Magalu"}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                  {isNatal ? "Até 25/12" : "Condição Ativa"}
                </span>
              </div>

              <div className="p-2 sm:p-4">
                <ConsortiumSimulator compact={true} onSimulateSubmit={onSimulateSubmit} />
              </div>
            </div>
          </div>
        </div>

        {/* FAIXA DE CREDIBILIDADE INSTITUCIONAL INFERIOR */}
        <div className="mt-8 pt-6 border-t border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-300 hover:border-[#0050DC] hover:shadow-md transition-all group">
            <div className="bg-[#0050DC] px-2.5 py-1 rounded-xl mb-1 flex items-center justify-center">
              <img src={magaluLogo} alt="Consórcio Magalu" className="h-5 w-auto object-contain" />
            </div>
            <span className="text-xs text-slate-700 font-semibold">Tradição & Solidez Magalu</span>
          </div>

          <a
            href="https://www.bcb.gov.br/estabilidadefinanceira/consorcios"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-300 hover:border-[#0050DC] hover:shadow-md transition-all group"
          >
            <img
              src="/logo-bacen.svg"
              alt="Banco Central do Brasil"
              className="h-6 w-auto object-contain mb-1 group-hover:scale-105 transition-transform"
            />
            <span className="text-xs text-slate-700 font-semibold">100% Fiscalizado pelo Bacen</span>
          </a>

          <div className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-300 hover:border-[#0050DC] hover:shadow-md transition-all">
            <span className="text-lg font-black text-[#0050DC]">Zero Juros</span>
            <span className="text-xs text-slate-700 font-semibold mt-0.5">Sem cobrança bancária abusiva</span>
          </div>

          <a
            href="https://www.abac.org.br"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-300 hover:border-[#0050DC] hover:shadow-md transition-all group"
          >
            <img
              src="/logo-abac.svg"
              alt="ABAC"
              className="h-6 w-auto object-contain mb-1 group-hover:scale-105 transition-transform"
            />
            <span className="text-xs text-slate-700 font-semibold">Filiado Oficial ABAC</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
