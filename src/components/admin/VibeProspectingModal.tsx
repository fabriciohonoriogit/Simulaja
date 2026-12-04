import React, { useState } from "react";
import { buildPersonalizedSimulatorUrl } from "@/utils/adTracking";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles,
  Loader2,
  Building2,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Users,
  CheckSquare,
  Square
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { WhatsAppIcon } from "@/components/SocialIcons";
import { buscarEmpresasPorCidade } from "@/services/radarLocalService";

export interface VibeProspect {
  id: string;
  nome: string;
  cargo: string;
  empresa: string;
  cidade: string;
  uf: string;
  telefone: string;
  email: string;
  segmento: "pesados" | "imovel" | "veiculo";
  valorCredito: number;
  prazoMeses: number;
  parcela5050: number;
  temperatura: "quente" | "morno";
  ganchoAbordagem: string;
  selecionado: boolean;
}

interface VibeProspectingModalProps {
  open: boolean;
  onClose: () => void;
  organizacaoId?: string;
  onLeadsImported?: () => void;
}

// Exatamente 2 Prompts Principais de Alta Conversão recomendados pelo Jarvis
export const SUGESTOES_PROMPTS_JARVIS = [
  {
    id: "pesados_frotas",
    badge: "🚛 Frotistas & Pesados",
    titulo: "Renovação de Caminhões & Frotas no PR",
    prompt: "Frotistas, transportadoras e empresários de logística em Curitiba, Paranaguá e região para renovação de cavalos mecânicos com cartas de 250k a 350k, meia parcela 50/50 e lance embutido de 25%.",
    segmento: "pesados" as const,
  },
  {
    id: "imoveis_medicos",
    badge: "🏢 Imóveis & Médicos",
    titulo: "Alavancagem Patrimonial & Clínicas",
    prompt: "Médicos cardiologistas, dentistas e empresários de clínicas em Curitiba buscando compra ou alavancagem de sede comercial com cartas de 400k a 600k no plano de meia parcela reduzida.",
    segmento: "imovel" as const,
  },
];

export function VibeProspectingModal({
  open,
  onClose,
  organizacaoId,
  onLeadsImported,
}: VibeProspectingModalProps) {
  const [promptInput, setPromptInput] = useState(SUGESTOES_PROMPTS_JARVIS[0].prompt);
  const [quantidade, setQuantidade] = useState<number>(10); // 10 a 20 clientes por vez
  const [loading, setLoading] = useState(false);
  const [prospects, setProspects] = useState<VibeProspect[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [vibeTom, setVibeTom] = useState<"lance_embutido" | "srv_consultivo" | "investidor" | "humanizado">("lance_embutido");

  const handleRunVibeSearch = async (overridePrompt?: string, overrideQtd?: number) => {
    const activePrompt = overridePrompt || promptInput;
    const qtd = overrideQtd || quantidade;

    if (!activePrompt.trim()) {
      toast.error("Digite o perfil ou objetivo da prospecção!");
      return;
    }

    setLoading(true);
    setProspects([]);

    try {
      const lower = activePrompt.toLowerCase();
      const isPesados = lower.includes("caminh") || lower.includes("frot") || lower.includes("pesad") || lower.includes("transp") || lower.includes("oficin");
      const isImovel = lower.includes("imóv") || lower.includes("imov") || lower.includes("clín") || lower.includes("clin") || lower.includes("médic") || lower.includes("medic") || lower.includes("galp");
      
      const segmento = isPesados ? "pesados" : isImovel ? "imovel" : "veiculo";
      const totalItens = Math.min(Math.max(qtd, 5), 20);

      const cidadesConhecidas = ["Paranaguá", "Curitiba", "São José dos Pinhais", "Londrina", "Maringá", "Cascavel", "Ponta Grossa", "Joinville", "Florianópolis", "São Paulo"];
      const cidadeMatch = cidadesConhecidas.find((c) => lower.includes(c.toLowerCase())) || "Curitiba";

      const reais = await buscarEmpresasPorCidade({
        cidade: cidadeMatch,
        uf: "PR",
        nicho: activePrompt,
        ramo: activePrompt,
        segmento,
        quantidade: totalItens,
      });

      const list: VibeProspect[] = reais.map((r) => ({
        id: r.id,
        nome: r.decisorPrincipal || r.nomeFantasia,
        cargo: r.decisorPrincipal ? "Sócio / Contato" : "Empresa no Google Maps",
        empresa: r.nomeFantasia,
        cidade: r.cidade,
        uf: r.uf,
        telefone: r.telefone,
        email: r.email || "",
        segmento: r.segmento,
        valorCredito: r.valorCredito,
        prazoMeses: r.prazoMeses,
        parcela5050: r.parcela5050,
        temperatura: "quente",
        ganchoAbordagem: r.ganchoAbordagem,
        selecionado: true,
      }));

      setProspects(list);

      toast.success(`⚡ ${list.length} empresas reais mapeadas via Google Maps!`);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro na prospecção: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSelect = (id: string) => {
    setProspects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, selecionado: !p.selecionado } : p))
    );
  };

  const handleToggleSelectAll = () => {
    const allSelected = prospects.every((p) => p.selecionado);
    setProspects((prev) => prev.map((p) => ({ ...p, selecionado: !allSelected })));
  };

  const handleImportToFunil = async () => {
    const selecionados = prospects.filter((p) => p.selecionado);
    if (selecionados.length === 0) {
      toast.error("Selecione pelo menos um prospect para enviar ao funil!");
      return;
    }

    setSalvando(true);
    try {
      const inserts = selecionados.map((p) => ({
        nome: `${p.nome.toUpperCase()} (${p.empresa.toUpperCase()})`,
        celular: p.telefone,
        email: p.email || null,
        status: "novo_lead", // 🎯 PRIMEIRA COLUNA DO FUNIL KANBAN
        tipo_consorcio: p.segmento,
        valor_credito: p.valorCredito,
        prazo_meses: p.prazoMeses,
        cidade: p.uf ? `${p.cidade} - ${p.uf}` : p.cidade,
        lead_temperatura: p.temperatura,
        lead_score_valor: "alto",
        origem: "VIBE_PROSPECTING_AI",
        organizacao_id: organizacaoId || null,
        dados_cadastro: {
          empresa: p.empresa,
          cargo: p.cargo,
          email: p.email,
          cidade: p.cidade,
          uf: p.uf,
          canal_entrada: "Vibe Prospecting",
          parcela_50_50: p.parcela5050,
          gancho_abordagem: p.ganchoAbordagem,
          vibe_tom: vibeTom,
          data_prospeccao: new Date().toISOString(),
        },
      }));

      const { error } = await supabase.from("leads").insert(inserts).select("id");
      if (error) throw error;

      toast.success(
        `🎉 ${selecionados.length} clientes adicionados à Operação Leads e posicionados na 1ª Coluna do Funil ("Novo Lead")!`
      );

      if (onLeadsImported) {
        onLeadsImported();
      }
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao salvar no CRM: " + err.message);
    } finally {
      setSalvando(false);
    }
  };

  const handleWhatsAppQuickSend = (p: VibeProspect) => {
    const segLower = (p.segmento || "").toLowerCase();
    const cat = segLower.includes("pesado") || segLower.includes("frota") || segLower.includes("caminh")
      ? "pesados"
      : segLower.includes("im")
      ? "imovel"
      : "veiculo";
    const simLink = buildPersonalizedSimulatorUrl({
      empresa: p.empresa,
      categoria: cat,
      credito: p.valorCredito,
      origem: "vibe_prospecting",
      campanha: p.cidade,
    });
    const saudacao = `Olá ${p.nome.split(" ")[0]}, tudo bem? Sou o Fabrício da 3PS Prospera Planejamento Patrimonial / Consórcio Magalu.`;
    const mensagem = `${saudacao}\n\nVi a atuação de destaque da ${p.empresa} em ${p.cidade} e preparei um estudo estratégico para crédito de R$ ${p.valorCredito.toLocaleString("pt-BR")},00 com Meia Parcela reduzida de R$ ${p.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês até a contemplação e lance embutido de 25%.\n\nAcesse sua simulação personalizada aqui:\n${simLink}\n\nPodemos conversar 2 minutinhos hoje sobre essa oportunidade?`;

    const encoded = encodeURIComponent(mensagem);
    const cleanPhone = p.telefone.replace(/\D/g, "");
    window.open(`https://wa.me/55${cleanPhone}?text=${encoded}`, "_blank");
  };

  const selecionadosCount = prospects.filter((p) => p.selecionado).length;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-6 md:p-8 rounded-[28px] border-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 text-lg shadow-sm">
              ⚡
            </span>
            <div>
              <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Vibe Prospecting OS
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold text-[10px]">
                  MCP Explorium & SimulaJá
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-medium">
                Minere de 10 a 20 decisores por vez com linguagem natural, cálculo de meia parcela e envio direto para a 1ª coluna do Funil.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* BOX DE 2 PROMPTS SUGERIDOS PELO JARVIS */}
        <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 my-2">
          <div className="flex items-center gap-2 mb-2.5">
            <Sparkles className="h-4 w-4 text-amber-600" />
            <span className="text-[11px] font-black uppercase text-amber-950 tracking-wider">
              2 Prompts Recomendados pelo Jarvis (Clique para usar):
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {SUGESTOES_PROMPTS_JARVIS.map((sug) => (
              <div
                key={sug.id}
                onClick={() => {
                  setPromptInput(sug.prompt);
                  toast.info(`Prompt aplicado: ${sug.titulo}`);
                }}
                className={`p-3 rounded-xl border transition-all cursor-pointer text-left ${
                  promptInput === sug.prompt
                    ? "bg-amber-100/60 border-amber-400 shadow-sm"
                    : "bg-white border-amber-200/60 hover:border-amber-400"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase text-amber-800">
                    {sug.badge}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400">Usar Prompt ➔</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mb-1">{sug.titulo}</h4>
                <p className="text-[11px] text-slate-600 line-clamp-2">{sug.prompt}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Input de Linguagem Natural (Vibe Prompting) */}
        <div className="space-y-4 my-2">
          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center justify-between">
              <span>💬 Prompt de Prospecção (Linguagem Natural)</span>
              <span className="text-[10px] font-normal text-slate-400">Edite ou use o texto acima</span>
            </label>
            <Textarea
              placeholder="Ex: Encontre frotistas e transportadoras em Paranaguá e Curitiba com potencial para crédito de 250k a 350k de pesados com lance embutido..."
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              className="min-h-[70px] text-xs resize-none rounded-xl border-slate-200 focus:border-amber-500 font-medium"
            />
          </div>

          {/* CONTROLES: QUANTIDADE (10 A 20) + VIBE DO TOM */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3">
            {/* SELETOR DE QUANTIDADE (10 A 20) */}
            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-[11px] font-black uppercase text-slate-600 tracking-wider">
                📦 Quantidade:
              </span>
              <div className="flex gap-1">
                {[10, 15, 20].map((qtd) => (
                  <button
                    key={qtd}
                    type="button"
                    onClick={() => setQuantidade(qtd)}
                    className={`px-3 py-1 rounded-lg text-xs font-black transition-all border ${
                      quantidade === qtd
                        ? "bg-amber-500 text-slate-950 border-amber-500 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-amber-300"
                    }`}
                  >
                    {qtd} Leads
                  </button>
                ))}
              </div>
            </div>

            {/* SELETOR DE TOM DE ABORDAGEM */}
            <div className="flex items-center gap-1.5 flex-wrap w-full md:w-auto justify-end">
              {[
                { id: "lance_embutido", label: "⚡ Lance Embutido & 50/50" },
                { id: "investidor", label: "💼 Custo Efetivo" },
                { id: "humanizado", label: "🤝 Humanizado Jarvis" },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVibeTom(v.id as any)}
                  className={`text-[10px] font-bold px-2 py-1 rounded-lg transition-all border ${
                    vibeTom === v.id
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {v.label}
                </button>
              ))}

              <Button
                disabled={loading}
                onClick={() => handleRunVibeSearch()}
                className="h-8 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs tracking-wide shadow-md shadow-amber-500/20"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 mr-1" />
                    Minerar {quantidade} Leads
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* LISTAGEM DE RESULTADOS */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-4 w-4 text-slate-600" />
              {prospects.length > 0
                ? `${prospects.length} Oportunidades Identificadas`
                : "Resultados da Prospecção"}
            </h3>

            {prospects.length > 0 && (
              <button
                onClick={handleToggleSelectAll}
                className="text-[11px] font-bold text-amber-600 hover:underline flex items-center gap-1"
              >
                {prospects.every((p) => p.selecionado) ? (
                  <>
                    <CheckSquare className="h-3.5 w-3.5" /> Desmarcar Todos
                  </>
                ) : (
                  <>
                    <Square className="h-3.5 w-3.5" /> Selecionar Todos
                  </>
                )}
              </button>
            )}
          </div>

          {loading && (
            <div className="py-14 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Minerando {quantidade} decisores e calculando cartas com Meia Parcela 50/50...
              </p>
              <p className="text-xs text-slate-400">
                Cruzando dados B2B de intenção de compra com tabelas do Consórcio Magalu.
              </p>
            </div>
          )}

          {!loading && prospects.length === 0 && (
            <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl p-6">
              <Sparkles className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">Pronto para prospectar!</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Escolha um dos <b>2 Prompts Sugeridos</b> acima ou digite seu texto livre, escolha entre <b>10 a 20 leads</b> e clique em <b>Minerar</b>.
              </p>
            </div>
          )}

          {!loading &&
            prospects.map((p) => (
              <div
                key={p.id}
                onClick={() => handleToggleSelect(p.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  p.selecionado
                    ? "bg-amber-50/40 border-amber-300 shadow-sm"
                    : "bg-white border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    <input
                      type="checkbox"
                      checked={p.selecionado}
                      onChange={() => handleToggleSelect(p.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />

                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{p.nome}</span>
                        <span className="text-xs text-slate-500 font-semibold">({p.cargo})</span>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold bg-white text-slate-700">
                          {p.empresa}
                        </Badge>
                        <Badge
                          className={`text-[9px] uppercase font-black ${
                            p.temperatura === "quente"
                              ? "bg-red-50 text-red-600 border-red-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          🔥 {p.temperatura}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1 font-medium">
                          <MapPin className="h-3 w-3 text-slate-400" /> {p.cidade} - {p.uf}
                        </span>
                        <span className="font-bold text-slate-800">
                          Crédito: R$ {p.valorCredito.toLocaleString("pt-BR")},00
                        </span>
                        <span className="font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          50/50: R$ {p.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 italic bg-slate-50 p-2 rounded-xl border border-slate-100">
                        "{p.ganchoAbordagem}"
                      </p>
                    </div>
                  </div>

                  <div className="md:self-center" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleWhatsAppQuickSend(p)}
                      className="w-full md:w-auto flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500 text-emerald-600 hover:bg-emerald-50 text-xs font-bold transition-colors"
                      title="Chamar no WhatsApp"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5" />
                      Chamar WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>

        {/* FOOTER FIXO COM AÇÃO 1-CLICK JOGAR NO FUNIL */}
        {prospects.length > 0 && (
          <div className="sticky bottom-0 bg-white/95 backdrop-blur-md pt-4 border-t border-slate-200 mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-600 font-medium">
              <b>{selecionadosCount}</b> de {prospects.length} selecionados para entrar na <b>1ª Coluna ("Novo Lead")</b> do Funil.
            </div>

            <Button
              onClick={handleImportToFunil}
              disabled={salvando || selecionadosCount === 0}
              className="w-full sm:w-auto h-11 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/25"
            >
              {salvando ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Salvando no Funil...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Jogar no Funil ({selecionadosCount})
                </>
              )}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
