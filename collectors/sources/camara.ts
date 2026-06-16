// ===========================================================================
// Coletor — CÂMARA MUNICIPAL de Governador Valadares
// Portal: https://www.camaragv.mg.gov.br/transparencia
// ---------------------------------------------------------------------------
// Mesma estratégia da prefeitura: descubra a API interna pelo DevTools
// (aba Network) e preencha ENDPOINTS + mapeamentos. Ver instruções detalhadas
// em collectors/sources/prefeitura.ts.
// ===========================================================================

import type { Coletor, ColetaOpts, ColetaResultado, Dominio } from "../types";
import { httpJson, hashOrigem, parseMoeda, competenciaDe } from "../util";

const BASE =
  process.env.PORTAL_CAMARA_BASE_URL ?? "https://www.camaragv.mg.gov.br";

const ENDPOINTS: Partial<Record<Dominio, string>> = {
  // despesas: `${BASE}/api/despesas?ano={ano}&pagina={pagina}`,
  // servidores: `${BASE}/api/servidores?competencia={competencia}`,
  // contratos: `${BASE}/api/contratos?ano={ano}`,
};

function mapearServidor(r: Record<string, unknown>): Record<string, unknown> {
  return {
    nome: r.nome ?? r.servidor ?? "",
    cargo: r.cargo ?? null,
    vinculo: r.vinculo ?? null,
    lotacao: r.lotacao ?? "Câmara Municipal",
    competencia: String(r.competencia ?? competenciaDe(new Date())),
    remuneracao_bruta: parseMoeda(r.bruto ?? r.remuneracaoBruta),
    descontos: parseMoeda(r.descontos),
    remuneracao_liquida: parseMoeda(r.liquido ?? r.remuneracaoLiquida),
    fonte: "camara",
    hash_origem: hashOrigem(["camara", "servidor", r.nome, r.competencia]),
  };
}

export const camara: Coletor = {
  fonte: "camara",
  dominios: ["despesas", "servidores", "contratos"],

  async coletar(dominio: Dominio, opts: ColetaOpts): Promise<ColetaResultado> {
    const tmpl = ENDPOINTS[dominio];
    if (!tmpl) {
      throw new Error(
        `[camara] Endpoint de "${dominio}" ainda não configurado. ` +
          `Descubra a API interna (ver collectors/sources/prefeitura.ts) e preencha ENDPOINTS.`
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
        if (dominio === "servidores") linhas.push(mapearServidor(r));
        // TODO: mapear despesas/contratos analogamente.
      }
    }

    return { dominio, linhas };
  },
};
