// ===========================================================================
// Camada de acesso a dados.
// Lê do Supabase quando configurado; caso contrário usa os dados de exemplo.
// A agregação para os dashboards acontece em JS, num único caminho de código.
// ===========================================================================

import { getSupabase, isSupabaseConfigured } from "./supabase";
import * as sample from "./sample-data";
import type {
  Contrato,
  Despesa,
  Licitacao,
  Receita,
  Servidor,
} from "./types";

export const usingSampleData = !isSupabaseConfigured();

async function fetchAll<T>(table: string, fallback: T[]): Promise<T[]> {
  const sb = getSupabase();
  if (!sb) return fallback;
  const { data, error } = await sb.from(table).select("*").limit(10000);
  if (error || !data) return fallback;
  return data as T[];
}

export const getDespesas = () => fetchAll<Despesa>("despesas", sample.despesas);
export const getReceitas = () => fetchAll<Receita>("receitas", sample.receitas);
export const getServidores = () =>
  fetchAll<Servidor>("servidores", sample.servidores);
export const getLicitacoes = () =>
  fetchAll<Licitacao>("licitacoes", sample.licitacoes);
export const getContratos = () =>
  fetchAll<Contrato>("contratos", sample.contratos);

// --- Helpers de formatação --------------------------------------------------
export function brl(v: number): string {
  return v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
}

export function brlFull(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// --- Agregações para dashboards --------------------------------------------
export async function getKpis() {
  const [despesas, receitas, servidores, licitacoes] = await Promise.all([
    getDespesas(),
    getReceitas(),
    getServidores(),
    getLicitacoes(),
  ]);

  const totalDespesas = despesas
    .filter((d) => d.fase === "pagamento")
    .reduce((s, d) => s + d.valor, 0);
  const totalReceitas = receitas.reduce((s, r) => s + r.valor_arrecadado, 0);
  const folha = servidores.reduce((s, x) => s + x.remuneracao_bruta, 0);

  return {
    totalDespesas,
    totalReceitas,
    saldo: totalReceitas - totalDespesas,
    folhaMensal: folha,
    qtdServidores: servidores.length,
    qtdLicitacoes: licitacoes.length,
  };
}

export async function getDespesasPorFuncao() {
  const despesas = await getDespesas();
  const map = new Map<string, number>();
  for (const d of despesas) {
    if (d.fase !== "pagamento") continue;
    const k = d.funcao ?? "Não informado";
    map.set(k, (map.get(k) ?? 0) + d.valor);
  }
  return [...map.entries()]
    .map(([funcao, total]) => ({ funcao, total }))
    .sort((a, b) => b.total - a.total);
}

export async function getDespesasMensal() {
  const despesas = await getDespesas();
  const map = new Map<string, number>();
  for (const d of despesas) {
    if (d.fase !== "pagamento" || !d.competencia) continue;
    map.set(d.competencia, (map.get(d.competencia) ?? 0) + d.valor);
  }
  return [...map.entries()]
    .map(([competencia, total]) => ({ competencia, total }))
    .sort((a, b) => a.competencia.localeCompare(b.competencia));
}

export async function getTopFornecedores(limit = 10) {
  const despesas = await getDespesas();
  const map = new Map<string, { nome: string; doc: string; total: number; qtd: number }>();
  for (const d of despesas) {
    if (d.fase !== "pagamento" || !d.fornecedor_nome) continue;
    const k = d.fornecedor_documento ?? d.fornecedor_nome;
    const cur = map.get(k) ?? {
      nome: d.fornecedor_nome,
      doc: d.fornecedor_documento ?? "",
      total: 0,
      qtd: 0,
    };
    cur.total += d.valor;
    cur.qtd += 1;
    map.set(k, cur);
  }
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, limit);
}

export async function getReceitasPorCategoria() {
  const receitas = await getReceitas();
  const map = new Map<string, number>();
  for (const r of receitas) {
    const k = r.categoria ?? "Não informado";
    map.set(k, (map.get(k) ?? 0) + r.valor_arrecadado);
  }
  return [...map.entries()]
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total);
}

// --- Busca global (pesquisa) -----------------------------------------------
export interface ResultadoBusca {
  tipo: "Despesa" | "Servidor" | "Licitação" | "Contrato";
  titulo: string;
  detalhe: string;
  valor: number;
  fonte: string;
  href: string;
}

export async function buscar(q: string): Promise<ResultadoBusca[]> {
  const termo = q.trim().toLowerCase();
  if (!termo) return [];
  const [despesas, servidores, licitacoes, contratos] = await Promise.all([
    getDespesas(),
    getServidores(),
    getLicitacoes(),
    getContratos(),
  ]);

  const res: ResultadoBusca[] = [];
  const hit = (s?: string | null) => s?.toLowerCase().includes(termo);

  for (const d of despesas) {
    if (hit(d.fornecedor_nome) || hit(d.historico) || hit(d.funcao)) {
      res.push({
        tipo: "Despesa",
        titulo: d.fornecedor_nome ?? d.funcao ?? "Despesa",
        detalhe: `${d.funcao ?? ""} · ${d.competencia ?? d.data}`,
        valor: d.valor,
        fonte: d.fonte,
        href: "/despesas",
      });
    }
  }
  for (const s of servidores) {
    if (hit(s.nome) || hit(s.cargo) || hit(s.lotacao)) {
      res.push({
        tipo: "Servidor",
        titulo: s.nome,
        detalhe: `${s.cargo ?? ""} · ${s.lotacao ?? ""}`,
        valor: s.remuneracao_bruta,
        fonte: s.fonte,
        href: "/servidores",
      });
    }
  }
  for (const l of licitacoes) {
    if (hit(l.objeto) || hit(l.modalidade) || hit(l.fornecedor_vencedor)) {
      res.push({
        tipo: "Licitação",
        titulo: l.objeto ?? l.numero ?? "Licitação",
        detalhe: `${l.modalidade ?? ""} · ${l.situacao ?? ""}`,
        valor: l.valor_homologado ?? l.valor_estimado ?? 0,
        fonte: l.fonte,
        href: "/licitacoes",
      });
    }
  }
  for (const c of contratos) {
    if (hit(c.objeto) || hit(c.fornecedor_nome)) {
      res.push({
        tipo: "Contrato",
        titulo: c.objeto ?? c.numero ?? "Contrato",
        detalhe: `${c.fornecedor_nome ?? ""} · ${c.situacao ?? ""}`,
        valor: c.valor,
        fonte: c.fonte,
        href: "/contratos",
      });
    }
  }
  return res.slice(0, 100);
}
