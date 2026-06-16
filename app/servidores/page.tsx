import { getServidores } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";
import { BarChartCard } from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function ServidoresPage() {
  const servidores = await getServidores();

  const porLotacao = (() => {
    const map = new Map<string, number>();
    for (const s of servidores) {
      const k = s.lotacao ?? "Não informado";
      map.set(k, (map.get(k) ?? 0) + s.remuneracao_bruta);
    }
    return [...map.entries()]
      .map(([lotacao, total]) => ({ lotacao, total }))
      .sort((a, b) => b.total - a.total);
  })();

  const linhas = [...servidores]
    .sort((a, b) => b.remuneracao_bruta - a.remuneracao_bruta)
    .slice(0, 200);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Servidores"
        subtitle="Folha de pagamento — remuneração por cargo, vínculo e lotação. (Competência da amostra: 2026-05)"
      />

      <div className="card">
        <h2 className="mb-3 font-semibold text-slate-700">
          Folha por lotação
        </h2>
        <BarChartCard data={porLotacao} xKey="lotacao" yKey="total" />
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Cargo</th>
              <th>Vínculo</th>
              <th>Lotação</th>
              <th>Origem</th>
              <th className="text-right">Bruto</th>
              <th className="text-right">Líquido</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((s) => (
              <tr key={s.id}>
                <td className="font-medium">{s.nome}</td>
                <td>{s.cargo}</td>
                <td>{s.vinculo}</td>
                <td>{s.lotacao}</td>
                <td>
                  <FonteBadge fonte={s.fonte} />
                </td>
                <td className="text-right font-semibold">
                  <Money value={s.remuneracao_bruta} />
                </td>
                <td className="text-right text-slate-600">
                  <Money value={s.remuneracao_liquida} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
