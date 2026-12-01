import React from "react";
import { CheckCircle2, ShieldCheck, Sparkles, Gift } from "lucide-react";
import { OrbitalAssetShowcase } from "@/components/OrbitalAssetShowcase";
import ConsortiumSimulator from "@/components/ConsortiumSimulator";
import { NatalVideoSpotlight } from "@/components/NatalVideoSpotlight";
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
      className={`relative w-full pt-8 sm:pt-12 pb-8 overflow-hidden border-b ${isFestive
          ? "text-white border-amber-500/25 bg-gradient-to-br from-[#040B1F] via-[#0A1942] to-[#1D0B16]"
          : "text-slate-800 border-slate-200/80 bg-[#FAF9F5]"
        }`}
      style={{
        backgroundImage: isFestive
          ? `
            linear-gradient(to right, rgba(255, 215, 0, 0.045) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 215, 0, 0.045) 1px, transparent 1px)
          `
          : `
            linear-gradient(to right, rgba(0, 134, 255, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(0, 134, 255, 0.035) 1px, transparent 1px)
          `,
        backgroundSize: "36px 36px",
      }}
    >
      {/* Luzes decorativas ambientais */}
      {isFestive ? (
        <>
          <div className="absolute top-0 right-10 w-[550px] h-[450px] bg-gradient-to-bl from-amber-500/20 via-red-600/15 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
          <div className="absolute bottom-0 left-10 w-[450px] h-[350px] bg-gradient-to-tr from-blue-600/25 via-amber-400/15 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
        </>
      ) : (
        <>
          <div className="absolute top-0 right-10 w-[550px] h-[450px] bg-gradient-to-bl from-blue-200/35 via-sky-100/20 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
          <div className="absolute bottom-0 left-10 w-[450px] h-[350px] bg-gradient-to-tr from-amber-100/30 via-orange-50/20 to-transparent rounded-full blur-3xl pointer-events-none animate-breath" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#0086FF]/20 to-transparent" />
        </>
      )}

      <div className="container max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* SELO DE AUTORIDADE INSTITUCIONAL NO TOPO */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b ${isFestive ? "border-amber-400/20" : "border-slate-200/70"
            }`}
        >
          <div
            className={`inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full text-xs font-black tracking-wider uppercase shadow-sm ${isFestive
                ? "bg-white/10 border border-amber-400/40 text-amber-100 backdrop-blur-md"
                : "bg-white border border-blue-200 text-slate-800 shadow-blue-100"
              }`}
          >
            <div className="bg-[#0086FF] px-2 py-0.5 rounded-md flex items-center shadow-xs">
              <img src={magaluLogo} alt="Consórcio Magalu" className="h-3.5 w-auto object-contain" />
            </div>
            <span className={isFestive ? "text-amber-300 text-[11px]" : "text-[#0086FF] text-[11px]"}>
              Representante Autorizado
            </span>
            <span className={isFestive ? "hidden sm:inline text-amber-400/40" : "hidden sm:inline text-slate-300"}>•</span>
            <span className={isFestive ? "hidden sm:inline text-white text-[11px]" : "hidden sm:inline text-slate-700 text-[11px]"}>
              O Especialista Consórcio
            </span>
          </div>

          <div
            className={`flex items-center gap-3 text-[11px] font-bold ${isFestive ? "text-amber-100/85" : "text-slate-600"
              }`}
          >
            <a
              href="https://www.bcb.gov.br/estabilidadefinanceira/consorcios"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 transition-colors ${isFestive ? "hover:text-amber-300" : "hover:text-[#0086FF]"
                }`}
              title="Fiscalizado pelo Banco Central do Brasil"
            >
              <img src="/logo-bacen.svg" alt="Banco Central" className="h-4 w-auto object-contain bg-white/90 rounded px-1 py-0.5" />
              <span>Fiscalizado Bacen</span>
            </a>
            <span className={isFestive ? "text-amber-400/40" : "text-slate-300"}>•</span>
            <a
              href="https://www.abac.org.br"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 transition-colors ${isFestive ? "hover:text-amber-300" : "hover:text-[#0086FF]"
                }`}
              title="Filiado à ABAC"
            >
              <img src="/logo-abac.svg" alt="ABAC" className="h-4 w-auto object-contain bg-white/90 rounded px-1 py-0.5" />
              <span>Filiado ABAC</span>
            </a>
          </div>
        </div>

        {/* HERO EM 2 COLUNAS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* COLUNA ESQUERDA */}
          <div className="lg:col-span-6 flex flex-col justify-start space-y-5 pt-1">
            <div>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 shadow-xs ${isFestive
                    ? "bg-gradient-to-r from-amber-400/20 to-red-500/20 border border-amber-400/50 text-amber-200"
                    : "bg-blue-50 border border-blue-200 text-[#0086FF]"
                  }`}
              >
                {isFestive ? (
                  <Gift className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                )}
                <span>{theme.badgeText}</span>
              </div>

              <h1
                className={`text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight leading-tight ${isFestive ? "text-white" : "text-slate-900"
                  }`}
              >
                {isNatal ? (
                  <>
                    <span className="block">Transforme seu 13º</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-200 relative inline-block mt-1">
                      em Patrimônio Real
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-amber-400 via-red-500 to-amber-300 rounded-full" />
                    </span>
                  </>
                ) : isVirada ? (
                  <>
                    <span className="block">Comece 2027 na Frente</span>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-cyan-300 to-amber-200 relative inline-block mt-1">
                      com Zero Juros
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-amber-400 to-cyan-400 rounded-full" />
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block">O Futuro do seu Patrimônio</span>
                    <span className="text-[#0086FF] relative inline-block mt-1">
                      com Planejamento
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#0086FF] to-cyan-400 rounded-full" />
                    </span>
                  </>
                )}
              </h1>

              <p
                className={`text-sm sm:text-base font-medium leading-relaxed mt-2 max-w-xl ${isFestive ? "text-slate-200" : "text-slate-600"
                  }`}
              >
                {isNatal ? (
                  <>
                    Neste Natal, dê o passo certo para conquistar sua casa, carro, moto ou caminhão{" "}
                    <strong className="text-amber-300">pagando meia parcela (50/50)</strong> até a contemplação.
                  </>
                ) : (
                  <>
                    Planeje seu carro, moto, casa ou caminhão com inteligência financeira e taxas reduzidas. Condição
                    exclusiva de <strong>meia parcela até a contemplação</strong>.
                  </>
                )}
              </p>
            </div>

            {/* DESTAQUE DE NATAL COM VÍDEO VERTICAL LEVE + BENEFÍCIOS */}
            {isFestive ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 flex justify-center sm:justify-start">
                  <NatalVideoSpotlight className="w-[185px] sm:w-full max-w-[215px]" />
                </div>

                <div className="sm:col-span-7 flex flex-col gap-3">
                  <div className="grid grid-cols-3 sm:grid-cols-1 gap-2 text-center sm:text-left">
                    <div className="p-2.5 rounded-2xl bg-white/10 border border-amber-400/30 backdrop-blur-md">
                      <div className="text-xs font-black text-amber-300">Plano 50/50</div>
                      <div className="text-[10px] text-slate-200 mt-0.5">Meia parcela até contemplar</div>
                    </div>

                    <div className="p-2.5 rounded-2xl bg-white/10 border border-amber-400/30 backdrop-blur-md">
                      <div className="text-xs font-black text-emerald-300">Use seu 13º</div>
                      <div className="text-[10px] text-slate-200 mt-0.5">Entrada sem juros bancários</div>
                    </div>

                    <div className="p-2.5 rounded-2xl bg-white/10 border border-amber-400/30 backdrop-blur-md">
                      <div className="text-xs font-black text-red-300">Assembleia 23/12</div>
                      <div className="text-[10px] text-slate-200 mt-0.5">Última do ano • Vagas limitadas</div>
                    </div>
                  </div>

                  <div className="rounded-2xl p-3.5 bg-white/5 border border-amber-400/25 space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Vantagens Exclusivas Magalu</span>
                    </div>
                    <div className="space-y-1.5 text-[11px] text-slate-200">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>Lance embutido de até 50%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Poder de compra à vista</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Assessoria completa em assembleias</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* SHOWCASE DOS ATIVOS */}
                <div className="relative">
                  <OrbitalAssetShowcase />
                </div>

                {/* BENEFÍCIOS RÁPIDOS EM BADGES */}
                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200/80 text-center">
                  <div className="p-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group">
                    <div className="text-xs font-black text-emerald-600 group-hover:scale-105 transition-transform">
                      Plano 50/50
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Meia parcela até contemplar</div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all group">
                    <div className="text-xs font-black text-[#0086FF] group-hover:scale-105 transition-transform">
                      Poder de Compra
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Desconto à vista no bem</div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-amber-300 hover:shadow-md transition-all group">
                    <div className="text-xs font-black text-amber-600 group-hover:scale-105 transition-transform">
                      Sem Entrada
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Planejamento 100% puro</div>
                  </div>
                </div>

                {/* GARANTIAS E DIFERENCIAIS EXECUTIVOS */}
                <div className="rounded-2xl p-4 bg-white border border-blue-100 space-y-2.5 shadow-sm shadow-blue-50">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>Diferenciais Estratégicos Magalu</span>
                    </div>
                    <span className="text-[10px] text-[#0086FF] font-mono font-bold">100% Regulamentado</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-700 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200/70 hover:border-blue-200 transition-colors">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="font-semibold text-[11px]">Meia parcela até contemplar</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200/70 hover:border-blue-200 transition-colors">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0086FF] shrink-0" />
                      <span className="font-semibold text-[11px]">Lance embutido de até 50%</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200/70 hover:border-blue-200 transition-colors">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0086FF] shrink-0" />
                      <span className="font-semibold text-[11px]">Poder de compra à vista</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200/70 hover:border-blue-200 transition-colors">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0086FF] shrink-0" />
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
            <div
              className={`absolute -inset-1.5 rounded-3xl blur-2xl pointer-events-none ${isFestive ? "bg-amber-400/20" : "bg-[#0086FF]/10"
                }`}
            />

            <div
              className={`relative z-10 w-full rounded-3xl overflow-hidden shadow-xl bg-white text-slate-800 ${isFestive
                  ? "border-2 border-amber-400/60 shadow-amber-500/20"
                  : "border border-blue-200 shadow-blue-100/50"
                }`}
            >
              {/* Header do Simulador */}
              <div
                className={`px-5 py-3.5 flex items-center justify-between ${isFestive
                    ? "bg-gradient-to-r from-[#991B1B] via-[#B91C1C] to-[#0050DC]"
                    : "bg-[#0086FF]"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
                  </span>
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {isNatal ? "Simulador Especial de Natal Magalu" : "Simulador Especialista Magalu"}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/20 text-white border border-white/30 font-bold">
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
        <div
          className={`mt-8 pt-6 border-t grid grid-cols-2 md:grid-cols-4 gap-4 text-center ${isFestive ? "border-amber-400/20" : "border-slate-200/80"
            }`}
        >
          <div className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all group">
            <div className="bg-[#0086FF] px-2.5 py-1 rounded-xl mb-1 flex items-center justify-center">
              <img src={magaluLogo} alt="Consórcio Magalu" className="h-5 w-auto object-contain" />
            </div>
            <span className="text-xs text-slate-500 font-medium">Tradição & Solidez Magalu</span>
          </div>

          <a
            href="https://www.bcb.gov.br/estabilidadefinanceira/consorcios"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all group"
          >
            <img
              src="/logo-bacen.svg"
              alt="Banco Central do Brasil"
              className="h-6 w-auto object-contain mb-1 group-hover:scale-105 transition-transform"
            />
            <span className="text-xs text-slate-500 font-medium">100% Fiscalizado pelo Bacen</span>
          </a>

          <div className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all">
            <span className="text-lg font-black text-emerald-600">Zero Juros</span>
            <span className="text-xs text-slate-500 font-medium mt-0.5">Sem cobrança bancária abusiva</span>
          </div>

          <a
            href="https://www.abac.org.br"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center bg-white rounded-2xl py-3 px-3 shadow-xs border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all group"
          >
            <img
              src="/logo-abac.svg"
              alt="ABAC"
              className="h-6 w-auto object-contain mb-1 group-hover:scale-105 transition-transform"
            />
            <span className="text-xs text-slate-500 font-medium">Filiado Oficial ABAC</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
