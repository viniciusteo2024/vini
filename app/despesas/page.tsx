import { getDespesas, getDespesasPorFuncao } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";
import { BarChartCard } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function DespesasPage() {
  const [despesas, porFuncao] = await Promise.all([
    getDespesas(),
    getDespesasPorFuncao(),
  ]);

  const linhas = [...despesas]
    .filter((d) => d.fase === "pagamento")
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 200);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Despesas"
        subtitle="Para onde o dinheiro público vai — pagamentos por função, unidade e fornecedor."
      />

      <div className="card">
        <h2 className="mb-3 font-semibold text-slate-700">Despesas por função</h2>
        <BarChartCard data={porFuncao} xKey="funcao" yKey="total" />
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Data</th>
              <th>Função</th>
              <th>Unidade gestora</th>
              <th>Fornecedor</th>
              <th>Origem</th>
              <th className="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((d) => (
              <tr key={d.id}>
                <td className="whitespace-nowrap">{d.data}</td>
                <td>{d.funcao}</td>
                <td>{d.unidade_gestora}</td>
                <td>
                  <div>{d.fornecedor_nome}</div>
                  <div className="text-xs text-slate-500">
                    {d.fornecedor_documento}
                  </div>
                </td>
                <td>
                  <FonteBadge fonte={d.fonte} />
                </td>
                <td className="text-right font-semibold">
                  <Money value={d.valor} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
