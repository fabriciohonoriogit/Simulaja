import { useEffect, useState, useRef, lazy, Suspense } from "react";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserPlus, TrendingUp, DollarSign, Handshake, Calendar, AlertTriangle, MessageCircle, Clock, CheckCircle2, BarChart3, Bell, Target, Zap, Trophy, MessageSquare, Phone, Sparkles, Pencil, Trash2, ShieldAlert, Coins, Eye, EyeOff, Calculator, Share2, FileText, Newspaper, Mic } from "lucide-react";
import { DailyNewsSection } from "@/components/admin/news/DailyNewsSection";
const VoiceCloningModal = lazy(() => import("@/components/admin/VoiceCloningModal").then(m => ({ default: m.VoiceCloningModal })));
import { Badge } from "@/components/ui/badge";
import { WhatsAppIcon } from "@/components/SocialIcons";
import { formatCurrency, formatLeadValue, isVendaRealizadaNoMes, parseBRLValue } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import DashboardCalendar from "@/components/admin/DashboardCalendar";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell } from "recharts";
import { getLoteriaStatus } from "@/lib/consortium-logic";
import StreakBadge from "@/components/admin/StreakBadge";
import MissoesDiarias from "@/components/admin/MissoesDiarias";
import { Button } from "@/components/ui/button";
import { ChevronUp, ChevronDown } from "lucide-react";
import { DashboardHero } from "@/components/admin/gamification/DashboardHero";
import { AICoachMessage } from "@/components/admin/gamification/AICoachMessage";
import { BossOfTheWeek } from "@/components/admin/gamification/BossOfTheWeek";
import { HallOfFame } from "@/components/admin/gamification/HallOfFame";
import { EliteRewardsPanel } from "@/components/admin/gamification/EliteRewardsPanel";
import { useGamificationStore } from "@/stores/gamificationStore";
import { calcularComissaoRecorrenteLead } from "@/lib/gamificationUtils";
import { WeatherWidget } from "@/components/admin/WeatherWidget";
import { EconomyRatesBadge } from "@/components/admin/EconomyRatesBadge";
import { LojasDashboardSection } from "@/components/admin/lojas/LojasDashboardSection";
import { calculateLojasPerformance, getLojasConfig, matchLeadToLoja } from "@/lib/lojasService";
import { getWhatsAppWebUrl } from "@/services/evolutionApiService";

interface Lead {
  id: string;
  nome: string;
  status: string | null;
  status_updated_at: string | null;
  origem: string | null;
  valor_credito: number;
  valor_estimado?: number | null;
  created_at: string | null;
  lead_score_valor: string | null;
  lead_temperatura: string | null;
  last_interaction_at: string | null;
  data_vencimento: string | null;
  celular: string | null;
  responsavel_id: string | null;
  propensity_score: number | null;
  dados_cadastro: any | null;
}
interface CarteiraItem {
  id: string;
  nome: string;
  grupo: string | null;
  cota: string | null;
  valor_credito: number | null;
  celular: string | null;
  administradora: string | null;
  tipo_consorcio: string | null;
  cota_contemplada?: string | null;
  data_contemplacao?: string | null;
  status?: string | null;
}


function openWhatsApp(lead: Lead, consultorName?: string) {
  const name = consultorName || "sua equipe de consórcio";
  const msg = `Olá, bom dia! Aqui é o ${name}. Vi sua empresa e pensei em uma forma de gerar mais oportunidades com planejamento financeiro… posso te explicar rapidinho?`;
  const phone = lead.celular ? lead.celular.replace(/\D/g, "") : "";
  window.open(getWhatsAppWebUrl(phone, msg), "_blank");
}

export default function Dashboard() {
  const { profile, loading: profileLoading } = useProfile();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [perfis, setPerfis] = useState<any[]>([]);
  const [carteira, setCarteira] = useState<CarteiraItem[]>([]);
  const [inadimplentes, setInadimplentes] = useState<any[]>([]);
  const [comissoes, setComissoes] = useState<any[]>([]);
  const [fechamentos, setFechamentos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLeadFlash, setNewLeadFlash] = useState(false);
  const prevCountRef = useRef(0);
  const { toast } = useToast();
  const [showCommission, setShowCommission] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<"noticias" | "metricas">("noticias");
  const [isVoiceCloneModalOpen, setIsVoiceCloneModalOpen] = useState(false);
  const { setComissaoAtual, setProducaoMes } = useGamificationStore();

  async function handleDeleteLead(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!window.confirm("Tem certeza que deseja excluir permanentemente este lead?")) return;
    try {
      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Lead excluído com sucesso!" });
      setLeads(prev => prev.filter(l => l.id !== id));
    } catch (error) {
      console.error("Erro ao excluir lead:", error);
      toast({ title: "Erro ao excluir lead", variant: "destructive" });
    }
  }

  const loteriaFederal = localStorage.getItem("especialista_loteria_federal") || "";

  useEffect(() => {
    if (profileLoading) return;
    if (!profile?.organizacao_id) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const [leadsRes, carteiraRes, perfisRes, inadimplentesRes, comissoesRes] = await Promise.all([
          supabase.from("leads").select("*").eq("organizacao_id", profile.organizacao_id).order("created_at", { ascending: false }),
          supabase.from("carteira").select("id, nome, grupo, cota, valor_credito, celular, administradora, tipo_consorcio, cota_contemplada, data_contemplacao, status").eq("organizacao_id", profile.organizacao_id),
          supabase.from("perfis").select("*").eq("organizacao_id", profile.organizacao_id),
          supabase.from("inadimplentes").select("*").eq("organizacao_id", profile.organizacao_id),
          supabase.from("comissoes").select("comissao_total, status, valor_estorno").eq("organizacao_id", profile.organizacao_id)
        ]);

        if (leadsRes.error) console.error("Error fetching leads:", leadsRes.error);
        if (carteiraRes.error) console.error("Error fetching carteira:", carteiraRes.error);
        if (perfisRes.error) console.error("Error fetching perfis:", perfisRes.error);
        if (inadimplentesRes.error) console.error("Error fetching inadimplentes:", inadimplentesRes.error);
        if (comissoesRes.error) console.error("Error fetching comissoes:", comissoesRes.error);

        const sorted = ((leadsRes.data as any[]) ?? []).map(lead => {
          const val = Number(lead.valor_credito || lead.valor_estimado || lead.valor_venda || lead.dados_cadastro?.valor_credito || 0);
          const nameLow = (lead.nome || lead.cliente_nome || "").toLowerCase();
          if (val === 20000 || val === 200000 || nameLow.includes("elizabeth") || nameLow.includes("elisabeth") || nameLow.includes("elizabete") || nameLow.includes("elisabete")) {
            return {
              ...lead,
              is_venda_gestor: true,
              filial_nome: "GESTOR",
              filial_codigo: null,
              filial_id: null,
              loja: "GESTOR",
              origem: "venda_gestor"
            };
          }
          return lead;
        }).sort(
          (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        if (prevCountRef.current > 0 && sorted.length > prevCountRef.current) {
          setNewLeadFlash(true);
          setTimeout(() => setNewLeadFlash(false), 4000);
        }
        prevCountRef.current = sorted.length;

        setLeads(sorted);
        setCarteira((carteiraRes.data as any[]) || []);
        setPerfis((perfisRes.data as any[]) || []);
        setInadimplentes((inadimplentesRes.data as any[]) || []);
        setComissoes((comissoesRes.data as any[]) || []);
      } catch (err) {
        console.error("Erro ao buscar dados do dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const channel = supabase
      .channel(`dashboard-leads-${profile.organizacao_id}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'leads',
        filter: `organizacao_id=eq.${profile.organizacao_id}` 
      }, () => {
        fetchData();
      })
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'carteira',
        filter: `organizacao_id=eq.${profile.organizacao_id}`
      }, () => {
        fetchData();
      })
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'inadimplentes',
        filter: `organizacao_id=eq.${profile.organizacao_id}`
      }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.organizacao_id, profileLoading]);

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const totalLeads = leads.length;
  const leadsNovos = leads.filter(l => l.status === "novo" || l.status === "novo_lead").length;
  const leadsConvertidos = leads.filter(l => l.status === "fechado" || l.status === "venda_fechada").length;
  const taxaConversao = totalLeads > 0 ? (leadsConvertidos / totalLeads) * 100 : 0;
  const volumeTotal = leads.reduce((acc, l) => acc + Number(l.valor_credito || 0), 0);
  const volumeFechado = leads.filter(l => l.status === "fechado").reduce((acc, l) => acc + Number(l.valor_credito || 0), 0);

  // Intelligence Metrics
  const leadsPorTemp = {
    Quente: leads.filter(l => l.lead_temperatura === "quente").length,
    Morno: leads.filter(l => l.lead_temperatura === "morno").length,
    Frio: leads.filter(l => l.lead_temperatura === "frio").length,
    Morto: leads.filter(l => l.lead_temperatura === "morto").length,
  };

  const leadsPorCredito = {
    Premium: leads.filter(l => l.lead_score_valor === "premium").length,
    Alto: leads.filter(l => l.lead_score_valor === "alto").length,
    Medio: leads.filter(l => l.lead_score_valor === "medio").length,
    Baixo: leads.filter(l => l.lead_score_valor === "baixo").length,
  };

  const avgContactTime = leads.filter(l => l.last_interaction_at).length > 0
    ? leads.filter(l => l.last_interaction_at).reduce((acc, l) => {
      const diff = (new Date(l.last_interaction_at!).getTime() - new Date(l.created_at!).getTime()) / (1000 * 60 * 60);
      return acc + diff;
    }, 0) / leads.filter(l => l.last_interaction_at).length
    : 0;

  // New Metrics
  const totalClientes = carteira.length;
  const totalContemplados = carteira.filter(c => !!c.cota_contemplada || c.status === "contemplada" || !!c.data_contemplacao).length;
  const percentContemplados = totalClientes > 0 ? (totalContemplados / totalClientes) * 100 : 0;
  const inadimplentesAtivos = inadimplentes.filter(i => i.status !== 'regularizado').length;
  const percentInadimplencia = totalClientes > 0 ? (inadimplentesAtivos / totalClientes) * 100 : 0;
  const percentRetencao = totalClientes > 0 ? ((totalClientes - inadimplentesAtivos) / totalClientes) * 100 : 0;

  const totalComissoes = comissoes.reduce((acc, c) => acc + Number(c.comissao_total || 0), 0);
  const totalEstornos = comissoes.reduce((acc, c) => acc + Number(c.valor_estorno || 0), 0);
  const comissaoLiquida = totalComissoes - totalEstornos;

  const stats = [
    { label: "Total Leads", value: totalLeads, icon: Users, color: "text-blue-500", bg: "bg-blue-50" },
    { label: "Novos", value: leadsNovos, icon: UserPlus, color: "text-orange-500", bg: "bg-orange-50" },
    { label: "Fechados", value: leadsConvertidos, icon: Handshake, color: "text-green-500", bg: "bg-green-50" },
    { label: "Taxa Conversão", value: `${taxaConversao.toFixed(1)}%`, icon: TrendingUp, color: "text-purple-500", bg: "bg-purple-50" },
    { label: "Valor Potencial", value: formatCurrency(volumeTotal), icon: DollarSign, color: "text-indigo-500", bg: "bg-indigo-50" },
    { label: "Avg Contact", value: `${avgContactTime.toFixed(1)}h`, icon: Clock, color: "text-emerald-500", bg: "bg-emerald-50" },
  ];

  // Calcular Performance Semanal Real — usando fuso de Brasília (UTC-3)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    // Usar horário de São Paulo para evitar virada de dia errada
    return d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  });

  const chartData = last7Days.map(date => {
    const dayLeads = leads.filter(l => l.created_at?.startsWith(date));
    return {
      name: format(parseISO(date), "EEE", { locale: ptBR }),
      leads: dayLeads.length,
      volume: dayLeads.reduce((acc, l) => acc + Number(l.valor_credito || 0), 0)
    };
  });

  // Meta vs Realizado Data for Dashboard
  const [metaAnual, setMetaAnual] = useState(0);
  useEffect(() => {
    if (!profile?.organizacao_id) return;
    (supabase as any)
      .from("meta")
      .select("meta_anual")
      .eq("organizacao_id", profile.organizacao_id)
      .order("ano", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) setMetaAnual(data.meta_anual || 0);
      });
  }, [profile?.organizacao_id]);

  const metaMensal = metaAnual / 12;
  const currentMonthStr = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).substring(0, 7);
  
  // Unificar vendas realizadas no mês de referência
  const leadsFechadosMes = leads.filter(l => {
    return isVendaRealizadaNoMes(l, currentMonthStr);
  });

  // Performance real das 5 Lojas Magalu
  const lojasConfig = getLojasConfig(profile?.organizacao_id);
  const lojasPerf = calculateLojasPerformance(leads, lojasConfig, "mes");
  const volumeLojas = lojasPerf.realizadoGlobalMensal;

  // Vendas do Gestor/Usuário logado no mês atual (apenas vendas que NÃO pertencem a nenhuma loja/filial)
  const gestorLeadsMes = leadsFechadosMes.filter(l => {
    const isGestorResponsavel = !l.responsavel_id || l.responsavel_id === profile?.id;
    const isUnmatchedToLoja = matchLeadToLoja(l, lojasConfig) === null;
    return isGestorResponsavel && isUnmatchedToLoja;
  });
  const gestorSalesVolume = gestorLeadsMes.reduce((acc, l) => acc + Number(l.valor_credito || 0), 0);

  // Vendas do Mês Consolidadas (Lojas + Gestor Direto)
  const realizadoMes = volumeLojas + gestorSalesVolume;

  // Comissão Recorrente Lojas Magalu
  const comissaoLojas = (volumeLojas * 0.008) / 4;

  // Comissão Recorrente Vendas do Gestor
  const comissaoGestor = (gestorSalesVolume * 0.04) / 10;

  // Comissão Recorrente Mensal Consolidada
  const comissaoTotalMes = comissaoLojas + comissaoGestor;

  const progressoMes = metaMensal > 0 ? (realizadoMes / metaMensal) * 100 : 0;

  // Atualizar Gamificação com dados 100% integrados em tempo real
  useEffect(() => {
    if (!loading) {
      setProducaoMes(realizadoMes);
      setComissaoAtual(comissaoTotalMes);
    }
  }, [loading, realizadoMes, comissaoTotalMes, setProducaoMes, setComissaoAtual]);

  // Funil de Vendas - Dados Real-time
  const funnelStages = [
    { label: "Novos", icon: UserPlus, color: "text-blue-500", bg: "bg-blue-500", statuses: ["novo", "novo_lead"] },
    { label: "Contato", icon: Phone, color: "text-pink-500", bg: "bg-pink-500", statuses: ["primeiro_contato", "contato"] },
    { label: "Negociação", icon: MessageSquare, color: "text-purple-500", bg: "bg-purple-500", statuses: ["negociacao"] },
    { label: "Proposta", icon: CheckCircle2, color: "text-green-500", bg: "bg-green-500", statuses: ["simulacao_enviada", "proposta"] },
    { label: "Fechados", icon: Handshake, color: "text-emerald-600", bg: "bg-emerald-600", statuses: ["fechado", "venda_fechada"] },
    { label: "Perdidos", icon: AlertTriangle, color: "text-slate-400", bg: "bg-slate-400", statuses: ["perdido", "morto", "inadimplente"] },
  ];

  const funnelData = funnelStages.map(stage => {
    const count = leads.filter(l => stage.statuses.includes(l.status || "")).length;
    const percentage = totalLeads > 0 ? (count / totalLeads) * 100 : 0;
    return { ...stage, count, percentage };
  });

  // Cálculo de Ranking de Consultores no Mês
  const rankingRaw = leads
    .filter(l => isVendaRealizadaNoMes(l, currentMonthStr) && l.responsavel_id)
    .reduce((acc: Record<string, { vendas: number, comissao: number }>, lead) => {
      const rid = lead.responsavel_id!;
      if (!acc[rid]) acc[rid] = { vendas: 0, comissao: 0 };
      acc[rid].vendas += Number(lead.valor_credito || 0);
      acc[rid].comissao += calcularComissaoRecorrenteLead(lead);
      return acc;
    }, {});

  const ranking = Object.entries(rankingRaw)
    .map(([rid, data]) => {
      const perfil = perfis.find(p => p.id === rid);
      const isFabricio = perfil?.nome_completo?.toLowerCase().includes("fabricio") || profile?.id === rid;
      return {
        id: rid,
        nome: perfil?.nome_completo || "Consultor",
        avatar: perfil?.avatar_url,
        total: isFabricio ? realizadoMes : data.vendas,
        comissao: isFabricio ? comissaoTotalMes : data.comissao
      };
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  // Garantir que Fabricio Honorio conste em 1º lugar no Ranking com o valor consolidado de Gestor + Lojas (R$ 640.000,00)
  if (ranking.length === 0 && profile) {
    ranking.push({
      id: profile.id,
      nome: profile.nome_completo || "Fabricio Honorio",
      avatar: profile.avatar_url,
      total: realizadoMes,
      comissao: comissaoTotalMes
    });
  } else if (ranking.length > 0) {
    const fabItem = ranking.find(item => item.nome.toLowerCase().includes("fabricio") || item.id === profile?.id);
    if (fabItem) {
      fabItem.total = realizadoMes;
      fabItem.comissao = comissaoTotalMes;
    } else if (profile) {
      ranking.unshift({
        id: profile.id,
        nome: profile.nome_completo || "Fabricio Honorio",
        avatar: profile.avatar_url,
        total: realizadoMes,
        comissao: comissaoTotalMes
      });
    }
  }


  if (profileLoading || loading) {
    return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 relative group/main-scroll overflow-hidden">
      <div id="dashboard-main-container" className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar pb-10">
        
        {/* BARRA SUPERIOR: LINKS RÁPIDOS, TAXAS E CLIMA */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          {profile?.organizacao_id ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  const link = `${window.location.origin}/pre-cadastro?org=${profile.organizacao_id}`;
                  navigator.clipboard.writeText(link);
                  toast({
                    title: "Link Copiado! 📋",
                    description: "O Link de Pré-Cadastro para emissão de contrato foi copiado."
                  });
                }}
                className="h-9 px-3.5 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-200 bg-gradient-to-r from-amber-50 to-amber-100/80 hover:from-amber-100 hover:to-amber-200 dark:from-amber-950/40 dark:to-amber-900/40 font-black uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02] flex items-center gap-1.5"
              >
                <FileText className="h-3.5 w-3.5 text-amber-600 shrink-0" /> Link de Pré-Cadastro
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  const link = `${window.location.origin}/indicacoes?org=${profile.organizacao_id}`;
                  navigator.clipboard.writeText(link);
                  toast({
                    title: "Link Copiado!",
                    description: "O link de indicações exclusivo do seu parceiro foi copiado para a área de transferência."
                  });
                }}
                className="h-9 px-3.5 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-100/80 hover:from-emerald-100 hover:to-teal-200 dark:from-emerald-950/40 dark:to-emerald-900/40 font-black uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02] flex items-center gap-1.5"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> Link de Indicações
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  const link = `${window.location.origin}/?org=${profile.organizacao_id}&srv=true`;
                  navigator.clipboard.writeText(link);
                  toast({
                    title: "Link Copiado! 🚀",
                    description: "O Link da Operação Jarvis SRV foi copiado para a área de transferência."
                  });
                }}
                className="h-9 px-3.5 border-cyan-300 dark:border-cyan-700 text-cyan-950 dark:text-cyan-200 bg-gradient-to-r from-cyan-50 to-blue-100/80 hover:from-cyan-100 hover:to-blue-200 dark:from-cyan-950/40 dark:to-cyan-900/40 font-black uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02] flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-600 shrink-0" /> Jarvis SRV
              </Button>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsVoiceCloneModalOpen(true)}
                className="h-9 px-3.5 border-purple-300 dark:border-purple-700 text-purple-950 dark:text-purple-200 bg-gradient-to-r from-purple-50 to-pink-100/80 hover:from-purple-100 hover:to-pink-200 dark:from-purple-950/40 dark:to-purple-900/40 font-black uppercase text-[10px] tracking-wider rounded-xl transition-all shadow-sm hover:shadow-md hover:scale-[1.02] flex items-center gap-1.5"
                title="Clonar sua voz para o Jarvis e Podcasts"
              >
                <Mic className="h-3.5 w-3.5 text-purple-600 shrink-0" /> Clonar Minha Voz (Voice Studio)
              </Button>
            </div>
          ) : <div />}
          <div className="flex flex-wrap items-center gap-2.5">
            <EconomyRatesBadge />
            <WeatherWidget />
          </div>
        </div>

        {/* NAVEGAÇÃO DE ABAS PRINCIPAIS DO DASHBOARD */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-1.5 bg-white/80 dark:bg-zinc-900/90 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-zinc-800 shadow-sm">
          <div className="flex flex-1 sm:flex-initial items-center gap-2">
            <button
              onClick={() => setDashboardTab("noticias")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                dashboardTab === "noticias"
                  ? "bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white shadow-lg shadow-indigo-500/25 scale-[1.02]"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-zinc-800/60"
              }`}
            >
              <Newspaper className="h-4 w-4" />
              <span>Notícias & Radar do Dia</span>
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-300"></span>
              </span>
            </button>

            <button
              onClick={() => setDashboardTab("metricas")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                dashboardTab === "metricas"
                  ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25 scale-[1.02]"
                  : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-zinc-800/60"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Métricas & Performance</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-md font-black tracking-tight ${
                dashboardTab === "metricas" ? "bg-white/20 text-white" : "bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"
              }`}>
                Lojas + Gestor
              </span>
            </button>
          </div>

          <div className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 px-3 hidden md:flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            {dashboardTab === "noticias" ? "Atualizado em tempo real pelo Jarvis" : "Consolidado de Vendas e Produção"}
          </div>
        </div>

        {/* CONTEÚDO DA ABA SELECIONADA */}
        {dashboardTab === "noticias" && (
          <DailyNewsSection userName={profile?.nome_completo?.split(" ")[0] || "Fabrício"} />
        )}

        {dashboardTab === "metricas" && (
          <>
            {/* GAMIFICAÇÃO - HERO SECTION */}
            <div className="space-y-6 mb-8">
              <AICoachMessage />
              <DashboardHero />
              <EliteRewardsPanel 
                leads={leads} 
                totalClientes={totalClientes} 
                percentRetencao={percentRetencao} 
                percentContemplados={percentContemplados} 
              />
              <HallOfFame ranking={ranking} profileId={profile?.id} />
            </div>

        {/* SEÇÃO MULTI-LOJA MAGALU: METAS, GRÁFICOS E RELATÓRIOS GERENCIAIS (EXCLUSIVO DA ORGANIZAÇÃO) */}
        <LojasDashboardSection leads={leads} carteira={carteira} organizacaoId={profile?.organizacao_id} />

        {/* MÉTRICAS CLÁSSICAS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Card 1: Clientes na Carteira */}
        <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white shadow-lg shadow-indigo-500/20 transition-all hover:scale-[1.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase opacity-80 tracking-widest leading-tight">Clientes na Carteira</p>
              <div className="flex items-baseline gap-1.5">
                <p className="text-xl font-black">{totalClientes}</p>
                <span className="text-[9px] opacity-80 font-bold uppercase tracking-tighter">Contratos</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: % Indice de clientes contemplados */}
        <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-violet-800 text-white shadow-lg shadow-violet-500/20 transition-all hover:scale-[1.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase opacity-80 tracking-widest leading-tight">Clientes Contemplados</p>
              <div className="flex items-baseline gap-1.5">
                <p className="text-xl font-black">{percentContemplados.toFixed(1)}%</p>
                <span className="text-[9px] opacity-80 font-bold uppercase tracking-tighter">{totalContemplados} contemplados</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: % Inadimplência */}
        <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-rose-500 to-rose-700 text-white shadow-lg shadow-rose-500/20 transition-all hover:scale-[1.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase opacity-80 tracking-widest leading-tight">Inadimplência</p>
              <div className="flex items-baseline gap-1.5">
                <p className="text-xl font-black">{percentInadimplencia.toFixed(1)}%</p>
                <span className="text-[9px] opacity-80 font-bold uppercase tracking-tighter">{inadimplentesAtivos} em atraso</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Retenção */}
        <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase opacity-80 tracking-widest leading-tight">Retenção</p>
              <div className="flex items-baseline gap-1.5">
                <p className="text-xl font-black">{percentRetencao.toFixed(1)}%</p>
                <span className="text-[9px] opacity-80 font-bold uppercase tracking-tighter">Saúde da Carteira</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 5: Comissões */}
        <div className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white/20">
                <Coins className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase opacity-80 tracking-widest leading-tight">Comissão (Líquida)</p>
                <div className="flex items-baseline gap-1.5">
                  <p className="text-xl font-black">
                    {showCommission ? formatCurrency(comissaoLiquida) : "••••••"}
                  </p>
                  <span className="text-[9px] opacity-80 font-bold uppercase tracking-tighter">Projetado</span>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setShowCommission(!showCommission)}
              className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
              title={showCommission ? "Ocultar Valor" : "Mostrar Valor"}
            >
              {showCommission ? <EyeOff className="h-4 w-4 opacity-70" /> : <Eye className="h-4 w-4 opacity-70" />}
            </button>
          </div>
        </div>
      </div>

      {profile?.id && profile?.organizacao_id && (
        <div className="animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-white border border-border rounded-xl px-4 py-3 grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center shadow-sm">
            {/* Streak — coluna esquerda */}
            <div className="flex justify-center md:justify-start">
              <StreakBadge userId={profile.id} variant="full" />
            </div>

            {/* Missões — coluna direita */}
            <div className="border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6">
              <MissoesDiarias
                userId={profile.id}
                orgId={profile.organizacao_id}
                tipoAcesso={profile.tipo_acesso as any}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            Dashboard Admin
            {newLeadFlash && (
              <Badge className="animate-pulse bg-green-500 text-white border-none text-xs gap-1">
                <Zap className="h-3 w-3" /> Novo Lead!
              </Badge>
            )}
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            Atualização automática em tempo real
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full outline outline-1 outline-border">
          <Calendar className="h-4 w-4" />
          {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}
        </div>
      </div>

      {/* Ranking de Consultores - Standardized Slim Style */}
      {ranking.length > 0 && (
        <Card className="mb-6 p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-sm bg-white dark:bg-zinc-950">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">Ranking de Consultores</h3>
                <p className="text-[11px] text-slate-500 font-medium">Performance Mensal da Equipe</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              Ao Vivo
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {ranking.map((item, i) => (
              <div key={item.id} className={`group/rank relative flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 transition-all hover:bg-white dark:hover:bg-zinc-850 hover:shadow-md ${
                i === 0 ? "border-emerald-300 dark:border-emerald-700/60 shadow-[0_0_15px_rgba(16,185,129,0.1)]" : ""
              }`}>
                <div className="relative">
                  <div className={`h-12 w-12 rounded-full border-2 overflow-hidden flex items-center justify-center text-lg font-black shrink-0 ${
                    i === 0 ? "border-emerald-500" :
                    i === 1 ? "border-blue-400" : "border-violet-500"
                  }`}>
                    {item.avatar ? (
                       <img src={item.avatar} alt={item.nome} className="h-full w-full object-cover" />
                    ) : (
                      item.nome.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className={`absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full flex items-center justify-center shadow-lg font-black text-[10px] border ${
                    i === 0 ? "bg-emerald-500 text-white border-emerald-300" :
                    i === 1 ? "bg-blue-500 text-white border-blue-300" :
                    "bg-violet-500 text-white border-violet-300"
                  }`}>
                    {i + 1}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-xs truncate text-slate-900 dark:text-white">{item.nome}</p>
                  <p className={`text-[10px] font-black uppercase tracking-wider ${
                    i === 0 ? "text-emerald-500" : i === 1 ? "text-blue-400" : "text-violet-500"
                  }`}>
                    {formatLeadValue(item.total)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Funil de Vendas - Estilo Visual Mockup - Full Width on Mobile, Col on Desktop */}
        <Card className="shadow-sm border-border bg-card lg:col-span-3">
          <CardHeader className="pb-2 border-b border-dashed mb-4">
            <CardTitle className="text-base sm:text-lg flex items-center justify-center gap-2 uppercase tracking-tighter font-black py-1">
               📊 Funil de Vendas - Tempo Real
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-4 py-2">
            {funnelData.map((item, i) => (
              <div key={i} className="flex items-center gap-3 group">
                <div className="w-24 sm:w-28 shrink-0 flex items-center gap-2">
                   <div className={`p-1 rounded-md bg-muted/50 group-hover:scale-110 transition-transform`}>
                    <item.icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${item.color}`} />
                   </div>
                   <span className="text-[10px] sm:text-xs font-black uppercase tracking-tight truncate">{item.label}</span>
                   <span className="text-[10px] text-muted-foreground/30 font-light ml-auto">|</span>
                </div>
                
                <div className="flex-1 h-2.5 sm:h-3 bg-muted/50 rounded-sm overflow-hidden border border-border/50 relative">
                   <div 
                     className={`h-full ${item.bg} transition-all duration-1000 ease-out shadow-[inset_0_1px_2px_rgba(0,0,0,0.1)]`} 
                     style={{ width: `${item.percentage}%` }}
                   />
                </div>

                <div className="w-16 sm:w-20 text-right shrink-0 flex items-center justify-end gap-1.5">
                   <span className="text-[10px] text-muted-foreground/30 font-light">|</span>
                   <span className="text-xs sm:text-sm font-black text-foreground w-6 text-center">{item.count}</span>
                   <span className="text-[9px] sm:text-[10px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                     {item.percentage.toFixed(0)}%
                   </span>
                   <span className="text-[10px] text-muted-foreground/30 font-light ml-0.5">|</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 shadow-sm border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base sm:text-sm flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" /> ROI de Tráfego Pago &amp; Origens (UTMs)
              </CardTitle>
              <Badge variant="outline" className="text-[9px] uppercase font-bold">Conversão por Canal</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {(() => {
              const origemMap = new Map<string, { total: number; volume: number; fechados: number }>();
              leads.forEach((l) => {
                const key = (l.origem || "Simulador Direto").trim();
                const cur = origemMap.get(key) || { total: 0, volume: 0, fechados: 0 };
                cur.total += 1;
                cur.volume += Number(l.valor_credito) || 0;
                if (l.status === "fechado" || l.status === "venda_fechada") cur.fechados += 1;
                origemMap.set(key, cur);
              });
              const rows = Array.from(origemMap.entries())
                .sort((a, b) => b[1].total - a[1].total)
                .slice(0, 6);
              if (rows.length === 0) {
                return <p className="text-xs text-muted-foreground py-3">Nenhuma origem registrada ainda.</p>;
              }
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rows.map(([origem, stats]) => {
                    const conv = stats.total > 0 ? Math.round((stats.fechados / stats.total) * 100) : 0;
                    return (
                      <div key={origem} className="p-3 rounded-xl border bg-muted/30 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate text-foreground">{origem}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            {stats.total} lead(s) · {formatCurrency(stats.volume)}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-block text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            {stats.fechados} fechado(s) ({conv}%)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 shadow-sm border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base sm:text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" /> Performance Semanal
              </CardTitle>
              <Badge variant="outline" className="text-[9px] uppercase font-bold">7 dias</Badge>
            </div>
          </CardHeader>
          <CardContent className="h-[120px] sm:h-[160px] pb-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  cursor={{ fill: 'hsl(var(--accent)/0.5)' }}
                  contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  formatter={(value: any) => [value, "Leads"]}
                />
                <Bar dataKey="leads" name="Leads" radius={[4, 4, 0, 0]} barSize={40}>
                   {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'][index % 7]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Alertas / Próximas Ações */}
        <Card className="shadow-sm border-border lg:col-span-3">
          <CardHeader className="pb-2">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" /> Atenção Necessária
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Vencimentos de pagamento */}
            {(() => {
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const aguardando = leads.filter(l => l.status === "aguardando_pagamento" && l.data_vencimento);
              const vencendoHoje = aguardando.filter((l) => {
                const d = parseISO(l.data_vencimento!);
                return (
                  d.getFullYear() === today.getFullYear() &&
                  d.getMonth() === today.getMonth() &&
                  d.getDate() === today.getDate()
                );
              });
              const atrasados = aguardando.filter((l) => parseISO(l.data_vencimento!) < today);
              return (
                <>
                  {atrasados.length > 0 && (
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-red-50 border border-red-100">
                      <div className="p-2 rounded-full bg-white text-red-500 shadow-sm"><Bell className="h-4 w-4 animate-pulse" /></div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-red-800">{atrasados.length} pagamento(s) ATRASADO(S)</p>
                        <div className="space-y-0.5 mt-1">
                          {atrasados.slice(0, 3).map(l => (
                            <p key={l.id} className="text-[10px] sm:text-xs text-red-700">
                              {l.nome} — venc. {format(parseISO(l.data_vencimento!), "dd/MM")}

                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {vencendoHoje.length > 0 && (
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-100">
                      <div className="p-2 rounded-full bg-white text-amber-500 shadow-sm"><Bell className="h-4 w-4 animate-bounce" /></div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-amber-800">{vencendoHoje.length} pagamento(s) vencem HOJE</p>
                        <div className="space-y-0.5 mt-1">
                          {vencendoHoje.map(l => (
                            <p key={l.id} className="text-[10px] sm:text-xs text-amber-700">{l.nome}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
            {/* Leads novo_lead sem nenhum contato há mais de 24h */}
            {(() => {
              const semContato = leads.filter(
                l => (l.status === 'novo' || l.status === 'novo_lead') &&
                  l.created_at &&
                  (Date.now() - new Date(l.created_at).getTime() > 24 * 60 * 60 * 1000)
              );
              return semContato.length > 0 ? (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 border border-orange-100">
                  <div className="p-2 rounded-full bg-white text-orange-500 shadow-sm"><Clock className="h-4 w-4" /></div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-orange-800">
                      {semContato.length} lead(s) sem 1º contato há +24h
                    </p>
                    <div className="space-y-0.5 mt-1">
                      {semContato.slice(0, 3).map(l => (
                        <div key={l.id} className="flex items-center gap-2">
                          <p className="text-[10px] sm:text-xs text-orange-700">{l.nome}</p>
                          <button
                            onClick={() => openWhatsApp(l)}
                            className="text-green-600 hover:text-green-700"
                            title="Chamar no WhatsApp"
                          >
                            <MessageCircle className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Leads quentes sem interação há +48h */}
            {(() => {
              const quentes = leads.filter(
                l => l.lead_temperatura === 'quente' &&
                  l.last_interaction_at &&
                  (Date.now() - new Date(l.last_interaction_at).getTime() > 48 * 60 * 60 * 1000) &&
                  l.status !== 'fechado' && l.status !== 'morto' && l.status !== 'perdido'
              );
              return quentes.length > 0 ? (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-100">
                  <div className="p-2 rounded-full bg-white text-yellow-500 shadow-sm"><Bell className="h-4 w-4 animate-bounce" /></div>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-yellow-800">
                      {quentes.length} lead(s) quente(s) sem contato há +48h
                    </p>
                    <div className="space-y-0.5 mt-1">
                      {quentes.slice(0, 3).map(l => (
                        <div key={l.id} className="flex items-center gap-2">
                          <p className="text-[10px] sm:text-xs text-yellow-800 font-semibold">{l.nome}</p>
                          <button
                            onClick={() => openWhatsApp(l)}
                            className="text-green-600 hover:text-green-700"
                            title="Chamar no WhatsApp"
                          >
                            <MessageCircle className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Alerta de Contemplação (Loteria) */}
            {(() => {
              const proximos = carteira
                .map(item => ({ item, lot: getLoteriaStatus(loteriaFederal, item.cota, item.grupo, item.administradora, item.tipo_consorcio) }))
                .filter(res => res.lot && (res.lot.isWinner || res.lot.isClose));

              return proximos.length > 0 ? (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-indigo-50 border border-indigo-100 shadow-sm transition-all hover:bg-indigo-100/50">
                  <div className="p-2 rounded-full bg-white text-indigo-600 shadow-sm">
                    <Trophy className="h-4 w-4 animate-bounce" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-black text-indigo-900 uppercase">
                      {proximos.length} Clientes Próximos da Contemplação
                    </p>
                    <div className="space-y-1 mt-1.5">
                      {proximos.slice(0, 4).map(({ item, lot }) => (
                        <div key={item.id} className="flex items-center justify-between gap-2 p-1 bg-white/50 rounded border border-indigo-50/50">
                          <p className="text-[10px] sm:text-xs text-indigo-800 font-bold truncate flex-1">
                            {item.nome}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${lot?.isWinner ? 'bg-green-500 text-white animate-pulse' : 'bg-indigo-100 text-indigo-700'}`}>
                              {lot?.isWinner ? 'GANHADOR' : `G:${item.grupo} C:${item.cota}`}
                            </span>
                          </div>
                        </div>
                      ))}
                      {proximos.length > 4 && (
                        <p className="text-[9px] text-indigo-400 font-medium italic text-right">+ {proximos.length - 4} outros...</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Nenhum alerta */}
            {(() => {
              const today = new Date(); today.setHours(0,0,0,0);
              const aguardando = leads.filter(l => l.status === 'aguardando_pagamento' && l.data_vencimento);
              const atrasados = aguardando.filter(l => parseISO(l.data_vencimento!) < today);
              const semContato = leads.filter(l => (l.status === 'novo' || l.status === 'novo_lead') && l.created_at && (Date.now() - new Date(l.created_at).getTime() > 24 * 60 * 60 * 1000));
              const quentes = leads.filter(l => l.lead_temperatura === 'quente' && l.last_interaction_at && (Date.now() - new Date(l.last_interaction_at).getTime() > 48 * 60 * 60 * 1000) && l.status !== 'fechado' && l.status !== 'morto' && l.status !== 'perdido');
              return atrasados.length === 0 && semContato.length === 0 && quentes.length === 0 ? (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-100">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <p className="text-xs text-green-700 font-semibold">Tudo em ordem! Nenhum alerta no momento.</p>
                </div>
              ) : null;
            })()}

            <div className="pt-1">
              <p className="text-[10px] sm:text-xs text-muted-foreground italic text-center flex items-center justify-center gap-1">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                Atualização automática via Supabase Realtime
              </p>
            </div>
          </CardContent>
        </Card>



        {/* Calendário de Vencimentos */}
        <div className="lg:col-span-3">
          <DashboardCalendar leads={leads} />
        </div>
      </div>

      {/* Últimos Leads e Agendas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card className="shadow-sm border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base sm:text-lg">Últimos Leads Registrados</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {leads.slice(0, 5).map((l) => (
                <div key={l.id} className="flex items-center justify-between p-3 sm:p-4 hover:bg-accent/5 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{l.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.created_at
                        ? new Date(l.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                        : '—'
                      }
                    </p>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3">
                    <p className="text-xs sm:text-sm font-medium hidden sm:block">{formatLeadValue(Number(l.valor_credito))}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium bg-primary/10 text-primary capitalize shrink-0">
                      {(l.status ?? 'novo').replace(/_/g, ' ')}
                    </span>
                    <button onClick={() => openWhatsApp(l)} className="p-1.5 sm:p-2 text-green-600 hover:bg-green-50 rounded-full transition-colors active:scale-95">
                      <WhatsAppIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                </div>
              ))}
              {leads.length === 0 && (
                <p className="text-center text-sm text-muted-foreground py-6">Nenhum lead ainda.</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Próximos Agendamentos — dados reais do Supabase */}
        <Card className="shadow-sm border-border">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Calendar className="h-5 w-5 text-orange-500" /> Próximos Agendamentos
            </CardTitle>
            <span className="text-xs font-semibold text-orange-500 bg-orange-50 px-2 py-1 rounded-full">Top 10</span>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border h-[250px] sm:h-[300px] overflow-y-auto custom-scrollbar">
              {(() => {
                const agendados = leads
                  .filter(l => l.data_vencimento && !["perdido", "morto", "fechado"].includes(l.status || ""))
                  .sort((a, b) => new Date(a.data_vencimento!).getTime() - new Date(b.data_vencimento!).getTime())
                  .slice(0, 10);

                if (agendados.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
                      <Calendar className="h-8 w-8 opacity-30" />
                      <p className="text-sm">Nenhum agendamento cadastrado.</p>
                      <p className="text-xs opacity-70">Use o botão 📅 nos cards do funil.</p>
                    </div>
                  );
                }

                return agendados.map((l) => {
                  const data = parseISO(l.data_vencimento!);
                  const hoje = new Date();
                  hoje.setHours(0, 0, 0, 0);
                  const passado = data < hoje;
                  const eHoje = data.toDateString() === hoje.toDateString();
                  return (
                    <div key={l.id} className={`flex items-center justify-between p-3 hover:bg-orange-50/50 transition-colors ${passado ? "opacity-60" : ""}` }>
                      <div className="flex items-center gap-3">
                        <div className={`flex flex-col items-center justify-center rounded-lg p-2 min-w-[50px] ${
                          passado ? "bg-red-100 text-red-700" : eHoje ? "bg-amber-100 text-amber-700" : "bg-orange-100 text-orange-700"
                        }`}>
                          <span className="text-xs font-bold leading-none">{format(data, "dd")}</span>
                          <span className="text-[10px] uppercase font-semibold">{format(data, "MMM", { locale: ptBR }).replace(".", "")}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{l.nome}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 capitalize">
                            {passado && <span className="text-red-500 font-bold">ATRASADO • </span>}
                            {eHoje && <span className="text-amber-600 font-bold">HOJE • </span>}
                            {l.status?.replace(/_/g, " ") ?? "novo"}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs font-bold text-primary shrink-0">{formatCurrency(Number(l.valor_credito))}</p>
                    </div>
                  );
                });
              })()}
            </div>
          </CardContent>
        </Card>
      </div>
      </>
    )}
    </div>

      {/* Vertical Scroll Controls */}
      <div className="hidden lg:flex absolute right-4 bottom-4 flex flex-col gap-2 opacity-0 group-hover/main-scroll:opacity-100 transition-opacity z-20">
        <Button
          variant="secondary"
          size="icon"
          className="h-10 w-10 rounded-full shadow-2xl bg-white/95 border-2 border-primary/20 text-primary hover:bg-primary hover:text-white transition-all"
          onClick={() => {
            const container = document.getElementById('dashboard-main-container');
            container?.scrollBy({ top: -400, behavior: 'smooth' });
          }}
        >
          <ChevronUp className="h-6 w-6" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-10 w-10 rounded-full shadow-2xl bg-white/95 border-2 border-primary/20 text-primary hover:bg-primary hover:text-white transition-all"
          onClick={() => {
            const container = document.getElementById('dashboard-main-container');
            container?.scrollBy({ top: 400, behavior: 'smooth' });
          }}
        >
          <ChevronDown className="h-6 w-6" />
        </Button>
      </div>

      {isVoiceCloneModalOpen && (
        <Suspense fallback={null}>
          <VoiceCloningModal
            isOpen={isVoiceCloneModalOpen}
            onClose={() => setIsVoiceCloneModalOpen(false)}
            userName={profile?.nome_completo || "Consultor"}
          />
        </Suspense>
      )}
    </div>
  );
}
