import React from "react";
import { CheckCircle2, ShieldCheck, Sparkles, Gift } from "lucide-react";
import { OrbitalAssetShowcase } from "@/components/OrbitalAssetShowcase";
import ConsortiumSimulator from "@/components/ConsortiumSimulator";
import { NatalVideoSpotlight } from "@/components/NatalVideoSpotlight";
import { BlueParticlesBackground } from "@/components/BlueParticlesBackground";
import { SantaSleighSilhouette } from "@/components/NatalDecorations";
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
      className={`relative w-full pt-8 sm:pt-12 pb-8 overflow-hidden border-b ${
        isFestive
          ? "bg-transparent text-white border-amber-400/25"
          : "bg-[#FAF9F5] text-slate-900 border-slate-200/80"
      }`}
      style={
        isFestive
          ? { backgroundColor: "transparent" }
          : {
              backgroundImage: `
                linear-gradient(to right, rgba(0, 80, 220, 0.035) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(0, 80, 220, 0.035) 1px, transparent 1px)
              `,
              backgroundSize: "36px 36px",
            }
      }
    >
      {/* Flocos de gelo cristalinos no Natal sobre fundo único Verde Pinheiro */}
      {isFestive && <BlueParticlesBackground variant="dark" />}

      {/* Silhueta dourada do Papai Noel no trenó no céu noturno de Natal */}
      {isNatal && (
        <div className="hidden lg:block absolute top-14 right-8 pointer-events-none z-0 opacity-20">
          <SantaSleighSilhouette className="w-72 h-20 text-amber-300" />
        </div>
      )}

      <div className="container max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* SELO DE AUTORIDADE INSTITUCIONAL NO TOPO */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b ${
            isFestive ? "border-amber-400/20" : "border-slate-200/80"
          }`}
        >
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white border border-slate-300 text-slate-900 text-xs font-black tracking-wider uppercase shadow-sm">
            <div className="bg-[#0050DC] px-2 py-0.5 rounded-md flex items-center shadow-xs">
              <img src={magaluLogo} alt="Consórcio Magalu" className="h-3.5 w-auto object-contain" />
            </div>
            <span className="text-[#0050DC] text-[11px]">Representante Autorizado</span>
            <span className="hidden sm:inline text-slate-400">•</span>
            <span className="hidden sm:inline text-slate-800 text-[11px]">O Especialista Consórcio</span>
          </div>

          <div
            className={`flex items-center gap-3 text-[11px] font-bold ${
              isFestive ? "text-amber-100" : "text-slate-700"
            }`}
          >
            <a
              href="https://www.bcb.gov.br/estabilidadefinanceira/consorcios"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 transition-colors ${
                isFestive ? "hover:text-rose-200" : "hover:text-[#0050DC]"
              }`}
              title="Fiscalizado pelo Banco Central do Brasil"
            >
              <img
                src="/logo-bacen.svg"
                alt="Banco Central"
                className="h-4 w-auto object-contain bg-white rounded px-1 py-0.5"
              />
              <span>Fiscalizado Bacen</span>
            </a>
            <span className={isFestive ? "text-rose-300/40" : "text-slate-400"}>•</span>
            <a
              href="https://www.abac.org.br"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 transition-colors ${
                isFestive ? "hover:text-rose-200" : "hover:text-[#0050DC]"
              }`}
              title="Filiado à ABAC"
            >
              <img
                src="/logo-abac.svg"
                alt="ABAC"
                className={`h-4 w-auto object-contain rounded px-1.5 py-0.5 ${
                  isFestive ? "bg-[#071D18] border border-white/25" : "bg-[#0F172A]"
                }`}
              />
              <span>Filiado ABAC</span>
            </a>
          </div>
        </div>

        {/* HERO EM 2 COLUNAS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* COLUNA ESQUERDA */}
          <div className="lg:col-span-6 flex flex-col justify-start space-y-5 pt-1">
            <div>
              {/* Badge de Campanha */}
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider mb-3 shadow-sm ${
                  isFestive
                    ? "bg-[#991B1B] text-white border border-rose-300/40"
                    : "bg-blue-50 border border-blue-300 text-[#0050DC]"
                }`}
              >
                {isFestive ? (
                  <Gift className="w-3.5 h-3.5 text-rose-100 shrink-0" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                )}
                <span>{theme.badgeText}</span>
              </div>

              {/* Headline com contraste máximo (dinâmica por segmento de anúncio se houver) */}
              {(() => {
                const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
                const seg = (params?.get("segmento") || "").toLowerCase();
                const emp = params?.get("empresa") || "";
                if (emp) {
                  return (
                    <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-bold text-rose-100">
                      <span>Simulação exclusiva para <strong>{emp}</strong></span>
                    </div>
                  );
                }
                if (seg === "pesados") {
                  return (
                    <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-bold text-rose-100">
                      <span>Especial Pesados &amp; Renovação de Frotas</span>
                    </div>
                  );
                }
                return null;
              })()}
              <h1
                className={`text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight leading-tight ${
                  isFestive ? "text-white" : "text-slate-900"
                }`}
              >
                {isNatal ? (
                  <>
                    <span className="block">Transforme seu 13º</span>
                    <span className="text-rose-200 relative inline-block mt-1">
                      em Patrimônio Real
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[#B91C1C] rounded-full" />
                    </span>
                  </>
                ) : isVirada ? (
                  <>
                    <span className="block">Comece 2027 na Frente</span>
                    <span className="text-rose-200 relative inline-block mt-1">
                      com Zero Juros
                      <span className="absolute bottom-0 left-0 w-full h-[3px] bg-[#B91C1C] rounded-full" />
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

              <p
                className={`text-sm sm:text-base font-medium leading-relaxed mt-3 max-w-xl ${
                  isFestive ? "text-slate-100" : "text-slate-700"
                }`}
              >
                {isNatal ? (
                  <>
                    Neste Natal, dê o passo certo para conquistar sua casa, carro, moto ou caminhão{" "}
                    <strong className="text-rose-200 underline decoration-[#B91C1C] decoration-2 underline-offset-2">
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

            {/* DESTAQUE DE NATAL COM VÍDEO VERTICAL + CARDS ATRATIVOS E PRECISOS */}
            {isFestive ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                <div className="sm:col-span-5 flex justify-center sm:justify-start">
                  <NatalVideoSpotlight className="w-[190px] sm:w-full max-w-[220px]" />
                </div>

                <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-3 rounded-2xl bg-white border border-rose-300/60 shadow-sm">
                      <div className="text-xs font-black text-[#0050DC]">Zero Juros Bancários</div>
                      <div className="text-xs text-slate-700 font-medium mt-0.5">
                        Economia real frente ao financiamento tradicional
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-white border border-rose-300/60 shadow-sm">
                      <div className="text-xs font-black text-slate-900">Meia Parcela (50/50)</div>
                      <div className="text-xs text-slate-700 font-medium mt-0.5">
                        Pague apenas metade da parcela até contemplar
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#991B1B] border border-rose-300/40 shadow-sm text-white">
                      <div className="text-xs font-black">13º Salário + Assembleia 23/12</div>
                      <div className="text-xs text-rose-100 font-semibold mt-0.5">
                        Comece sem entrada na última assembleia do ano
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl p-3.5 bg-white border border-rose-300/60 space-y-2 shadow-sm text-slate-900">
                    <div className="text-[11px] font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#0050DC] shrink-0" />
                      <span>Por que escolher o Consórcio Magalu</span>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-800 font-medium">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Use seu FGTS (Imóveis) ou veículo como Lance Caução</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Lance Embutido de até 25% direto da carta</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0050DC] shrink-0" />
                        <span>Compra à vista com alto poder de negociação</span>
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
                      <span>Por que escolher o Consórcio Magalu</span>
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
                      <span className="font-semibold text-[11px]">Lance embutido de até 25%</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">Poder de compra à vista</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-800 bg-[#FAF9F5] rounded-xl px-2.5 py-1.5 border border-slate-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0050DC] shrink-0" />
                      <span className="font-semibold text-[11px]">FGTS e Lance Caução</span>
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
              <img
                src="/images/santa-hat-3d.webp"
                alt=""
                aria-hidden="true"
                className="absolute -top-7 -left-4 sm:-top-8 sm:-left-5 w-16 h-16 sm:w-20 sm:h-20 -rotate-12 object-contain z-30 pointer-events-none select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
              />
            )}
            <div
              className={`relative z-10 w-full rounded-3xl overflow-hidden shadow-2xl bg-white text-slate-900 ${
                isFestive
                  ? "border-2 border-[#991B1B] shadow-black/40"
                  : "border border-blue-200 shadow-blue-100/50"
              }`}
            >
              {/* Header do Simulador — Gorro encaixado na quina sem sobrepor texto */}
              <div
                className={`px-5 py-3.5 flex items-center justify-between ${
                  isNatal ? "pl-12 sm:pl-14" : ""
                } ${
                  isFestive
                    ? "bg-[#071D18] border-b-2 border-[#991B1B]"
                    : "bg-[#0050DC]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-rose-200 shrink-0" />
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    {isNatal ? "Simulador Especial de Natal Magalu" : "Simulador Especialista Magalu"}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded bg-[#991B1B] text-white font-black border border-rose-300/30">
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
          className={`mt-8 pt-6 border-t grid grid-cols-2 md:grid-cols-4 gap-4 text-center ${
            isFestive ? "border-rose-400/20" : "border-slate-200/80"
          }`}
        >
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
            <div className="bg-[#0B2E26] px-3 py-1 rounded-xl mb-1 flex items-center justify-center">
              <img
                src="/logo-abac.svg"
                alt="ABAC"
                className="h-5 w-auto object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <span className="text-xs text-slate-700 font-semibold">Filiado Oficial ABAC</span>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;
