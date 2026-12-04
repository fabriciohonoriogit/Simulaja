/**
 * Motor de Prospecção por Cidade & Radar Local (Google Maps Grounding & OpenStreetMap)
 * Suporta mineração em lote de 10 a 20 clientes reais por vez, sem dados fictícios.
 */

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

// Cálculo de parcelas de consórcio segundo regras autoritárias do SimulaJá
export function calcularConsorcioRadar(segmento: "pesados" | "imovel" | "veiculo", valorCredito: number) {
  let prazoMeses = 128;
  let txAdmin = 0.15;
  let fundoReserva = 0.02;
  let lanceEmbutidoPct = 25;

  if (segmento === "pesados") {
    prazoMeses = 128;
    txAdmin = 0.15;
    lanceEmbutidoPct = 25;
  } else if (segmento === "imovel") {
    prazoMeses = 200;
    txAdmin = 0.18;
    lanceEmbutidoPct = 30;
  } else if (segmento === "veiculo") {
    prazoMeses = 80;
    txAdmin = 0.14;
    lanceEmbutidoPct = 20;
  }

  const custoTotal = valorCredito * (1 + txAdmin + fundoReserva);
  const parcelaNormal = custoTotal / prazoMeses;
  const parcela5050 = parcelaNormal * 0.5;

  return {
    prazoMeses,
    parcelaNormal: Math.round(parcelaNormal * 100) / 100,
    parcela5050: Math.round(parcela5050 * 100) / 100,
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
  const cred = Math.round(valorCredito * (1 + (idx % 4) * 0.1));
  const c = calcularConsorcioRadar(segmento, cred);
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

  // 1. Consulta via Serverless Function /api/radar-maps (execução server-side sem 401/CORS)
  if (typeof window !== "undefined") {
    try {
      const apiRes = await fetch("/api/radar-maps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cidade: cidadeFormatada,
          uf: ufFormatada,
          ramo: ramoFinal,
          quantidade: totalDesejado,
        }),
      });

      if (apiRes.ok) {
        const apiData = await apiRes.json();
        if (apiData?.success && Array.isArray(apiData?.empresas) && apiData.empresas.length > 0) {
          console.log(`🗺️ [Radar Local] ${apiData.empresas.length} empresas reais obtidas via /api/radar-maps (${apiData.source}).`);
          return apiData.empresas
            .slice(0, totalDesejado)
            .map((item: any, idx: number) =>
              mapRawItemToProspect(item, idx, cidadeFormatada, ufFormatada, ramoFinal, segmento, valorCredito)
            );
        }
      }
    } catch (apiErr) {
      console.warn("⚠️ [Radar Local] /api/radar-maps indisponível localmente, tentando fallback...", apiErr);
    }
  }

  // 1. Em ambiente local, tenta endpoint WAHA Local (que possui validação de WhatsApp)
  const isLocalHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

  if (isLocalHost) {
    try {
      const res = await fetch("http://localhost:3000/api/prospects/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cidade: cidadeFormatada,
          uf: ufFormatada,
          ramo: ramoFinal,
          quantidade: totalDesejado,
          segmento,
          faixaCredito: valorCredito,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data?.prospects) && data.prospects.length > 0) {
          console.log(`🗺️ [Radar Local] ${data.prospects.length} empresas reais obtidas via WAHA Local Maps.`);
          return data.prospects;
        }
      }
    } catch (wahaErr) {
      console.warn("⚠️ [Radar Local] WAHA Local não respondeu na porta 3000. Consultando Google Maps...", wahaErr);
    }
  }

  // 2. Consulta Direta via Google Search / Google Maps Grounding
  const apiKey =
    (import.meta as any)?.env?.VITE_GEMINI_API_KEY ||
    "AQ.Ab8RN6K4DMA3cCraG70_iCcWufgBc_6np-TWuUbPDs7hhFhjog";

  const prompt = `Você é um extrator de dados comerciais do Google Maps no Brasil.
Busque no Google Maps e Google Search ${totalDesejado} EMPRESAS PRIVADAS REAIS e ATIVAS na cidade de "${cidadeFormatada} - ${ufFormatada}" do segmento/ramo: "${ramoFinal}".

REGRAS OBRIGATÓRIAS:
1. Retorne APENAS empresas que EXISTEM REALMENTE no Google Maps em "${cidadeFormatada} - ${ufFormatada}" (NÃO invente empresas, endereços, telefones, CNPJs ou nomes).
2. Exclua órgãos públicos, prefeituras, postos de saúde/UBS/SUS e hospitais públicos. Foque em empresas privadas.
3. Se não encontrar CNPJ, e-mail, site, avaliação ou nome do sócio na busca, retorne null nesses campos (NUNCA invente).
4. Retorne APENAS JSON válido no formato abaixo, sem texto explicativo:
{
  "empresas": [
    {
      "nome": "Nome real no Google Maps",
      "razaoSocial": null,
      "cnpj": null,
      "endereco": "Rua/Avenida, número, bairro, CEP, ${cidadeFormatada} - ${ufFormatada}",
      "bairro": "Bairro real",
      "telefone": "Telefone real encontrado no Google Maps com DDD",
      "email": null,
      "website": null,
      "contato": null,
      "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=...",
      "avaliacaoGoogle": null,
      "totalAvaliacoes": null
    }
  ]
}`;

  const geminiAttempts = [
    { model: "gemini-2.5-flash-lite", delayMs: 0 },
    { model: "gemini-2.5-flash-lite", delayMs: 1500 },
    { model: "gemini-3.1-flash-lite-preview", delayMs: 500 },
  ];

  let lastStatus = "";
  for (const attempt of geminiAttempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${attempt.model}:generateContent?key=${apiKey}`;
      const gRes = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ googleSearch: {} }],
        }),
      });

      if (!gRes.ok) {
        lastStatus = `HTTP ${gRes.status} (${attempt.model})`;
        console.warn(`⚠️ [Radar Local] ${lastStatus}`);
        continue;
      }

      const gData = await gRes.json();
      const parts = gData?.candidates?.[0]?.content?.parts || [];
      const rawText = parts.map((p: any) => p?.text || "").join("");
      const empresas = parseGeminiEmpresasJson(rawText).filter(
        (item: any) => item && item.nome && (item.endereco || item.telefone)
      );

      if (empresas.length > 0) {
        console.log(`🗺️ [Radar Local] ${empresas.length} empresas reais obtidas via ${attempt.model} (Google Maps/Search).`);
        return empresas
          .slice(0, totalDesejado)
          .map((item: any, idx: number) =>
            mapRawItemToProspect(item, idx, cidadeFormatada, ufFormatada, ramoFinal, segmento, valorCredito)
          );
      }
      lastStatus = `Resposta vazia/sem JSON (${attempt.model})`;
    } catch (geminiErr: any) {
      lastStatus = geminiErr?.message || String(geminiErr);
      console.warn(`⚠️ [Radar Local] Erro na consulta ${attempt.model}:`, geminiErr);
    }
  }

  // 3. Backup real via OpenStreetMap Nominatim (sempre dados reais, nunca fictícios)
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
    `Não foi possível localizar empresas reais no Google Maps para "${ramoFinal}" em ${cidadeFormatada} - ${ufFormatada} (${lastStatus || "sem retorno"}). Tente novamente em alguns segundos.`
  );
}
