// ===========================================================================
// Runner de coleta.
//   npm run collect -- --fonte=federal --dominio=despesas
//   npm run collect -- --fonte=prefeitura
//   npm run collect -- --all
//
// Grava no Supabase (service role). Idempotente via coluna hash_origem.
// ===========================================================================

import { getServiceClient } from "../lib/supabase";
import type { Coletor, Dominio } from "./types";
import { federal } from "./sources/federal";
import { prefeitura } from "./sources/prefeitura";
import { camara } from "./sources/camara";

const COLETORES: Coletor[] = [federal, prefeitura, camara];

function arg(name: string): string | undefined {
  const m = process.argv.find((a) => a.startsWith(`--${name}=`));
  return m?.split("=")[1];
}
const flag = (name: string) => process.argv.includes(`--${name}`);

async function resolverFornecedor(
  sb: ReturnType<typeof getServiceClient>,
  nome: string | null,
  documento: string | null
): Promise<number | null> {
  if (!nome) return null;
  const tipo_pessoa = documento && documento.replace(/\D/g, "").length === 14 ? "PJ" : "PF";
  const { data } = await sb
    .from("fornecedores")
    .upsert({ nome, documento, tipo_pessoa }, { onConflict: "documento,nome" })
    .select("id")
    .single();
  return data?.id ?? null;
}

async function executar(coletor: Coletor, dominio: Dominio) {
  const sb = getServiceClient();

  const { data: log } = await sb
    .from("ingestao_log")
    .insert({ fonte: coletor.fonte, dominio, status: "em_andamento" })
    .select("id")
    .single();
  const ingestaoId = log?.id ?? null;

  try {
    const { linhas } = await coletor.coletar(dominio, {
      competenciaFinal: `${new Date().getFullYear()}-12`,
      limite: Number(arg("limite") ?? 5),
    });

    // Resolve fornecedores referenciados (campos _fornecedor_*).
    for (const linha of linhas) {
      if ("_fornecedor_nome" in linha) {
        linha.fornecedor_id = await resolverFornecedor(
          sb,
          (linha._fornecedor_nome as string) ?? null,
          (linha._fornecedor_documento as string) ?? null
        );
        delete linha._fornecedor_nome;
        delete linha._fornecedor_documento;
      }
      linha.ingestao_id = ingestaoId;
    }

    if (linhas.length) {
      const { error } = await sb
        .from(dominio)
        .upsert(linhas, { onConflict: "hash_origem", ignoreDuplicates: true });
      if (error) throw error;
    }

    await sb
      .from("ingestao_log")
      .update({
        status: "sucesso",
        registros: linhas.length,
        finalizado_em: new Date().toISOString(),
      })
      .eq("id", ingestaoId);

    console.log(`✓ ${coletor.fonte}/${dominio}: ${linhas.length} registros`);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await sb
      .from("ingestao_log")
      .update({ status: "erro", detalhe: msg, finalizado_em: new Date().toISOString() })
      .eq("id", ingestaoId);
    console.error(`✗ ${coletor.fonte}/${dominio}: ${msg}`);
  }
}

async function main() {
  const fonte = arg("fonte");
  const dominio = arg("dominio") as Dominio | undefined;
  const all = flag("all");

  const alvos = COLETORES.filter((c) => all || !fonte || c.fonte === fonte);
  if (!alvos.length) {
    console.error(`Fonte desconhecida: ${fonte}. Use federal | prefeitura | camara.`);
    process.exit(1);
  }

  for (const coletor of alvos) {
    const dominios = dominio ? [dominio] : coletor.dominios;
    for (const d of dominios) {
      if (coletor.dominios.includes(d)) await executar(coletor, d);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
