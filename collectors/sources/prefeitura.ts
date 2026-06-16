// ===========================================================================
// Coletor — PREFEITURA de Governador Valadares
// Portal: https://transparencia.valadares.mg.gov.br
// ---------------------------------------------------------------------------
// COMO DESCOBRIR A API INTERNA (passo necessário, exige acesso ao portal):
//   1. Abra o portal no navegador e vá em uma listagem (ex.: "Despesas por
//      unidades").
//   2. Abra o DevTools (F12) > aba "Rede/Network" > filtre por "Fetch/XHR".
//   3. Navegue/pagine na tabela. As linhas que aparecem na aba Network são as
//      chamadas que alimentam a página — normalmente retornam JSON.
//   4. Copie a URL do endpoint, os parâmetros (ano, mês, página, unidade) e
//      quaisquer cabeçalhos exigidos (Referer, cookies).
//   5. Preencha ENDPOINTS abaixo e o mapeamento em `mapear*`.
//
// Estrutura já pronta: assim que os endpoints forem preenchidos, este coletor
// passa a popular o banco. Enquanto não, ele lança um erro explicativo.
// ===========================================================================

import type { Coletor, ColetaOpts, ColetaResultado, Dominio } from "../types";
import { httpJson, hashOrigem, parseMoeda, competenciaDe } from "../util";

const BASE =
  process.env.PORTAL_PREFEITURA_BASE_URL ??
  "https://transparencia.valadares.mg.gov.br";

// Preencha com os endpoints reais descobertos no DevTools (ver cabeçalho).
const ENDPOINTS: Partial<Record<Dominio, string>> = {
  // Exemplos hipotéticos — substitua pelos reais:
  // despesas: `${BASE}/api/despesas?ano={ano}&pagina={pagina}`,
  // receitas: `${BASE}/api/receitas?ano={ano}&pagina={pagina}`,
  // servidores: `${BASE}/api/servidores?competencia={competencia}&pagina={pagina}`,
  // licitacoes: `${BASE}/api/licitacoes?ano={ano}&pagina={pagina}`,
  // contratos: `${BASE}/api/contratos?ano={ano}&pagina={pagina}`,
};

// Mapeia um registro cru do portal para o formato da tabela `despesas`.
function mapearDespesa(r: Record<string, unknown>): Record<string, unknown> {
  const data = String(r.data ?? r.dataPagamento ?? "");
  return {
    fase: "pagamento",
    data,
    competencia: data ? competenciaDe(data) : null,
    valor: parseMoeda(r.valor ?? r.valorPago),
    funcao: r.funcao ?? null,
    unidade_gestora: r.unidade ?? r.unidadeGestora ?? null,
    elemento_despesa: r.elemento ?? null,
    fonte: "prefeitura",
    // fornecedor é resolvido no run.ts (upsert em `fornecedores`)
    _fornecedor_nome: r.fornecedor ?? r.credor ?? null,
    _fornecedor_documento: r.cnpj ?? r.documento ?? null,
    hash_origem: hashOrigem(["prefeitura", "despesa", r.id, data, r.valor]),
  };
}

export const prefeitura: Coletor = {
  fonte: "prefeitura",
  dominios: ["despesas", "receitas", "servidores", "licitacoes", "contratos"],

  async coletar(dominio: Dominio, opts: ColetaOpts): Promise<ColetaResultado> {
    const tmpl = ENDPOINTS[dominio];
    if (!tmpl) {
      throw new Error(
        `[prefeitura] Endpoint de "${dominio}" ainda não configurado. ` +
          `Descubra a API interna (ver instruções em collectors/sources/prefeitura.ts) ` +
          `e preencha ENDPOINTS.`
      );
    }

    const linhas: Record<string, unknown>[] = [];
    const maxPaginas = opts.limite ?? 10;
    const ano = (opts.competenciaFinal ?? competenciaDe(new Date())).slice(0, 4);

    for (let pagina = 1; pagina <= maxPaginas; pagina++) {
      const url = tmpl
        .replace("{ano}", ano)
        .replace("{pagina}", String(pagina))
        .replace("{competencia}", opts.competenciaFinal ?? "");

      const dados = await httpJson<Record<string, unknown>[]>(url, {
        headers: { Referer: BASE },
      });
      const arr = Array.isArray(dados) ? dados : [];
      if (!arr.length) break;

      for (const r of arr) {
        if (dominio === "despesas") linhas.push(mapearDespesa(r));
        // TODO: mapear receitas/servidores/licitacoes/contratos analogamente.
      }
    }

    return { dominio, linhas };
  },
};
