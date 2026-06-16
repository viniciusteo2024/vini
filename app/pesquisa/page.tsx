import { buscar } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PesquisaPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const q = searchParams.q ?? "";
  const resultados = q ? await buscar(q) : [];

  return (
    <div className="space-y-6">
      <PageTitle
        title="Pesquisar"
        subtitle="Busque por fornecedor, servidor, cargo, objeto de licitação ou contrato em todas as bases."
      />

      <form method="get" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Ex.: medicamentos, construtora, professor..."
          className="w-full rounded-lg border border-slate-300 px-4 py-2 outline-none focus:border-brand focus:ring-1 focus:ring-brand"
        />
        <button
          type="submit"
          className="rounded-lg bg-brand px-5 py-2 font-medium text-white hover:bg-brand-dark"
        >
          Buscar
        </button>
      </form>

      {q && (
        <p className="text-sm text-slate-500">
          {resultados.length} resultado(s) para <strong>“{q}”</strong>
        </p>
      )}

      <div className="space-y-2">
        {resultados.map((r, i) => (
          <a
            key={i}
            href={r.href}
            className="card flex items-center justify-between gap-4 hover:border-brand"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="badge bg-slate-100 text-slate-700">{r.tipo}</span>
                <FonteBadge fonte={r.fonte} />
              </div>
              <div className="mt-1 font-medium text-slate-900">{r.titulo}</div>
              <div className="text-xs text-slate-500">{r.detalhe}</div>
            </div>
            <div className="whitespace-nowrap font-semibold text-slate-900">
              <Money value={r.valor} />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
