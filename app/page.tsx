import {
  getKpis,
  getDespesasPorFuncao,
  getDespesasMensal,
  getReceitasPorCategoria,
  getTopFornecedores,
  brl,
} from "@/lib/data";
import { Kpi, PageTitle, Money } from "@/components/ui";
import { BarChartCard, LineChartCard, PieChartCard } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [kpis, porFuncao, mensal, porCategoria, topForn] = await Promise.all([
    getKpis(),
    getDespesasPorFuncao(),
    getDespesasMensal(),
    getReceitasPorCategoria(),
    getTopFornecedores(8),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle
        title="Visão Geral"
        subtitle="Panorama das finanças públicas de Governador Valadares (Prefeitura + Câmara)."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Receita arrecadada" value={brl(kpis.totalReceitas)} tone="positive" />
        <Kpi label="Despesa paga" value={brl(kpis.totalDespesas)} tone="negative" />
        <Kpi
          label="Saldo"
          value={brl(kpis.saldo)}
          tone={kpis.saldo >= 0 ? "positive" : "negative"}
        />
        <Kpi label="Folha mensal" value={brl(kpis.folhaMensal)} hint={`${kpis.qtdServidores} servidores (amostra)`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold text-slate-700">
            Evolução das despesas (mensal)
          </h2>
          <LineChartCard data={mensal} xKey="competencia" yKey="total" />
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold text-slate-700">
            Despesas por função de governo
          </h2>
          <BarChartCard data={porFuncao} xKey="funcao" yKey="total" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-semibold text-slate-700">
            Receitas por categoria
          </h2>
          <PieChartCard data={porCategoria} nameKey="categoria" valueKey="total" />
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold text-slate-700">
            Maiores fornecedores (por valor recebido)
          </h2>
          <table className="data">
            <thead>
              <tr>
                <th>Fornecedor</th>
                <th>Pagamentos</th>
                <th>Total recebido</th>
              </tr>
            </thead>
            <tbody>
              {topForn.map((f) => (
                <tr key={f.nome}>
                  <td>
                    <div className="font-medium">{f.nome}</div>
                    <div className="text-xs text-slate-500">{f.doc}</div>
                  </td>
                  <td className="tabular-nums">{f.qtd}</td>
                  <td className="font-semibold">
                    <Money value={f.total} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
