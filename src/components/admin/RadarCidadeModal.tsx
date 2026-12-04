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
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  MapPin,
  Building2,
  Users,
  Search,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  CheckSquare,
  Square,
  Phone,
  Mail,
  ImagePlus,
  X,
  MessageSquare,
  RotateCcw
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { WhatsAppIcon } from "@/components/SocialIcons";
import {
  buscarEmpresasPorCidade,
  getPlanosSimuladorPorSegmento,
  calcularConsorcioRadar,
  RadarLocalProspect,
  NICHOS_POPULARES,
  ESTADOS_BRASIL,
} from "@/services/radarLocalService";
import {
  isWahaConfigured,
  sendWahaFileMessage,
  formatWahaNumber,
} from "@/services/evolutionApiService";

interface RadarCidadeModalProps {
  open: boolean;
  onClose: () => void;
  organizacaoId?: string;
  onLeadsImported?: () => void;
}

// 2 Sugestões de Estratégias Locais do Jarvis
export const SUGESTOES_RADAR_LOCAL = [
  {
    id: "frotas_parana",
    badge: "🚛 Frotistas & Pesados",
    titulo: "Transportadoras e Cargas em Curitiba e Região",
    cidade: "Curitiba",
    uf: "PR",
    nichoId: "transportes",
    segmento: "pesados" as const,
    credito: 300000,
    descricao: "Mapeia sócios e diretores de transportadoras com proposta de carta de R$ 300.000 e lance embutido de 25%.",
  },
  {
    id: "clinicas_imoveis",
    badge: "🏥 Clínicas & Consultórios",
    titulo: "Clínicas Médicas & Saúde para Sede Própria",
    cidade: "Curitiba",
    uf: "PR",
    nichoId: "clinicas",
    segmento: "imovel" as const,
    credito: 400000,
    descricao: "Mapeia médicos e sócios de clínicas com proposta de alavancagem de R$ 400.000 com meia parcela 50/50.",
  },
];

export function RadarCidadeModal({
  open,
  onClose,
  organizacaoId,
  onLeadsImported,
}: RadarCidadeModalProps) {
  const [cidade, setCidade] = useState("Curitiba");
  const [uf, setUf] = useState("PR");
  const [nichoSelecionado, setNichoSelecionado] = useState(NICHOS_POPULARES[0].id);
  const [nichoLivre, setNichoLivre] = useState("");
  const [segmento, setSegmento] = useState<"pesados" | "imovel" | "veiculo">("pesados");
  const [faixaCredito, setFaixaCredito] = useState<number>(300000);
  const [quantidade, setQuantidade] = useState<number>(10); // 10 a 20 clientes por vez

  const [loading, setLoading] = useState(false);
  const [prospects, setProspects] = useState<RadarLocalProspect[]>([]);
  const [salvando, setSalvando] = useState(false);

  const DEFAULT_MSG_TEMPLATE =
    "Olá! Tudo bem? Sou o Fabrício da 3PS Prospera Planejamento Patrimonial / Consórcio Magalu.\n\nVi a atuação da {empresa} em {cidade} e preparei uma simulação de carta de crédito de {credito} com meia parcela de {parcela}/mês sem juros bancários.\n\nVeja os números completos aqui:\n{link}\n\nPodemos conversar 2 minutinhos hoje?";
  const [customMessage, setCustomMessage] = useState<string>(DEFAULT_MSG_TEMPLATE);
  const [attachedImage, setAttachedImage] = useState<{
    name: string;
    dataUrl: string;
    file: File;
  } | null>(null);

  const planosDisponiveis = getPlanosSimuladorPorSegmento(segmento);

  const handleSegmentoChange = (novoSeg: "pesados" | "imovel" | "veiculo") => {
    setSegmento(novoSeg);
    const planos = getPlanosSimuladorPorSegmento(novoSeg);
    if (planos.length > 0) {
      const alvo = novoSeg === "veiculo" ? 80000 : 300000;
      const calc = calcularConsorcioRadar(novoSeg, alvo);
      handleCreditoChange(calc.credito, novoSeg);
    }
  };

  const handleCreditoChange = (novoCredito: number, segOverride?: "pesados" | "imovel" | "veiculo") => {
    const segAtivo = segOverride || segmento;
    const calc = calcularConsorcioRadar(segAtivo, novoCredito);
    setFaixaCredito(calc.credito);
    setProspects((prev) =>
      prev.map((p) => {
        const gancho =
          segAtivo === "pesados"
            ? `Renovação de frota e caminhões em ${p.cidade} com carta de R$ ${calc.credito.toLocaleString("pt-BR")},00, Meia Parcela de R$ ${calc.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês e lance embutido de ${calc.lanceEmbutidoPct}%.`
            : segAtivo === "imovel"
            ? `Alavancagem patrimonial para compra ou construção de sede própria em ${p.cidade} com carta de R$ ${calc.credito.toLocaleString("pt-BR")},00 e meia parcela de R$ ${calc.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês.`
            : `Expansão de frota leve e utilitários em ${p.cidade} com carta de R$ ${calc.credito.toLocaleString("pt-BR")},00 e meia parcela 50/50 de R$ ${calc.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês.`;
        return {
          ...p,
          segmento: segAtivo,
          valorCredito: calc.credito,
          prazoMeses: calc.prazoMeses,
          parcelaNormal: calc.parcelaNormal,
          parcela5050: calc.parcela5050,
          lanceEmbutidoPct: calc.lanceEmbutidoPct,
          ganchoAbordagem: gancho,
        };
      })
    );
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione apenas arquivos de imagem (PNG, JPG, WEBP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedImage({
        name: file.name,
        dataUrl: String(reader.result || ""),
        file,
      });
      toast.success(`Imagem "${file.name}" anexada!`);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleBuscar = async (overrideParams?: { cidade?: string; uf?: string; segmento?: any; credito?: number; nichoId?: string }) => {
    const c = overrideParams?.cidade || cidade;
    const u = overrideParams?.uf || uf;
    const seg = overrideParams?.segmento || segmento;
    const cred = overrideParams?.credito || faixaCredito;
    const nId = overrideParams?.nichoId || nichoSelecionado;

    if (!c.trim()) {
      toast.error("Informe a cidade desejada!");
      return;
    }

    setLoading(true);
    setProspects([]);

    try {
      const nichoObj = NICHOS_POPULARES.find((n) => n.id === nId);
      const nichoNome = nichoLivre.trim() || nichoObj?.label || "Empresas Locais";

      const results = await buscarEmpresasPorCidade({
        cidade: c.trim(),
        uf: u,
        nicho: nichoNome,
        segmento: seg,
        faixaCredito: cred,
        quantidade,
      });

      setProspects(results);
      toast.success(`📍 ${results.length} empresas mapeadas em ${c} - ${u}!`);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao varrer cidade: " + (err.message || "Tente novamente"));
    } finally {
      setLoading(false);
    }
  };

  const handleAplicarSugestao = (sug: typeof SUGESTOES_RADAR_LOCAL[0]) => {
    setCidade(sug.cidade);
    setUf(sug.uf);
    setSegmento(sug.segmento);
    setFaixaCredito(sug.credito);
    setNichoSelecionado(sug.nichoId);
    setNichoLivre("");
    toast.info(`Estratégia aplicada: ${sug.titulo}`);
    handleBuscar({
      cidade: sug.cidade,
      uf: sug.uf,
      segmento: sug.segmento,
      credito: sug.credito,
      nichoId: sug.nichoId,
    });
  };

  const handleNichoChange = (nichoId: string) => {
    setNichoSelecionado(nichoId);
    setNichoLivre("");
    const n = NICHOS_POPULARES.find((item) => item.id === nichoId);
    if (n) {
      setSegmento(n.segmento);
      handleCreditoChange(n.creditoPadrao, n.segmento);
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

  const extrairSocioReal = (decisor?: string | null, socios?: any[]): string | null => {
    const isValido = (nome?: string | null) => {
      if (!nome) return false;
      const limpo = nome.trim().toLowerCase();
      if (!limpo || limpo.length < 3) return false;
      return !/^(diretor comercial|s[oó]cio diretor|socio diretor|propriet[aá]rio|proprietario|gerente|respons[aá]vel|responsavel|contato|diretor|administrador|comercial)$/i.test(limpo);
    };

    if (isValido(decisor)) return decisor!.trim();
    if (socios && socios.length > 0) {
      for (const s of socios) {
        const n = typeof s === "string" ? s : s?.nome;
        if (isValido(n)) return n.trim();
      }
    }
    return null;
  };

  const handleImportToFunil = async () => {
    const selecionados = prospects.filter((p) => p.selecionado);
    if (selecionados.length === 0) {
      toast.error("Selecione ao menos uma empresa para enviar ao funil!");
      return;
    }

    setSalvando(true);
    try {
      const inserts = selecionados.map((p) => {
        const socioReal = extrairSocioReal(p.decisorPrincipal, p.socios);
        // Regra: Coloque apenas o nome da empresa. Se houver sócio real, coloque após o nome da empresa.
        const nomeFinal = socioReal ? `${p.nomeFantasia} - ${socioReal}` : p.nomeFantasia;

        return {
          nome: nomeFinal,
          celular: p.telefone,
          email: p.email || null,
          status: "novo_lead", // 🎯 PRIMEIRA COLUNA DO FUNIL KANBAN
          tipo_consorcio: p.segmento,
          valor_credito: p.valorCredito,
          prazo_meses: p.prazoMeses,
          cidade: `${p.cidade} - ${p.uf}`,
          lead_temperatura: "quente",
          lead_score_valor: "alto",
          origem: "RADAR_LOCAL_MAPS",
          organizacao_id: organizacaoId || null,
          atendimento_ia: true, // 🤖 Ativa atendimento automático da IA para esse lead
          dados_cadastro: {
            cnpj: p.cnpj,
            razao_social: p.razaoSocial,
            nome_fantasia: p.nomeFantasia,
            decisor_principal: socioReal || "",
            socios: p.socios,
            capital_social: p.capitalSocial,
            endereco: p.endereco,
            bairro: p.bairro,
            cidade: p.cidade,
            uf: p.uf,
            google_maps_url: p.googleMapsUrl,
            avaliacao_google: p.avaliacaoGoogle,
            nicho: p.nicho,
            parcela_normal: p.parcelaNormal,
            parcela_50_50: p.parcela5050,
            lance_embutido_pct: p.lanceEmbutidoPct,
            gancho_abordagem: p.ganchoAbordagem,
            canal_entrada: "Radar Local (Google Maps & CNPJ)",
            data_prospeccao: new Date().toISOString(),
          },
        };
      });

      const { error } = await supabase.from("leads").insert(inserts).select("id");
      if (error) throw error;

      toast.success(
        `🎉 ${selecionados.length} empresas de ${cidade}/${uf} inseridas no Funil ("Novo Lead")!`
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

  const handleWhatsAppSend = async (p: RadarLocalProspect) => {
    const segLower = (p.segmento || "").toLowerCase();
    const cat = segLower.includes("pesado") || segLower.includes("frota") || segLower.includes("caminh")
      ? "pesados"
      : segLower.includes("im")
      ? "imovel"
      : "veiculo";
    const simLink = buildPersonalizedSimulatorUrl({
      empresa: p.nomeFantasia,
      categoria: cat,
      credito: p.valorCredito,
      origem: "radar_cidade",
      campanha: p.cidade,
    });
    const creditoFmt = `R$ ${p.valorCredito.toLocaleString("pt-BR")},00`;
    const parcelaFmt = `R$ ${p.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
    const template = customMessage.trim() || DEFAULT_MSG_TEMPLATE;
    const mensagem = template
      .replace(/\{empresa\}/gi, p.nomeFantasia)
      .replace(/\{cidade\}/gi, p.cidade)
      .replace(/\{credito\}/gi, creditoFmt)
      .replace(/\{parcela\}/gi, parcelaFmt)
      .replace(/\{link\}/gi, simLink);

    const cleanPhone = p.telefone.replace(/\D/g, "");
    if (!cleanPhone) {
      toast.error("Esta empresa não possui telefone informado.");
      return;
    }

    if (attachedImage && isWahaConfigured()) {
      try {
        const base64 = attachedImage.dataUrl.split(",")[1] || attachedImage.dataUrl;
        await sendWahaFileMessage({
          number: formatWahaNumber(cleanPhone),
          base64,
          mimetype: attachedImage.file.type || "image/png",
          filename: attachedImage.name,
          caption: mensagem,
        });
        toast.success(`Mensagem com imagem enviada via WhatsApp para ${p.nomeFantasia}!`);
        return;
      } catch (err) {
        console.warn("Falha ao enviar via WAHA, abrindo WhatsApp Web:", err);
      }
    }

    if (attachedImage && typeof navigator !== "undefined" && navigator.clipboard && window.ClipboardItem) {
      try {
        const blob = attachedImage.file;
        await navigator.clipboard.write([new ClipboardItem({ [blob.type || "image/png"]: blob })]);
        toast.info("Imagem copiada! Cole (Ctrl+V) na conversa do WhatsApp Web que abriu.");
      } catch {
        toast.info("WhatsApp Web aberto! Anexe a imagem selecionada na conversa.");
      }
    }

    const encoded = encodeURIComponent(mensagem);
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    window.open(`https://wa.me/${fullPhone}?text=${encoded}`, "_blank");
  };

  const selecionadosCount = prospects.filter((p) => p.selecionado).length;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto p-6 md:p-8 rounded-[28px] border-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <span className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20">
              <MapPin className="h-6 w-6" />
            </span>
            <div>
              <DialogTitle className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Radar de Prospecção por Cidade
                <Badge className="bg-blue-600 text-white text-[10px] uppercase font-black tracking-wider px-2 py-0.5">
                  Maps & CNPJs
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 font-medium">
                Varredura geolocalizada no Google Maps com cruzamento de CNPJs, Quadro de Sócios (QSA) e proposta de meia parcela 50/50.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* BOX DE 2 PROMPTS / ESTRATÉGIAS RECOMENDADAS PELO JARVIS */}
        <div className="bg-blue-50/50 border border-blue-200/70 rounded-2xl p-4 my-2">
          <div className="flex items-center gap-2 mb-2.5">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span className="text-[11px] font-black uppercase text-blue-950 tracking-wider">
              2 Estratégias Recomendadas pelo Jarvis (Clique para Buscar):
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {SUGESTOES_RADAR_LOCAL.map((sug) => (
              <div
                key={sug.id}
                onClick={() => handleAplicarSugestao(sug)}
                className="p-3 rounded-xl border bg-white border-blue-200/60 hover:border-blue-400 hover:shadow-sm transition-all cursor-pointer text-left"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase text-blue-700">
                    {sug.badge}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400">Ativar Radar ➔</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mb-1">{sug.titulo}</h4>
                <p className="text-[11px] text-slate-600 line-clamp-2">{sug.descricao}</p>
              </div>
            ))}
          </div>
        </div>

        {/* PAINEL DE CONTROLE DE BUSCA GEOGRÁFICA NO GOOGLE MAPS */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* CIDADE */}
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-blue-600" /> Cidade Alvo
              </label>
              <Input
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                placeholder="Ex: Curitiba, Cascavel..."
                className="bg-white font-bold text-slate-900 h-10 rounded-xl"
              />
            </div>

            {/* ESTADO */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider">
                UF
              </label>
              <select
                value={uf}
                onChange={(e) => setUf(e.target.value)}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ESTADOS_BRASIL.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </div>

            {/* RAMO / ATIVIDADE */}
            <div className="md:col-span-4 space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-cyan-600" /> Ramo / Atividade no Maps
              </label>
              <Input
                value={nichoLivre}
                onChange={(e) => setNichoLivre(e.target.value)}
                placeholder="Ex: Transportadoras, Clínicas, Autopeças..."
                className="bg-white font-bold text-slate-900 h-10 rounded-xl"
              />
            </div>

            {/* QUANTIDADE (10 A 20) */}
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-[11px] font-black uppercase text-slate-600 tracking-wider">
                Lote (10 a 20 Leads)
              </label>
              <div className="flex gap-1 h-10">
                {[10, 15, 20].map((qtd) => (
                  <button
                    key={qtd}
                    type="button"
                    onClick={() => setQuantidade(qtd)}
                    className={`flex-1 rounded-xl text-xs font-black transition-all border ${quantidade === qtd
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                      }`}
                  >
                    {qtd}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* LINHA 2: SEGMENTO, VALOR DO SIMULADOR E BOTÃO PROSPECTAR NO MAPS */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end pt-1">
            <div className="md:col-span-4 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block w-full mb-0.5">
                Segmento de Consórcio SimulaJá:
              </span>
              {[
                { id: "pesados", label: "🚛 Pesados" },
                { id: "imovel", label: "🏢 Imóveis" },
                { id: "veiculo", label: "🚗 Veículos" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSegmentoChange(s.id as any)}
                  className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-all ${segmento === s.id
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                    }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="md:col-span-4 space-y-1">
              <label className="text-[10px] font-black uppercase text-slate-500 tracking-wider block">
                Valor da Carta (Simulador Oficial):
              </label>
              <select
                value={faixaCredito}
                onChange={(e) => handleCreditoChange(Number(e.target.value))}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {planosDisponiveis.map((plano) => {
                  const isLinear = (plano.tipoVenda || "").toUpperCase().includes("LINEAR");
                  return (
                    <option key={`${plano.grupo}-${plano.credito}`} value={plano.credito}>
                      R$ {plano.credito.toLocaleString("pt-BR")} — {isLinear ? "Parcela" : "Meia"} R$ {plano.r50.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} ({plano.prazo}m)
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="md:col-span-4">
              <Button
                onClick={() => handleBuscar()}
                disabled={loading}
                className="w-full h-10 bg-gradient-to-r from-blue-600 via-cyan-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md shadow-blue-500/20"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5 mr-1.5" />
                    Mapear {quantidade} no Google Maps
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* MENSAGEM PERSONALIZADA E ANEXO DE IMAGEM */}
          <div className="pt-2 border-t border-slate-200/60 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase text-slate-600 tracking-wider flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-emerald-600" />
                Mensagem ao Cliente (ao clicar em Chamar Decisor)
              </span>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-all">
                  <ImagePlus className="h-3.5 w-3.5 text-blue-600" />
                  {attachedImage ? "Trocar Imagem" : "Anexar Imagem"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setCustomMessage(DEFAULT_MSG_TEMPLATE)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-800"
                  title="Restaurar mensagem padrão"
                >
                  <RotateCcw className="h-3 w-3" /> Padrão
                </button>
              </div>
            </div>

            <Textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={3}
              placeholder="Digite a mensagem para o cliente... Você pode usar {empresa}, {cidade}, {credito}, {parcela}, {link}"
              className="bg-white text-xs text-slate-800 rounded-xl border-slate-200 resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400">
                Variáveis disponíveis: <code>{"{empresa}"}</code>, <code>{"{cidade}"}</code>, <code>{"{credito}"}</code>, <code>{"{parcela}"}</code>, <code>{"{link}"}</code>
              </span>
              {attachedImage && (
                <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-blue-200">
                  <img
                    src={attachedImage.dataUrl}
                    alt={attachedImage.name}
                    className="h-6 w-6 rounded object-cover"
                  />
                  <span className="text-[11px] font-bold text-slate-700 max-w-[160px] truncate">
                    {attachedImage.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="text-slate-400 hover:text-rose-600"
                    title="Remover anexo"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* CHIPS DE NICHOS RÁPIDOS */}
          <div className="pt-2 border-t border-slate-200/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">
              Nichos Comerciais Populares (Clique para selecionar):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {NICHOS_POPULARES.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleNichoChange(n.id)}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all border ${nichoSelecionado === n.id && !nichoLivre
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                    }`}
                >
                  {n.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* LISTAGEM DE RESULTADOS */}
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-slate-600" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                {prospects.length > 0
                  ? `${prospects.length} Empresas Identificadas em ${cidade} - ${uf}`
                  : "Empresas Encontradas"}
              </h3>
            </div>

            {prospects.length > 0 && (
              <button
                onClick={handleToggleSelectAll}
                className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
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
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
              <p className="text-sm font-bold text-slate-700">
                Varrendo Google Maps e cruzando CNPJs com a Receita Federal em {cidade}...
              </p>
              <p className="text-xs text-slate-400">
                Localizando {quantidade} estabelecimentos, quadro societário (QSA) e simulando parcelas 50/50.
              </p>
            </div>
          )}

          {!loading && prospects.length === 0 && (
            <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-2xl p-6">
              <MapPin className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">
                Pronto para mapear sua região!
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Escolha uma das <b>2 Estratégias Recomendadas</b> ou preencha a cidade, defina o lote de <b>10 a 20 leads</b> e clique em <b>Mapear</b>.
              </p>
            </div>
          )}

          {!loading &&
            prospects.map((p) => (
              <div
                key={p.id}
                onClick={() => handleToggleSelect(p.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${p.selecionado
                    ? "bg-blue-50/40 border-blue-400 shadow-sm"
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
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />

                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-slate-900">
                          {p.nomeFantasia}
                        </span>
                        {p.cnpj ? (
                          <>
                            <Badge variant="outline" className="text-[10px] font-bold text-slate-600 bg-white">
                              CNPJ: {p.cnpj}
                            </Badge>
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] font-black uppercase">
                              <ShieldCheck className="h-3 w-3 mr-1" /> Ativa na Receita
                            </Badge>
                          </>
                        ) : (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[9px] font-black uppercase">
                            <MapPin className="h-3 w-3 mr-1" /> Google Maps
                          </Badge>
                        )}
                        {p.avaliacaoGoogle && (
                          <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            ⭐ {p.avaliacaoGoogle}{p.totalAvaliacoes ? ` (${p.totalAvaliacoes} no Maps)` : ""}
                          </span>
                        )}
                      </div>

                      {(p.razaoSocial && p.razaoSocial !== p.nomeFantasia || p.capitalSocial > 0) && (
                        <p className="text-xs text-slate-500 font-mono">
                          {p.razaoSocial && p.razaoSocial !== p.nomeFantasia && (
                            <>Razão Social: {p.razaoSocial}</>
                          )}
                          {p.razaoSocial && p.razaoSocial !== p.nomeFantasia && p.capitalSocial > 0 && " • "}
                          {p.capitalSocial > 0 && (
                            <>
                              Capital:{" "}
                              <b className="text-slate-800">
                                {p.capitalSocial.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                              </b>
                            </>
                          )}
                        </p>
                      )}

                      {/* CONTATO / SÓCIO (SOMENTE SE HOUVER SÓCIO REAL) */}
                      {(() => {
                        const socio = extrairSocioReal(p.decisorPrincipal, p.socios);
                        if (!socio) return null;
                        return (
                          <div className="bg-slate-100/70 p-2 rounded-xl border border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5 text-blue-600" /> Sócio / Contato: <b className="text-slate-900">{socio}</b>
                            </span>
                            {p.socios && p.socios.length > 1 && (
                              <span className="text-[10px] text-slate-500 font-medium">
                                +{p.socios.length - 1} outro(s) sócio(s)
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      {/* TELEFONE, EMAIL E ENDEREÇO */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700 bg-white p-2.5 rounded-xl border border-slate-100">
                        {/* TELEFONE */}
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <span className="font-bold text-slate-900">{p.telefone || "Telefone não informado"}</span>
                          {(p as any).hasWhatsApp && (
                            <Badge className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-1.5 py-0 border-0">
                              WhatsApp Ativo
                            </Badge>
                          )}
                        </div>

                        {/* EMAIL */}
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          {p.email ? (
                            <a href={`mailto:${p.email}`} onClick={(e) => e.stopPropagation()} className="text-blue-700 hover:underline font-medium truncate">
                              {p.email}
                            </a>
                          ) : (
                            <span className="text-slate-400 italic">E-mail sob consulta</span>
                          )}
                        </div>

                        {/* ENDEREÇO COMPLETO */}
                        <div className="md:col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                          <span className="flex items-center gap-1.5 text-slate-600 truncate">
                            <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" /> {p.endereco}
                          </span>
                          {p.googleMapsUrl && (
                            <a
                              href={p.googleMapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-blue-600 font-bold hover:underline inline-flex items-center gap-1 text-[11px] shrink-0"
                            >
                              Ver no Maps <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="bg-blue-50/70 p-2 rounded-xl border border-blue-100 text-xs text-blue-950 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold">
                            💰 Crédito: R$ {p.valorCredito.toLocaleString("pt-BR")},00 em {p.prazoMeses} meses
                          </span>
                          <span className="font-black text-blue-700 bg-white px-2 py-0.5 rounded-md border border-blue-200">
                            Meia Parcela: R$ {p.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 italic">
                          "{p.ganchoAbordagem}"
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="md:self-center" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => handleWhatsAppSend(p)}
                      className="w-full md:w-auto flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-sm shadow-emerald-500/20 transition-all"
                      title="Chamar o Sócio no WhatsApp com proposta de 50/50"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      Chamar Decisor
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
              <b>{selecionadosCount}</b> de {prospects.length} empresas selecionadas para entrar na <b>1ª Coluna ("Novo Lead")</b> do Funil.
            </div>

            <Button
              onClick={handleImportToFunil}
              disabled={salvando || selecionadosCount === 0}
              className="w-full sm:w-auto h-11 px-6 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/25"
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
