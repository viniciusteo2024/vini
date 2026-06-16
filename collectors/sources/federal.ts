// ===========================================================================
// Coletor — Portal da Transparência FEDERAL
// API pública e documentada: https://api.portaldatransparencia.gov.br/
// Autenticação: cabeçalho `chave-api-dados` (cadastro gratuito de e-mail).
// Útil para auditar os REPASSES da União ao município (FPM, convênios, etc.).
// ===========================================================================

import type { Coletor, ColetaOpts, ColetaResultado, Dominio } from "../types";
import { httpJson, hashOrigem, parseMoeda } from "../util";

const BASE = "https://api.portaldatransparencia.gov.br/api-de-dados";
const IBGE = process.env.MUNICIPIO_IBGE ?? "3127701"; // Governador Valadares
const TOKEN = process.env.PORTAL_TRANSPARENCIA_FEDERAL_TOKEN ?? "";

interface TransferenciaApi {
  id?: string;
  ano?: number;
  mes?: number;
  valor?: string | number;
  funcao?: string;
  subfuncao?: string;
}

export const federal: Coletor = {
  fonte: "federal",
  dominios: ["despesas"],

  async coletar(dominio: Dominio, opts: ColetaOpts): Promise<ColetaResultado> {
    if (dominio !== "despesas") {
      return { dominio, linhas: [] };
    }
    if (!TOKEN) {
      throw new Error(
        "Defina PORTAL_TRANSPARENCIA_FEDERAL_TOKEN. Cadastre-se em " +
          "https://portaldatransparencia.gov.br/api-de-dados/cadastrar-email"
      );
    }

    const linhas: Record<string, unknown>[] = [];
    const maxPaginas = opts.limite ?? 5;

    for (let pagina = 1; pagina <= maxPaginas; pagina++) {
      const url =
        `${BASE}/transferencias?codigoIbge=${IBGE}` +
        `&ano=${opts.competenciaFinal?.slice(0, 4) ?? new Date().getFullYear()}` +
        `&pagina=${pagina}`;

      const dados = await httpJson<TransferenciaApi[]>(url, {
        headers: { "chave-api-dados": TOKEN },
      });
      if (!dados.length) break;

      for (const t of dados) {
        const data = `${t.ano}-${String(t.mes ?? 1).padStart(2, "0")}-01`;
        linhas.push({
          fase: "pagamento",
          data,
          competencia: `${t.ano}-${String(t.mes ?? 1).padStart(2, "0")}`,
          valor: parseMoeda(t.valor),
          funcao: t.funcao ?? "Transferência da União",
          subfuncao: t.subfuncao ?? null,
          historico: "Repasse federal ao município",
          fonte: "federal",
          hash_origem: hashOrigem(["federal", t.id, t.ano, t.mes, t.valor]),
        });
      }
    }

    return { dominio, linhas };
  },
};
