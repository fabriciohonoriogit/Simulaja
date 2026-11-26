import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const masterData = JSON.parse(fs.readFileSync(path.join(__dirname, 'logs', 'magalu_master_scraped_matrix.json'), 'utf8'));
const allGroupsMeta = JSON.parse(fs.readFileSync(path.join(__dirname, 'logs', 'magalu_all_groups_metadata.json'), 'utf8'));

const simuladorPath = path.join(ROOT_DIR, 'src', 'constants', 'simulador.ts');
let fileContent = fs.readFileSync(simuladorPath, 'utf8');

function calcValores(p, defaultSeguro = 0.03) {
  const sg = p.seguro ?? defaultSeguro;
  const tx = p.taxaAdm ?? 18;
  const fr = p.fundoReserva ?? 1;
  const pz = p.prazoRestante || 1;
  const r50 = Number(p.parcela.toFixed(2));
  const valSeguro = Number(((p.credito * sg) / 100).toFixed(2));
  const r50SemSeguro = Number(Math.max(0, r50 - valSeguro).toFixed(2));
  const r100SemSeguro = Number(((p.credito * (1 + (tx + fr) / 100)) / pz).toFixed(2));
  const r100 = Number((r100SemSeguro + valSeguro).toFixed(2));
  return { r50, r50SemSeguro, r100, r100SemSeguro, tx, fr, sg, pz };
}

// 1. Atualizar GRUPO_CARACTERISTICAS com metadados reais raspados
for (const [grp, meta] of Object.entries(allGroupsMeta)) {
  const grpRegex = new RegExp(`("${grp}":\\s*\\{[\\s\\S]*?\\n\\s*\\})`, 'm');
  const match = fileContent.match(grpRegex);
  if (match) {
    let block = match[1];
    if (meta.proximaAssembleia) {
      block = block.replace(/proximaAssembleia:\s*"[^"]*"/, `proximaAssembleia: "${meta.proximaAssembleia}"`);
    }
    const fields = {
      taxaAdm: meta.taxaAdm,
      fundoReserva: meta.fundoReserva,
      seguro: meta.seguro,
      prazoRestante: meta.prazoRestante,
      prazoOriginal: meta.prazoOriginal,
      cotasVagas: meta.cotasVagas,
      status: `"${meta.status}"`,
      numeroAssembleia: meta.numeroAssembleia,
      vencimento: `"${meta.vencimento}"`
    };
    for (const [k, v] of Object.entries(fields)) {
      if (v === undefined || v === '"undefined"' || v === 'undefined') continue;
      const fRegex = new RegExp(`${k}:\\s*(?:"[^"]*"|[\\d.]+)`);
      if (fRegex.test(block)) {
        block = block.replace(fRegex, `${k}: ${v}`);
      } else {
        block = block.replace(/(regraReajuste:\s*"[^"]*")(?:\s*,)?/, `$1,\n    ${k}: ${v},`);
      }
    }
    fileContent = fileContent.replace(match[1], block);
  }
}

const motosPlanos = masterData['MOTOCICLETAS']?.planos || [];
const autoPlanos = masterData['AUTOMOVEIS']?.planos || [];
const imoveisPlanos = masterData['IMOVEIS']?.planos || [];
const caminhoesPlanos = masterData['CAMINHÕES']?.planos || [];
const eletroPlanos = masterData['ELETRO']?.planos || [];
const servicosPlanos = masterData['SERVIÇOS']?.planos || [];

// 2. Montar GRUPOS.imovel (excluindo Silver e Funcionário, menor parcela)
const imovelItems = [];
imovelItems.push('    // Imóveis - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of imoveisPlanos) {
  const v = calcValores(p, 0.03);
  imovelItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, r100: ${v.r100}, r100SemSeguro: ${v.r100SemSeguro}, tx5050: ${v.tx}, fr5050: ${v.fr}, txLinear: ${v.tx}, frLinear: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}

// Composições Multi-Cotas Imóveis calculadas com base nas cotas raspadas
const c6044_110 = imoveisPlanos.find(p => p.credito === 110000);
const c6044_200 = imoveisPlanos.find(p => p.credito === 200000);
const c6045_500 = imoveisPlanos.find(p => p.credito === 500000);
const c6045_700 = imoveisPlanos.find(p => p.credito === 700000);

if (c6045_700 && c6044_110 && c6044_200 && c6045_500) {
  const v700 = calcValores(c6045_700, 0.0295);
  const v110 = calcValores(c6044_110, 0.0297);
  const v200 = calcValores(c6044_200, 0.0297);
  const v500 = calcValores(c6045_500, 0.0295);

  const mkComp = (grupo, credito, prazo, a, b, multA, multB, label) => {
    const r50 = Number((a.r50 * multA + b.r50 * multB).toFixed(2));
    const r50Sem = Number((a.r50SemSeguro * multA + b.r50SemSeguro * multB).toFixed(2));
    const r100 = Number((a.r100 * multA + b.r100 * multB).toFixed(2));
    const r100Sem = Number((a.r100SemSeguro * multA + b.r100SemSeguro * multB).toFixed(2));
    return `    { grupo: "${grupo}", credito: ${credito}, prazo: ${prazo}, r50: ${r50}, r50SemSeguro: ${r50Sem}, r100: ${r100}, r100SemSeguro: ${r100Sem}, tx5050: 16, fr5050: 1, seguro: 0.0295, isPromo: true, tipoVenda: "${label}" },`;
  };

  imovelItems.push('\n    // Composições de Crédito Multi-Cotas (810k, 900k, 1M, 1.5M, 2M)');
  imovelItems.push(mkComp(`${c6045_700.grupo} + ${c6044_110.grupo}`, 810000, v700.pz, v700, v110, 1, 1, '700 MIL + 110 MIL (50/50)'));
  imovelItems.push(mkComp(`${c6045_700.grupo} + ${c6044_200.grupo}`, 900000, v700.pz, v700, v200, 1, 1, '700 MIL + 200 MIL (50/50)'));
  imovelItems.push(mkComp(`2x ${c6045_500.grupo}`, 1000000, v500.pz, v500, v500, 2, 0, '2 COTAS DE 500 MIL (50/50)'));
  imovelItems.push(mkComp(`3x ${c6045_500.grupo}`, 1500000, v500.pz, v500, v500, 3, 0, '3 COTAS DE 500 MIL (50/50)'));
  imovelItems.push(mkComp(`4x ${c6045_500.grupo}`, 2000000, v500.pz, v500, v500, 4, 0, '4 COTAS DE 500 MIL (50/50)'));
}

// Preservar bloco Planos Golden existente se presente
const goldBlockMatch = fileContent.match(/(\s*\/\/ Planos Golden Imóveis[\s\S]*?)(?=\n\s*\],\n\s*veiculo:)/);
if (goldBlockMatch) {
  imovelItems.push(goldBlockMatch[1].trimEnd());
}

// 3. Montar GRUPOS.veiculo (Motos + Automóveis)
const veiculoItems = [];
veiculoItems.push('    // Motocicletas - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of motosPlanos) {
  const v = calcValores(p, 0.031);
  veiculoItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, r100: ${v.r100}, r100SemSeguro: ${v.r100SemSeguro}, txLinear: 25, frLinear: 2, tx5050: ${v.tx}, fr5050: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}

veiculoItems.push('\n    // Automóveis - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of autoPlanos) {
  if (p.credito < 37000) continue; // Pular cotas residuais < 37k de prazo curto
  const v = calcValores(p, 0.0295);
  veiculoItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, r100: ${v.r100}, r100SemSeguro: ${v.r100SemSeguro}, tx5050: ${v.tx}, fr5050: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}
const auto90 = autoPlanos.find(p => p.credito === 90000);
if (auto90) {
  const v90 = calcValores(auto90, 0.0295);
  veiculoItems.push(`    { grupo: "2x ${auto90.grupo}", credito: 180000, prazo: ${v90.pz}, r50: ${Number((v90.r50 * 2).toFixed(2))}, r50SemSeguro: ${Number((v90.r50SemSeguro * 2).toFixed(2))}, r100: ${Number((v90.r100 * 2).toFixed(2))}, r100SemSeguro: ${Number((v90.r100SemSeguro * 2).toFixed(2))}, tx5050: ${v90.tx}, fr5050: ${v90.fr}, seguro: ${v90.sg}, isPromo: true, tipoVenda: "2x 90 MIL (50/50)" }`);
}

// 4. Montar GRUPOS.pesados
const pesadosItems = [];
pesadosItems.push('    // Veículos Pesados / Caminhões - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of caminhoesPlanos) {
  if (p.credito >= 400000) continue; // Pular residual de 13m no 5999
  const v = calcValores(p, 0.0297);
  pesadosItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, r100: ${v.r100}, r100SemSeguro: ${v.r100SemSeguro}, tx5050: ${v.tx}, fr5050: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}
const g5999 = allGroupsMeta['5999'];
if (g5999) {
  const pz5999 = g5999.prazoRestante || 57;
  const tx5999 = g5999.taxaAdm ?? 14;
  const fr5999 = g5999.fundoReserva ?? 1;
  const sg5999 = g5999.seguro ?? 0.0252;
  const rSem = Number(((400000 * (1 + (tx5999 + fr5999) / 100)) / pz5999).toFixed(2));
  const valSg = Number(((400000 * sg5999) / 100).toFixed(2));
  const rCom = Number((rSem + valSg).toFixed(2));
  pesadosItems.push(`    { grupo: "5999", credito: 400000, prazo: ${pz5999}, r50: ${rCom}, r50SemSeguro: ${rSem}, r100: ${rCom}, r100SemSeguro: ${rSem}, txLinear: ${tx5999}, frLinear: ${fr5999}, seguro: ${sg5999}, isPromo: true, tipoVenda: "PLANO LINEAR" }`);
}

// 5. Montar GRUPOS.servicos (Eletro + Serviços)
const servicosItems = [];
servicosItems.push('    // Eletroeletrônicos - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of eletroPlanos) {
  const v = calcValores(p, 0.0311);
  servicosItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, txLinear: ${v.tx}, frLinear: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}
servicosItems.push('\n    // Serviços / Procedimentos / Festas - Menores Parcelas Oficiais Magalu (Excluídos Silver e Funcionário)');
for (const p of servicosPlanos) {
  const v = calcValores(p, 0.031);
  servicosItems.push(`    { grupo: "${p.grupo}", credito: ${p.credito}, prazo: ${v.pz}, r50: ${v.r50}, r50SemSeguro: ${v.r50SemSeguro}, txLinear: ${v.tx}, frLinear: ${v.fr}, seguro: ${v.sg}, isPromo: true, tipoVenda: "${p.tipoVendaNome}" },`);
}

const novoGruposBlock = `export const GRUPOS: Record<string, GrupoItem[]> = {
  imovel: [
${imovelItems.join('\n')}
  ],
  veiculo: [
${veiculoItems.join('\n')}
  ],
  pesados: [
${pesadosItems.join('\n')}
  ],
  servicos: [
${servicosItems.join('\n')}
  ]
};`;

fileContent = fileContent.replace(/export const GRUPOS:\s*Record<string,\s*GrupoItem\[\]>\s*=\s*\{[\s\S]*?\n\};/, novoGruposBlock);

fs.writeFileSync(simuladorPath, fileContent, 'utf8');
console.log('✅ src/constants/simulador.ts atualizado com sucesso para todos os segmentos (sem Silver e sem Funcionário)!');
