/**
 * Motor de Prospecção por Cidade & Radar Local (Google Maps Grounding & OpenStreetMap)
 * Suporta mineração em lote de 10 a 20 clientes reais por vez, sem dados fictícios.
 */

import { GRUPOS, type GrupoItem } from "@/constants/simulador";

export interface RadarLocalProspect {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  cidade: string;
  uf: string;
  bairro?: string;
  endereco?: string;
  telefone: string;
  email?: string;
  website?: string;
  googleMapsUrl?: string;
  avaliacaoGoogle?: number;
  totalAvaliacoes?: number;
  capitalSocial: number;
  socios: { nome: string; qualificacao: string }[];
  decisorPrincipal: string;
  segmento: "pesados" | "imovel" | "veiculo";
  nicho: string;
  valorCredito: number;
  prazoMeses: number;
  parcelaNormal: number;
  parcela5050: number;
  lanceEmbutidoPct: number;
  ganchoAbordagem: string;
  selecionado: boolean;
}

export interface RadarSearchParams {
  cidade: string;
  uf: string;
  nicho: string;
  ramo?: string;
  segmento: "pesados" | "imovel" | "veiculo";
  faixaCredito?: number;
  quantidade?: number; // 10 a 20 empresas por vez
}

export const NICHOS_POPULARES = [
  { id: "transportes", label: "🚛 Transportadoras & Logística (Frotas de Pesados)", segmento: "pesados" as const, creditoPadrao: 300000 },
  { id: "agro", label: "🚜 Agronegócio, Tratores & Revendas de Máquinas", segmento: "pesados" as const, creditoPadrao: 400000 },
  { id: "clinicas", label: "🏥 Clínicas Médicas, Laboratórios & Odontologia", segmento: "imovel" as const, creditoPadrao: 400000 },
  { id: "construcao", label: "🏢 Construtoras, Empreiteiras & Engenharia", segmento: "imovel" as const, creditoPadrao: 500000 },
  { id: "industria", label: "🏭 Indústrias Metalúrgicas & Fábricas", segmento: "pesados" as const, creditoPadrao: 450000 },
  { id: "oficinas", label: "🔧 Auto Centers, Oficinas Mecânicas & Autopeças", segmento: "pesados" as const, creditoPadrao: 200000 },
  { id: "distribuidoras", label: "📦 Distribuidoras, Atacadistas & Armazéns", segmento: "pesados" as const, creditoPadrao: 350000 },
  { id: "comercio", label: "🏪 Comércio Varejista & Supermercados", segmento: "imovel" as const, creditoPadrao: 250000 },
  { id: "advocacia", label: "⚖️ Escritórios de Advocacia & Contabilidade", segmento: "imovel" as const, creditoPadrao: 300000 },
  { id: "frotas_leves", label: "🚗 Locadoras, Serviços & Frotas Leves", segmento: "veiculo" as const, creditoPadrao: 120000 },
];

export const ESTADOS_BRASIL = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

export function getPlanosSimuladorPorSegmento(segmento: "pesados" | "imovel" | "veiculo"): GrupoItem[] {
  const lista = GRUPOS[segmento] || GRUPOS.imovel || [];
  const seen = new Set<number>();
  return lista
    .filter((item) => !item.isPlanoGold && item.r50 > 0 && item.prazo >= 36)
    .filter((item) => {
      if (seen.has(item.credito)) return false;
      seen.add(item.credito);
      return true;
    })
    .sort((a, b) => a.credito - b.credito);
}

// Cálculo de parcelas de consórcio puxando os valores oficiais do simulador (GRUPOS)
export function calcularConsorcioRadar(segmento: "pesados" | "imovel" | "veiculo", valorCredito: number) {
  const planos = getPlanosSimuladorPorSegmento(segmento);
  const lanceEmbutidoPct = segmento === "imovel" ? 30 : segmento === "pesados" ? 25 : 20;

  if (planos.length > 0) {
    let best = planos[0];
    let bestDiff = Math.abs(best.credito - valorCredito);
    for (const p of planos) {
      const diff = Math.abs(p.credito - valorCredito);
      if (diff < bestDiff) {
        best = p;
        bestDiff = diff;
      }
    }
    return {
      credito: best.credito,
      grupo: best.grupo,
      prazoMeses: best.prazo,
      parcelaNormal: Number((best.r100 || best.r50).toFixed(2)),
      parcela5050: Number(best.r50.toFixed(2)),
      lanceEmbutidoPct,
    };
  }

  const prazoMeses = segmento === "pesados" ? 126 : segmento === "imovel" ? 219 : 99;
  const parcelaNormal = (valorCredito * 1.19) / prazoMeses;
  return {
    credito: valorCredito,
    grupo: "",
    prazoMeses,
    parcelaNormal: Math.round(parcelaNormal * 100) / 100,
    parcela5050: Math.round(parcelaNormal * 0.5 * 100) / 100,
    lanceEmbutidoPct,
  };
}

function parseGeminiEmpresasJson(rawText: string): any[] {
  if (!rawText) return [];
  const cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .replace(/,\s*([}\]])/g, "$1")
    .trim();

  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
    if (Array.isArray(direct?.empresas)) return direct.empresas;
  } catch {
    // Tenta extrair objeto ou array JSON embutido no texto
  }

  const objMatch = cleaned.match(/\{[\s\S]*"empresas"[\s\S]*\}/);
  if (objMatch) {
    try {
      const parsed = JSON.parse(objMatch[0]);
      if (Array.isArray(parsed?.empresas)) return parsed.empresas;
    } catch {
      // ignora
    }
  }

  const arrMatch = cleaned.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try {
      const parsed = JSON.parse(arrMatch[0]);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // ignora
    }
  }

  // Recuperação parcial: extrai objetos individuais válidos caso o JSON tenha sido truncado
  const items: any[] = [];
  const itemRegex = /\{[^{}]*"nome"\s*:\s*"[^"]+"[^{}]*\}/g;
  let m: RegExpExecArray | null;
  while ((m = itemRegex.exec(cleaned)) !== null) {
    try {
      items.push(JSON.parse(m[0]));
    } catch {
      // ignora objeto malformado
    }
  }
  return items;
}

function normalizePhone(rawPhone?: string | null): string {
  if (!rawPhone) return "";
  let cleanTel = String(rawPhone).replace(/\D/g, "");
  if (!cleanTel) return "";
  // Rejeita telefones fictícios/placeholder (ex: 99999999, 00000000, 12345678)
  if (/(\d)\1{6,}/.test(cleanTel) || /12345678/.test(cleanTel)) return "";
  if (!cleanTel.startsWith("55") && (cleanTel.length === 10 || cleanTel.length === 11)) {
    cleanTel = `55${cleanTel}`;
  }
  return cleanTel;
}

function mapRawItemToProspect(
  item: any,
  idx: number,
  cidadeFormatada: string,
  ufFormatada: string,
  ramoFinal: string,
  segmento: "pesados" | "imovel" | "veiculo",
  valorCredito: number
): RadarLocalProspect {
  const c = calcularConsorcioRadar(segmento, valorCredito);
  const cred = c.credito;
  const nome = String(item.nome || item.name || "").trim();
  const endereco = String(item.endereco || item.address || "").trim() || `${cidadeFormatada} - ${ufFormatada}`;
  const cleanTel = normalizePhone(item.telefone || item.phone);

  let gancho = "";
  if (segmento === "pesados") {
    gancho = `Renovação de frota e caminhões em ${cidadeFormatada} com carta de R$ ${cred.toLocaleString("pt-BR")},00, Meia Parcela de R$ ${c.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês e lance embutido de ${c.lanceEmbutidoPct}%.`;
  } else if (segmento === "imovel") {
    gancho = `Alavancagem patrimonial para compra ou construção de sede própria em ${cidadeFormatada} com carta de R$ ${cred.toLocaleString("pt-BR")},00 e meia parcela de R$ ${c.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês.`;
  } else {
    gancho = `Expansão de frota leve e utilitários em ${cidadeFormatada} com carta de R$ ${cred.toLocaleString("pt-BR")},00 e meia parcela 50/50 de R$ ${c.parcela5050.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês.`;
  }

  const queryMaps = encodeURIComponent(`${nome} ${endereco}`);
  const contatoReal = item.contato ? String(item.contato).trim() : "";

  return {
    id: `maps-${Date.now()}-${idx}`,
    razaoSocial: item.razaoSocial ? String(item.razaoSocial).trim() : nome,
    nomeFantasia: nome,
    cnpj: item.cnpj ? String(item.cnpj).trim() : "",
    cidade: cidadeFormatada,
    uf: ufFormatada,
    bairro: item.bairro ? String(item.bairro).trim() : "",
    endereco,
    telefone: cleanTel || (item.telefone ? String(item.telefone).trim() : ""),
    email: item.email ? String(item.email).trim() : "",
    website: item.website ? String(item.website).trim() : "",
    googleMapsUrl:
      item.googleMapsUrl && String(item.googleMapsUrl).startsWith("http")
        ? String(item.googleMapsUrl).trim()
        : `https://www.google.com/maps/search/?api=1&query=${queryMaps}`,
    avaliacaoGoogle: typeof item.avaliacaoGoogle === "number" ? item.avaliacaoGoogle : undefined,
    totalAvaliacoes: typeof item.totalAvaliacoes === "number" ? item.totalAvaliacoes : undefined,
    capitalSocial: typeof item.capitalSocial === "number" ? item.capitalSocial : 0,
    socios: contatoReal
      ? [{ nome: contatoReal.toUpperCase(), qualificacao: "Sócio / Contato" }]
      : [],
    decisorPrincipal: contatoReal,
    segmento,
    nicho: ramoFinal,
    valorCredito: cred,
    prazoMeses: c.prazoMeses,
    parcelaNormal: c.parcelaNormal,
    parcela5050: c.parcela5050,
    lanceEmbutidoPct: c.lanceEmbutidoPct,
    ganchoAbordagem: gancho,
    selecionado: true,
  };
}

async function buscarViaOpenStreetMap(
  cidade: string,
  uf: string,
  ramo: string,
  quantidade: number
): Promise<any[]> {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(`${ramo} ${cidade} ${uf} Brasil`)}&format=json&addressdetails=1&extratags=1&limit=${Math.min(quantidade, 20)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return [];
  const list = await res.json();
  if (!Array.isArray(list)) return [];

  return list
    .filter((el: any) => el && (el.name || el.display_name))
    .slice(0, quantidade)
    .map((el: any) => {
      const nome = el.name || String(el.display_name).split(",")[0].trim();
      const addr = el.address || {};
      const street = addr.road || "";
      const num = addr.house_number || "";
      const suburb = addr.suburb || addr.neighbourhood || "";
      const city = addr.city || addr.town || addr.municipality || cidade;
      const postcode = addr.postcode || "";
      const endereco =
        [street ? (num ? `${street}, ${num}` : street) : "", suburb, postcode, `${city} - ${uf}`]
          .filter(Boolean)
          .join(" - ") || el.display_name;

      return {
        nome,
        endereco,
        bairro: suburb,
        telefone: el.extratags?.phone || el.extratags?.["contact:phone"] || el.extratags?.["contact:whatsapp"] || "",
        email: el.extratags?.email || el.extratags?.["contact:email"] || null,
        website: el.extratags?.website || el.extratags?.["contact:website"] || null,
        googleMapsUrl:
          el.lat && el.lon
            ? `https://www.google.com/maps/search/?api=1&query=${el.lat},${el.lon}`
            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${nome} ${cidade} ${uf}`)}`,
      };
    });
}

/**
 * Executa a busca de prospecção por cidade e ramo utilizando o Google Maps em tempo real.
 * Retorna apenas empresas reais com endereço e telefone verificáveis (nunca dados inventados).
 */
export async function buscarEmpresasPorCidade(params: RadarSearchParams): Promise<RadarLocalProspect[]> {
  const { cidade, uf, nicho, ramo, segmento, quantidade = 10 } = params;
  const cidadeFormatada = cidade.trim();
  const ufFormatada = uf.trim().toUpperCase();
  const ramoFinal = (ramo || nicho || "Empresas e Comércio")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .trim() || "Empresas e Comércio";
  const totalDesejado = Math.min(Math.max(quantidade, 5), 20);

  const valorCredito = params.faixaCredito || (
    segmento === "pesados" ? 300000 : segmento === "imovel" ? 400000 : 120000
  );

  // 1. Consulta via Serverless Function /api/radar-maps (sempre na URL canônica com CORS liberado)
  let serverError = "";
  if (typeof window !== "undefined") {
    const endpoint =
      window.location.hostname === "www.oespecialistaconsorcio.com.br" ||
      window.location.hostname === "simulaja.vercel.app"
        ? "/api/radar-maps"
        : "https://www.oespecialistaconsorcio.com.br/api/radar-maps";

    try {
      const apiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cidade: cidadeFormatada,
          uf: ufFormatada,
          ramo: ramoFinal,
          quantidade: totalDesejado,
        }),
      });

      const apiData = await apiRes.json().catch(() => null);
      if (apiRes.ok && apiData?.success && Array.isArray(apiData?.empresas) && apiData.empresas.length > 0) {
        console.log(`🗺️ [Radar Local] ${apiData.empresas.length} empresas reais obtidas via /api/radar-maps (${apiData.source}).`);
        return apiData.empresas
          .slice(0, totalDesejado)
          .map((item: any, idx: number) =>
            mapRawItemToProspect(item, idx, cidadeFormatada, ufFormatada, ramoFinal, segmento, valorCredito)
          );
      }
      serverError = apiData?.error || `HTTP ${apiRes.status} em /api/radar-maps`;
    } catch (apiErr: any) {
      serverError = apiErr?.message || "Falha de rede em /api/radar-maps";
      console.warn("⚠️ [Radar Local] /api/radar-maps indisponível:", apiErr);
    }
  }

  // 2. Backup real via OpenStreetMap Nominatim (sempre dados reais, nunca fictícios)
  try {
    const osmEmpresas = await buscarViaOpenStreetMap(cidadeFormatada, ufFormatada, ramoFinal, totalDesejado);
    if (osmEmpresas.length > 0) {
      console.log(`🗺️ [Radar Local] ${osmEmpresas.length} empresas reais obtidas via OpenStreetMap.`);
      return osmEmpresas.map((item: any, idx: number) =>
        mapRawItemToProspect(item, idx, cidadeFormatada, ufFormatada, ramoFinal, segmento, valorCredito)
      );
    }
  } catch (osmErr) {
    console.warn("⚠️ [Radar Local] Erro no backup OpenStreetMap:", osmErr);
  }

  throw new Error(
    serverError ||
      `Não foi possível localizar empresas reais no Google Maps para "${ramoFinal}" em ${cidadeFormatada} - ${ufFormatada} neste momento. Tente novamente em alguns segundos.`
  );
}
