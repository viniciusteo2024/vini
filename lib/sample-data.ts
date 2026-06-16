// ===========================================================================
// DADOS DE EXEMPLO (DEMONSTRAÇÃO)
// ---------------------------------------------------------------------------
// Estes números são FICTÍCIOS e servem apenas para o app funcionar antes de a
// coleta real estar conectada. Quando o Supabase estiver populado pelos
// coletores, a camada lib/data.ts passa a ler do banco automaticamente.
// ===========================================================================

import type {
  Contrato,
  Despesa,
  Licitacao,
  Receita,
  Servidor,
} from "./types";

export const IS_SAMPLE = true;

const MESES = [
  "2025-07", "2025-08", "2025-09", "2025-10", "2025-11", "2025-12",
  "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06",
];

const FUNCOES = [
  "Saúde", "Educação", "Administração", "Urbanismo",
  "Assistência Social", "Segurança Pública", "Saneamento",
];

const FORNECEDORES = [
  { nome: "Construtora Vale do Rio Doce Ltda", doc: "12.345.678/0001-90" },
  { nome: "Medicamentos GV Distribuidora S.A.", doc: "98.765.432/0001-10" },
  { nome: "Tecnologia Pública Soluções Ltda", doc: "11.222.333/0001-44" },
  { nome: "Alimentação Escolar Minas Ltda", doc: "55.666.777/0001-88" },
  { nome: "Limpeza Urbana Serviços Ltda", doc: "22.333.444/0001-55" },
];

// Pseudoaleatório determinístico (mesma saída a cada build).
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}
const rand = rng(42);

function money(min: number, max: number) {
  return Math.round((min + rand() * (max - min)) * 100) / 100;
}

// --- Despesas (fase pagamento), prefeitura + câmara -------------------------
export const despesas: Despesa[] = (() => {
  const rows: Despesa[] = [];
  let id = 1;
  for (const comp of MESES) {
    for (const funcao of FUNCOES) {
      const isCamara = funcao === "Administração" && rand() > 0.7;
      const fornecedor = FORNECEDORES[id % FORNECEDORES.length];
      rows.push({
        id: id++,
        fase: "pagamento",
        data: `${comp}-15`,
        competencia: comp,
        valor: money(
          isCamara ? 50_000 : 200_000,
          isCamara ? 400_000 : 4_500_000
        ),
        funcao,
        subfuncao: null,
        elemento_despesa: "Outros serviços de terceiros",
        unidade_gestora: isCamara
          ? "Câmara Municipal"
          : `Secretaria de ${funcao}`,
        fornecedor_nome: fornecedor.nome,
        fornecedor_documento: fornecedor.doc,
        historico: `Pagamento referente a serviços de ${funcao.toLowerCase()}`,
        fonte: isCamara ? "camara" : "prefeitura",
      });
    }
  }
  return rows;
})();

// --- Receitas ---------------------------------------------------------------
export const receitas: Receita[] = (() => {
  const cats = [
    "Receita Tributária",
    "Transferências da União (FPM)",
    "Transferências do Estado (ICMS)",
    "Receita de Serviços",
    "Outras Receitas",
  ];
  const rows: Receita[] = [];
  let id = 1;
  for (const comp of MESES) {
    for (const categoria of cats) {
      const arrecadado = money(800_000, 9_000_000);
      rows.push({
        id: id++,
        data: `${comp}-20`,
        competencia: comp,
        categoria,
        origem: categoria,
        descricao: categoria,
        valor_previsto: Math.round(arrecadado * 1.05 * 100) / 100,
        valor_arrecadado: arrecadado,
        fonte: "prefeitura",
      });
    }
  }
  return rows;
})();

// --- Servidores -------------------------------------------------------------
export const servidores: Servidor[] = (() => {
  const cargos = [
    { cargo: "Médico", vinculo: "efetivo", lotacao: "Secretaria de Saúde", base: 14000 },
    { cargo: "Professor", vinculo: "efetivo", lotacao: "Secretaria de Educação", base: 6500 },
    { cargo: "Auxiliar Administrativo", vinculo: "efetivo", lotacao: "Administração", base: 2800 },
    { cargo: "Assessor Especial", vinculo: "comissionado", lotacao: "Gabinete do Prefeito", base: 9500 },
    { cargo: "Agente de Limpeza", vinculo: "contratado", lotacao: "Secretaria de Obras", base: 1800 },
    { cargo: "Vereador", vinculo: "eletivo", lotacao: "Câmara Municipal", base: 12000 },
  ];
  const nomes = [
    "Ana Souza", "Carlos Pereira", "Mariana Lima", "João Oliveira",
    "Patrícia Gomes", "Rafael Costa", "Beatriz Almeida", "Lucas Martins",
  ];
  const rows: Servidor[] = [];
  let id = 1;
  for (const c of cargos) {
    for (let i = 0; i < nomes.length; i++) {
      const bruta = Math.round((c.base * (0.9 + rand() * 0.4)) * 100) / 100;
      const descontos = Math.round(bruta * 0.18 * 100) / 100;
      rows.push({
        id: id++,
        nome: `${nomes[i]} (${c.cargo})`,
        cargo: c.cargo,
        vinculo: c.vinculo,
        lotacao: c.lotacao,
        competencia: "2026-05",
        remuneracao_bruta: bruta,
        descontos,
        remuneracao_liquida: Math.round((bruta - descontos) * 100) / 100,
        fonte: c.lotacao === "Câmara Municipal" ? "camara" : "prefeitura",
      });
    }
  }
  return rows;
})();

// --- Licitações -------------------------------------------------------------
export const licitacoes: Licitacao[] = (() => {
  const mods = ["Pregão Eletrônico", "Concorrência", "Dispensa", "Tomada de Preços"];
  const objetos = [
    "Aquisição de medicamentos para a rede municipal de saúde",
    "Contratação de empresa para reforma de escolas municipais",
    "Fornecimento de merenda escolar",
    "Serviços de coleta de resíduos sólidos urbanos",
    "Aquisição de equipamentos de informática",
    "Pavimentação asfáltica de vias públicas",
  ];
  const rows: Licitacao[] = [];
  for (let id = 1; id <= objetos.length; id++) {
    const est = money(150_000, 6_000_000);
    rows.push({
      id,
      numero: `${String(id).padStart(3, "0")}/2026`,
      modalidade: mods[id % mods.length],
      objeto: objetos[id - 1],
      data_abertura: `2026-0${(id % 6) + 1}-10`,
      valor_estimado: est,
      valor_homologado: Math.round(est * (0.85 + rand() * 0.1) * 100) / 100,
      situacao: id % 4 === 0 ? "Em andamento" : "Homologada",
      fornecedor_vencedor: FORNECEDORES[id % FORNECEDORES.length].nome,
      fonte: id % 5 === 0 ? "camara" : "prefeitura",
    });
  }
  return rows;
})();

// --- Contratos --------------------------------------------------------------
export const contratos: Contrato[] = licitacoes.map((l) => ({
  id: l.id,
  numero: `CT-${l.numero}`,
  objeto: l.objeto,
  data_inicio: l.data_abertura,
  data_fim: "2026-12-31",
  valor: l.valor_homologado ?? 0,
  situacao: "Vigente",
  fornecedor_nome: l.fornecedor_vencedor,
  fonte: l.fonte,
}));
