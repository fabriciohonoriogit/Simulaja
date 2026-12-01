import { useState, useRef, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { WhatsAppIcon } from "@/components/SocialIcons";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { jsPDF } from "jspdf";
import {
  ChevronRight,
  FileText,
  Share2,
  UserCheck,
  Shield
} from "lucide-react";

import { GRUPOS, CATEGORIAS, GrupoItem } from "@/constants/simulador";
import { JarvisOrb } from "@/components/admin/JarvisOrb";
import { BlackFridayBanner } from "@/components/BlackFridayBanner";
import { NatalCampaignBanner } from "@/components/NatalCampaignBanner";
import { BlueParticlesBackground } from "@/components/BlueParticlesBackground";
import { SantaSleighSilhouette } from "@/components/NatalDecorations";
import { isBlackFridayActive } from "@/utils/blackFridayTheme";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";
import { generatePromoCardPDF } from "@/lib/promoCardPdfGenerator";

const customAnimations = `
@keyframes breathe {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.03); }
}
.animate-breathe {
  animation: breathe 4s ease-in-out infinite;
}
@keyframes orbit-1 {
  from { transform: rotate(0deg) scale(1); }
  to { transform: rotate(360deg) scale(1); }
}
.animate-orbit-1 {
  animation: orbit-1 12s linear infinite;
}
@keyframes orbit-2 {
  from { transform: rotate(120deg) scale(1); }
  to { transform: rotate(480deg) scale(1); }
}
.animate-orbit-2 {
  animation: orbit-2 15s linear infinite;
}
@keyframes orbit-3 {
  from { transform: rotate(240deg) scale(1); }
  to { transform: rotate(600deg) scale(1); }
}
.animate-orbit-3 {
  animation: orbit-3 18s linear infinite;
}
`;

const sliderThumbStyles = `
  input[type=range].custom-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 24px;
    height: 24px;
    background: #ffffff;
    border: 3px solid #0057a8;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15), inset 0 0 4px rgba(0,0,0,0.1);
    transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }
  input[type=range].custom-slider::-webkit-slider-thumb:hover {
    transform: scale(1.15);
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.2), inset 0 0 4px rgba(0,0,0,0.1);
  }
  input[type=range].custom-slider:active::-webkit-slider-thumb {
    transform: scale(0.95);
    background: #0057a8;
    border-color: #ffffff;
  }
  input[type=range].custom-slider::-moz-range-thumb {
    width: 24px;
    height: 24px;
    background: #ffffff;
    border: 3px solid #0057a8;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15), inset 0 0 4px rgba(0,0,0,0.1);
    transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  }
`;

const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const MAX_CONSULTAS = 5;

type HistItem = {
  credito: number;
  grupo: string;
  prazo: number;
  r50: number;
  nomeCliente: string;
  ts: string;
};

export default function Indicacoes() {
  const isBF = isBlackFridayActive();
  const campaignTheme = getActiveCampaignTheme();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const orgParam = searchParams.get("org") || searchParams.get("organizacao_id") || undefined;

  // Partner
  const [pNome, setPNome] = useState("");
  const [pWpp, setPWpp] = useState("");
  const [errPNome, setErrPNome] = useState(false);
  const [errPWpp, setErrPWpp] = useState(false);

  // Simulator
  const [categoria, setCategoria] = useState("imovel");
  const [idx, setIdx] = useState(4);
  const [nomeCliente, setNomeCliente] = useState("");
  const [wppCliente, setWppCliente] = useState("");
  const [errNomeC, setErrNomeC] = useState(false);
  const [errWppC, setErrWppC] = useState(false);

  const [consultas, setConsultas] = useState(0);
  const [resultado, setResultado] = useState<GrupoItem | null>(null);
  const [historico, setHistorico] = useState<HistItem[]>([]);
  const [bloqueado, setBloqueado] = useState(false);

  const [paymentMode, setPaymentMode] = useState<"linear" | "reduzido">("reduzido");
  const [incluirSeguro, setIncluirSeguro] = useState(true);
  const [lanceDinheiroPct, setLanceDinheiroPct] = useState(0);
  const [lanceEmbutidoPct, setLanceEmbutidoPct] = useState(25);
  const [parcelasContemplar, setParcelasContemplar] = useState(1);
  const [filterPlanoGold, setFilterPlanoGold] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const lista = useMemo(() => {
    const rawLista = GRUPOS[categoria] || GRUPOS["imovel"];
    let filtered = filterPlanoGold && categoria === 'imovel'
      ? rawLista.filter(g => g.isPlanoGold)
      : rawLista.filter(g => !g.isPlanoGold);

    // Ordenar por menor parcela (r50) antes de filtrar por crédito único
    filtered = [...filtered].sort((a, b) => a.r50 - b.r50);

    const seen = new Set<number>();
    filtered = filtered.filter(g => {
      if (seen.has(g.credito)) return false;
      seen.add(g.credito);
      return true;
    });

    return filtered.sort((a, b) => a.credito - b.credito);
  }, [categoria, filterPlanoGold]);
  const _g = lista[idx] || lista[0];

  useEffect(() => {
    setIdx(Math.min(4, lista.length - 1));
  }, [categoria, lista.length]);

  const hasBothPlans = _g.r100 !== undefined && _g.r50 !== _g.r100;
  const effectiveMode: "linear" | "reduzido" = hasBothPlans ? paymentMode : "linear";
  const isLinear = effectiveMode === "linear";

  const txAtual = isLinear ? (_g.txLinear ?? _g.tx ?? 20) : (_g.tx5050 ?? _g.tx ?? 20);
  const frAtual = isLinear ? (_g.frLinear ?? _g.fr ?? 1) : (_g.fr5050 ?? _g.fr ?? 1);
  const saldoTotalContrato = _g.credito * (1 + (txAtual + frAtual) / 100);
  const valorSeguroMensal = _g.r50SemSeguro !== undefined ? Number((_g.r50 - _g.r50SemSeguro).toFixed(2)) : ((_g.credito * (_g.seguro ?? 0)) / 100);

  const g = {
    ..._g,
    prazo: isLinear && _g.prazoLinear ? _g.prazoLinear : _g.prazo,
    grupo: isLinear && _g.grupoLinear ? _g.grupoLinear : _g.grupo,
    r50: incluirSeguro ? _g.r50 : (_g.r50SemSeguro ?? (_g.r50 - valorSeguroMensal)),
    r100: _g.r100 !== undefined ? (incluirSeguro ? _g.r100 : (_g.r100SemSeguro ?? (_g.r100 - valorSeguroMensal))) : undefined,
    seguro: incluirSeguro ? _g.seguro : 0,
  };

  const selectedInstallment = isLinear ? (g.r100 ?? g.r50) : g.r50;

  const lDinheiroRS = g.credito * (lanceDinheiroPct / 100);
  const lEmbutidoRS = g.credito * (lanceEmbutidoPct / 100);
  const lanceTotalPct = lanceDinheiroPct + lanceEmbutidoPct;
  const lanceTotalRS = lDinheiroRS + lEmbutidoRS;
  const creditoDisponivel = g.credito - lEmbutidoRS;

  const tx = isLinear ? (g.txLinear ?? g.tx ?? 20) : (g.tx5050 ?? g.tx ?? 20);
  const fr = isLinear ? (g.frLinear ?? g.fr ?? 1) : (g.fr5050 ?? g.fr ?? 1);
  const seguro = g.seguro ?? 0;
  const saldoDevedorBruto = g.credito + (g.credito * (tx / 100)) + (g.credito * (fr / 100));

  const saldoDevedorPosLance = saldoDevedorBruto - (parcelasContemplar * selectedInstallment) - lanceTotalRS;
  const prazoRestante = g.prazo - parcelasContemplar;
  const parcelaPos = prazoRestante > 0 && saldoDevedorPosLance > 0 ? saldoDevedorPosLance / prazoRestante : 0;

  const mascaraWpp = (value: string, setter: (v: string) => void) => {
    let v = value.replace(/\D/g, "");
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 7) v = v.replace(/(\d{2})(\d{5})(\d*)/, "($1) $2-$3");
    else if (v.length > 2) v = v.replace(/(\d{2})(\d*)/, "($1) $2");
    setter(v);
  };

  const pct = lista.length > 1 ? (idx / (lista.length - 1)) * 100 : 0;

  const simular = async () => {
    // Validate partner
    const pNomeOk = pNome.trim().length > 0;
    const pWppOk = pWpp.replace(/\D/g, "").length >= 10;
    setErrPNome(!pNomeOk);
    setErrPWpp(!pWppOk);

    // Validate client
    const nomeOk = nomeCliente.trim().length > 0;
    const wppOk = wppCliente.replace(/\D/g, "").length >= 10;
    setErrNomeC(!nomeOk);
    setErrWppC(!wppOk);

    if (!pNomeOk || !pWppOk || !nomeOk || !wppOk) return;
    if (consultas >= MAX_CONSULTAS) { setBloqueado(true); return; }

    const novaConsulta = consultas + 1;
    setConsultas(novaConsulta);
    setResultado(g);

    setHistorico(prev => [...prev, {
      credito: g.credito, grupo: g.grupo, prazo: g.prazo, r50: selectedInstallment,
      nomeCliente: nomeCliente.trim(),
      ts: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    }]);

    let leadScoreValor = "baixo";
    if (g.credito >= 500000) leadScoreValor = "premium";
    else if (g.credito >= 200000) leadScoreValor = "alto";
    else if (g.credito >= 80000) leadScoreValor = "medio";

    try {
      await supabase.from("leads").insert({
        nome: nomeCliente.trim(),
        celular: wppCliente.replace(/\D/g, ""),
        tipo_consorcio: `${CATEGORIAS.find(c => c.id === categoria)?.label || categoria} (G: ${g.grupo} - ${isLinear ? 'Linear' : '50/50'})`,
        valor_credito: g.credito,
        prazo_meses: g.prazo,
        status: "novo",
        lead_score_valor: leadScoreValor,
        lead_temperatura: "quente",
        organizacao_id: orgParam,
        indicador_nome: pNome.trim(),
        indicador_celular: pWpp.replace(/\D/g, ""),
        origem: "indicacao"
      });
    } catch (e) { console.warn("Supabase:", e); }

    try {
      await fetch("https://hook.us2.make.com/t71aks5bg9zhk7briz86yxfeq98n65a1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nomeCliente.trim(),
          celular: wppCliente,
          valor_credito: fmt(g.credito),
          tipo_consorcio: `${CATEGORIAS.find(c => c.id === categoria)?.label || categoria} (G: ${g.grupo} - ${isLinear ? 'Linear' : '50/50'})`,
          pagina: window.location.href,
          origem: "indicacao",
          score: leadScoreValor,
          indicador_celular: pWpp.replace(/D/g, ""),
          indicador_nome: pNome.trim(),
        }),
      });
    } catch (e) { console.warn("Webhook:", e); }

    toast({
      title: "✅ Simulação Realizada!",
      description: "Em breve o especialista entrará em contato com o cliente."
    });

    if (novaConsulta >= MAX_CONSULTAS) setTimeout(() => setBloqueado(true), 700);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };

  const handleExportPDF = () => {
    const isLinear = effectiveMode === 'linear';
    const tx = isLinear ? (g.txLinear ?? g.tx ?? 20) : (g.tx5050 ?? g.tx ?? 20);
    const fr = isLinear ? (g.frLinear ?? g.fr ?? 1) : (g.fr5050 ?? g.fr ?? 1);

    const doc = generatePromoCardPDF({
      nomeCliente: nomeCliente || 'Cliente Indicado',
      whatsappCliente: wppCliente || '',
      segmento: CATEGORIAS.find(c => c.id === categoria)?.label || categoria,
      grupo: String(isLinear ? (g.grupoLinear ?? g.grupo) : g.grupo),
      credito: g.credito,
      prazo: isLinear ? (g.prazoLinear ?? g.prazo) : g.prazo,
      tipoParcela: g.isPlanoGold ? (isLinear ? 'Golden Linear' : 'PLANO GOLD') : (isLinear ? 'Linear' : 'Reduzida 50%'),
      parcelaValor: selectedInstallment,
      taxaAdm: tx,
      fundoReserva: fr,
      seguro: g.seguro,
      lanceDinheiroPct: lanceDinheiroPct > 0 ? lanceDinheiroPct : undefined,
      lanceEmbutidoPct: lanceEmbutidoPct > 0 ? lanceEmbutidoPct : undefined,
      lanceTotalRS: (lanceDinheiroPct > 0 || lanceEmbutidoPct > 0) ? (g.credito * (lanceDinheiroPct + lanceEmbutidoPct) / 100) : undefined,
      lanceTotalPct: (lanceDinheiroPct > 0 || lanceEmbutidoPct > 0) ? (lanceDinheiroPct + lanceEmbutidoPct) : undefined,
      proximaAssembleia: "25/11/2026",
      consultorNome: pNome ? `Indicador: ${pNome}` : 'Parceiro Indicador Autorizado',
      consultorTelefone: pWpp || '41997925357'
    });

    const cleanNome = (nomeCliente || 'cliente').split(' ')[0].toLowerCase();
    doc.save(`card_promocional_indicacao_${cleanNome}.pdf`);
    toast({
      title: "Card Promocional Baixado!",
      description: "O PDF em formato de card exclusivo foi gerado com sucesso."
    });
  };

  const handleShareWhatsApp = () => {
    const dataStr = new Date().toLocaleDateString('pt-BR');
    const segmentLabel = CATEGORIAS.find(c => c.id === categoria)?.label || categoria;

    let emojiBem = "🏠";
    if (categoria === "veiculo") emojiBem = "🚗";
    else if (categoria === "pesados") emojiBem = "🚛";
    else if (categoria === "servicos") emojiBem = "🎓";
    else if (categoria === "eletro") emojiBem = "💻";

    const tipoParcelaStr = isLinear ? 'Linear' : 'Reduzida (50%)';
    const prazo = isLinear ? (g.prazoLinear ?? g.prazo) : g.prazo;
    const grupo = isLinear ? (g.grupoLinear ?? g.grupo) : g.grupo;
    const consultor = pNome || 'O Especialista Consórcio';

    const msg = [
      `📅 ${dataStr}`,
      ``,
      `👤 Cliente: ${nomeCliente.trim() || 'Não informado'}`,
      `📋 SIMULAÇÃO DE CONSÓRCIO`,
      `─────────────────────────`,
      `${emojiBem} Bem: ${segmentLabel} | Grupo ${grupo}`,
      `💰 Carta de Crédito: ${fmt(g.credito)}`,
      `⏱️ Prazo: ${prazo} meses`,
      `📉 Tipo de Parcela: ${tipoParcelaStr}`,
      ``,
      `🚀 LANCE`,
      `─────────────────────────`,
      `💵 Dinheiro: ${lanceDinheiroPct}% (${fmt(lDinheiroRS)})`,
      `🔄 Embutido: ${lanceEmbutidoPct}% (${fmt(lEmbutidoRS)})`,
      `🎯 Total do Lance: ${lanceTotalPct.toFixed(1)}% → ${fmt(lanceTotalRS)}`,
      ``,
      `📊 VALOR PARCELA`,
      `─────────────────────────`,
      `💵 Valor da Parcela Atual: ${fmt(selectedInstallment)}`,
      `💰 Crédito Disponível: ${fmt(creditoDisponivel)}`,
      `📉 Saldo Devedor: ${fmt(saldoDevedorPosLance > 0 ? saldoDevedorPosLance : saldoDevedorBruto)}`,
      `⏱️ Prazo Restante: ${prazoRestante} meses`,
      `📉 Parcela Pós-Contemplação: ${fmt(parcelaPos > 0 ? parcelaPos : g.r50)}`,
      ``,
      `─────────────────────────`,
      `👨‍💼 Simulação indicada por ${consultor}`
    ].join('\n');

    const cleanWpp = wppCliente.replace(/\D/g, "");
    if (cleanWpp.length >= 10) {
      window.open(`https://wa.me/55${cleanWpp}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
    }
  };

  const wppLockMsg = historico.map((h, i) => `${i + 1}. ${fmt(h.credito)} — ${fmt(h.r50)} / ${h.prazo}m (${h.nomeCliente})`).join("n");
  const lockWppUrl = `https://wa.me/55${pWpp.replace(/D/g, "") || "5541997925357"}?text=${encodeURIComponent("Olá! Simulei para clientes:nn" + wppLockMsg + "nnQuero dar andamento!")}`;

  const isFestive = campaignTheme.id === "natal" || campaignTheme.id === "virada";

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center relative overflow-hidden ${isFestive ? "bg-[#0B2E26]" : "bg-[#040B16]"}`}>
      <style>{sliderThumbStyles}</style>
      <style>{customAnimations}</style>

      {/* Background */}
      {isFestive ? (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-15"
            style={{ backgroundImage: "url('/images/natal-bg-luxury.webp')" }}
          />
          <BlueParticlesBackground variant="dark" />
          <div className="hidden sm:block fixed top-6 right-8 pointer-events-none opacity-25 z-0">
            <SantaSleighSilhouette className="w-60 h-16 text-rose-200" />
          </div>
        </>
      ) : (
        <>
          <div className="absolute inset-0 bg-gradient-to-br from-[#021024] via-[#051f3e] to-[#042817] z-0" />
          <div className="absolute inset-0 z-0 opacity-20 mix-blend-screen pointer-events-none scale-[1.5] sm:scale-125">
            <JarvisOrb state="idle" />
          </div>
        </>
      )}

      <div className={`w-full ${isBF ? "max-w-[520px]" : "max-w-[480px]"} animate-in fade-in duration-1000 z-10 flex flex-col items-center mt-4 sm:mt-8 pb-24 px-4`}>

        {/* Logo Section */}
        <div className="relative flex flex-col items-center mb-6 animate-breathe w-full">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
            <div className={`absolute inset-0 blur-2xl rounded-full scale-150 ${isFestive ? "bg-[#991B1B]/25" : "bg-blue-500/20"}`} />
            <div className={`absolute w-[220%] h-[70%] border rounded-[100%] animate-orbit-1 ${isFestive ? "border-rose-300/45" : "border-blue-400/40"}`} />
            <div className={`absolute w-[220%] h-[70%] border rounded-[100%] animate-orbit-2 ${isFestive ? "border-white/30" : "border-green-400/30"}`} />
            <div className={`absolute w-[220%] h-[70%] border rounded-[100%] animate-orbit-3 ${isFestive ? "border-rose-200/25" : "border-blue-400/20"}`} />
            <img src="/icon-512.webp?v=natal2026" alt="Logo Contemplar" className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_4px_18px_rgba(153,27,27,0.35)] relative z-10" />
          </div>

          <div className="flex flex-col items-center leading-tight mt-6 relative z-10">
            <span className="text-lg sm:text-xl font-black tracking-widest text-white uppercase drop-shadow-lg">CONTEMPLAR</span>
            <span className={`text-xs sm:text-sm font-bold tracking-[0.35em] -mt-0.5 ml-1 drop-shadow-md ${isFestive ? "text-rose-200" : "text-[#84CC16]"}`}>ÁREA DO PARCEIRO</span>
            {isBF && (
              <span className="text-[10px] sm:text-xs font-black tracking-widest text-cyan-300 uppercase mt-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/50 shadow-[0_0_15px_rgba(0,229,255,0.3)] animate-pulse">
                {campaignTheme.badgeText.toUpperCase()}
              </span>
            )}
          </div>

          <p className="text-slate-100 text-[12px] sm:text-[13px] mt-3 font-medium text-center leading-relaxed max-w-[300px] relative z-10 drop-shadow-md">
            Simule para seus <span className={`font-bold ${isFestive ? "text-rose-200" : "text-[#84CC16]"}`}>Clientes</span>
          </p>
        </div>

        {isBF ? (
          <BlackFridayBanner className="w-full mb-6" />
        ) : isFestive ? (
          <NatalCampaignBanner className="w-full mb-6" />
        ) : null}

        {/* Card Principal */}
        <div className={`w-full bg-white rounded-[24px] p-6 sm:p-8 relative z-10 ${isFestive ? "border-2 border-[#991B1B]/80 shadow-[0_0_40px_rgba(0,0,0,0.45)]" : "border-2 border-cyan-400/50 shadow-[0_0_40px_rgba(0,134,255,0.25)]"}`}>

          {/* Partner identification */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-orange-100">
                <UserCheck className="w-4 h-4 text-orange-600" />
              </div>
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Seus dados (Indicador)</p>
            </div>

            <div className="space-y-2.5">
              <div className="relative">
                <Input
                  placeholder="Seu nome completo *"
                  value={pNome}
                  onChange={e => { setPNome(e.target.value); setErrPNome(false); }}
                  className={`h-11 rounded-lg bg-white border-slate-200 text-sm focus-visible:ring-orange-500 shadow-sm ${errPNome ? "border-red-400 focus-visible:ring-red-400" : ""}`}
                />
              </div>
              <div className="relative">
                <Input
                  type="tel"
                  placeholder="Seu WhatsApp *"
                  value={pWpp}
                  onChange={e => { mascaraWpp(e.target.value, setPWpp); setErrPWpp(false); }}
                  className={`h-11 rounded-lg bg-white border-slate-200 text-sm focus-visible:ring-orange-500 shadow-sm ${errPWpp ? "border-red-400 focus-visible:ring-red-400" : ""}`}
                />
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-slate-200 mb-6" />

          {/* Simulator */}
          <div className="text-center mb-5">
            <h2 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Crédito Desejado • Toque ou arraste</h2>
            <div className="flex items-center justify-center gap-3 mt-1">
              <button
                type="button"
                onClick={() => setIdx((prev) => Math.max(0, prev - 1))}
                disabled={idx <= 0}
                aria-label="Diminuir crédito"
                className="w-9 h-9 rounded-full border border-slate-200 bg-slate-50 hover:bg-[#991B1B] hover:text-white hover:border-[#991B1B] disabled:opacity-35 text-slate-700 font-black text-lg flex items-center justify-center transition-all active:scale-90 shadow-xs"
              >
                −
              </button>
              <p className="text-3xl sm:text-4xl font-black text-[#0f2044] min-w-[200px]">{fmt(g.credito)}</p>
              <button
                type="button"
                onClick={() => setIdx((prev) => Math.min(lista.length - 1, prev + 1))}
                disabled={idx >= lista.length - 1}
                aria-label="Aumentar crédito"
                className="w-9 h-9 rounded-full border border-slate-200 bg-slate-50 hover:bg-[#991B1B] hover:text-white hover:border-[#991B1B] disabled:opacity-35 text-slate-700 font-black text-lg flex items-center justify-center transition-all active:scale-90 shadow-xs"
              >
                +
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={lista.length - 1}
            value={idx}
            onChange={(e) => setIdx(Number(e.target.value))}
            className="custom-slider w-full h-1.5 rounded-full appearance-none mb-6 bg-slate-100"
            style={{ background: `linear-gradient(to right, #0057a8 ${pct}%, #e2e8f0 ${pct}%)` }}
          />

          <div className="flex flex-wrap gap-1.5 justify-center mb-4">
            {CATEGORIAS.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCategoria(cat.id)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${categoria === cat.id ? 'bg-[#0f2044] text-white border-[#0f2044]' : 'bg-slate-50 text-slate-400 border-slate-200 hover:border-[#0f2044] hover:text-[#0f2044]'}`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {categoria === 'imovel' && (
            <div className="flex justify-center mb-4">
              <div className="flex bg-amber-50/80 p-1 rounded-xl border border-amber-200">
                <button
                  onClick={() => setFilterPlanoGold(false)}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${!filterPlanoGold ? 'bg-[#0f2044] text-white shadow-sm' : 'text-amber-800 hover:text-amber-950'}`}
                >
                  50/50 & Linear
                </button>
                <button
                  onClick={() => setFilterPlanoGold(true)}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${filterPlanoGold ? 'bg-amber-600 text-white shadow-sm' : 'text-amber-800 hover:text-amber-950'}`}
                >
                  👑 Plano Golden
                </button>
              </div>
            </div>
          )}

          {hasBothPlans && (
            <div className="flex justify-center mb-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setPaymentMode('reduzido')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${effectiveMode === 'reduzido' ? 'bg-[#0f2044] text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Reduzido (50%)
                </button>
                <button
                  onClick={() => setPaymentMode('linear')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${effectiveMode === 'linear' ? 'bg-[#0f2044] text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Linear
                </button>
              </div>
            </div>
          )}

          {_g?.seguro ? (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
              <label
                htmlFor="chk-seguro"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  cursor: 'pointer', userSelect: 'none',
                  fontSize: '11px', fontWeight: 700,
                  color: incluirSeguro ? '#15803d' : '#64748b',
                  background: incluirSeguro ? '#f0fdf4' : '#f8fafc',
                  border: `1.5px solid ${incluirSeguro ? '#86efac' : '#cbd5e1'}`,
                  borderRadius: '999px', padding: '4px 10px',
                  transition: 'all 0.2s'
                }}
              >
                <input
                  id="chk-seguro"
                  type="checkbox"
                  checked={incluirSeguro}
                  onChange={() => setIncluirSeguro(!incluirSeguro)}
                  style={{
                    width: '13px', height: '13px',
                    accentColor: '#16a34a', cursor: 'pointer', flexShrink: 0
                  }}
                />
                <Shield style={{ width: '12px', height: '12px', flexShrink: 0 }} />
                {incluirSeguro ? 'Seguro incluso' : 'Sem seguro'}
              </label>
            </div>
          ) : null}

          <div className={`rounded-xl p-4 flex flex-col items-center justify-center mb-6 relative overflow-hidden shadow-lg border-2 ${isBF
              ? "border-cyan-400 bg-gradient-to-br from-cyan-50/70 via-slate-50 to-pink-50/40 text-slate-900 shadow-[0_0_25px_rgba(0,229,255,0.2)]"
              : "bg-[#f0fdf4] border-[#86efac]"
            }`}>
            <div className={`absolute top-0 left-0 right-0 h-[3px] ${isBF ? "bg-gradient-to-r from-cyan-400 via-pink-500 to-cyan-400 animate-pulse" : "bg-green-500"
              }`} />
            <p className={`text-[9px] font-black uppercase tracking-widest mb-1 ${isBF ? "text-cyan-900 flex items-center justify-center gap-1.5 flex-wrap" : "text-green-600"}`}>
              {isBF && <span className="text-pink-600 font-extrabold">🔥 BLACK DAS BLACKS MAGALU ·</span>}
              {isLinear ? "Parcela Linear" : "Parcela Reduzida (50%)"}
            </p>
            <p className={`text-2xl sm:text-3xl font-mono font-bold ${isBF ? "text-[#0f2044]" : "text-green-700"}`}>{fmt(selectedInstallment)}</p>

            <div className="w-full grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-green-200 text-center">
              <div>
                <p className="text-[8px] font-bold text-green-600 uppercase">Prazo</p>
                <p className="text-xs font-bold text-green-800">{g.prazo} meses</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-green-600 uppercase">Taxa Adm</p>
                <p className="text-xs font-bold text-green-800">{tx}%</p>
              </div>
              <div>
                <p className="text-[8px] font-bold text-green-600 uppercase">F. Reserva</p>
                <p className="text-xs font-bold text-green-800">{fr}%</p>
              </div>
            </div>
          </div>

          {/* Lance Box */}
          <div className="rounded-[12px] p-4 mb-4 border bg-white shadow-sm border-[#d8e0ee]">
            <p className="text-[0.6rem] font-bold tracking-[0.15em] text-[#1a4080] uppercase mb-3 flex items-center gap-1.5">
              <span className="text-sm">🏹</span> Simulação de Lance
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
              <div>
                <label className="text-[0.55rem] font-bold tracking-wider uppercase text-muted-foreground mb-1 block">Pagos até Contemplar</label>
                <input
                  type="number" min="0" value={parcelasContemplar}
                  onChange={(e) => setParcelasContemplar(Number(e.target.value))}
                  className="w-full bg-[#f8fafd] border border-[#d8e0ee] rounded-md px-2 py-1.5 text-xs font-medium font-mono text-foreground outline-none focus:border-[#1a4080]"
                />
              </div>
              <div>
                <label className="text-[0.55rem] font-bold tracking-wider uppercase text-muted-foreground mb-1 block">Dinheiro (%)</label>
                <div className="relative">
                  <input
                    type="number" min="0" max="100" value={lanceDinheiroPct}
                    onChange={(e) => setLanceDinheiroPct(Number(e.target.value))}
                    className="w-full bg-[#f8fafd] border border-[#d8e0ee] rounded-md pl-2 pr-6 py-1.5 text-xs font-medium font-mono text-foreground outline-none focus:border-[#1a4080]"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-mono">%</span>
                </div>
              </div>
              <div>
                <label className="text-[0.55rem] font-bold tracking-wider uppercase text-muted-foreground mb-1 block">Embutido (%)</label>
                <div className="relative">
                  <input
                    type="number" min="0" max="100" value={lanceEmbutidoPct}
                    onChange={(e) => setLanceEmbutidoPct(Number(e.target.value))}
                    className="w-full bg-[#f8fafd] border border-[#d8e0ee] rounded-md pl-2 pr-6 py-1.5 text-xs font-medium font-mono text-foreground outline-none focus:border-[#1a4080]"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-mono">%</span>
                </div>
              </div>
            </div>

            <div className="bg-[#f8fafd] border border-[#d8e0ee] rounded-[10px] p-3">
              <div className="flex justify-between items-center py-1.5 border-b border-[#d8e0ee]/60">
                <span className="text-xs font-medium text-muted-foreground">Dinheiro (R$)</span>
                <span className="text-sm font-mono text-foreground">{fmt(lDinheiroRS)}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-[#d8e0ee]/60">
                <span className="text-xs font-medium text-muted-foreground">Embutido (R$)</span>
                <span className="text-sm font-mono text-foreground">{fmt(lEmbutidoRS)}</span>
              </div>
              <div className="flex justify-between items-center pt-2.5 mt-1">
                <span className="text-xs font-bold text-[#122040]">TOTAL DO LANCE</span>
                <div className="text-right">
                  <div className="text-[0.65rem] text-muted-foreground font-bold mb-0.5">{lanceTotalPct.toFixed(1)}%</div>
                  <div className="text-[0.95rem] font-bold text-[#1a4080] font-mono">{fmt(lanceTotalRS)}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl p-5 mb-5 relative overflow-hidden shadow-xl border border-white/20" style={{ background: "linear-gradient(160deg, #0c1a30 0%, #122040 100%)", boxShadow: "0 10px 30px rgba(6,15,30,0.3)" }}>
            <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: "linear-gradient(90deg, #1a4080, #e8aa20, #f5c842, #e8aa20, #1a4080)" }} />
            <p className="text-[0.65rem] font-black tracking-[0.15em] uppercase text-white/90 mb-3 flex items-center gap-1.5">
              <span className="text-sm opacity-90">✅</span> Resultados da Simulação
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 backdrop-blur-md border border-amber-500/30 rounded-xl p-3 text-center transition-all hover:bg-white/15" style={{ background: "rgba(200,144,10,0.15)" }}>
                <p className="text-[0.55rem] font-extrabold tracking-wider uppercase text-amber-200 mb-0.5">Parcela Pós-Contemplação</p>
                <p className="text-base sm:text-xl font-black font-mono text-[#f5c842] drop-shadow-sm">{fmt(parcelaPos > 0 ? parcelaPos : g.r50)}</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-xl p-3 text-center transition-all hover:bg-white/10">
                <p className="text-[0.55rem] font-bold tracking-wider uppercase text-slate-300 mb-0.5">Crédito Disponível</p>
                <p className="text-xs font-bold font-mono text-white">{fmt(creditoDisponivel)}</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-xl p-3 text-center transition-all hover:bg-white/10">
                <p className="text-[0.55rem] font-bold tracking-wider uppercase text-slate-300 mb-0.5">Saldo Devedor</p>
                <p className="text-xs font-bold font-mono text-white">{fmt(saldoDevedorPosLance > 0 ? saldoDevedorPosLance : saldoDevedorBruto)}</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-xl p-3 text-center transition-all hover:bg-white/10">
                <p className="text-[0.55rem] font-bold tracking-wider uppercase text-slate-300 mb-0.5">Prazo Restante</p>
                <p className="text-xs font-bold font-mono text-white">{prazoRestante} x</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-xl p-3 text-center transition-all hover:bg-white/10">
                <p className="text-[0.55rem] font-bold tracking-wider uppercase text-slate-300 mb-0.5">Taxa Adm</p>
                <p className="text-xs font-bold font-mono text-white">{tx}%</p>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/15 rounded-xl p-3 text-center transition-all hover:bg-white/10">
                <p className="text-[0.55rem] font-bold tracking-wider uppercase text-slate-300 mb-0.5">Fundo Reserva</p>
                <p className="text-xs font-bold font-mono text-white">{fr}%</p>
              </div>
            </div>

            {/* Ações Rápidas de Compartilhamento */}
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/15">
              <Button
                type="button"
                onClick={handleShareWhatsApp}
                className="bg-gradient-to-r from-[#25D366] to-[#1ebd59] hover:from-[#1ebd59] hover:to-[#17a84e] text-white font-extrabold h-10 text-[11px] shadow-lg rounded-xl transition-all hover:-translate-y-0.5"
              >
                <WhatsAppIcon className="w-4 h-4 mr-1.5 shrink-0" />
                Enviar WhatsApp
              </Button>
              <Button
                type="button"
                onClick={handleExportPDF}
                variant="outline"
                className="border-white/30 text-white font-bold h-10 text-[11px] bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl transition-all"
              >
                <FileText className="w-4 h-4 mr-1.5 text-slate-300 shrink-0" />
                Baixar Card PDF 🔥
              </Button>
            </div>
          </div>

          <div className="space-y-3 mb-5">
            <p className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-2">📋 Dados do Cliente Indicado</p>
            <div className="relative">
              <Input
                placeholder="Nome do cliente *"
                value={nomeCliente}
                onChange={e => { setNomeCliente(e.target.value); setErrNomeC(false); }}
                className={`h-12 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-[#0D214F] shadow-sm ${errNomeC ? "border-red-400 focus-visible:ring-red-400" : ""}`}
              />
            </div>

            <div className="relative">
              <Input
                type="tel"
                placeholder="WhatsApp do cliente *"
                value={wppCliente}
                onChange={e => { mascaraWpp(e.target.value, setWppCliente); setErrWppC(false); }}
                className={`h-12 rounded-xl bg-slate-50 border-slate-200 text-sm focus-visible:ring-[#0D214F] shadow-sm ${errWppC ? "border-red-400 focus-visible:ring-red-400" : ""}`}
              />
            </div>
          </div>

          <Button onClick={simular} disabled={bloqueado} className="w-full h-12 rounded-xl font-black text-sm uppercase tracking-wider bg-gradient-to-r from-[#FF6B00] to-[#E65100] hover:from-[#FF7A00] hover:to-[#FF6B00] text-white shadow-xl transition-all hover:-translate-y-0.5 disabled:opacity-50">
            Simular para Cliente Indicação <ChevronRight className="ml-2 w-4 h-4" />
          </Button>

          {resultado && (
            <div ref={resultRef} className="mt-6 p-5 border border-emerald-200 rounded-2xl animate-in fade-in slide-in-from-bottom-4 bg-emerald-50/70 shadow-lg">
              <h3 className="font-black text-emerald-900 mb-4 text-center text-xs uppercase tracking-wider">Simulação da Indicação Gerada!</h3>
              <div className="grid grid-cols-2 gap-3">
                <Button onClick={handleExportPDF} variant="outline" className="border-slate-300 text-slate-700 font-bold h-11 text-[11px] bg-white rounded-xl shadow-sm hover:bg-slate-50">
                  <FileText className="mr-2 w-4 h-4 text-cyan-600" /> Baixar Card PDF 🔥
                </Button>
                <Button onClick={handleShareWhatsApp} className="bg-gradient-to-r from-[#25D366] to-[#1ebd59] hover:from-[#1ebd59] hover:to-[#17a84e] text-white font-extrabold h-11 text-[11px] shadow-lg rounded-xl transition-all hover:-translate-y-0.5">
                  <Share2 className="mr-2 w-4 h-4" /> Enviar WhatsApp
                </Button>
              </div>
            </div>
          )}

          {bloqueado && (
            <div className="mt-6 p-5 border border-orange-200 rounded-xl text-center bg-orange-50 animate-in fade-in slide-in-from-bottom-4">
              <p className="text-xl mb-1">🔐</p>
              <p className="font-bold text-slate-800 mb-3 text-sm">Limite Atingido</p>
              <Button asChild className="bg-[#25D366] hover:bg-[#1fb355] text-white font-bold w-full h-10 text-[11px]">
                <a href={lockWppUrl} target="_blank" rel="noreferrer">
                  <WhatsAppIcon className="w-4 h-4 mr-2" />
                  Dar andamento
                </a>
              </Button>
            </div>
          )}
        </div>

      </div>

      {/* Footer Contemplar */}
      <div className="absolute bottom-4 flex items-center justify-center space-x-2 z-10 pointer-events-none opacity-60">
        <p className="text-white/70 text-[11px] font-medium uppercase tracking-wider">
          Contemplar CRM • Área do Parceiro
        </p>
      </div>

    </div>
  );
}
