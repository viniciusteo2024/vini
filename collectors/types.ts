// Contrato comum a todos os coletores (adaptadores de fonte de dados).

export type Dominio =
  | "despesas"
  | "receitas"
  | "servidores"
  | "licitacoes"
  | "contratos";

export interface ColetaResultado {
  dominio: Dominio;
  // Linhas já no formato das tabelas do banco (snake_case).
  linhas: Record<string, unknown>[];
}

export interface Coletor {
  // Identificador da fonte: prefeitura | camara | federal
  fonte: string;
  // Domínios que este coletor sabe buscar.
  dominios: Dominio[];
  // Executa a coleta de um domínio. Recebe opções (ex.: período).
  coletar(dominio: Dominio, opts: ColetaOpts): Promise<ColetaResultado>;
}

export interface ColetaOpts {
  // Intervalo de competência AAAA-MM (inclusive).
  competenciaInicial?: string;
  competenciaFinal?: string;
  // Limite de páginas/registros para testes.
  limite?: number;
}
