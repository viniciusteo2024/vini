import { getReceitas, getReceitasPorCategoria } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";
import { PieChartCard } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function ReceitasPage() {
  const [receitas, porCategoria] = await Promise.all([
    getReceitas(),
    getReceitasPorCategoria(),
  ]);

  const linhas = [...receitas]
    .sort((a, b) => b.valor_arrecadado - a.valor_arrecadado)
    .slice(0, 200);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Receitas"
        subtitle="De onde vem o dinheiro — arrecadação por categoria e origem."
      />

      <div className="card">
        <h2 className="mb-3 font-semibold text-slate-700">
          Arrecadação por categoria
        </h2>
        <PieChartCard data={porCategoria} nameKey="categoria" valueKey="total" />
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Competência</th>
              <th>Categoria</th>
              <th>Origem</th>
              <th>Origem do dado</th>
              <th className="text-right">Previsto</th>
              <th className="text-right">Arrecadado</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((r) => (
              <tr key={r.id}>
                <td>{r.competencia}</td>
                <td>{r.categoria}</td>
                <td>{r.origem}</td>
                <td>
                  <FonteBadge fonte={r.fonte} />
                </td>
                <td className="text-right text-slate-500">
                  <Money value={r.valor_previsto} />
                </td>
                <td className="text-right font-semibold">
                  <Money value={r.valor_arrecadado} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
