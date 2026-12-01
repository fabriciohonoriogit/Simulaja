import { useState, useEffect } from "react";
import type { Lead } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { useProfile } from "@/hooks/useProfile";
import { AdminHeroCard } from "@/components/admin/AdminHeroCard";
import {
  Users,
  Search,
  Trophy,
  Upload,
  FileText,
  ExternalLink,
  Plus,
  Sparkles,
  Zap,
  History,
  Clock,
  ArrowUpDown,
  Calculator,
  NotebookPen,
  ClipboardList,
  RefreshCw,
  ShieldAlert,
  Trash2,
  CalendarDays,
  Pencil,
  Home,
  Car,
  Bike,
  Truck,
  Wrench,
  ChevronUp,
  ChevronDown,
  Ban,
  RotateCcw
} from "lucide-react";
import { formatToUpper, formatToFourDigits } from "@/lib/formatters";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getLoteriaStatus } from "@/lib/consortium-logic";
import { getWhatsAppWebUrl } from "@/services/evolutionApiService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format, differenceInMonths, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { HistoricoModal } from "@/components/admin/funil/HistoricoModal";
import { WhatsAppIcon, TelegramIcon } from "@/components/SocialIcons";
import { telegramService } from "@/services/telegramService";
import confetti from "canvas-confetti";
import { BulkWhatsAppModal } from "@/components/admin/funil/BulkWhatsAppModal";

interface Cliente {
  id: string;
  nome: string;
  grupo: string | null;
  cota: string | null;
  cota_contemplada: string | null;
  valor_credito: number | null;
  administradora: string | null;
  status: string | null;
  boleto_url: string | null;
  data_adesao?: string | null;
  tipo_consorcio?: string | null;
  lead_id?: string | null;
  protocolo_lance_fixo?: string | null;
  celular?: string | null;
}

export default function Carteira() {
  const { profile } = useProfile();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();

  const [selectedGrupo, setSelectedGrupo] = useState<string | null>(null);
  const [showContemplations, setShowContemplations] = useState(false);
  const [cotasContempladas, setCotasContempladas] = useState<any[]>([]);
  const [loadingContemplations, setLoadingContemplations] = useState(false);
  const [newCota, setNewCota] = useState("");
  const [lotteryNumber, setLotteryNumber] = useState(() => localStorage.getItem("especialista_loteria_federal") || "");
  const [lotteryAdmin, setLotteryAdmin] = useState<string>("TODAS"); // NOVO STATE
  const [lotteryWinners, setLotteryWinners] = useState<Cliente[]>([]);
  const [lotteryChecked, setLotteryChecked] = useState(false);
  const [sortOrder, setSortOrder] = useState<"a-z" | "valor-desc" | "espera-desc" | "inadimplentes" | "grupo-asc" | "grupo-desc">("a-z");
  const [todasCotasContempladas, setTodasCotasContempladas] = useState<any[]>([]);
  const [selectedLeadForHistory, setSelectedLeadForHistory] = useState<Lead | null>(null);
  const [leadsComLance, setLeadsComLance] = useState<Set<string>>(new Set());

  // States para seleção e disparo em massa
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [showBulkMessageModal, setShowBulkMessageModal] = useState(false);

  // States para editar data
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [editDateValue, setEditDateValue] = useState("");

  // State para nova cota
  const [newCotaCliente, setNewCotaCliente] = useState<{
    nome: string; celular?: string | null; administradora?: string | null; tipo_consorcio?: string | null;
  } | null>(null);
  const [newCotaForm, setNewCotaForm] = useState({ grupo: "", cota: "", valor_credito: "", data_adesao: "" });
  const [savingNewCota, setSavingNewCota] = useState(false);

  // State para contemplação manual
  const [manualContemplationClient, setManualContemplationClient] = useState<Cliente | null>(null);

  const fetchClientes = async () => {
    try {
      setLoading(true);
      let query = supabase.from("carteira").select("*");
      if (profile?.organizacao_id) {
        query = query.eq("organizacao_id", profile.organizacao_id);
      }
      const { data, error } = await query.order("nome");
      if (error) throw error;

      let historyQuery = supabase.from("cotas_contempladas").select("*");
      if (profile?.organizacao_id) {
        historyQuery = historyQuery.eq("organizacao_id", profile.organizacao_id);
      }
      const { data: globalHistory } = await historyQuery.order("created_at", { ascending: false }).limit(20);
      if (globalHistory) setTodasCotasContempladas(globalHistory);

      // Lógica de Deduplicação Silenciosa - Baseada em Nome + Grupo + Cota
      const seenContracts = new Set();
      const uniqueClients: Cliente[] = [];
      const duplicatesToDelete: string[] = [];

      (data || []).forEach(c => {
        const normName = (c.nome || "").trim().toUpperCase();
        const contractKey = `${normName}-${c.grupo}-${c.cota}`;

        if (seenContracts.has(contractKey)) {
          duplicatesToDelete.push(c.id);
        } else {
          seenContracts.add(contractKey);
          uniqueClients.push(c);
        }
      });

      if (duplicatesToDelete.length > 0) {
        const { error: delError } = await supabase.from("carteira").delete().in("id", duplicatesToDelete);
        if (delError) console.error("Não foi possível excluir fisicamente:", delError);
        console.log(`Encontrou ${duplicatesToDelete.length} duplicatas.`);
      }

      // Enriquecer data_adesao a partir da data de fechamento do lead (status_updated_at)
      const leadIds = uniqueClients.map(c => c.lead_id).filter(Boolean) as string[];
      let leadDateMap = new Map<string, string>();
      const leadsSet = new Set<string>();

      if (leadIds.length > 0) {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        let leadQuery = supabase.from("leads").select("id, status_updated_at").in("id", leadIds);
        if (profile?.organizacao_id) {
          leadQuery = leadQuery.eq("organizacao_id", profile.organizacao_id);
        }

        const [{ data: leadDates }, { data: lanceInteractions }] = await Promise.all([
          leadQuery,
          supabase
            .from("historico_contatos")
            .select("lead_id")
            .eq("tipo", "lance")
            .gte("created_at", startOfMonth.toISOString())
            .in("lead_id", leadIds),
        ]);

        leadDateMap = new Map(
          (leadDates || []).map(l => [
            l.id,
            l.status_updated_at
          ])
        );

        // Clientes que tiveram lance este mês
        const idsComLanceEsteMes = new Set((lanceInteractions || []).map(i => i.lead_id));

        // Clientes que fecharam venda este mês também devem aparecer como "Lance" (Ativos)
        const leadsAtivosSet = new Set<string>();
        uniqueClients.forEach(c => {
          if (!c.lead_id) return;
          const isNewSale = c.data_adesao && new Date(c.data_adesao) >= startOfMonth;
          if (idsComLanceEsteMes.has(c.lead_id) || isNewSale) {
            leadsAtivosSet.add(c.lead_id);
          }
        });

        setLeadsComLance(leadsAtivosSet);
      }

      // Persistir data_adesao enriquecida de volta ao banco - PRIORIDADE PARA O LEAD
      const persistPromises: Promise<any>[] = [];
      for (const c of uniqueClients) {
        if (c.lead_id) {
          const enrichedDate = leadDateMap.get(c.lead_id);
          if (enrichedDate && enrichedDate !== c.data_adesao) {
            persistPromises.push(
              supabase.from("carteira").update({ data_adesao: enrichedDate }).eq("id", c.id) as any
            );
          }
        }
      }
      if (persistPromises.length > 0) {
        await Promise.all(persistPromises);
        console.log(`[Carteira] Persistida data_adesao para ${persistPromises.length} cliente(s) sem data.`);
      }

      // PARTE 2 AUTOSYNC: Garantir que leads vendidos (feat. retroativos) sejam espelhados
      const { data: allVendidos } = await supabase.from("leads").select("*").in("status", ["fechado", "venda_fechada"]).eq("organizacao_id", profile?.organizacao_id);
      if (allVendidos) {
        const carteiraLeadIds = new Set(uniqueClients.map(c => c.lead_id).filter(Boolean));
        const missingLeads = allVendidos.filter(v => !carteiraLeadIds.has(v.id));

        if (missingLeads.length > 0) {
          const toInsert = missingLeads.map(v => ({
            lead_id: v.id,
            nome: formatToUpper(v.nome),
            grupo: formatToFourDigits(v.grupo),
            cota: formatToFourDigits(v.cota),
            administradora: formatToUpper(v.administradora),
            valor_credito: v.valor_credito,
            tipo_consorcio: v.tipo_consorcio,
            celular: v.celular,
            organizacao_id: v.organizacao_id,
            status: "ativo",
            data_adesao: v.status_updated_at || null,
            created_at: new Date().toISOString()
          }));

          await supabase.from("carteira").insert(toInsert);
          console.log(`[Carteira Autosync] Inseridos ${missingLeads.length} leads vendidos que não estavam espelhados (ex: leads retroativos).`);

          // Adiciona os recém inseridos à lista uniqueClients local para visualização imediata
          toInsert.forEach(t => {
            uniqueClients.push(t as any);
          });
        }
      }

      // PARTE 3: Cruzamento em tempo real com tabela de inadimplentes ativos
      let inadQuery = supabase.from("inadimplentes").select("grupo, cota").not("status", "in", '("regularizado","cancelado")');
      if (profile?.organizacao_id) {
        inadQuery = inadQuery.eq("organizacao_id", profile.organizacao_id);
      }
      const { data: activeInadimplentes } = await inadQuery;

      const activeInadimplenteKeys = new Set(
        (activeInadimplentes || []).map(i => `${formatToFourDigits(i.grupo)}-${formatToFourDigits(i.cota)}`)
      );

      const formattedUniqueClients = uniqueClients.map(c => {
        const leadDate = c.lead_id ? (leadDateMap.get(c.lead_id) ?? null) : null;
        const key = `${formatToFourDigits(c.grupo)}-${formatToFourDigits(c.cota)}`;
        const isCurrentlyInadimplente = activeInadimplenteKeys.has(key);

        let finalStatus = c.status;
        if (c.status === "cancelado") {
          finalStatus = "cancelado";
        } else if (isCurrentlyInadimplente) {
          finalStatus = "inadimplente";
        } else if (c.status === "inadimplente") {
          // Se não consta mais na lista de inadimplentes ativos, auto-restaura o status da carteira para ativo!
          finalStatus = "ativo";
          supabase.from("carteira").update({ status: "ativo" }).eq("id", c.id).then();
        }

        return {
          ...c,
          nome: formatToUpper(c.nome),
          grupo: formatToFourDigits(c.grupo),
          cota: formatToFourDigits(c.cota),
          administradora: formatToUpper(c.administradora),
          status: finalStatus,
          // Prioriza SEMPRE a data do lead se disponível
          data_adesao: leadDate || c.data_adesao,
        };
      });

      setClientes(formattedUniqueClients);
    } catch (e) {
      toast({ title: "Erro ao carregar carteira", variant: "destructive" });
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientes();
  }, [profile?.organizacao_id]);

  const restoreLegacyData = async () => {
    if (!profile?.organizacao_id) return;
    try {
      setLoadingContemplations(true);
      const legacyData = [
        { grupo: "1703", cota: "1282" }, { grupo: "1703", cota: "45" }, { grupo: "1703", cota: "115" }, { grupo: "1703", cota: "678" },
        { grupo: "6041", cota: "05" }, { grupo: "6041", cota: "42" }, { grupo: "6041", cota: "88" }, { grupo: "6041", cota: "122" }, { grupo: "6041", cota: "198" }, { grupo: "6041", cota: "2050" },
        { grupo: "5290", cota: "12" }, { grupo: "5290", cota: "115" }, { grupo: "5290", cota: "182" }, { grupo: "5290", cota: "340" }, { grupo: "5290", cota: "412" }, { grupo: "5290", cota: "555" }, { grupo: "5290", cota: "608" }
      ];

      const { data: existing } = await supabase.from("cotas_contempladas").select("grupo, cota").eq("organizacao_id", profile.organizacao_id);
      const existingKeys = new Set((existing || []).map(e => `${e.grupo}-${e.cota}`));

      const toInsert = legacyData
        .filter(d => !existingKeys.has(`${d.grupo}-${d.cota}`))
        .map(d => ({ ...d, organizacao_id: profile.organizacao_id, created_at: new Date().toISOString() }));

      if (toInsert.length > 0) {
        const { error } = await supabase.from("cotas_contempladas").insert(toInsert);
        if (error) throw error;
      }
      if (selectedGrupo) fetchContemplations(selectedGrupo);
      toast({ title: "Histórico atualizado!" });
    } catch (e) {
      toast({ title: "Erro ao restaurar", variant: "destructive" });
    } finally {
      setLoadingContemplations(false);
    }
  };

  async function fetchContemplations(grupo: string) {
    setLoadingContemplations(true);
    const { data } = await supabase.from("cotas_contempladas").select("*").eq("grupo", grupo);
    const sorted = (data || []).sort((a, b) => (a.cota || "").localeCompare(b.cota || "", undefined, { numeric: true }));
    setCotasContempladas(sorted);
    setLoadingContemplations(false);
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase.from("carteira").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      setClientes(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
      toast({ title: `Status atualizado para ${newStatus}!` });
    } catch (e) {
      toast({ title: "Erro ao atualizar status", variant: "destructive" });
    }
  };

  const handleToggleCancelado = async (c: Cliente) => {
    const isCurrentlyCancelado = c.status === "cancelado";
    if (isCurrentlyCancelado) {
      if (!confirm(`Restaurar ${c.nome} para ATIVO na carteira?`)) return;
      await handleUpdateStatus(c.id, "ativo");
      return;
    }

    if (!confirm(`Marcar ${c.nome} como CANCELADO? O card ficará vermelho na Carteira e será movido para Cancelados em Inadimplência.`)) return;
    try {
      const { error } = await supabase.from("carteira").update({ status: "cancelado" }).eq("id", c.id);
      if (error) throw error;

      if (profile?.organizacao_id) {
        const { data: existingInad } = await supabase
          .from("inadimplentes")
          .select("id")
          .eq("organizacao_id", profile.organizacao_id)
          .eq("grupo", c.grupo)
          .eq("cota", c.cota);

        if (existingInad && existingInad.length > 0) {
          await supabase
            .from("inadimplentes")
            .update({ status: "cancelado" })
            .in("id", existingInad.map((i) => i.id));
        } else {
          await supabase.from("inadimplentes").insert({
            organizacao_id: profile.organizacao_id,
            nome: formatToUpper(c.nome),
            celular: c.celular,
            grupo: formatToFourDigits(c.grupo),
            cota: formatToFourDigits(c.cota),
            tipo_consorcio: c.tipo_consorcio,
            administradora: formatToUpper(c.administradora),
            valor_parcela: Number(c.valor_credito) * 0.005 || 0,
            parcelas_atrasadas: 1,
            parcelas_pagas: 0,
            status: "cancelado",
          });
        }
      }

      setClientes(prev => prev.map(item => item.id === c.id ? { ...item, status: "cancelado" } : item));
      toast({ title: `🗑️ ${c.nome} marcado como Cancelado!`, variant: "destructive" });
    } catch (e) {
      toast({ title: "Erro ao cancelar cota", variant: "destructive" });
    }
  };

  const handleToggleLanceFixo = async (id: string, currentVal: string | null) => {
    try {
      const newVal = currentVal === "SIM" ? null : "SIM";
      const { error } = await supabase.from("carteira").update({ protocolo_lance_fixo: newVal }).eq("id", id);
      if (error) throw error;
      setClientes(prev => prev.map(c => c.id === id ? { ...c, protocolo_lance_fixo: newVal } : c));
      toast({ title: newVal ? "Lance fixo ativado!" : "Lance fixo desativado!" });
    } catch (e) {
      toast({ title: "Erro ao atualizar lance fixo", variant: "destructive" });
    }
  };

  const handleDeleteContemplation = async (id: string) => {
    await supabase.from("cotas_contempladas").delete().eq("id", id);
    if (selectedGrupo) fetchContemplations(selectedGrupo);
  };

  const handleOpenTratativas = async (cliente: Cliente) => {
    setLoadingClientTratativas(cliente.id);

    try {
      // 1. Tentar buscar por lead_id se existir
      if (cliente.lead_id && cliente.lead_id.length > 5) {
        const { data: lead, error: lErr } = await supabase.from("leads").select("*").eq("id", cliente.lead_id).maybeSingle();
        if (lead && !lErr) {
          setSelectedLeadForHistory(lead as unknown as Lead);
          setLoadingClientTratativas(null);
          return;
        }
      }

      // 2. Tentar buscar por nome exato (ajudando em casos de perda de vínculo)
      const nomeLimpo = (cliente.nome || "").trim();
      const { data: existingLeads } = await supabase.from("leads")
        .select("*")
        .or(`nome.eq."${nomeLimpo}",nome.eq."${nomeLimpo} "`)
        .eq("organizacao_id", profile?.organizacao_id)
        .limit(1);

      if (existingLeads && existingLeads.length > 0) {
        const lead = existingLeads[0];
        setSelectedLeadForHistory(lead as unknown as Lead);
        if (!cliente.lead_id) {
          await supabase.from("carteira").update({ lead_id: lead.id }).eq("id", cliente.id);
        }
      } else {
        // 3. Criar lead shadow no banco (obrigatório para salvar histórico)
        const shadowStatusDate = cliente.data_adesao
          ? (cliente.data_adesao.includes('T') ? cliente.data_adesao : `${cliente.data_adesao}T12:00:00Z`)
          : new Date().toISOString();

        const { data: newLead, error: insErr } = await (supabase.from("leads") as any).insert({
          nome: cliente.nome,
          celular: cliente.celular || "",
          tipo_consorcio: cliente.tipo_consorcio || "imovel",
          valor_credito: cliente.valor_credito || 0,
          status: "fechado",
          status_updated_at: shadowStatusDate,
          organizacao_id: profile?.organizacao_id,
          origem: "carteira_shadow",
          grupo: cliente.grupo,
          cota: cliente.cota
        }).select().single();

        if (newLead && !insErr) {
          setSelectedLeadForHistory(newLead as unknown as Lead);
          await supabase.from("carteira").update({ lead_id: newLead.id }).eq("id", cliente.id);
        } else {
          toast({ title: "Erro de Vínculo", description: "Não foi possível criar o registro para salvar o histórico.", variant: "destructive" });
        }
      }
    } catch (e: any) {
      console.error("Erro critico ao abrir tratativas:", e);
      // Fallback básico para não travar a UI
      setSelectedLeadForHistory({
        id: cliente.id,
        nome: cliente.nome,
        valor_credito: cliente.valor_credito || 0,
        tipo_consorcio: cliente.tipo_consorcio || "imovel"
      } as any);
    } finally {
      setLoadingClientTratativas(null);
    }
  };

  const handleSyncData = async () => {
    setLoading(true);
    try {
      let cQuery = supabase.from("carteira").select("id, lead_id, data_adesao").not("lead_id", "is", null);
      if (profile?.organizacao_id) {
        cQuery = cQuery.eq("organizacao_id", profile.organizacao_id);
      }
      const { data: carteiraItems, error: cErr } = await cQuery;

      if (cErr) throw cErr;

      if (!carteiraItems || carteiraItems.length === 0) {
        toast({ title: "Nenhum vínculo encontrado para sincronizar" });
        return;
      }

      let syncCount = 0;
      for (const item of carteiraItems) {
        const { data: lead } = await supabase
          .from("leads")
          // CRÍTICO: incluir status_updated_at para salvar data_adesao
          .select("nome, grupo, cota, tipo_consorcio, valor_credito, administradora, status_updated_at, celular")
          .eq("id", item.lead_id)
          .single();

        if (lead) {
          const bestDate = lead.status_updated_at || null;
          await supabase.from("carteira").update({
            nome: lead.nome,
            grupo: lead.grupo,
            cota: lead.cota,
            tipo_consorcio: lead.tipo_consorcio,
            valor_credito: lead.valor_credito,
            administradora: lead.administradora,
            celular: lead.celular,
            // Persiste a melhor data apenas se a carteira não tiver data, para não sobrescrever
            ...((bestDate && !item.data_adesao) ? { data_adesao: bestDate } : {}),
          }).eq("id", item.id);
          syncCount++;
        }
      }

      // NOVO: Sincronização por Nome para itens sem lead_id ou com dados suspeitos
      let allCarteiraQuery = supabase.from("carteira").select("*");
      let allLeadsQuery = supabase.from("leads").select("*").in("status", ["fechado", "venda_fechada"]);
      if (profile?.organizacao_id) {
        allCarteiraQuery = allCarteiraQuery.eq("organizacao_id", profile.organizacao_id);
        allLeadsQuery = allLeadsQuery.eq("organizacao_id", profile.organizacao_id);
      }
      const { data: allCarteira } = await allCarteiraQuery;
      const { data: allLeadsVendidos } = await allLeadsQuery;

      if (allCarteira && allLeadsVendidos) {
        for (const c of allCarteira) {
          // Se as cotas não batem com o que deveria ser (ex: caso do João Batista)
          const matchingLeads = allLeadsVendidos.filter(l =>
            l.nome?.trim().toUpperCase() === c.nome?.trim().toUpperCase()
          );

          if (matchingLeads.length > 0) {
            // Tentar encontrar o melhor match ou atualizar o lead_id se estiver faltando
            // No caso do João, se ele tem 2 e na carteira tem 2, tentamos parear
            const leadMatch = matchingLeads.find(l => l.grupo === c.grupo && l.cota === c.cota);

            if (!leadMatch) {
              // Se não há match exato de grupo/cota, mas o nome bate, 
              // Priorizamos os dados do LEAD (como solicitado pelo usuário)
              // Se o cliente tem 2 e o lead tem 2, vamos atualizar as cotas da carteira
              // para baterem com os leads por ordem de ID ou similar
              const cIndex = allCarteira.filter(x => x.nome === c.nome).indexOf(c);
              if (matchingLeads[cIndex]) {
                const correctLead = matchingLeads[cIndex];
                await supabase.from("carteira").update({
                  lead_id: correctLead.id,
                  nome: formatToUpper(correctLead.nome),
                  grupo: formatToFourDigits(correctLead.grupo),
                  cota: formatToFourDigits(correctLead.cota),
                  valor_credito: correctLead.valor_credito,
                  administradora: formatToUpper(correctLead.administradora)
                }).eq("id", c.id);
                syncCount++;
              }
            }
          }
        }
      }

      toast({ title: `Sincronização concluída: ${syncCount} registros ajustados.` });

      // PARTE 2: Recuperar leads vendidos que não estão na carteira
      let vendidosQuery = supabase.from("leads").select("*").in("status", ["fechado", "venda_fechada"]);
      let currentCarteiraQuery = supabase.from("carteira").select("lead_id");
      if (profile?.organizacao_id) {
        vendidosQuery = vendidosQuery.eq("organizacao_id", profile.organizacao_id);
        currentCarteiraQuery = currentCarteiraQuery.eq("organizacao_id", profile.organizacao_id);
      }
      const { data: vendidos } = await vendidosQuery;
      const { data: currentCarteira } = await currentCarteiraQuery;

      if (vendidos && vendidos.length > 0) {
        // Pegar todos os lead_ids que JÁ estão na carteira após a primeira parte
        const existingIds = new Set((currentCarteira || []).map(i => i.lead_id));

        let restoredCount = 0;
        for (const v of vendidos) {
          if (!existingIds.has(v.id)) {
            // Se o lead vendido não está na carteira, restaurar
            // CRÍTICO: salvar data_adesao a partir do fechamento do lead
            const leadDate = v.status_updated_at || null;
            await supabase.from("carteira").insert({
              lead_id: v.id,
              nome: formatToUpper(v.nome),
              grupo: formatToFourDigits(v.grupo),
              cota: formatToFourDigits(v.cota),
              administradora: formatToUpper(v.administradora),
              valor_credito: v.valor_credito,
              tipo_consorcio: v.tipo_consorcio,
              celular: v.celular,
              organizacao_id: v.organizacao_id,
              status: "ativo",
              data_adesao: leadDate,
              created_at: new Date().toISOString()
            });
            restoredCount++;
          }
        }
        if (restoredCount > 0) {
          toast({ title: `${restoredCount} contratos restaurados dos Leads!` });
        }
      }

      fetchClientes();
    } catch (e) {
      toast({ title: "Erro na sincronização", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsInadimplente = async (c: Cliente) => {
    if (!profile?.organizacao_id) return;

    const confirmMove = confirm(`Deseja marcar ${c.nome} como inadimplente?`);
    if (!confirmMove) return;

    try {
      setLoading(true);
      const { error } = await supabase.from("inadimplentes").insert({
        nome: formatToUpper(c.nome),
        celular: c.celular,
        grupo: formatToFourDigits(c.grupo),
        cota: formatToFourDigits(c.cota),
        tipo_consorcio: c.tipo_consorcio,
        administradora: formatToUpper(c.administradora),
        valor_parcela: 0, // Necessita preenchimento manual no outro lado
        parcelas_atrasadas: 1,
        status: "em_atraso",
        organizacao_id: profile.organizacao_id
      });

      if (error) throw error;

      // Persiste o status de inadimplente na carteira para refletir a regra visual
      await supabase.from("carteira").update({ status: "inadimplente" }).eq("id", c.id);
      setClientes(prev => prev.map(item => item.id === c.id ? { ...item, status: "inadimplente" } : item));

      toast({ title: "Cliente enviado para Inadimplentes!" });
    } catch (e) {
      toast({ title: "Erro ao marcar inadimplência", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleAddContemplation = async () => {
    if (!selectedGrupo || !newCota || !profile?.organizacao_id) return;
    await supabase.from("cotas_contempladas").insert({
      grupo: selectedGrupo, cota: newCota, organizacao_id: profile.organizacao_id, created_at: new Date().toISOString()
    });
    setNewCota("");
    fetchContemplations(selectedGrupo);
  };

  const checkLotteryGlobal = () => {
    console.log("[Lottery Audit] Iniciando auditoria para o número:", lotteryNumber, "Administradora:", lotteryAdmin);
    if (!lotteryNumber) {
      console.log("[Lottery Audit] Nenhum número de loteria informado.");
      return;
    }

    const winners: any[] = [];
    const notificationsToTrigger: { title: string; description: string }[] = [];

    console.log(`[Lottery Audit] Total de clientes na carteira: ${clientes.length}`);

    clientes.forEach(c => {
      if (!c.grupo) return;

      const adminName = formatToUpper(c.administradora) || "NÃO INFORMADA";
      const matchesAdmin = lotteryAdmin === "TODAS" ||
        adminName.includes(lotteryAdmin) ||
        lotteryAdmin.includes(adminName);

      if (!matchesAdmin) {
        return;
      }

      const clientCotaNum = Number(c.cota?.replace(/\D/g, '') || "0");
      if (clientCotaNum === 0) return;

      // Auto-check against the historical contemplated data we already restored
      const historicFound = todasCotasContempladas.find(t => t.grupo === c.grupo && Number(t.cota) === clientCotaNum);

      const status = getLoteriaStatus(lotteryNumber, c.cota, c.grupo, c.administradora, c.tipo_consorcio);

      console.log(`[Lottery Audit] Verificando cliente: ${c.nome} | Grupo: ${c.grupo} | Cota: ${c.cota} | Admin: ${adminName} | Sorteada: ${status?.winCota} | Diff: ${status?.diff}`);

      if (status && status.winCota > 0) {
        const isSorteio = status.winCota === clientCotaNum;
        const isLanceFixoMatch = status.diff !== null && status.diff <= 10 && c.protocolo_lance_fixo === "SIM";
        const isCloseMatch = status.diff !== null && status.diff <= 10;
        const isCon = !!c.cota_contemplada;

        if (isSorteio) {
          winners.push({
            ...c,
            tipoGanhador: "sorteio",
            cotaSorteada: status.winCota
          });
          if (!isCon) {
            notificationsToTrigger.push({
              title: "🎉 COTA CONTEMPLADA!",
              description: `O cliente ${c.nome} (Grupo ${c.grupo}, Cota ${c.cota}) foi contemplado diretamente no sorteio!`
            });
          }
        } else if (isLanceFixoMatch) {
          winners.push({
            ...c,
            tipoGanhador: "lance_fixo",
            cotaSorteada: status.winCota
          });
          if (!isCon) {
            notificationsToTrigger.push({
              title: "🎯 LANCE FIXO CONTEMPLADO!",
              description: `O cliente ${c.nome} (Grupo ${c.grupo}, Cota ${c.cota}) está na margem de 10 números do sorteado (${status.winCota}) com Lance Fixo ativo!`
            });
          }
        } else if (isCloseMatch) {
          winners.push({
            ...c,
            tipoGanhador: "probabilidade_alta",
            cotaSorteada: status.winCota,
            diffCotas: status.diff
          });
          if (!isCon) {
            notificationsToTrigger.push({
              title: "⚡ Probabilidade de Contemplação!",
              description: `O cliente ${c.nome} (Grupo ${c.grupo}, Cota ${c.cota}) está a apenas ${status.diff} número(s) do sorteado (${status.winCota}).`
            });
          }
        } else if (historicFound) {
          winners.push({
            ...c,
            tipoGanhador: "historico",
            cotaSorteada: status.winCota
          });
        }
      } else if (historicFound) {
        winners.push({
          ...c,
          tipoGanhador: "historico",
          cotaSorteada: clientCotaNum
        });
      }
    });

    console.log(`[Lottery Audit] Ganhadores/Destaques encontrados: ${winners.length}`, winners);
    setLotteryWinners(winners);
    setLotteryChecked(true);

    // Trigger toast notifications
    if (notificationsToTrigger.length > 0) {
      console.log(`[Lottery Audit] Disparando ${notificationsToTrigger.length} notificações.`);
      notificationsToTrigger.forEach(({ title, description }) => {
        toast({ title, description });
      });
    }
  };

  useEffect(() => {
    localStorage.setItem("especialista_loteria_federal", lotteryNumber);
    if (lotteryNumber && lotteryNumber.replace(/\D/g, '').length >= 4) {
      checkLotteryGlobal();
    } else {
      setLotteryChecked(false);
      setLotteryWinners([]);
    }
  }, [lotteryNumber, clientes, lotteryAdmin]);

  const filteredAndSorted = clientes
    .filter(c => {
      const matchesSearch = (c.nome || "").toLowerCase().includes(searchTerm.toLowerCase()) || (c.grupo || "").includes(searchTerm);
      const adminName = formatToUpper(c.administradora) || "NÃO INFORMADA";
      const matchesAdmin = lotteryAdmin === "TODAS" ||
        adminName.includes(lotteryAdmin) ||
        lotteryAdmin.includes(adminName);
      const matchesStatus = sortOrder === "inadimplentes" ? c.status === "inadimplente" : true;
      return matchesSearch && matchesAdmin && matchesStatus;
    })
    .sort((a, b) => {
      if (sortOrder === "a-z") return (a.nome || "").localeCompare(b.nome || "");
      if (sortOrder === "valor-desc") return (b.valor_credito || 0) - (a.valor_credito || 0);
      if (sortOrder === "grupo-asc") return (a.grupo || "").localeCompare(b.grupo || "", undefined, { numeric: true });
      if (sortOrder === "grupo-desc") return (b.grupo || "").localeCompare(a.grupo || "", undefined, { numeric: true });
      if (sortOrder === "espera-desc") {
        const timeA = a.data_adesao ? new Date(a.data_adesao).getTime() : Date.now();
        const timeB = b.data_adesao ? new Date(b.data_adesao).getTime() : Date.now();
        return timeA - timeB;
      }
      return 0;
    });

  const getWaitTime = (dateStr?: string | null, endDateStr?: string | null): { label: string; urgent: boolean } => {
    if (!dateStr) return { label: "Data não informada", urgent: false };
    const date = new Date(dateStr);
    const now = endDateStr ? new Date(endDateStr) : new Date();
    const months = differenceInMonths(now, date);
    const days = differenceInDays(now, date);
    if (months >= 12) {
      const years = Math.floor(months / 12);
      const remMonths = months % 12;
      return {
        label: remMonths > 0 ? `${years} ano(s) e ${remMonths} mês(es)` : `${years} ano(s)`,
        urgent: true,
      };
    }
    if (months > 0) return { label: `${months} mês(es)`, urgent: months >= 6 };
    return { label: `${days} dia(s)`, urgent: false };
  };

  const handleSaveDate = async (id: string, leadId?: string | null) => {
    if (!editDateValue) return;
    try {
      const isoDate = new Date(editDateValue).toISOString();
      await (supabase.from("carteira") as any).update({ data_adesao: isoDate }).eq("id", id);

      // Se houver lead associado, atualizar nele também para manter sincronizado total
      if (leadId) {
        await (supabase.from("leads") as any).update({
          data_fechamento: isoDate,
          status_updated_at: isoDate
        }).eq("id", leadId);
      }

      setClientes(prev => prev.map(c => c.id === id ? { ...c, data_adesao: isoDate } : c));
      setEditingDateId(null);
      toast({ title: "Data atualizada com sucesso!" });
    } catch (e) {
      toast({ title: "Erro ao atualizar data", variant: "destructive" });
    }
  };

  const handleManualContemplationAction = async (client: Cliente) => {
    setManualContemplationClient(client);

    // Confetti effect
    const end = Date.now() + 2 * 1000;
    const colors = ['#f59e0b', '#fbbf24', '#34d399', '#10b981'];

    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors,
        zIndex: 9999
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors,
        zIndex: 9999
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());

    try {
      // Update DB to mark as contemplated if not already
      if (!client.cota_contemplada) {
        const newDate = new Date().toISOString();
        await supabase.from("carteira").update({ cota_contemplada: newDate }).eq("id", client.id);
        setClientes(prev => prev.map(c => c.id === client.id ? { ...c, cota_contemplada: newDate } : c));

        // Add to cotas_contempladas history
        if (client.grupo && client.cota && profile?.organizacao_id) {
          await supabase.from("cotas_contempladas").insert({
            grupo: client.grupo,
            cota: client.cota,
            organizacao_id: profile.organizacao_id,
            created_at: newDate
          });
        }
      }
    } catch (e) {
      console.error("Error setting contemplation", e);
    }
  };

  const getSegmentIcon = (tipo?: string | null) => {
    const t = tipo?.toLowerCase() || "";
    if (t.includes("imóvel") || t.includes("imovel")) return <Home className="h-3.5 w-3.5 text-blue-500" />;
    if (t.includes("veículo") || t.includes("carro") || t.includes("veiculo")) return <Car className="h-3.5 w-3.5 text-amber-500" />;
    if (t.includes("moto")) return <Bike className="h-3.5 w-3.5 text-purple-500" />;
    if (t.includes("pesado") || t.includes("caminhão") || t.includes("caminhao")) return <Truck className="h-3.5 w-3.5 text-emerald-500" />;
    if (t.includes("serviço") || t.includes("servico")) return <Wrench className="h-3.5 w-3.5 text-rose-500" />;
    return <Zap className="h-3.5 w-3.5 text-slate-300" />;
  };

  const handleAddNovaCota = async () => {
    if (!newCotaCliente || !newCotaForm.grupo || !newCotaForm.cota || !profile?.organizacao_id) return;
    setSavingNewCota(true);
    try {
      const isoDate = newCotaForm.data_adesao ? new Date(newCotaForm.data_adesao).toISOString() : new Date().toISOString();
      const { error } = await supabase.from("carteira").insert({
        nome: newCotaCliente.nome,
        celular: newCotaCliente.celular,
        administradora: newCotaCliente.administradora,
        tipo_consorcio: newCotaCliente.tipo_consorcio,
        grupo: formatToFourDigits(newCotaForm.grupo),
        cota: formatToFourDigits(newCotaForm.cota),
        valor_credito: Number(newCotaForm.valor_credito) || 0,
        data_adesao: isoDate,
        status: "ativo",
        organizacao_id: profile.organizacao_id,
      });
      if (error) throw error;
      toast({ title: "Nova cota adicionada com sucesso!" });
      setNewCotaCliente(null);
      setNewCotaForm({ grupo: "", cota: "", valor_credito: "", data_adesao: "" });
      fetchClientes();
    } catch (e) {
      toast({ title: "Erro ao adicionar cota", variant: "destructive" });
    } finally {
      setSavingNewCota(false);
    }
  };

  const [loadingClientTratativas, setLoadingClientTratativas] = useState<string | null>(null);

  if (loading) return <div className="p-20 text-center animate-pulse text-slate-400 font-bold uppercase tracking-widest">Carregando carteira...</div>;

  return (
    <div className="flex-1 flex flex-col min-h-0 relative group/main-scroll overflow-hidden">
      <div
        id="carteira-main-container"
        className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar p-1"
      >
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-black">Carteira de Clientes</h1>
          <Button onClick={restoreLegacyData} variant="outline" size="sm" className="font-bold">
            <History className="mr-2 h-4 w-4" /> Restaurar Histórico
          </Button>
        </div>

        {/* Lottery Device */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden">
          <Sparkles className="absolute top-4 right-4 h-32 w-32 opacity-10" />
          <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1">
              <h2 className="text-xl font-black flex items-center gap-2"><Calculator className="h-5 w-5" /> Filtro Global e Auditoria</h2>
              <p className="text-blue-100 text-sm font-medium mt-1">Selecione a administradora para filtrar a lista e processar auditorias de sorteio.</p>
            </div>
            <div className="flex flex-col gap-1 w-full md:w-auto">
              <div className="flex flex-col md:flex-row gap-2">
                <select
                  className="h-12 bg-white/10 border border-white/20 text-white rounded-md px-3 font-bold text-sm outline-none cursor-pointer appearance-none"
                  value={lotteryAdmin}
                  onChange={e => setLotteryAdmin(e.target.value)}
                >
                  <option value="TODAS" className="text-slate-800">Todas as Administradoras</option>
                  <option value="SERVOPA" className="text-slate-800 font-bold bg-amber-50">SERVOPA</option>
                  {Array.from(new Set(["MAGALU", "ADEMICON", ...clientes.map(c => formatToUpper(c.administradora)).filter(Boolean)])).sort().map(admin => (
                    admin !== "SERVOPA" && <option key={admin as string} value={admin as string} className="text-slate-800">{admin as string}</option>
                  ))}
                </select>
                <Input
                  placeholder="Loteria Federal..."
                  value={lotteryNumber}
                  onChange={e => setLotteryNumber(e.target.value)}
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-blue-200 min-w-[150px]"
                />
                <Button onClick={checkLotteryGlobal} className="h-12 bg-white text-blue-700 hover:bg-blue-50 font-black uppercase text-xs shrink-0">
                  Processar Sorteio
                </Button>
              </div>

            </div>
          </div>

          {lotteryChecked && (
            <div className="mt-4 p-4 bg-white/10 rounded-xl border border-white/20 animate-in fade-in slide-in-from-top-4">
              {lotteryNumber && lotteryNumber.replace(/\D/g, '').length >= 4 && (
                <div className="mb-4 p-3 bg-white/5 rounded-xl border border-white/10">
                  <p className="text-blue-200 text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-400" />
                    Pedras Chaves (Por Grupo)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const uniqueGroups = new Map<string, { admin: string; cotaSorteada: number }>();
                      clientes.forEach(c => {
                        if (!c.grupo) return;
                        const adminName = formatToUpper(c.administradora) || "NÃO INFORMADA";
                        const matchesAdmin = lotteryAdmin === "TODAS" ||
                          adminName.includes(lotteryAdmin) ||
                          lotteryAdmin.includes(adminName);
                        if (!matchesAdmin) return;

                        if (!uniqueGroups.has(c.grupo)) {
                          const status = getLoteriaStatus(lotteryNumber, "1", c.grupo, c.administradora, c.tipo_consorcio);
                          if (status && status.winCota > 0) {
                            uniqueGroups.set(c.grupo, { admin: adminName, cotaSorteada: status.winCota });
                          }
                        }
                      });

                      const entries = Array.from(uniqueGroups.entries()).sort((a, b) => a[0].localeCompare(b[0]));

                      if (entries.length === 0) return <span className="text-xs text-blue-300/50">Nenhum grupo listado.</span>;

                      return entries.map(([grupo, data]) => (
                        <div key={grupo} className="bg-blue-900/40 px-2.5 py-1 rounded border border-blue-400/20 text-white text-xs flex items-center gap-2">
                          <span className="font-bold opacity-70">G: {grupo}</span>
                          <span className="font-black text-amber-400">{data.cotaSorteada}</span>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {lotteryWinners.length > 0 ? (
                <div>
                  <p className="font-black text-emerald-300 text-sm uppercase tracking-widest mb-2">🎉 {lotteryWinners.length} Ganhador(es) Encontrado(s){lotteryAdmin !== "TODAS" ? ` NA ${lotteryAdmin}` : ""}!</p>
                  <div className="flex flex-col gap-2">
                    {lotteryWinners.map(w => (
                      <div key={w.id} className="bg-emerald-500/20 px-3 py-2 rounded-lg flex items-center justify-between gap-4">
                        <span className="font-bold flex-1 truncate">{w.nome}</span>
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-200 shrink-0">{w.administradora}</span>
                        <span className="text-xs font-black bg-emerald-500 px-2 py-0.5 rounded shrink-0">G: {w.grupo} | C: {w.cota}</span>
                        <Badge className={`text-[9px] font-black uppercase px-2 py-0.5 rounded shrink-0 ${(w as any).tipoGanhador === "sorteio" ? "bg-blue-600 text-white hover:bg-blue-700" :
                          (w as any).tipoGanhador === "lance_fixo" ? "bg-amber-500 text-white hover:bg-amber-600 animate-pulse" :
                            (w as any).tipoGanhador === "probabilidade_alta" ? "bg-rose-500 text-white hover:bg-rose-600 animate-pulse" :
                              "bg-slate-600 text-white hover:bg-slate-700"
                          }`}>
                          {(w as any).tipoGanhador === "sorteio" ? "Sorteio" :
                            (w as any).tipoGanhador === "lance_fixo" ? "Lance Fixo" :
                              (w as any).tipoGanhador === "probabilidade_alta" ? "Probabilidade de Contemplação" :
                                "Histórico"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="font-bold text-center text-blue-100 text-sm">Nenhum cliente da {lotteryAdmin !== "TODAS" ? lotteryAdmin : "sua carteira"} coincide com a cota sorteada. ℹ️</p>
              )}
            </div>
          )}
        </div>

        {/* Painel Global Removido a pedido do usuario para manter como antes */}

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar por nome ou grupo..."
              className="pl-10 h-12 bg-white rounded-xl"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-100">
            <ArrowUpDown className="h-4 w-4 text-slate-400 ml-2 shrink-0" />
            <select
              className="h-8 bg-transparent text-xs font-black text-slate-600 outline-none pr-4 w-full md:w-auto uppercase tracking-wide cursor-pointer"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
            >
              <option value="a-z">Ordem Alfabética</option>
              <option value="inadimplentes">Inadimplentes</option>
              <option value="espera-desc">Tempo de Espera</option>
              <option value="valor-desc">Maior Crédito</option>
              <option value="grupo-asc">Grupo (Menor ➡️ Maior)</option>
              <option value="grupo-desc">Grupo (Maior ➡️ Menor)</option>
            </select>
          </div>

          <Button
            variant={selectedClients.size === filteredAndSorted.length && filteredAndSorted.length > 0 ? "default" : "outline"}
            size="sm"
            onClick={() => {
              if (selectedClients.size === filteredAndSorted.length && filteredAndSorted.length > 0) {
                setSelectedClients(new Set());
              } else {
                setSelectedClients(new Set(filteredAndSorted.map(c => c.id)));
              }
            }}
            className={`h-12 gap-2 rounded-xl px-4 font-black uppercase text-xs ${selectedClients.size === filteredAndSorted.length && filteredAndSorted.length > 0 ? "bg-indigo-600 text-white hover:bg-indigo-700" : "bg-white text-slate-600 border-slate-100 hover:bg-slate-50"}`}
          >
            <ClipboardList className="h-4 w-4" />
            {selectedClients.size === filteredAndSorted.length && filteredAndSorted.length > 0 ? "Desmarcar Todos" : "Selecionar Todos"}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (filteredAndSorted.length === 0) {
                toast({ title: "Nenhum cliente para exportar." });
                return;
              }

              const title = lotteryAdmin !== "TODAS"
                ? `Relatório de Clientes - ${lotteryAdmin}`
                : `Relatório Geral de Clientes`;

              const reportLines = filteredAndSorted.map(c =>
                `Nome: ${c.nome} | Segmento: ${formatToUpper(c.tipo_consorcio || 'N/I')} | Grupo: ${c.grupo} | Cota: ${c.cota}`
              );

              const textToCopy = `${title}\n\n${reportLines.join('\n')}\n\nTotal de Clientes: ${filteredAndSorted.length}`;

              navigator.clipboard.writeText(textToCopy).then(() => {
                toast({ title: "Copiado para área de transferência!" });
              }).catch(() => {
                toast({ title: "Pronto para imprimir!" });
              });

              const printWindow = window.open('', '_blank');
              if (printWindow) {
                printWindow.document.write(`
                <html>
                  <head>
                    <title>${title}</title>
                    <style>
                      body { font-family: Arial, sans-serif; padding: 20px; }
                      h1 { font-size: 18px; border-bottom: 1px solid #ccc; padding-bottom: 10px; }
                      table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
                      th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                      th { background-color: #f2f2f2; }
                    </style>
                  </head>
                  <body>
                    <h1>${title} (Total: ${filteredAndSorted.length})</h1>
                    <table>
                      <thead>
                        <tr>
                          <th>Nome</th>
                          <th>Segmento</th>
                          <th>Grupo</th>
                          <th>Cota</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${filteredAndSorted.map(c => `
                          <tr>
                            <td>${c.nome}</td>
                            <td>${formatToUpper(c.tipo_consorcio || 'N/I')}</td>
                            <td>${c.grupo}</td>
                            <td>${c.cota}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                    <script>
                      window.onload = function() { window.print(); }
                    </script>
                  </body>
                </html>
              `);
                printWindow.document.close();
              }
            }}
            className="h-12 gap-2 text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100 rounded-xl px-4 font-black uppercase text-xs"
          >
            <FileText className="h-4 w-4" />
            Exportar Relatório
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSyncData}
            className="h-12 gap-2 text-slate-600 bg-white border-slate-100 rounded-xl px-4 font-black uppercase text-xs"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Sincronizar
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(() => {
            // Agrupar por nome normalizado
            const grouped = new Map<string, Cliente[]>();
            filteredAndSorted.forEach(c => {
              const key = (c.nome || "").trim().toUpperCase();
              if (!grouped.has(key)) grouped.set(key, []);
              grouped.get(key)!.push(c);
            });

            return Array.from(grouped.entries()).map(([nomeKey, cotas]) => {
              const primeiro = cotas[0];
              const multiCota = cotas.length > 1;
              const totalCredito = cotas.reduce((s, c) => s + Number(c.valor_credito || 0), 0);

              // Helper: render cota status badge row
              const renderCotaStatus = (c: Cliente) => {
                if (editingDateId === c.id) return (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-slate-50 border-slate-200">
                    <Input type="date" className="h-8 text-xs font-bold" value={editDateValue} onChange={e => setEditDateValue(e.target.value)} />
                    <Button size="sm" className="h-8 text-xs font-black" onClick={() => handleSaveDate(c.id, c.lead_id)}>Salvar</Button>
                    <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setEditingDateId(null)}>Cancelar</Button>
                  </div>
                );
                    const wait = getWaitTime(c.data_adesao, c.cota_contemplada);
                    const isCancelado = c.status === "cancelado";
                    const isIn = c.status === "inadimplente"; const isCon = !!c.cota_contemplada;

                    // Calculate real-time closeness to lottery draw
                    const lotStatus = lotteryNumber ? getLoteriaStatus(lotteryNumber, c.cota, c.grupo, c.administradora, c.tipo_consorcio) : null;

                    const renderCloseWarning = () => {
                      if (!lotStatus || lotStatus.diff === null || lotStatus.diff > 10 || isCon) return null;

                      const isExact = lotStatus.diff === 0;
                      const isLF = lotStatus.diff <= 10 && c.protocolo_lance_fixo === "SIM";

                      if (isExact) {
                        return (
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-lg animate-pulse text-[10px] font-black uppercase justify-center w-full">
                            <span>🏆 Contemplado no Sorteio!</span>
                          </div>
                        );
                      }

                      if (isLF) {
                        return (
                          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-lg animate-pulse text-[10px] font-black uppercase justify-center w-full">
                            <span>🏹 Margem de Contemplação: Lance Fixo (Dif: {lotStatus.diff})</span>
                          </div>
                        );
                      }

                      return (
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 text-rose-700 border border-rose-100 rounded-lg animate-pulse text-[10px] font-black uppercase justify-center w-full">
                          <span>⚡ Probabilidade de Contemplação (Dif: {lotStatus.diff})</span>
                        </div>
                      );
                    };

                    return (
                      <div className="space-y-2 w-full">
                        {renderCloseWarning()}
                        <div className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg border relative ${isCancelado ? "bg-red-100 text-red-800 border-red-300" : isIn ? "bg-rose-50 text-rose-700 border-rose-200" : isCon ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-amber-50 text-amber-700 border-amber-100"}`}>
                          <Clock className="h-3 w-3 shrink-0" />
                          <div className="flex-1">
                            <p className="text-[9px] font-black uppercase text-center opacity-80 tracking-widest">{isCancelado ? "Cota Cancelada" : isIn ? "Cliente Inadimplente" : isCon ? "Cota Contemplada" : "Aguardando contemplação"}</p>
                            <p className={`text-[12px] font-black uppercase tracking-wider text-center ${isCancelado ? "text-red-800" : isIn ? "text-rose-700" : isCon ? "text-blue-700" : "text-amber-700"}`}>{isCancelado ? "Arquivado em Cancelados" : isIn ? `Total: ${wait.label}` : wait.label}</p>
                          </div>
                          <button onClick={() => { setEditingDateId(c.id); setEditDateValue(c.data_adesao ? new Date(c.data_adesao).toISOString().split('T')[0] : ''); }} className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md bg-white/50 hover:bg-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-slate-600 shadow-sm" title="Corrigir Data de Adesão"><Pencil className="h-3 w-3" /></button>
                        </div>
                      </div>
                    );
                  };

                  // Helper: cota action buttons
                  const renderCotaActions = (c: Cliente) => (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={loadingClientTratativas === c.id}
                        className={`flex-1 h-8 text-[9px] font-black uppercase gap-1.5 ${c.lead_id && leadsComLance.has(c.lead_id) ? "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600" : "border-slate-200 hover:bg-slate-50 text-slate-600"}`}
                        onTouchStart={(e) => e.stopPropagation()}
                        onClick={() => handleOpenTratativas(c)}
                      >
                        {loadingClientTratativas === c.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : <NotebookPen className="h-3 w-3" />}
                        {c.lead_id && leadsComLance.has(c.lead_id) ? "Lance" : "Tratativas"}
                      </Button>
                      {c.celular && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-emerald-500 hover:bg-emerald-50 rounded-lg shrink-0"
                            onClick={() => {
                              const digits = c.celular?.replace(/\D/g, "") || "";
                              const formattedPhone = digits.startsWith("55") ? digits : `55${digits}`;
                              window.open(getWhatsAppWebUrl(formattedPhone), "_blank");
                            }}
                            title="WhatsApp"
                          >
                            <WhatsAppIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-sky-500 hover:bg-sky-50 rounded-lg shrink-0"
                            onClick={() => {
                              telegramService.abrirChatTelegram({
                                destinatario: c.celular || "",
                                mensagem: `Olá, ${c.nome}! Tudo bem? Aqui é o Fabrício da Prospera Plan / Consórcio Magalu.`
                              });
                            }}
                            title="Telegram"
                          >
                            <TelegramIcon className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      {c.boleto_url && <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase bg-blue-50 text-blue-600" onClick={() => window.open(c.boleto_url!, '_blank')}><FileText className="h-3 w-3" /></Button>}
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50 rounded-lg shrink-0" onClick={() => handleMarkAsInadimplente(c)} title="Inadimplente"><ShieldAlert className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className={`h-8 w-8 p-0 rounded-lg shrink-0 ${c.status === "cancelado" ? "text-emerald-600 hover:bg-emerald-50" : "text-red-600 hover:bg-red-100"}`} onClick={() => handleToggleCancelado(c)} title={c.status === "cancelado" ? "Restaurar para Ativo" : "Marcar como Cancelado"}>{c.status === "cancelado" ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />}</Button>
                      {!c.cota_contemplada && c.status !== "cancelado" && <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-amber-500 hover:bg-amber-50 rounded-lg shrink-0" onClick={() => handleManualContemplationAction(c)} title="Contemplar"><Trophy className="h-4 w-4" /></Button>}
                    </div>
                  );

                  const novaCotaBtn = (
                    <Button size="sm" variant="outline" className="h-6 px-2 text-[9px] font-black uppercase gap-1 text-indigo-600 border-indigo-200 hover:bg-indigo-50" onClick={() => { setNewCotaCliente({ nome: primeiro.nome, celular: primeiro.celular, administradora: primeiro.administradora, tipo_consorcio: primeiro.tipo_consorcio }); setNewCotaForm({ grupo: "", cota: "", valor_credito: "", data_adesao: "" }); }}>
                      <Plus className="h-3 w-3" /> Nova Cota
                    </Button>
                  );

                  // ── SINGLE COTA: original compact card ─────────────────────────────
                  if (!multiCota) {
                    const c = cotas[0];
                    return (
                        <div key={nomeKey} className={`p-4 rounded-2xl shadow-sm hover:shadow-md transition-all ${c.status === "cancelado" ? "bg-red-50/90 border-2 border-red-400 shadow-red-100" : "bg-white border border-slate-100"}`}>
                          <div className="flex items-start justify-between mb-3 gap-2">
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  checked={selectedClients.has(c.id)}
                                  onCheckedChange={(checked) => {
                                    const newSet = new Set(selectedClients);
                                    if (checked) newSet.add(c.id);
                                    else newSet.delete(c.id);
                                    setSelectedClients(newSet);
                                  }}
                                  className="h-4 w-4 rounded border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                                />
                                {getSegmentIcon(c.tipo_consorcio)}
                                <h4 className="font-black text-slate-900 truncate">{formatToUpper(c.nome)}</h4>
                              </div>
                              {c.administradora && <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded uppercase w-fit mt-1">{formatToUpper(c.administradora)}</span>}
                            </div>
                            <Badge variant={c.status === "cancelado" || c.status === "inadimplente" ? "destructive" : c.cota_contemplada ? "default" : "outline"} className="text-[10px] font-black uppercase shrink-0">
                              {c.status === "cancelado" ? "CANCELADO" : c.status === "inadimplente" ? "INADIMPLENTE" : c.cota_contemplada ? "CONTEMPLADO" : "ATIVO"}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-4 text-xs mb-4">
                            <div className="cursor-pointer bg-slate-50 p-2 rounded-lg hover:bg-slate-100" onClick={() => c.grupo && (setSelectedGrupo(c.grupo), setShowContemplations(true), fetchContemplations(c.grupo))}>
                              <p className="text-slate-400 font-bold uppercase text-[9px]">Grupo / Cota</p>
                              <p className="font-black flex items-center gap-1">{formatToFourDigits(c.grupo) || "-"} / {formatToFourDigits(c.cota) || "-"} <ExternalLink className="h-3 w-3" /></p>
                            </div>
                            <div className="p-2 border-l border-slate-50">
                              <p className="text-slate-400 font-bold uppercase text-[9px]">Crédito</p>
                              <p className="font-black text-blue-600">{formatCurrency(Number(c.valor_credito || 0))}</p>
                            </div>
                          </div>
                          <div className="mb-3 flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100 hover:bg-slate-100 transition-colors">
                            <Checkbox
                              id={`lance-fixo-${c.id}`}
                              checked={c.protocolo_lance_fixo === "SIM"}
                              onCheckedChange={() => handleToggleLanceFixo(c.id, c.protocolo_lance_fixo)}
                              className="h-4 w-4 rounded border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600 cursor-pointer"
                            />
                            <label htmlFor={`lance-fixo-${c.id}`} className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                              🏹 Lance Fixo Ativo
                            </label>
                          </div>
                          <div className="mb-4">{renderCotaStatus(c)}</div>
                          <div className="flex gap-2">
                            {renderCotaActions(c)}
                            <div className="ml-auto">{novaCotaBtn}</div>
                          </div>
                        </div>
                        );
          }

                        // ── MULTI-COTA: same card, side by side in the same row ────────────
                        return (
                        <div key={nomeKey} className="col-span-full">
                          {/* Thin grouping strip */}
                          <div className="flex items-center justify-between px-1 mb-2">
                            <div className="flex items-center gap-2">
                              {getSegmentIcon(primeiro.tipo_consorcio)}
                              <span className="text-xs font-black text-indigo-700 uppercase tracking-wide">{formatToUpper(primeiro.nome)}</span>
                              <span className="text-[9px] font-black bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full">{cotas.length} COTAS · Total: {formatCurrency(totalCredito)}</span>
                            </div>
                            {novaCotaBtn}
                          </div>

                          {/* Row of identical compact cards */}
                          <div className={`grid gap-4 ${cotas.length === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
                            {cotas.map((c, idx) => (
                                <div key={c.id} className={`p-4 rounded-2xl shadow-sm hover:shadow-md transition-all ${c.status === "cancelado" ? "bg-red-50/90 border-2 border-red-400 shadow-red-100" : "bg-white border border-indigo-100"}`}>
                                  <div className="flex items-start justify-between mb-3 gap-2">
                                    <div className="flex flex-col min-w-0">
                                      <div className="flex items-center gap-2">
                                        <Checkbox
                                          checked={selectedClients.has(c.id)}
                                          onCheckedChange={(checked) => {
                                            const newSet = new Set(selectedClients);
                                            if (checked) newSet.add(c.id);
                                            else newSet.delete(c.id);
                                            setSelectedClients(newSet);
                                          }}
                                          className="h-4 w-4 rounded border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600"
                                        />
                                        <span className="text-[9px] font-black text-indigo-400 bg-indigo-50 px-1.5 py-0.5 rounded uppercase">Cota {idx + 1}</span>
                                      </div>
                                      {c.administradora && <span className="text-[9px] font-black text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded uppercase w-fit mt-1">{formatToUpper(c.administradora)}</span>}
                                    </div>
                                    <Badge variant={c.status === "cancelado" || c.status === "inadimplente" ? "destructive" : c.cota_contemplada ? "default" : "outline"} className="text-[10px] font-black uppercase shrink-0">
                                      {c.status === "cancelado" ? "CANCELADO" : c.status === "inadimplente" ? "INADIMPLENTE" : c.cota_contemplada ? "CONTEMPLADO" : "ATIVO"}
                                    </Badge>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4 text-xs mb-4">
                                    <div className="cursor-pointer bg-slate-50 p-2 rounded-lg hover:bg-slate-100" onClick={() => c.grupo && (setSelectedGrupo(c.grupo), setShowContemplations(true), fetchContemplations(c.grupo))}>
                                      <p className="text-slate-400 font-bold uppercase text-[9px]">Grupo / Cota</p>
                                      <p className="font-black flex items-center gap-1">{formatToFourDigits(c.grupo) || "-"} / {formatToFourDigits(c.cota) || "-"} <ExternalLink className="h-3 w-3" /></p>
                                    </div>
                                    <div className="p-2 border-l border-slate-50">
                                      <p className="text-slate-400 font-bold uppercase text-[9px]">Crédito</p>
                                      <p className="font-black text-blue-600">{formatCurrency(Number(c.valor_credito || 0))}</p>
                                    </div>
                                  </div>
                                  <div className="mb-3 flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100 hover:bg-slate-100 transition-colors">
                                    <Checkbox
                                      id={`lance-fixo-${c.id}`}
                                      checked={c.protocolo_lance_fixo === "SIM"}
                                      onCheckedChange={() => handleToggleLanceFixo(c.id, c.protocolo_lance_fixo)}
                                      className="h-4 w-4 rounded border-slate-300 data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600 cursor-pointer"
                                    />
                                    <label htmlFor={`lance-fixo-${c.id}`} className="text-xs font-bold text-slate-700 cursor-pointer select-none">
                                      🏹 Lance Fixo Ativo
                                    </label>
                                  </div>
                                  <div className="mb-4">{renderCotaStatus(c)}</div>
                                  {renderCotaActions(c)}
                                </div>
                ))}
                              </div>
            </div>
                          );
        });
      })()}
                        </div>

                        {/* Floating Action Bar para Disparo em Massa */}
                        {selectedClients.size > 0 && (
                          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white px-6 py-4 rounded-full shadow-[0_10px_40px_-10px_rgba(0,0,0,0.3)] border border-indigo-100 flex items-center gap-6 z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-black text-lg">
                                {selectedClients.size}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-sm font-black text-slate-900">Clientes Selecionados</span>
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Prontos para envio</span>
                              </div>
                            </div>
                            <div className="h-10 w-px bg-slate-200"></div>
                            <div className="flex items-center gap-3">
                              <Button
                                variant="ghost"
                                onClick={() => setSelectedClients(new Set())}
                                className="font-bold text-slate-500 hover:text-slate-700"
                              >
                                Cancelar
                              </Button>
                              <Button
                                onClick={() => setShowBulkMessageModal(true)}
                                className="bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-widest gap-2 shadow-lg shadow-emerald-500/20"
                              >
                                <Zap className="h-4 w-4 fill-white" /> Disparo em Massa
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Modal Nova Cota */}
                        <BulkWhatsAppModal
                          open={showBulkMessageModal}
                          onOpenChange={setShowBulkMessageModal}
                          selectedClients={clientes.filter(c => selectedClients.has(c.id))}
                          organizacaoId={profile?.organizacao_id}
                          onComplete={() => {
                            setShowBulkMessageModal(false);
                            setSelectedClients(new Set());
                          }}
                        />

                        <Dialog open={!!newCotaCliente} onOpenChange={(open) => { if (!open) setNewCotaCliente(null); }}>
                          <DialogContent className="max-w-sm">
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                <Plus className="h-5 w-5 text-indigo-500" />
                                Nova Cota — {newCotaCliente?.nome}
                              </DialogTitle>
                              <DialogDescription className="text-xs text-slate-500">
                                Os dados do cliente ({newCotaCliente?.administradora}) serão mantidos. Preencha apenas os dados do novo contrato.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-3 py-2">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-[10px] font-black uppercase text-slate-500">Grupo</label>
                                  <Input placeholder="ex: 1561" value={newCotaForm.grupo} onChange={e => setNewCotaForm(p => ({ ...p, grupo: e.target.value }))} className="h-9 font-bold mt-1" />
                                </div>
                                <div>
                                  <label className="text-[10px] font-black uppercase text-slate-500">Cota</label>
                                  <Input placeholder="ex: 0617" value={newCotaForm.cota} onChange={e => setNewCotaForm(p => ({ ...p, cota: e.target.value }))} className="h-9 font-bold mt-1" />
                                </div>
                              </div>
                              <div>
                                <label className="text-[10px] font-black uppercase text-slate-500">Crédito (R$)</label>
                                <Input type="number" placeholder="ex: 106000" value={newCotaForm.valor_credito} onChange={e => setNewCotaForm(p => ({ ...p, valor_credito: e.target.value }))} className="h-9 font-bold mt-1" />
                              </div>
                              <div>
                                <label className="text-[10px] font-black uppercase text-slate-500">Data de Adesão / Fechamento</label>
                                <Input type="date" value={newCotaForm.data_adesao} onChange={e => setNewCotaForm(p => ({ ...p, data_adesao: e.target.value }))} className="h-9 font-bold mt-1" />
                              </div>
                            </div>
                            <div className="flex gap-2 pt-2">
                              <Button variant="outline" className="flex-1" onClick={() => setNewCotaCliente(null)}>Cancelar</Button>
                              <Button
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-black"
                                disabled={savingNewCota || !newCotaForm.grupo || !newCotaForm.cota}
                                onClick={handleAddNovaCota}
                              >
                                {savingNewCota ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Salvar Nova Cota"}
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={!!manualContemplationClient} onOpenChange={(open) => { if (!open) setManualContemplationClient(null); }}>
                          <DialogContent className="max-w-sm text-center p-8 bg-gradient-to-br from-amber-400 to-amber-600 border-none rounded-3xl shadow-2xl">
                            <DialogHeader>
                              <DialogTitle className="sr-only">Cliente Contemplado</DialogTitle>
                            </DialogHeader>
                            <Trophy className="h-20 w-20 mx-auto text-white drop-shadow-md mb-4 animate-bounce" />
                            <h2 className="text-3xl font-black text-white uppercase tracking-wider mb-2 drop-shadow-md">
                              Contemplado!
                            </h2>
                            <p className="text-amber-100 font-bold mb-4">
                              {manualContemplationClient?.nome}
                            </p>
                            <p className="text-sm text-amber-100 bg-black/10 rounded-lg px-4 py-2 inline-block font-black mt-2">
                              G: {manualContemplationClient?.grupo} / C: {manualContemplationClient?.cota}
                            </p>
                            <Button
                              className="w-full mt-6 bg-white text-amber-600 hover:bg-amber-50 font-black uppercase tracking-widest h-12 rounded-xl"
                              onClick={() => setManualContemplationClient(null)}
                            >
                              Incrível!
                            </Button>
                          </DialogContent>
                        </Dialog>

                        <HistoricoModal
                          lead={selectedLeadForHistory}
                          onClose={() => {
                            setSelectedLeadForHistory(null);
                            // Atualiza para garantir que se um lance foi incluído, o botão fique verde
                            fetchClientes();
                          }}
                        />

                        <Dialog open={showContemplations} onOpenChange={setShowContemplations}>
                          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                <Trophy className="h-5 w-5 text-amber-500" />
                                Cotas Contempladas — Grupo {selectedGrupo}
                              </DialogTitle>
                              <DialogDescription className="text-xs text-slate-500">
                                {cotasContempladas.length} cota(s) registrada(s). Digite o número e pressione Enter ou clique em Incluir.
                              </DialogDescription>
                            </DialogHeader>

                            {/* Input fixo — sempre visível */}
                            <div className="flex gap-2 pt-2 pb-3 border-b border-slate-100 shrink-0">
                              <Input
                                placeholder="Nº da cota contemplada..."
                                value={newCota}
                                onChange={e => setNewCota(e.target.value)}
                                onKeyDown={e => e.key === "Enter" && handleAddContemplation()}
                                className="h-11 text-base font-bold"
                                autoFocus
                              />
                              <Button
                                onClick={handleAddContemplation}
                                disabled={!newCota.trim()}
                                className="h-11 px-6 font-black bg-amber-500 hover:bg-amber-600 text-white shrink-0"
                              >
                                <Plus className="h-4 w-4 mr-1" /> Incluir
                              </Button>
                            </div>

                            {/* Grade de cotas com scroll independente */}
                            <div className="flex-1 overflow-y-auto pr-1">
                              {loadingContemplations ? (
                                <div className="flex items-center justify-center py-10 text-slate-400 text-sm animate-pulse">
                                  Carregando cotas...
                                </div>
                              ) : cotasContempladas.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
                                  <Trophy className="h-8 w-8 opacity-20" />
                                  <p className="text-sm font-medium">Nenhuma cota contemplada registrada.</p>
                                </div>
                              ) : (
                                <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 py-3">
                                  {cotasContempladas.map(c => (
                                    <div
                                      key={c.id}
                                      className="group relative aspect-square bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center font-black text-sm text-amber-800 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-all cursor-default"
                                    >
                                      {c.cota}
                                      <button
                                        onClick={() => handleDeleteContemplation(c.id)}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                                        title="Excluir cota"
                                      >
                                        <Trash2 className="h-2.5 w-2.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>

      {/* Vertical Scroll Controls - Facilitated Methodology (Desktop Only) */ }
                    <div className="hidden lg:flex absolute right-4 bottom-4 flex flex-col gap-2 opacity-70 hover:opacity-100 transition-opacity z-20">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-10 w-10 rounded-full shadow-2xl bg-white/95 border-2 border-primary/20 text-primary hover:bg-primary hover:text-white transition-all"
                        onClick={() => {
                          const container = document.getElementById('carteira-main-container');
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
                          const container = document.getElementById('carteira-main-container');
                          container?.scrollBy({ top: 400, behavior: 'smooth' });
                        }}
                      >
                        <ChevronDown className="h-6 w-6" />
                      </Button>
                    </div>
    </div>
        );
}

