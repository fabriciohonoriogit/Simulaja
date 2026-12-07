import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/hooks/use-toast";
import { gerarPDF } from "@/lib/pdfGenerator";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Target,
  BarChart3,
  Shield,
  Clock,
  Anchor,
  Award,
  CircleDollarSign,
  TrendingDown,
  Calculator,
  Info,
  Send,
  FileText,
  Lock
} from "lucide-react";
import { WhatsAppIcon } from './SocialIcons';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { jsPDF } from "jspdf";

import { useProfile } from "@/hooks/useProfile";
import { useSimulador } from "@/hooks/useSimulador";
import { useSimuladorStore } from "@/stores/simuladorStore";
import { ResultadosSimulacao } from "./ResultadosSimulacao";
import { SimulacaoData } from "@/schemas/simulacao";
import { BannerGenerator } from "@/components/BannerGenerator";
import { BlackFridayBanner } from "@/components/BlackFridayBanner";
import { NatalCampaignBanner } from "@/components/NatalCampaignBanner";
import { isBlackFridayActive } from "@/utils/blackFridayTheme";
import { getActiveCampaignTheme } from "@/utils/campaignThemeManager";
import { generatePromoCardPDF } from "@/lib/promoCardPdfGenerator";
import { NotebookLMPresentation } from "@/components/NotebookLMPresentation";
import { VoicePodcastModal } from "@/components/admin/VoicePodcastModal";
import { BlackFridayPromptModal } from "@/components/BlackFridayPromptModal";
import { Sparkles } from "lucide-react";
import { generateNotebookLMPdfFromRef } from "@/utils/generateNotebookLMPdf";
import { CRMDrawer } from "@/components/admin/CRMDrawer";
import { supabase } from "@/integrations/supabase/client";
import { JarvisOrb } from "@/components/admin/JarvisOrb";
import { BlueParticlesBackground } from "@/components/BlueParticlesBackground";
import { Mic } from "lucide-react";

const sliderThumbStyles = `
  input[type=range].custom-slider {
    height: 38px;
    background: transparent !important;
  }
  input[type=range].custom-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 38px;
    height: 38px;
    background: linear-gradient(135deg, #FF7A00, #FFB800);
    border: 6px solid #ffffff;
    border-radius: 50%;
    cursor: grab;
    box-shadow: 0 5px 25px rgba(255, 122, 0, 0.5), inset 0 0 4px rgba(0,0,0,0.1);
    margin-top: -13px;
    transition: transform 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.15s ease;
  }
  input[type=range].custom-slider::-webkit-slider-thumb:hover {
    transform: scale(1.15);
    box-shadow: 0 8px 35px rgba(255, 122, 0, 0.7), inset 0 0 4px rgba(0,0,0,0.1);
  }
  input[type=range].custom-slider::-webkit-slider-thumb:active {
    cursor: grabbing;
    transform: scale(0.95);
  }
  input[type=range].custom-slider::-webkit-slider-runnable-track {
    width: 100%;
    height: 14px;
    cursor: pointer;
    border-radius: 7px;
    border: none;
  }
  input[type=range].custom-slider::-moz-range-thumb {
    width: 38px;
    height: 38px;
    background: #FF7A00;
    border: 6px solid #ffffff;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 5px 25px rgba(255, 122, 0, 0.5);
  }
  input[type=range].custom-slider::-moz-range-track {
    width: 100%;
    height: 14px;
    cursor: pointer;
    background: #e2e8f0;
    border-radius: 7px;
  }
`;

import { GrupoItem, Category, GRUPOS, CATEGORIAS, ESTATISTICAS_LANCES, GRUPO_CARACTERISTICAS, obterEstatisticasGrupo, MEDIA_LANCES_GRUPOS } from "@/constants/simulador";

const MAX_CONSULTAS = 5;

type HistItem = { credito: number; grupo: string; prazo: number; r50: number; nome: string; ts: string };


interface ConsortiumSimulatorProps {
  overrideConfig?: {
    categorias: Category[];
    grupos: Record<string, GrupoItem[]>;
  };
  isInternal?: boolean;
  onSimulateSubmit?: (leadData: {
    nome: string;
    celular: string;
    categoriaId: string;
    categoriaLabel: string;
    credito: number;
    prazo: number;
    r50: number;
    leadScoreValor: string;
  }) => void;
}


interface PainelGrupoProps {
  grupo: string;
  prazo: number;
  tx?: number;
  fr?: number;
  isPlanoGold?: boolean;
  estats?: any;
}

const PainelCaracteristicasGrupoInterno = ({
  grupo,
  prazo,
  tx,
  fr,
  isPlanoGold,
  estats
}: PainelGrupoProps) => {
  const c = GRUPO_CARACTERISTICAS[grupo];
  if (!c) return null;
  const mediaLance = MEDIA_LANCES_GRUPOS[grupo] || estats?.lanceMedia || null;
  const estatsLances = obterEstatisticasGrupo(grupo) || estats;
  const totalParticipantesAprox = c.prazoOriginal ? (c.prazoOriginal >= 180 ? 4500 : 2000) : 3000;
  const contemResolucao285 = c.caracteristicas?.includes("RESOLUÇAO 285") || c.caracteristicas?.includes("RESOLUÇÃO 285");

  return (
    <div className="mt-4 p-4 sm:p-5 rounded-2xl border border-blue-200 bg-white text-slate-800 shadow-md space-y-4">
      {/* Header do Grupo com Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0086FF] font-black text-sm shadow-xs">
            ⚙️
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              Grupo {c.grupo} {isPlanoGold && <span className="text-amber-600 text-xs">(PLANO GOLD)</span>}
            </h4>
            <p className="text-[10px] text-slate-500 font-medium">Informações Técnicas & Regras Oficiais do Grupo</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {c.status && (
            <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
              c.status === 'Formação' 
                ? 'bg-amber-50 text-amber-700 border-amber-200' 
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              ● {c.status}
            </span>
          )}
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0086FF] border border-blue-200">
            Reajuste: {c.reajuste}
          </span>
        </div>
      </div>

      {/* Grid 1: Participantes, Vagas & Assembleias */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-500">Vagas Disponíveis</p>
          <p className="text-sm font-black text-emerald-600 font-mono mt-0.5">
            {c.cotasVagas ? `${c.cotasVagas.toLocaleString('pt-BR')} cotas` : "Em formação"}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-500">Total Participantes</p>
          <p className="text-sm font-black text-[#0086FF] font-mono mt-0.5">
            {`~${totalParticipantesAprox.toLocaleString('pt-BR')} pessoas`}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-500">Assembleia Atual</p>
          <p className="text-sm font-black text-slate-900 font-mono mt-0.5">
            {c.numeroAssembleia ? `${c.numeroAssembleia}ª Assembleia` : "1ª Assembleia"}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 shadow-xs">
          <p className="text-[10px] uppercase font-bold text-slate-500">Próx. Assembleia</p>
          <p className="text-sm font-black text-amber-600 font-mono mt-0.5">
            {c.proximaAssembleia}
          </p>
        </div>
      </div>

      {/* Grid 2: Média de Lances & Contemplações */}
      <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 uppercase tracking-wider">
            <span>🎯</span> Média de Lances & Contemplações
          </div>
          <span className="text-[10px] font-bold text-slate-500">
            ~3 a 8 contemplações/mês
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white rounded-lg p-2 border border-blue-100 shadow-xs">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Menor Lance Histórico</span>
            <span className="text-xs font-black text-emerald-600 font-mono">
              {estatsLances?.lanceMenor ? `${estatsLances.lanceMenor.toFixed(1)}%` : (mediaLance ? `${(mediaLance * 0.7).toFixed(1)}%` : "32.5%")}
            </span>
          </div>

          <div className="bg-white rounded-lg p-2 border border-blue-300 shadow-xs">
            <span className="text-[9px] font-bold text-blue-700 uppercase block">Média de Lances</span>
            <span className="text-sm font-black text-[#0086FF] font-mono">
              {mediaLance ? `${mediaLance.toFixed(1)}%` : (estatsLances?.lanceMedia ? `${estatsLances.lanceMedia.toFixed(1)}%` : "52.0%")}
            </span>
          </div>

          <div className="bg-white rounded-lg p-2 border border-blue-100 shadow-xs">
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Maior Lance Registrado</span>
            <span className="text-xs font-black text-amber-600 font-mono">
              {estatsLances?.lanceMaior ? `${estatsLances.lanceMaior.toFixed(1)}%` : (mediaLance ? `${(mediaLance * 1.3).toFixed(1)}%` : "85.0%")}
            </span>
          </div>
        </div>
      </div>

      {/* Grid 3: Tipos de Lances & Ordem de Contemplação */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2 text-xs">
        <div>
          <p className="text-[10px] font-black uppercase text-amber-700 tracking-wider">Tipos de Lances & Ordem de Contemplação:</p>
          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
            {c.ordemContemplacao}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2 text-[11px]">
          <span className="px-2 py-0.5 rounded bg-blue-100/60 border border-blue-200 text-blue-800 font-medium">
            <strong>Opção Diluição:</strong> {c.opcaoDiluir}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-100/60 border border-emerald-200 text-emerald-800 font-medium">
            <strong>Prazo:</strong> {c.prazoRestante || prazo} de {c.prazoOriginal || prazo} meses
          </span>
          <span className="px-2 py-0.5 rounded bg-cyan-100/60 border border-cyan-200 text-cyan-800 font-medium">
            <strong>Taxas:</strong> Adm {c.taxaAdm ?? tx}% | F. Reserva {c.fundoReserva ?? fr}%
          </span>
        </div>
      </div>

      {/* Características & Regras Textuais */}
      {c.caracteristicas && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-[11px] text-slate-700 leading-relaxed">
          <p className="text-[10px] font-black uppercase text-slate-500 mb-1">Regras e Especificações do Grupo:</p>
          <p>{c.caracteristicas}</p>
        </div>
      )}

      {/* Alerta Resolução 285 se aplicável */}
      {contemResolucao285 && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-center gap-2">
          <span>⚠️</span>
          <span><strong>Resolução 285 Banco Central:</strong> Este grupo não permite alteração na data da 1ª assembleia.</span>
        </div>
      )}
    </div>
  );
};

const ConsortiumSimulator = ({ overrideConfig, isInternal, compact = false, onSimulateSubmit }: ConsortiumSimulatorProps) => {
  const { profile } = useProfile();
  const { toast } = useToast();
  
  const { categorias: hookCategorias, grupos: hookGrupos, isLoading } = useSimulador();
  const salvarSimulacao = useSimuladorStore((state) => state.salvarSimulacao);
  const historicoZustand = useSimuladorStore((state) => state.historico) || [];
  const [searchParams] = useSearchParams();
  const isBF = isBlackFridayActive();
  const campaignTheme = getActiveCampaignTheme();
  const isFestive = campaignTheme.id === "natal" || campaignTheme.id === "virada";
  const isNatal = campaignTheme.id === "natal";

  const dynamicCategorias = overrideConfig?.categorias || hookCategorias;
  const dynamicGrupos = overrideConfig?.grupos || hookGrupos;

  const [categoria, setCategoria] = useState("imovel");
  const pendingTargetCreditRef = useRef<number | null>(null);
  const nomeInputRef = useRef<HTMLInputElement>(null);
  const [highlightSimulator, setHighlightSimulator] = useState(false);

  useEffect(() => {
    const triggerHighlightAndFocus = () => {
      setHighlightSimulator(true);
      setTimeout(() => setHighlightSimulator(false), 1800);
      setTimeout(() => {
        nomeInputRef.current?.focus({ preventScroll: true });
      }, 450);
    };

    const handleCategorySelect = (e: Event) => {
      const customEvent = e as CustomEvent<{ categoryId: string; targetCredit?: number; focusInput?: boolean }>;
      const { categoryId, targetCredit, focusInput } = customEvent.detail || {};
      if (categoryId) {
        pendingTargetCreditRef.current = targetCredit ?? null;
        setCategoria(categoryId);
        setFilterPlanoGold(false);
        setPaymentMode("reduzido");
        if (focusInput) {
          triggerHighlightAndFocus();
        }
      }
    };

    const handleFocusInput = () => {
      triggerHighlightAndFocus();
    };

    window.addEventListener("select-simulator-category", handleCategorySelect);
    window.addEventListener("focus-simulator-input", handleFocusInput);
    return () => {
      window.removeEventListener("select-simulator-category", handleCategorySelect);
      window.removeEventListener("focus-simulator-input", handleFocusInput);
    };
  }, []);
  const [idx, setIdx] = useState(4);
  const [simNome, setSimNome] = useState("");
  const [simWpp, setSimWpp] = useState("");
  const [errNome, setErrNome] = useState(false);
  const [errWpp, setErrWpp] = useState(false);
  const [consultas, setConsultas] = useState(0);
  const [resultado, setResultado] = useState<GrupoItem | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const [simulationMode, setSimulationMode] = useState<"credit" | "installment">("credit");
  const [paymentMode, setPaymentMode] = useState<"linear" | "reduzido">("reduzido");
  const [filterPlanoGold, setFilterPlanoGold] = useState(false);
  
  const [lanceDinheiroPct, setLanceDinheiroPct] = useState(0);
  const [lanceEmbutidoPct, setLanceEmbutidoPct] = useState(25);
  const [parcelasContemplar, setParcelasContemplar] = useState(1);
  const [incluirComp, setIncluirComp] = useState(true);
  const [incluirSeguro, setIncluirSeguro] = useState(true);

  // Drag to scroll
  const scrollContainerRef = useRef<HTMLElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    const isInteractive = (e.target as HTMLElement).closest('button, input, a, textarea, select, label, .custom-slider');
    if (isInteractive) return;

    let container: HTMLElement | null = e.currentTarget as HTMLElement;
    while (container) {
      const style = window.getComputedStyle(container);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll' || container === document.documentElement) {
        break;
      }
      container = container.parentElement;
    }
    if (!container) container = document.documentElement;

    scrollContainerRef.current = container;
    setIsDragging(true);
    setStartY(e.pageY);
    setScrollTop(container.scrollTop);
  };

  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const y = e.pageY;
    const walk = (y - startY) * 1.5;
    scrollContainerRef.current.scrollTop = scrollTop - walk;
  };

  const resultRef = useRef<HTMLDivElement>(null);

  const [utmParams, setUtmParams] = useState({ origem: "", meio: "", campanha: "" });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setUtmParams({
      origem: params.get("utm_source") || "",
      meio: params.get("utm_medium") || "",
      campanha: params.get("utm_campaign") || "",
    });
  }, []);

  const rawLista = useMemo(() => {
    const list = dynamicGrupos[categoria] || [];
    if (!isInternal) {
      return list.filter(g => !g.isPlanoGold);
    }
    return list;
  }, [dynamicGrupos, categoria, isInternal]);

  const lista = useMemo(() => {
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
  }, [rawLista, filterPlanoGold, categoria]);

  const safeIdx = Math.min(idx, lista.length > 0 ? lista.length - 1 : 0);
  const _g = lista[safeIdx] || { grupo: "—", credito: 0, r50: 0, prazo: 0 };

  useEffect(() => {
    if (lista.length > 0) {
      if (pendingTargetCreditRef.current !== null) {
        const target = pendingTargetCreditRef.current;
        pendingTargetCreditRef.current = null;
        let bestIdx = 0;
        let bestDiff = Math.abs(lista[0].credito - target);
        for (let i = 1; i < lista.length; i++) {
          const diff = Math.abs(lista[i].credito - target);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
          }
        }
        setIdx(bestIdx);
      } else {
        setIdx(filterPlanoGold ? 0 : Math.min(4, lista.length - 1));
      }
    }
  }, [categoria, lista, filterPlanoGold]);

  const hasBothPlans = _g.r100 !== undefined && _g.r50 !== _g.r100;
  const effectiveMode: "linear" | "reduzido" = hasBothPlans ? paymentMode : "linear";
  const isLinear = effectiveMode === "linear";

  const txAtual = isLinear ? (_g.txLinear ?? _g.tx ?? 20) : (_g.tx5050 ?? _g.tx ?? 20);
  const frAtual = isLinear ? (_g.frLinear ?? _g.fr ?? 1) : (_g.fr5050 ?? _g.fr ?? 1);
  const saldoTotalContrato = _g.credito * (1 + (txAtual + frAtual) / 100);
  const valorSeguroMensal = _g.r50SemSeguro !== undefined 
    ? Number((_g.r50 - _g.r50SemSeguro).toFixed(2)) 
    : ((_g.credito * (_g.seguro ?? 0)) / 100);

  const g = {
    ..._g,
    prazo: isLinear && _g.prazoLinear ? _g.prazoLinear : _g.prazo,
    grupo: isLinear && _g.grupoLinear ? _g.grupoLinear : _g.grupo,
    r50: incluirSeguro ? _g.r50 : (_g.r50SemSeguro ?? (_g.r50 - valorSeguroMensal)),
    r100: _g.r100 !== undefined ? (incluirSeguro ? _g.r100 : (_g.r100SemSeguro ?? (_g.r100 - valorSeguroMensal))) : undefined,
    seguro: incluirSeguro ? _g.seguro : 0,
  };

  const fmt = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 });

  const fmtFull = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const mascaraWpp = (value: string) => {
    let v = value.replace(/\D/g, "");
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 7) v = v.replace(/(\d{2})(\d{5})(\d*)/, "($1) $2-$3");
    else if (v.length > 2) v = v.replace(/(\d{2})(\d*)/, "($1) $2");
    setSimWpp(v);
  };

  const pct = lista.length > 1 ? (safeIdx / (lista.length - 1)) * 100 : 0;

  const handleExportPDF = () => {
    const res = resultado || (isInternal ? g : null);
    if (!res) return;

    const resIsLinear = isLinear;
    const resTx = resIsLinear ? (res.txLinear ?? res.tx ?? 20) : (res.tx5050 ?? res.tx ?? 20);
    const resFr = resIsLinear ? (res.frLinear ?? res.fr ?? 1) : (res.fr5050 ?? res.fr ?? 1);
    const valParcela = isLinear ? (res.r100 ?? res.r50) : res.r50;

    const doc = generatePromoCardPDF({
      nomeCliente: simNome || "Cliente Especial",
      whatsappCliente: simWpp || "",
      segmento: dynamicCategorias.find((c) => c.id === categoria)?.label || categoria,
      grupo: String(resIsLinear ? (res.grupoLinear ?? res.grupo) : res.grupo),
      credito: res.credito,
      prazo: resIsLinear ? (res.prazoLinear ?? res.prazo) : res.prazo,
      tipoVenda: res.tipoVenda,
      tipoParcela: res.tipoVenda ? res.tipoVenda : (res.isPlanoGold ? (resIsLinear ? "Golden Linear" : "PLANO GOLD") : (resIsLinear ? "Linear" : "Reduzida 50%")),
      parcelaValor: valParcela,
      taxaAdm: resTx,
      fundoReserva: resFr,
      seguro: res.seguro,
      lanceDinheiroPct: lanceDinheiroPct > 0 ? lanceDinheiroPct : undefined,
      lanceEmbutidoPct: lanceEmbutidoPct > 0 ? lanceEmbutidoPct : undefined,
      lanceTotalRS: (lanceDinheiroPct > 0 || lanceEmbutidoPct > 0) ? (res.credito * (lanceDinheiroPct + lanceEmbutidoPct) / 100) : undefined,
      lanceTotalPct: (lanceDinheiroPct > 0 || lanceEmbutidoPct > 0) ? (lanceDinheiroPct + lanceEmbutidoPct) : undefined,
      prazoRestante: prazoRestante,
      proximaAssembleia: "25/11/2026",
      consultorNome: profile?.nome || searchParams.get("nome") || "O Especialista Consórcio",
      consultorTelefone: "41997925357",
    });

    const cleanNome = (simNome || "cliente").replace(/\s+/g, "_").toLowerCase();
    doc.save(`card_promocional_consorcio_${cleanNome}.pdf`);

    toast({
      title: "Card Promocional Baixado!",
      description: "O PDF no formato de card promocional exclusivo foi gerado com sucesso.",
    });
  };

  const notebookRef = useRef<HTMLDivElement>(null);
  const [isPodcastModalOpen, setIsPodcastModalOpen] = useState(false);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);

  const handleGerarApresentacaoLM = async () => {
    if (!notebookRef.current) return;

    toast({
      title: "Gerando Apresentação...",
      description: "Processando os slides executivos no estilo Notebook LM...",
    });

    await generateNotebookLMPdfFromRef(notebookRef.current, simNome);

    toast({
      title: "Apresentação Notebook LM Gerada!",
      description: "Estudo estratégico executivo em PDF baixado com sucesso.",
    });
  };

  const confirmarSimulacao = async () => {
    const nomeOk = simNome.trim().length > 0;
    const wppOk = simWpp.replace(/\D/g, "").length >= 10;
    setErrNome(!nomeOk);
    setErrWpp(!wppOk);
    if (!nomeOk || !wppOk) return;
    if (consultas >= MAX_CONSULTAS) { setBloqueado(true); return; }

    const novaConsulta = consultas + 1;
    setConsultas(novaConsulta);
    setResultado(g);

    const selectedInstallment = effectiveMode === "linear" ? (g.r100 ?? g.r50) : g.r50;
    // Salvar no estado global do Zustand
    const dadosParaSalvar: SimulacaoData = {
      valor_credito: g.credito,
      tipo: categoria as any,
      com_seguro: incluirSeguro,
      meses: effectiveMode === "linear" ? (g.prazoLinear ?? g.prazo) : g.prazo,
      grupo: effectiveMode === "linear" ? (g.grupoLinear ?? g.grupo) : g.grupo,
      taxa_adm: g.tx ?? 20,
      fundo_reserva: g.fr ?? 1,
      parcela: selectedInstallment,
    };
    salvarSimulacao(dadosParaSalvar);

    // Lead Score Logic
    let leadScoreValor = "baixo";
    if (g.credito >= 500000) leadScoreValor = "premium";
    else if (g.credito >= 200000) leadScoreValor = "alto";
    else if (g.credito >= 80000) leadScoreValor = "medio";

    if (onSimulateSubmit && !isInternal) {
      onSimulateSubmit({
        nome: simNome.trim(),
        celular: simWpp,
        categoriaId: categoria,
        categoriaLabel: dynamicCategorias.find(c => c.id === categoria)?.label || categoria,
        credito: g.credito,
        prazo: effectiveMode === "linear" ? (g.prazoLinear ?? g.prazo) : g.prazo,
        r50: selectedInstallment,
        leadScoreValor
      });
    }

    if (novaConsulta >= MAX_CONSULTAS) setTimeout(() => setBloqueado(true), 700);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 100);
  };

  const wppLockMsg = historicoZustand.map((h, i) => `${i + 1}. ${fmtFull(h.valor_credito)} — ${fmtFull(h.parcela)} / ${h.meses}m`).join("\n");
  const lockWppUrl = `https://wa.me/5541997925357?text=${encodeURIComponent("Olá! Fiz uma simulação no Simulador:\n\n" + wppLockMsg + "\n\nQuero atendimento personalizado!")}`;

  // Lance Cálculos
  const lDinheiroRS = g.credito * (lanceDinheiroPct / 100);
  const lEmbutidoRS = g.credito * (lanceEmbutidoPct / 100);
  const lanceTotalPct = lanceDinheiroPct + lanceEmbutidoPct;
  const lanceTotalRS = lDinheiroRS + lEmbutidoRS;
  const creditoDisponivel = g.credito - lEmbutidoRS;
  const estats = obterEstatisticasGrupo(g.grupo);

  const isSelectedLinear = effectiveMode === "linear";
  const selectedInstallment = isSelectedLinear ? (g.r100 ?? g.r50) : g.r50;

  const tx = isSelectedLinear ? (g.txLinear ?? g.tx ?? 20) : (g.tx5050 ?? g.tx ?? 20);
  const fr = isSelectedLinear ? (g.frLinear ?? g.fr ?? 1) : (g.fr5050 ?? g.fr ?? 1);
  const seguro = g.seguro ?? 0;
  const saldoDevedorBruto = g.credito + (g.credito * (tx / 100)) + (g.credito * (fr / 100));
  
  const saldoDevedorPosLance = saldoDevedorBruto - (parcelasContemplar * selectedInstallment) - lanceTotalRS;
  const prazoRestante = (isSelectedLinear ? (g.prazoLinear ?? g.prazo) : g.prazo) - parcelasContemplar;
  const parcelaPos = prazoRestante > 0 && saldoDevedorPosLance > 0 ? saldoDevedorPosLance / prazoRestante : 0;

  const handleGerarPDF = () => {
    gerarPDF({
      nomeCliente: simNome || 'Cliente',
      tipoAquisicao: dynamicCategorias.find(c => c.id === categoria)?.label || categoria,
      numGrupo: isSelectedLinear ? (g.grupoLinear ?? g.grupo) : g.grupo,
      credito: g.credito,
      taxaAdm: tx,
      fundoReserva: fr,
      seguro: seguro,
      prazo: isSelectedLinear ? (g.prazoLinear ?? g.prazo) : g.prazo,
      tipoParcela: g.tipoVenda ? g.tipoVenda : (g.isPlanoGold ? (isSelectedLinear ? 'Golden Linear' : 'PLANO GOLD') : (isSelectedLinear ? 'Linear' : 'Reduzida 50%')),
      parcelasContemplar: parcelasContemplar,
      lanceDinheiroPct: lanceDinheiroPct,
      lanceEmbutidoPct: lanceEmbutidoPct,
      lanceTotalRS: lanceTotalRS,
      lanceTotalPct: lanceTotalPct,
      valorParcela: g.r50,
      creditoDisponivel: creditoDisponivel,
      saldoDevedor: saldoDevedorPosLance > 0 ? saldoDevedorPosLance : saldoDevedorBruto,
      prazoRestante: prazoRestante,
      parcelaPosContemp: parcelaPos > 0 ? parcelaPos : g.r50,
      consultorNome: profile?.nome || searchParams.get("nome") || 'Fabricio Honório'
    });
  };

  const handleEnviarWpp = () => {
    const dataStr = new Date().toLocaleDateString('pt-BR');
    const segmentLabel = dynamicCategorias.find(c => c.id === categoria)?.label || categoria;
    
    let emojiBem = "🏠";
    if (categoria === "veiculo") emojiBem = "🚗";
    else if (categoria === "pesados") emojiBem = "🚛";
    else if (categoria === "servicos") emojiBem = "🎓";
    else if (categoria === "eletro") emojiBem = "💻";

    const isIm = categoria === 'imovel';
    const tipoParcelaStr = g.tipoVenda ? (isLinear ? g.tipoVenda : `👑 ${g.tipoVenda}`) : (g.isPlanoGold ? (isLinear ? '👑 Golden Linear' : '👑 PLANO GOLD') : (isLinear ? 'Linear' : 'Reduzida 50%'));
    const prazo = isSelectedLinear ? (g.prazoLinear ?? g.prazo) : g.prazo;
    const grupo = isSelectedLinear ? (g.grupoLinear ?? g.grupo) : g.grupo;
    const consultor = profile?.nome || searchParams.get("nome") || 'O Especialista Consórcio';

    const msg = [
      `📅 ${dataStr}`,
      ``,
      `👤 Cliente: ${simNome || 'Não informado'}`,
      `📋 SIMULAÇÃO DE CONSÓRCIO`,
      `─────────────────────────`,
      `${emojiBem} Bem: ${segmentLabel} | Grupo ${grupo}`,
      `💰 Carta de Crédito: ${fmt(g.credito)}`,
      `⏱️ Prazo: ${prazo} meses`,
      `👑 Tipo de Parcela: ${tipoParcelaStr}`,
      ``,
      `🚀 LANCE`,
      `─────────────────────────`,
      `💵 Dinheiro: ${lanceDinheiroPct}%`,
      `🔄 Embutido: ${lanceEmbutidoPct}%`,
      `🎯 Total do Lance: ${lanceTotalPct}% → ${fmt(lanceTotalRS)}`,
      ``,
      `📊 VALOR PARCELA`,
      `─────────────────────────`,
      `💵 Valor da Parcela Atual: ${fmt(selectedInstallment)}`,
      `💰 Crédito Disponível: ${fmt(creditoDisponivel)}`,
      `📉 Saldo Devedor: ${fmt(saldoDevedorPosLance > 0 ? saldoDevedorPosLance : saldoDevedorBruto)}`,
      `⏱️ Prazo Restante: ${prazoRestante} meses`,
      `📉 Parcela Pós-Contemplação: ${fmt(parcelaPos > 0 ? parcelaPos : selectedInstallment)}`,
      ``,
      `─────────────────────────`,
      `👨‍💼 Simulação realizada por ${consultor}`
    ].join('\n');

    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  };

  const simulatorRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  const handleGerarImagem = async () => {
    const bannerElement = document.getElementById("banner-generator-container") || bannerRef.current;
    
    if (!bannerElement) {
      toast({
        title: "Erro interno",
        description: `Ref null. DOM: ${!!document.getElementById('banner-generator-container')}. Res: ${!!resultado}. Body: ${!!document.body}.`,
        variant: "destructive"
      });
      return;
    }
    
    toast({
      title: "Gerando Imagem",
      description: "Aguarde, processando alta resolução...",
    });

    try {
      const { default: html2canvas } = await import("html2canvas");
      
      // Wait a bit to ensure the offscreen DOM is fully painted
      await new Promise(res => setTimeout(res, 300));
      
      const canvas = await html2canvas(bannerElement, { 
        scale: 2, 
        useCORS: true, 
        logging: false,
        backgroundColor: null
      });
      
      const link = document.createElement('a');
      link.download = `Simulacao_Banner_${simNome || 'Consorcio'}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({
        title: "Sucesso",
        description: "Imagem gerada com sucesso!",
      });
    } catch (err: any) {
      console.error(err);
      toast({
        title: "Erro",
        description: err?.message || "Não foi possível gerar a imagem.",
        variant: "destructive"
      });
    }
  };

  return (
    <div 
      className={`${compact ? 'w-full' : (isInternal ? 'min-h-screen bg-transparent text-slate-800' : 'min-h-screen bg-[#040B16]')} flex flex-col relative w-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      onMouseDown={handleMouseDown}
      onMouseLeave={handleMouseLeave}
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      <style>{sliderThumbStyles}</style>

      {/* Background Azul Magalu sólido */}
      {!compact && !isInternal && !isFestive && (
        <div className="absolute inset-0 bg-[#0055B8] z-0 pointer-events-none" />
      )}

      {/* Background Azul apenas fora do tema festivo */}
      {!compact && isInternal && !isFestive && (
        <div className="absolute inset-0 bg-[#0055B8] z-0 pointer-events-none overflow-hidden">
          <BlueParticlesBackground />
        </div>
      )}
      
      {/* Orbs/Particles in the background */}
      {!isInternal && !isFestive && (
        <div className="absolute inset-0 z-0 opacity-20 mix-blend-screen pointer-events-none scale-[1.5] sm:scale-125">
          <JarvisOrb state="idle" />
        </div>
      )}

      <section id="simulator" className={`relative z-10 flex-1 ${compact ? "p-0" : "py-6 sm:py-8"}`}>
        <div className={`w-full flex flex-col items-center ${compact ? 'max-w-full px-0' : (isInternal ? 'container mx-auto px-4 max-w-5xl' : 'container mx-auto px-4 max-w-2xl sm:max-w-3xl lg:max-w-4xl')}`}>
          
          {!compact && (
            <div className="relative flex flex-col items-center mb-4 animate-breathe w-full">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                {/* Core Glow */}
                <div className={`absolute inset-0 blur-xl rounded-full scale-125 ${isFestive ? "bg-[#991B1B]/25" : "bg-blue-500/20"}`} />
                
                {/* CSS Orbit Rings (Atoms) */}
                <div className={`absolute w-[180%] h-[65%] border rounded-[100%] animate-[spin_10s_linear_infinite] ${isFestive ? "border-rose-300/45" : "border-blue-400/35"}`} />
                <div className={`absolute w-[180%] h-[65%] border rounded-[100%] animate-[spin_15s_linear_infinite_reverse] ${isFestive ? "border-white/30" : "border-emerald-400/25"}`} />

                {/* Logo Image */}
                <img 
                  src="/icon-512.webp?v=natal2026" 
                  alt="Logo Contemplar" 
                  className={`h-11 sm:h-13 w-auto object-contain relative z-10 ${isFestive ? "drop-shadow-[0_4px_18px_rgba(153,27,27,0.35)]" : "drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]"}`} 
                />
              </div>

              <div className="flex flex-col items-center leading-tight mt-2 relative z-10">
                <span className="text-lg sm:text-xl tracking-widest font-black uppercase drop-shadow-md text-white">
                  CONTEMPLAR
                </span>
                <span className={`text-[11px] sm:text-xs tracking-[0.35em] font-bold -mt-0.5 ml-1 ${isFestive ? "text-rose-200 drop-shadow-md" : (isInternal ? "text-[#38bdf8] drop-shadow-sm" : "text-[#84CC16] drop-shadow-md")}`}>
                  {isNatal ? "SIMULADOR ESPECIAL DE NATAL" : "SIMULADOR ESPECIALISTA"}
                </span>
              </div>
            </div>
          )}

          {isBF && !compact && (
            <BlackFridayBanner className="w-full mb-6" />
          )}

          {!isBF && isFestive && !compact && (
            <NatalCampaignBanner className="w-full mb-6" />
          )}

          <div className="w-full relative">
            {isNatal && !compact && (
              <img
                src="/images/santa-hat-3d.webp"
                alt=""
                aria-hidden="true"
                className="absolute -top-7 -left-4 sm:-top-8 sm:-left-5 w-16 h-16 sm:w-20 sm:h-20 -rotate-12 object-contain z-30 pointer-events-none select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
              />
            )}
            <div ref={simulatorRef} className={`w-full bg-[#FAF9F5] rounded-[22px] shadow-lg relative z-10 transition-all duration-500 ${highlightSimulator ? "ring-4 ring-[#0050DC]/50 shadow-2xl" : ""} ${isFestive && !compact ? "border-2 border-[#991B1B] shadow-black/35" : "shadow-blue-500/10 border-2 border-blue-200/80"} ${compact ? "p-3 sm:p-5" : "p-5 sm:p-8"}`}>
            {compact && isBF && (
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600/20 via-cyan-500/20 to-amber-500/20 border border-cyan-400/40 flex items-center justify-between text-[11px] font-black uppercase text-cyan-800">
                <span>🔥 Black das Blacks Consórcio Magalu</span>
                <span className="text-amber-600 font-mono">50/50 Ativo</span>
              </div>
            )}
            <div className={isInternal ? "grid grid-cols-1 md:grid-cols-2 gap-8" : ""}>
              
              {/* ESQUERDA: Controles da Simulação */}
              <div className="flex flex-col w-full justify-center">
            <div className="flex justify-center mb-5">
              <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                <button 
                  onClick={() => setSimulationMode('credit')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all ${simulationMode === 'credit' ? 'bg-[#0f2044] text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Por valor a conquistar
                </button>
                <button 
                  onClick={() => setSimulationMode('installment')}
                  className={`px-3 py-1.5 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all ${simulationMode === 'installment' ? 'bg-[#0f2044] text-white shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  Mensalidade
                </button>
              </div>
            </div>

            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1 text-center">
              {simulationMode === "credit" ? "Quanto você quer conquistar?" : "Quanto você pode investir por mês?"}
            </p>
            <div className="text-center mb-5">
              <span className="text-sm font-bold mr-1 text-slate-400">R$</span>
              <span className="text-3xl sm:text-4xl font-black text-[#0f2044]">
                {simulationMode === "credit" ? g.credito.toLocaleString("pt-BR") : selectedInstallment.toLocaleString("pt-BR")}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={lista.length - 1}
              step={1}
              value={safeIdx}
              onChange={(e) => setIdx(Number(e.target.value))}
              className="custom-slider w-full h-3 rounded-full cursor-pointer appearance-none mb-2"
              style={{
                background: `linear-gradient(to right, #FF7A00 0%, #FF7A00 ${pct}%, #e2e8f0 ${pct}%, #e2e8f0 100%)`,
              }}
            />
            <div className={`flex justify-between text-[9px] font-black text-muted-foreground/50 ${compact ? 'mb-2' : 'mb-8'} uppercase tracking-widest`}>
              <span className="bg-slate-100 px-2 py-0.5 rounded">
                {lista.length > 0 && (simulationMode === "credit" 
                  ? `MIN: R$ ${lista[0].credito.toLocaleString("pt-BR")}` 
                  : `MIN: R$ ${((effectiveMode === "linear" ? (lista[0].r100 ?? lista[0].r50) : lista[0].r50) - (incluirSeguro ? 0 : (lista[0].credito * (lista[0].seguro ?? 0)) / 100)).toLocaleString("pt-BR", {maximumFractionDigits:0})}`)}
              </span>
              <span className="bg-slate-100 px-2 py-0.5 rounded">
                {lista.length > 0 && (simulationMode === "credit" 
                  ? `MÁX: R$ ${lista[lista.length - 1].credito.toLocaleString("pt-BR")}` 
                  : `MÁX: R$ ${((effectiveMode === "linear" ? (lista[lista.length - 1].r100 ?? lista[lista.length - 1].r50) : lista[lista.length - 1].r50) - (incluirSeguro ? 0 : (lista[lista.length - 1].credito * (lista[lista.length - 1].seguro ?? 0)) / 100)).toLocaleString("pt-BR", {maximumFractionDigits:0})}`)}
              </span>
            </div>

            {(() => {
              if (!hasBothPlans) return null;
              return (
                <div className={`flex justify-center ${compact ? "mb-2 sm:mb-3" : "mb-5"} animate-in fade-in zoom-in-95 duration-200`}>
                  <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-200">
                    <button 
                      onClick={() => {
                        setFilterPlanoGold(false);
                        setPaymentMode('reduzido');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${!filterPlanoGold && effectiveMode === 'reduzido' ? 'bg-[#0066CC] text-white shadow-[0_4px_12px_rgba(0,102,204,0.35)]' : 'text-slate-500 hover:text-[#0055B8] hover:shadow-sm'}`}
                    >
                      Reduzido (50%)
                    </button>
                    <button 
                      onClick={() => {
                        setFilterPlanoGold(false);
                        setPaymentMode('linear');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${!filterPlanoGold && effectiveMode === 'linear' ? 'bg-[#0066CC] text-white shadow-[0_4px_12px_rgba(0,102,204,0.35)]' : 'text-slate-500 hover:text-[#0055B8] hover:shadow-sm'}`}
                    >
                      Linear
                    </button>
                    {categoria === 'imovel' && isInternal && (
                      <button 
                        onClick={() => {
                          setFilterPlanoGold(true);
                          setPaymentMode('reduzido');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all duration-200 ${filterPlanoGold ? 'bg-amber-500 text-white shadow-sm' : 'text-amber-500 hover:bg-amber-50'}`}
                      >
                        ✨ Plano Gold
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className={`flex flex-wrap gap-1.5 justify-center ${compact ? "mb-2 sm:mb-3" : "mb-5"}`}>
              {dynamicCategorias.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setCategoria(cat.id);
                    setFilterPlanoGold(false);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${categoria === cat.id
                    ? 'bg-[#0066CC] text-white border-[#0066CC] shadow-[0_4px_12px_rgba(0,102,204,0.35)]' 
                    : 'bg-white text-slate-600 border-slate-200 shadow-sm hover:shadow-md hover:border-[#0086FF] hover:text-[#0055B8]'
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12px]">{cat.icon}</span>
                    {cat.label}
                  </div>
                </button>
              ))}
            </div>

              <div className="mt-2 w-full max-w-[400px] mx-auto">
                {lista[safeIdx]?.seguro ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <label
                        htmlFor="chk-seguro"
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: '6px',
                          cursor: 'pointer', userSelect: 'none',
                          fontSize: '12px', fontWeight: 800,
                          color: incluirSeguro ? '#15803d' : '#475569',
                          background: incluirSeguro ? '#f0fdf4' : '#f8fafc',
                          border: `1.5px solid ${incluirSeguro ? '#86efac' : '#cbd5e1'}`,
                          borderRadius: '999px', padding: '6px 14px',
                          transition: 'all 0.2s',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                        }}
                      >
                        <input
                          id="chk-seguro"
                          type="checkbox"
                          checked={incluirSeguro}
                          onChange={() => setIncluirSeguro(!incluirSeguro)}
                          style={{
                            width: '14px', height: '14px',
                            accentColor: '#16a34a', cursor: 'pointer', flexShrink: 0
                          }}
                        />
                        <Shield style={{ width: '13px', height: '13px', flexShrink: 0 }} />
                        {incluirSeguro ? 'Com Seguro de Vida' : 'Sem Seguro'}
                      </label>
                    </div>
                    <p style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
                      {incluirSeguro 
                        ? `(Sem seguro: ${fmtFull(selectedInstallment - valorSeguroMensal)})` 
                        : `(Com seguro: ${fmtFull(selectedInstallment + valorSeguroMensal)})`
                      }
                    </p>
                  </div>
                ) : null}
                <div className={`rounded-2xl ${compact ? "p-3 sm:p-4 mb-3" : "p-5 mb-5"} text-center relative overflow-hidden shadow-lg border-2 ${
                  isBF 
                    ? "border-cyan-400/90 bg-slate-50 shadow-[0_0_25px_rgba(0,229,255,0.2)]" 
                    : "border-blue-200 bg-[#F0F7FF]"
                }`}>
                  <div className={`absolute top-0 left-0 right-0 h-[4px] ${
                    isBF ? "bg-cyan-500" : "bg-[#F58220]"
                  }`} />
                  <p className={`text-[0.65rem] font-black uppercase tracking-widest mb-1.5 inline-block px-3 py-0.5 rounded-full shadow-sm ${isBF ? "bg-cyan-700 text-white flex items-center justify-center gap-1.5 flex-wrap" : "bg-[#F58220] text-white"}`}>
                    {isBF && <span className="text-amber-300 font-extrabold mr-1">🔥 BLACK DAS BLACKS MAGALU ·</span>}
                    {g.isPlanoGold ? (isLinear ? "Plano Golden Linear" : (g.tipoVenda ?? "PLANO GOLD")) : (isLinear ? "Parcela Linear" : "Parcela reduzida 50%")} <span className="font-semibold opacity-95">· {g.isPlanoGold ? "golden" : (isLinear ? "integral" : "até a contemplação")}</span>
                  </p>
                  <p className={`${compact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"} font-black font-mono drop-shadow-sm text-[#0055B8]`}>
                    {fmtFull(selectedInstallment)}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-3">
                    {[
                      { label: "Crédito", value: fmt(g.credito) },
                      { label: "Prazo", value: `${isLinear ? (g.prazoLinear ?? g.prazo) : g.prazo} meses` },
                      { label: "Grupo", value: isLinear ? (g.grupoLinear ?? g.grupo) : g.grupo },
                      { label: "Plano", value: g.tipoVenda ? g.tipoVenda : (g.isPlanoGold ? (isLinear ? "Golden Linear" : "PLANO GOLD") : (isLinear ? "Linear" : "50/50")) },
                      ...(isInternal && tx !== undefined ? [{ label: "Tx Adm", value: `${tx}%` }] : []),
                      ...(isInternal && fr !== undefined ? [{ label: "F. Reserva", value: `${fr}%` }] : [])
                    ].map((m) => (
                      <div key={m.label} className="bg-white rounded-xl py-2 px-1.5 text-center border border-blue-100 shadow-sm hover:shadow-md transition-all">
                        <p className="text-[0.55rem] font-bold uppercase tracking-wider mb-0.5 text-slate-500 truncate">{m.label}</p>
                        <p className="text-xs font-black text-slate-800 font-mono truncate">{m.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Características completas exibidas no CRM interno */}
                {isInternal && (
                  <PainelCaracteristicasGrupoInterno
                    grupo={isLinear ? (g.grupoLinear ?? g.grupo) : g.grupo}
                    prazo={isLinear ? (g.prazoLinear ?? g.prazo) : g.prazo}
                    tx={tx}
                    fr={fr}
                    isPlanoGold={g.isPlanoGold}
                    estats={estats}
                  />
                )}
              </div>

              </div> {/* FIM COLUNA ESQUERDA */}

              {/* DIREITA: Resultados & Ações (No CRM) */}
              <div className={`flex flex-col w-full ${isInternal ? 'bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm' : ''}`}>
                {isInternal && (
                  <>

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

                    {/* Estatísticas de Contemplação e Probabilidade */}
                    <div className="mt-3 pt-3 border-t border-[#d8e0ee]/60 space-y-2">
                      {estats ? (
                        <>
                          <div className="flex justify-between items-center text-[10px] text-muted-foreground font-semibold">
                            <span>Mínimo: <span className="text-[#122040] font-bold">{estats.lanceMenor.toFixed(1)}%</span></span>
                            <span>Média: <span className="text-[#122040] font-bold">{estats.lanceMedia.toFixed(1)}%</span></span>
                            <span>Máximo: <span className="text-[#122040] font-bold">{estats.lanceMaior.toFixed(1)}%</span></span>
                          </div>

                          {lanceTotalPct > 0 && (() => {
                            let probLabel = "Baixa";
                            let probColor = "text-red-600 bg-red-50 border-red-200";
                            let progressColor = "bg-red-500";
                            let percentOfMax = Math.min(100, (lanceTotalPct / estats.lanceMaior) * 100);

                            if (lanceTotalPct >= estats.lanceMaior) {
                              probLabel = "Muito Alta";
                              probColor = "text-green-700 bg-green-50 border-green-200";
                              progressColor = "bg-green-600";
                            } else if (lanceTotalPct >= estats.lanceMedia) {
                              probLabel = "Alta";
                              probColor = "text-emerald-600 bg-emerald-50 border-emerald-200";
                              progressColor = "bg-emerald-500";
                            } else if (lanceTotalPct >= estats.lanceMenor) {
                              probLabel = "Média";
                              probColor = "text-amber-600 bg-amber-50 border-amber-200";
                              progressColor = "bg-amber-500";
                            }

                            return (
                              <div className={`p-2.5 rounded-lg border text-xs font-medium space-y-1.5 ${probColor}`}>
                                <div className="flex justify-between items-center">
                                  <span className="flex items-center gap-1">
                                    {probLabel === "Muito Alta" || probLabel === "Alta" ? "🎯" : probLabel === "Média" ? "⚡" : "⚠️"} 
                                    Probabilidade: <strong>{probLabel}</strong>
                                  </span>
                                  <span className="font-bold">{lanceTotalPct.toFixed(1)}%</span>
                                </div>
                                
                                {/* Mini barra de progresso visual */}
                                <div className="w-full bg-slate-200/60 rounded-full h-1.5 overflow-hidden">
                                  <div className={`h-full rounded-full transition-all duration-300 ${progressColor}`} style={{ width: `${percentOfMax}%` }} />
                                </div>
                                
                                <p className="text-[10px] opacity-90 leading-tight">
                                  {lanceTotalPct >= estats.lanceMenor 
                                    ? `O lance ofertado (${lanceTotalPct.toFixed(1)}%) supera o lance mínimo histórico de ${estats.lanceMenor.toFixed(1)}% deste grupo.`
                                    : `O lance ofertado (${lanceTotalPct.toFixed(1)}%) está abaixo do mínimo histórico de ${estats.lanceMenor.toFixed(1)}% necessário para contemplação.`
                                  }
                                </p>
                              </div>
                            );
                          })()}
                        </>
                      ) : (
                        <div className="text-[10px] text-muted-foreground bg-slate-50 p-2 rounded border border-[#d8e0ee]/50 text-center italic">
                          ℹ️ Sem dados de contemplação cadastrados no sistema para o Grupo {g.grupo}.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-[12px] p-4 mb-4 relative overflow-hidden" style={{ background: "linear-gradient(160deg, #0c1a30 0%, #122040 100%)", border: "1px solid rgba(26,64,128,0.4)", boxShadow: "0 6px 30px rgba(6,15,30,0.2)" }}>
                  <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: "linear-gradient(90deg, #1a4080, #e8aa20, #f5c842, #e8aa20, #1a4080)" }} />
                  <p className="text-[0.6rem] font-bold tracking-[0.15em] uppercase text-white/90 mb-3 flex items-center gap-1.5">
                    <span className="text-sm opacity-90">✅</span> Resultados da Simulação
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white/5 border border-white/10 rounded-md p-2.5 text-center transition-all hover:bg-white/10" style={{ background: "rgba(200,144,10,0.12)", borderColor: "rgba(200,144,10,0.3)" }}>
                      <p className="text-[0.5rem] font-bold tracking-wider uppercase text-white/60 mb-0.5">Parcela Pós-Contemplação</p>
                      <p className="text-base sm:text-lg font-bold font-mono text-[#f5c842]">{fmt(parcelaPos > 0 ? parcelaPos : g.r50)}</p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-md p-2 text-center transition-all hover:bg-white/10">
                      <p className="text-[0.5rem] font-bold tracking-wider uppercase text-white/60 mb-0.5">Crédito Disponível</p>
                      <p className="text-xs font-medium font-mono text-white/90">{fmt(creditoDisponivel)}</p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-md p-2 text-center transition-all hover:bg-white/10">
                      <p className="text-[0.5rem] font-bold tracking-wider uppercase text-white/60 mb-0.5">Saldo Devedor</p>
                      <p className="text-xs font-medium font-mono text-white/90">{fmt(saldoDevedorPosLance > 0 ? saldoDevedorPosLance : saldoDevedorBruto)}</p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-md p-2 text-center transition-all hover:bg-white/10">
                      <p className="text-[0.5rem] font-bold tracking-wider uppercase text-white/60 mb-0.5">Prazo Restante</p>
                      <p className="text-xs font-medium font-mono text-white/90">{prazoRestante} x</p>
                    </div>
                  </div>
                </div>

                {/* BLOCO DE AÇÕES EXECUTIVAS COM 3D DEPTH & ZERO TEXT OVERFLOW */}
                <div className="space-y-2.5 mb-6">
                  {/* Linha 1: Ações Principais */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      onClick={handleExportPDF}
                      className="w-full py-3 px-2 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-slate-700/50 shadow-[0_8px_20px_-4px_rgba(15,23,42,0.5)]"
                      style={{ background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)" }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-slate-300">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                      </svg>
                      <span className="truncate">PDF Proposta</span>
                    </button>

                    <button
                      onClick={handleGerarImagem}
                      className="w-full py-3 px-2 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-orange-400/30 shadow-[0_8px_20px_-4px_rgba(255,107,0,0.4)]"
                      style={{ background: "linear-gradient(135deg, #FF6B00 0%, #E65100 100%)" }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-orange-100">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span className="truncate">Imagem HD</span>
                    </button>

                    <button
                      onClick={handleEnviarWpp}
                      className="w-full py-3 px-2 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-emerald-400/30 shadow-[0_8px_20px_-4px_rgba(5,150,105,0.4)]"
                      style={{ background: "linear-gradient(135deg, #059669 0%, #047857 100%)" }}
                    >
                      <WhatsAppIcon className="w-4 h-4 shrink-0 text-emerald-100" />
                      <span className="truncate">WhatsApp</span>
                    </button>
                  </div>

                  {/* Linha 2 (Apenas Simulador Interno): Ferramentas IA Executivas */}
                  <div className="space-y-2 mb-2">
                    <div className={`grid ${isInternal ? "grid-cols-3" : "grid-cols-1"} gap-2.5`}>
                      {isInternal && (
                        <>
                          <button
                            onClick={handleGerarApresentacaoLM}
                            className="w-full py-3 px-3 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-amber-300 flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-amber-500/50 shadow-[0_8px_20px_-4px_rgba(245,158,11,0.3)] group"
                            style={{ background: "linear-gradient(135deg, #0B132B 0%, #1C2541 100%)" }}
                            title="Gerar Estudo Estratégico em PDF no estilo Notebook LM"
                          >
                            <svg className="w-4 h-4 shrink-0 text-amber-400 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                              <path d="M12 6h4" />
                              <path d="M12 10h4" />
                            </svg>
                            <span className="whitespace-nowrap">Apresentação LM</span>
                          </button>

                          <button
                            onClick={() => setIsPodcastModalOpen(true)}
                            className="w-full py-3 px-3 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-emerald-500/50 shadow-[0_8px_20px_-4px_rgba(16,185,129,0.3)] group"
                            style={{ background: "linear-gradient(135deg, #064E3B 0%, #022C22 100%)" }}
                            title="Gerar Podcast Executivo com Voz Clonada Voicebox"
                          >
                            <Mic className="w-4 h-4 shrink-0 text-emerald-400 group-hover:scale-110 transition-transform" />
                            <span className="truncate">Podcast Voice</span>
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setIsPromptModalOpen(true)}
                        className="w-full py-3 px-2 rounded-xl text-[0.7rem] font-extrabold uppercase tracking-wider text-cyan-200 flex items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.97] border border-cyan-400/50 shadow-[0_8px_20px_-4px_rgba(0,229,255,0.3)] group"
                        style={{ background: "linear-gradient(135deg, #030712 0%, #082f49 100%)" }}
                        title="Ver Prompts de IA oficiais da campanha Black das Blacks (Midjourney / Flux / DALL-E)"
                      >
                        <Sparkles className="w-3.5 h-3.5 shrink-0 text-pink-400 group-hover:rotate-12 transition-transform" />
                        <span className="truncate">Prompt IA 🎨</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-200 mb-5" />
                  </>
                )}

                <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 ${compact ? 'mb-2.5 mt-1' : 'mb-4 mt-2'}`}>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-[16px] w-[16px] text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </div>
                    <input 
                      ref={nomeInputRef}
                      placeholder="Seu nome completo *" 
                      value={simNome} 
                      onChange={e => { setSimNome(e.target.value); setErrNome(false); }}
                      className={`w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs focus:border-[#0D214F] outline-none shadow-sm ${errNome ? "border-red-400" : ""}`}
                    />
                  </div>
                  
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-[16px] w-[16px] text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>
                    </div>
                    <input 
                      placeholder="Seu WhatsApp *" 
                      value={simWpp} 
                      onChange={e => { mascaraWpp(e.target.value); setErrWpp(false); }}
                      className={`w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs focus:border-[#0D214F] outline-none shadow-sm ${errWpp ? "border-red-400" : ""}`}
                    />
                  </div>
                </div>

                <div className={`flex items-center gap-2 text-xs text-muted-foreground ${compact ? 'mb-2.5' : 'mb-4'} ${isInternal ? 'justify-center' : ''}`}>
                  <Clock className="w-3.5 h-3.5 text-primary opacity-75" />
                  {isInternal ? "Finalizar simulação" : "Em segundos você verá sua estratégia."}
                </div>

                <button
                  onClick={confirmarSimulacao}
                  disabled={bloqueado}
                  className={`w-full ${compact ? 'py-3' : 'py-3.5'} rounded-xl text-sm font-black uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed text-white active:scale-95 ${isInternal ? 'bg-[#0066CC] hover:bg-[#0055B8] shadow-[0_6px_18px_rgba(0,102,204,0.35)] hover:shadow-[0_8px_22px_rgba(0,102,204,0.45)]' : 'bg-[#F58220] hover:bg-[#D96508] shadow-[0_6px_18px_rgba(245,130,32,0.4)] hover:shadow-[0_8px_24px_rgba(245,130,32,0.55)]'}`}
                >
                  <ArrowRight className="w-4 h-4" />
                  {isInternal ? "Registrar Simulação" : "Ver Estratégia"}
                </button>
                
                {!isInternal && (
                  <div className="mt-3 flex flex-col items-center gap-1">
                    <p className="text-[10px] font-bold text-[#FF7A00] uppercase tracking-widest">
                      Leva menos de 30 segundos
                    </p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3 text-emerald-400" />
                      <span>Dados 100% protegidos pela LGPD. Sem spam.</span>
                    </p>
                  </div>
                )}
                
              </div> {/* FIM COLUNA DIREITA */}
            </div> {/* FIM GRID DA SECTION */}

            {resultado && (
              <div ref={resultRef} className="rounded-[18px] p-0 mt-8 animate-fade-in overflow-hidden border-2 border-primary bg-card shadow-xl">
                <div className="bg-primary p-4 text-white">
                  <div className="text-[0.6rem] uppercase tracking-[0.15em] mb-1 font-bold flex items-center justify-between opacity-80">
                    <span>PROPOSTA GERADA PELO CONSULTOR</span>
                    <CheckCircle2 className="w-3 h-3 text-green-400" />
                  </div>
                  <h3 className="text-lg font-bold">Simulação Detalhada</h3>
                </div>
                
                <div className="p-5 space-y-4">
                  <div className="bg-[#F0F7FF] border-2 border-blue-200 rounded-xl p-4 text-center shadow-sm">
                    <span className="inline-block px-3 py-0.5 rounded-full bg-[#F58220] text-white text-[0.65rem] uppercase tracking-wider mb-1.5 font-bold shadow-sm">{isLinear ? "Parcela Linear (Integral)" : "Parcela Reduzida (50%)"}</span>
                    <p className="text-3xl font-black text-[#0055B8]" style={{ fontFamily: "monospace" }}>{fmtFull(isLinear ? (resultado.r100 ?? resultado.r50) : resultado.r50)}</p>
                    <p className="text-[0.6rem] text-[#0066CC] mt-1 uppercase font-medium">{isLinear ? "Investimento planejado" : "Investimento inteligente até a contemplação"}</p>
                  </div>

                  <div className={`grid gap-3 ${isInternal && (resultado.tx !== undefined || resultado.fr !== undefined) ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
                    <div className="bg-muted/50 rounded-xl p-3 text-center border border-border">
                      <p className="text-[0.6rem] uppercase font-bold text-muted-foreground mb-1">Crédito</p>
                      <p className="text-lg font-bold text-foreground">{fmtFull(resultado.credito)}</p>
                    </div>
                    <div className="bg-muted/50 rounded-xl p-3 text-center border border-border">
                      <p className="text-[0.6rem] uppercase font-bold text-muted-foreground mb-1">Prazo</p>
                      <p className="text-lg font-bold text-foreground">{isLinear ? (resultado.prazoLinear ?? resultado.prazo) : resultado.prazo} meses</p>
                    </div>
                    {isInternal && resultado.tx !== undefined && (
                      <div className="bg-muted/50 rounded-xl p-3 text-center border border-border">
                        <p className="text-[0.6rem] uppercase font-bold text-muted-foreground mb-1 whitespace-nowrap">Taxa Adm</p>
                        <p className="text-lg font-bold text-foreground">{resultado.tx}%</p>
                      </div>
                    )}
                    {isInternal && resultado.fr !== undefined && (
                      <div className="bg-muted/50 rounded-xl p-3 text-center border border-border">
                        <p className="text-[0.6rem] uppercase font-bold text-muted-foreground mb-1 whitespace-nowrap">F. Reserva</p>
                        <p className="text-lg font-bold text-foreground">{resultado.fr}%</p>
                      </div>
                    )}
                  </div>

                  {/* Características completas exibidas no CRM interno */}
                  {isInternal && (
                    <PainelCaracteristicasGrupoInterno
                      grupo={isLinear ? (resultado.grupoLinear ?? resultado.grupo) : resultado.grupo}
                      prazo={isLinear ? (resultado.prazoLinear ?? resultado.prazo) : resultado.prazo}
                      tx={resultado.tx}
                      fr={resultado.fr}
                      isPlanoGold={resultado.isPlanoGold}
                      estats={estats}
                    />
                  )}

                  {(lanceDinheiroPct > 0 || lanceEmbutidoPct > 0) && (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="w-4 h-4 text-blue-600" />
                        <span className="text-[0.7rem] font-bold text-blue-800 uppercase">Estratégia de Lance</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-bold text-blue-900">
                        <span>Total do Lance ({lanceDinheiroPct + lanceEmbutidoPct}%)</span>
                        <span>{fmtFull(resultado.credito * (lanceDinheiroPct + lanceEmbutidoPct) / 100)}</span>
                      </div>
                    </div>
                  )}

                  {incluirComp && (
                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center gap-2 mb-3">
                        <Calculator className="w-4 h-4 text-secondary" />
                        <span className="text-[0.7rem] font-bold text-foreground uppercase">Comparativo com Financiamento</span>
                      </div>
                      
                      {(() => {
                        const isIm = categoria === 'imovel';
                        const taxaM = isIm ? 0.00887 : 0.025;
                        const resPrazo = isLinear ? (resultado.prazoLinear ?? resultado.prazo) : resultado.prazo;
                        const pmtF = resultado.credito * taxaM / (1 - Math.pow(1 + taxaM, -resPrazo));
                        const parcelaAtual = isLinear ? (resultado.r100 ?? resultado.r50) : resultado.r50;
                        return (
                          <div className="space-y-2">
                            <div className="flex justify-between text-[11px] text-muted-foreground">
                              <span>Parcela Banco (Price)</span>
                              <span className="font-mono line-through opacity-70">~ {fmtFull(pmtF)}</span>
                            </div>
                            <div className="flex justify-between text-[11px] font-bold text-[#16a34a] bg-green-50 p-2 rounded-lg">
                              <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Sua Parcela Aqui</span>
                              <span className="font-mono">{fmtFull(parcelaAtual)}</span>
                            </div>
                            <div className="flex justify-between text-[12px] font-black text-blue-900 border-t border-dashed border-border pt-2">
                              <span>Economia Mensal:</span>
                              <span className="text-lg">+{fmtFull(pmtF - parcelaAtual)}</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  <div className="pt-2 text-center text-[0.7rem] text-muted-foreground bg-muted/30 p-2 rounded-lg">
                    Para condições especiais e lances personalizados <strong className="text-secondary">fale com o especialista ✉️</strong>
                  </div>

                  <div className={`grid gap-2 pt-4 border-t border-border mt-4 ${isInternal ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
                    <button
                      onClick={handleEnviarWpp}
                      className="py-3 px-2 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-lg transition-all"
                    >
                      <WhatsAppIcon className="w-4 h-4 shrink-0" />
                      <span className="inline-block">Enviar</span>
                    </button>
                    <button
                      onClick={handleExportPDF}
                      className="py-3 px-2 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 bg-secondary hover:bg-secondary/90 text-white shadow-lg transition-all"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>PDF Proposta</span>
                    </button>
                    <button
                      onClick={handleGerarImagem}
                      className="py-3 px-2 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 bg-[#FF7A00] hover:bg-[#FF8B1F] text-white shadow-lg transition-all"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <polyline points="21 15 16 10 5 21" />
                      </svg>
                      <span>Imagem</span>
                    </button>
                    <button
                      onClick={() => {
                        const orgId = searchParams.get("org") || searchParams.get("organizacao_id") || profile?.organizacao_id;
                        let url = `/pre-cadastro`;
                        const params = new URLSearchParams();
                        if (orgId) params.append("org", orgId);
                        if (g?.credito) params.append("valor", String(g.credito));
                        if (categoria) params.append("segmento", categoria);
                        if (params.toString()) url += `?${params.toString()}`;
                        window.open(url, "_blank");
                      }}
                      className="py-3 px-2 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-lg transition-all"
                      title="Abrir Ficha de Pré-Cadastro para Contrato"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>Pré-Cadastro</span>
                    </button>
                    {isInternal && (
                      <button
                        onClick={handleGerarApresentacaoLM}
                        className="py-3 px-2 rounded-[10px] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#0d1b2a] via-[#1b263b] to-[#0f172a] hover:from-[#1b263b] hover:to-[#1e293b] text-white shadow-lg border border-amber-500/40 transition-all group"
                        title="Gerar Estudo Estratégico em PDF no estilo Notebook LM"
                      >
                        <svg className="w-4 h-4 shrink-0 text-amber-400 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                          <path d="M12 6h4" />
                          <path d="M12 10h4" />
                        </svg>
                        <span className="whitespace-nowrap">Apresentação LM</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {historicoZustand.length > 0 && (
              <div className="mt-4">
                <p className="text-[0.64rem] font-bold tracking-[0.1em] uppercase mb-2 text-muted-foreground">Suas simulações (Zustand)</p>
                {historicoZustand.slice(0, 3).map((h, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-[10px] mb-1.5 flex-wrap gap-2 bg-card border border-border" style={{ borderLeft: "3px solid hsl(var(--secondary))" }}>
                    <div>
                      <p className="font-bold text-sm text-foreground">{fmt(h.valor_credito)}</p>
                      <p className="text-[0.67rem] text-muted-foreground">Grupo {h.grupo} · {h.meses} meses · {new Date(h.data_simulacao).toLocaleTimeString("pt-BR")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm" style={{ fontFamily: "monospace", color: "#16a34a" }}>{fmtFull(h.parcela)}</p>
                      <p className="text-[0.67rem] text-muted-foreground">Valor Mensal</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            

            {bloqueado && (
              <div className="rounded-[14px] p-7 text-center mt-5 animate-fade-in bg-card border-2 border-secondary shadow-lg">
                <p className="text-3xl mb-2">🔐</p>
                <p className="text-lg font-extrabold text-foreground mb-1.5">Limite atingido</p>
                <div className="rounded-lg py-2 px-3.5 mb-3 text-sm font-semibold bg-secondary/10 border border-secondary/30 text-secondary">
                  ⏰ As melhores cotas são contempladas rapidamente!
                </div>
                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                  Você utilizou suas {MAX_CONSULTAS} simulações gratuitas.<br />Fale agora com o especialista e garanta sua cota!
                </p>
                <a
                  href={lockWppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-3.5 px-7 rounded-full text-sm font-extrabold tracking-wider text-white"
                  style={{ background: "#25D366" }}
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  🔥 Falar com Especialista Agora
                </a>
              </div>
            )}
            </div>
          </div>
        </div>
      </section>
      
      {/* Hidden Banner Generator placed absolutely to avoid ResizeObserver loops */}
      {(resultado || isInternal) && (
        <div id="offscreen-presentation-wrapper" style={{ position: 'absolute', top: '-9999px', left: '-9999px', pointerEvents: 'none' }}>
          <BannerGenerator 
            ref={bannerRef}
            grupo={resultado || g}
            categoria={categoria}
            paymentMode={effectiveMode}
            installmentValue={selectedInstallment}
            consultorNome={profile?.nome || searchParams.get("nome") || 'Fabricio Honório'}
            consultorTelefone={profile?.telefone || searchParams.get("whatsapp") || '(41) 99792-5357'}
          />
          <NotebookLMPresentation
            ref={notebookRef}
            grupo={resultado || g}
            categoria={categoria}
            paymentMode={effectiveMode}
            installmentValue={selectedInstallment}
            simNome={simNome}
            simWpp={simWpp}
            consultorNome={profile?.nome || searchParams.get("nome") || 'Fabricio Honório'}
            lanceDinheiroPct={lanceDinheiroPct}
            lanceEmbutidoPct={lanceEmbutidoPct}
            parcelasContemplar={parcelasContemplar}
            incluirSeguro={incluirSeguro}
          />
        </div>
      )}

      {isInternal && (
        <VoicePodcastModal
          isOpen={isPodcastModalOpen}
          onClose={() => setIsPodcastModalOpen(false)}
          grupo={resultado || g}
          categoria={categoria}
          paymentMode={effectiveMode}
          installmentValue={selectedInstallment}
          simNome={simNome}
          simWpp={simWpp}
          consultorNome={profile?.nome || searchParams.get("nome") || 'Fabricio Honório'}
          lanceDinheiroPct={lanceDinheiroPct}
          lanceEmbutidoPct={lanceEmbutidoPct}
          parcelasContemplar={parcelasContemplar}
        />
      )}
      <BlackFridayPromptModal
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        defaultCategoria={categoria}
      />

      {/* CRMDrawer (Engrenagem / Lista de Leads) para parceiros e uso externo */}
      {!isInternal && (
        <CRMDrawer 
          onLoadLead={(lead: any) => {
            setSimNome(lead.nome || "");
            setSimWpp(lead.celular || "");
            if (lead.tipo_consorcio) {
              const tc = lead.tipo_consorcio.toLowerCase();
              if (tc.includes("imóvel") || tc.includes("imovel")) setCategoria("imovel");
              else if (tc.includes("veículo") || tc.includes("veiculo")) setCategoria("veiculo");
              else if (tc.includes("pesados") || tc.includes("caminh")) setCategoria("pesados");
              else if (tc.includes("moto")) setCategoria("moto");
              else if (tc.includes("agro")) setCategoria("agro");
              else if (tc.includes("naut")) setCategoria("nautica");
            }
            toast({ title: `Lead ${lead.nome} carregado!` });
          }} 
          onSaveSim={async (leadId: string) => {
            try {
            const gItem = resultado || (lista && lista[idx]);
            if (!gItem) return;
              const { error } = await supabase.from("leads").update({
                valor_credito: gItem.credito,
                prazo_meses: gItem.prazo,
                tipo_consorcio: `${categoria.toUpperCase()} (G: ${gItem.grupo})`,
                updated_at: new Date().toISOString()
              }).eq("id", leadId);

              if (error) throw error;
              toast({ title: "Sincronizado!", description: "Dados salvos no lead selecionado." });
            } catch (e: any) {
              toast({ title: "Erro ao salvar", description: e.message, variant: "destructive" });
            }
          }} 
        />
      )}
    </div>
  );
};

export default ConsortiumSimulator;
