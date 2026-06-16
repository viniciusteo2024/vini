// Tipos do domínio — espelham o schema em supabase/migrations.

export type Fonte = "prefeitura" | "camara" | "federal";
export type FaseDespesa = "empenho" | "liquidacao" | "pagamento";

export interface Despesa {
  id: number;
  fase: FaseDespesa;
  data: string; // ISO date
  competencia: string | null; // AAAA-MM
  valor: number;
  funcao: string | null;
  subfuncao: string | null;
  elemento_despesa: string | null;
  unidade_gestora: string | null;
  fornecedor_nome: string | null;
  fornecedor_documento: string | null;
  historico: string | null;
  fonte: Fonte;
}

export interface Receita {
  id: number;
  data: string;
  competencia: string | null;
  categoria: string | null;
  origem: string | null;
  descricao: string | null;
  valor_previsto: number;
  valor_arrecadado: number;
  fonte: Fonte;
}

export interface Servidor {
  id: number;
  nome: string;
  cargo: string | null;
  vinculo: string | null;
  lotacao: string | null;
  competencia: string;
  remuneracao_bruta: number;
  descontos: number;
  remuneracao_liquida: number;
  fonte: Fonte;
}

export interface Licitacao {
  id: number;
  numero: string | null;
  modalidade: string | null;
  objeto: string | null;
  data_abertura: string | null;
  valor_estimado: number | null;
  valor_homologado: number | null;
  situacao: string | null;
  fornecedor_vencedor: string | null;
  fonte: Fonte;
}

export interface Contrato {
  id: number;
  numero: string | null;
  objeto: string | null;
  data_inicio: string | null;
  data_fim: string | null;
  valor: number;
  situacao: string | null;
  fornecedor_nome: string | null;
  fonte: Fonte;
}
