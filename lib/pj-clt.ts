// Cálculos tributários para comparação PJ x CLT.
// Tabelas vigentes em 2025:
//  - INSS: Portaria Interministerial MPS/MF 6/2025 (faixas progressivas, teto R$ 8.157,41)
//  - IRRF: tabela mensal a partir de mai/2025 (isenção até R$ 2.428,80 + desconto simplificado)
//  - Simples Nacional: LC 123/2006, Anexos III e V (serviços), com Fator R

export const SALARIO_MINIMO = 1518.0;
export const TETO_INSS = 8157.41;

interface Faixa {
  ate: number;
  aliq: number;
  deduz: number;
}

const INSS_FAIXAS: Faixa[] = [
  { ate: 1518.0, aliq: 0.075, deduz: 0 },
  { ate: 2793.88, aliq: 0.09, deduz: 0 },
  { ate: 4190.83, aliq: 0.12, deduz: 0 },
  { ate: TETO_INSS, aliq: 0.14, deduz: 0 },
];

const IRRF_FAIXAS: Faixa[] = [
  { ate: 2428.8, aliq: 0, deduz: 0 },
  { ate: 2826.65, aliq: 0.075, deduz: 182.16 },
  { ate: 3751.05, aliq: 0.15, deduz: 394.16 },
  { ate: 4664.68, aliq: 0.225, deduz: 675.49 },
  { ate: Infinity, aliq: 0.275, deduz: 908.73 },
];

export const IRRF_DEDUCAO_DEPENDENTE = 189.59;
export const IRRF_DESCONTO_SIMPLIFICADO = 607.2;

// Receita bruta acumulada em 12 meses (RBT12) -> alíquota nominal e parcela a deduzir
const SIMPLES_ANEXO_III: Faixa[] = [
  { ate: 180000, aliq: 0.06, deduz: 0 },
  { ate: 360000, aliq: 0.112, deduz: 9360 },
  { ate: 720000, aliq: 0.135, deduz: 17640 },
  { ate: 1800000, aliq: 0.16, deduz: 35640 },
  { ate: 3600000, aliq: 0.21, deduz: 125640 },
  { ate: 4800000, aliq: 0.33, deduz: 648000 },
];

const SIMPLES_ANEXO_V: Faixa[] = [
  { ate: 180000, aliq: 0.155, deduz: 0 },
  { ate: 360000, aliq: 0.18, deduz: 4500 },
  { ate: 720000, aliq: 0.195, deduz: 9900 },
  { ate: 1800000, aliq: 0.205, deduz: 17100 },
  { ate: 3600000, aliq: 0.23, deduz: 62100 },
  { ate: 4800000, aliq: 0.305, deduz: 540000 },
];

export const LIMITE_SIMPLES = 4800000;
export const FATOR_R_MINIMO = 0.28;

const round2 = (v: number) => Math.round(v * 100) / 100;

export function inssEmpregado(salario: number): number {
  let total = 0;
  let piso = 0;
  for (const f of INSS_FAIXAS) {
    if (salario <= piso) break;
    total += (Math.min(salario, f.ate) - piso) * f.aliq;
    piso = f.ate;
  }
  return round2(total);
}

function irrfPorBase(base: number): number {
  if (base <= 0) return 0;
  const f = IRRF_FAIXAS.find((fx) => base <= fx.ate)!;
  return Math.max(0, round2(base * f.aliq - f.deduz));
}

// IRRF mensal: usa o menor imposto entre o desconto legal (INSS + dependentes)
// e o desconto simplificado, como faz a fonte pagadora desde 2023.
export function irrfMensal(
  rendimento: number,
  inss: number,
  dependentes: number
): number {
  const baseLegal = rendimento - inss - dependentes * IRRF_DEDUCAO_DEPENDENTE;
  const baseSimplificada = rendimento - IRRF_DESCONTO_SIMPLIFICADO;
  return Math.min(irrfPorBase(baseLegal), irrfPorBase(baseSimplificada));
}

export interface EncargosCLT {
  inssPatronal: number;
  rat: number;
  terceiros: number;
  fgts: number;
  total: number;
}

export interface ResultadoCLT {
  bruto: number;
  inss: number;
  irrf: number;
  liquidoMensal: number;
  decimoTerceiroLiquido: number;
  tercoFeriasLiquido: number;
  fgtsAnual: number;
  beneficiosMensais: number;
  mediaMensalSemFgts: number;
  mediaMensalComFgts: number;
  custoEmpresaMensal: number;
  encargosEmpresaPct: EncargosCLT;
}

export interface ParametrosCLT {
  salarioBruto: number;
  dependentes: number;
  /** benefícios mensais líquidos: VR/VA, plano de saúde etc. */
  beneficiosMensais: number;
  /** RAT/SAT do empregador (0.01 a 0.03) */
  ratPct: number;
}

export function calcularCLT(p: ParametrosCLT): ResultadoCLT {
  const bruto = p.salarioBruto;
  const inss = inssEmpregado(bruto);
  const irrf = irrfMensal(bruto, inss, p.dependentes);
  const liquidoMensal = round2(bruto - inss - irrf);

  // 13º: tributado em separado com as mesmas tabelas -> líquido igual ao mensal
  const decimoTerceiroLiquido = liquidoMensal;

  // Terço de férias: tributado junto com o salário do mês de férias.
  // Líquido incremental = líquido de (salário + 1/3) - líquido do salário.
  const brutoFerias = bruto * (4 / 3);
  const inssFerias = inssEmpregado(brutoFerias);
  const irrfFerias = irrfMensal(brutoFerias, inssFerias, p.dependentes);
  const tercoFeriasLiquido = round2(
    brutoFerias - inssFerias - irrfFerias - liquidoMensal
  );

  // FGTS: 8% sobre 12 salários + 13º + terço de férias
  const fgtsAnual = round2(bruto * (12 + 1 + 1 / 3) * 0.08);

  const anualSemFgts =
    liquidoMensal * 12 +
    decimoTerceiroLiquido +
    tercoFeriasLiquido +
    p.beneficiosMensais * 12;
  const mediaMensalSemFgts = round2(anualSemFgts / 12);
  const mediaMensalComFgts = round2((anualSemFgts + fgtsAnual) / 12);

  // Custo do empregador: encargos sobre a remuneração anual (12 salários + 13º + terço)
  const encargos: EncargosCLT = {
    inssPatronal: 0.2,
    rat: p.ratPct,
    terceiros: 0.058,
    fgts: 0.08,
    total: 0.2 + p.ratPct + 0.058 + 0.08,
  };
  const remuneracaoAnual = bruto * (12 + 1 + 1 / 3);
  const custoEmpresaMensal = round2(
    (remuneracaoAnual * (1 + encargos.total)) / 12 + p.beneficiosMensais
  );

  return {
    bruto,
    inss,
    irrf,
    liquidoMensal,
    decimoTerceiroLiquido,
    tercoFeriasLiquido,
    fgtsAnual,
    beneficiosMensais: p.beneficiosMensais,
    mediaMensalSemFgts,
    mediaMensalComFgts,
    custoEmpresaMensal,
    encargosEmpresaPct: encargos,
  };
}

export type AnexoSimples = "III" | "V";

export function aliquotaEfetivaSimples(
  rbt12: number,
  anexo: AnexoSimples
): number | null {
  if (rbt12 > LIMITE_SIMPLES) return null;
  const tabela = anexo === "III" ? SIMPLES_ANEXO_III : SIMPLES_ANEXO_V;
  const base = Math.max(rbt12, 1);
  const f = tabela.find((fx) => base <= fx.ate)!;
  return (base * f.aliq - f.deduz) / base;
}

export interface CenarioPJ {
  descricao: string;
  proLabore: number;
  fatorR: number;
  anexo: AnexoSimples;
  aliquotaEfetiva: number;
  das: number;
  inssProLabore: number;
  irrfProLabore: number;
  contador: number;
  liquidoMensal: number;
}

export interface ResultadoPJ {
  faturamentoMensal: number;
  rbt12: number;
  foraDoSimples: boolean;
  cenarios: CenarioPJ[];
  melhor: CenarioPJ | null;
}

export interface ParametrosPJ {
  faturamentoMensal: number;
  proLabore: number;
  dependentes: number;
  contadorMensal: number;
  /** atividade de serviço sujeita ao Fator R (Anexo V -> III) */
  sujeitoFatorR: boolean;
}

function cenarioPJ(
  p: ParametrosPJ,
  proLabore: number,
  descricao: string
): CenarioPJ {
  const rbt12 = p.faturamentoMensal * 12;
  const fatorR = rbt12 > 0 ? (proLabore * 12) / rbt12 : 0;
  const anexo: AnexoSimples =
    !p.sujeitoFatorR || fatorR >= FATOR_R_MINIMO ? "III" : "V";
  const aliquotaEfetiva = aliquotaEfetivaSimples(rbt12, anexo) ?? 0;
  const das = round2(p.faturamentoMensal * aliquotaEfetiva);
  const inssProLabore = round2(Math.min(proLabore, TETO_INSS) * 0.11);
  const irrfProLabore = irrfMensal(proLabore, inssProLabore, p.dependentes);
  const liquidoMensal = round2(
    p.faturamentoMensal - das - inssProLabore - irrfProLabore - p.contadorMensal
  );
  return {
    descricao,
    proLabore,
    fatorR,
    anexo,
    aliquotaEfetiva,
    das,
    inssProLabore,
    irrfProLabore,
    contador: p.contadorMensal,
    liquidoMensal,
  };
}

export function calcularPJ(p: ParametrosPJ): ResultadoPJ {
  const rbt12 = p.faturamentoMensal * 12;
  if (rbt12 > LIMITE_SIMPLES) {
    return {
      faturamentoMensal: p.faturamentoMensal,
      rbt12,
      foraDoSimples: true,
      cenarios: [],
      melhor: null,
    };
  }

  const proLaboreInformado = Math.max(p.proLabore, SALARIO_MINIMO);
  const cenarios: CenarioPJ[] = [
    cenarioPJ(p, proLaboreInformado, "Pró-labore informado"),
  ];

  // Se a atividade está sujeita ao Fator R e o pró-labore informado cai no
  // Anexo V, vale simular pró-labore de 28% do faturamento para forçar o Anexo III.
  if (p.sujeitoFatorR && cenarios[0].anexo === "V") {
    const proLabore28 = round2(p.faturamentoMensal * FATOR_R_MINIMO);
    if (proLabore28 > proLaboreInformado) {
      cenarios.push(
        cenarioPJ(p, proLabore28, "Pró-labore de 28% (Fator R → Anexo III)")
      );
    }
  }

  const melhor = cenarios.reduce((a, b) =>
    b.liquidoMensal > a.liquidoMensal ? b : a
  );

  return {
    faturamentoMensal: p.faturamentoMensal,
    rbt12,
    foraDoSimples: false,
    cenarios,
    melhor,
  };
}
