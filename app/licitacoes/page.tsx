import { getLicitacoes } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LicitacoesPage() {
  const licitacoes = await getLicitacoes();
  const linhas = [...licitacoes].sort((a, b) =>
    (b.data_abertura ?? "").localeCompare(a.data_abertura ?? "")
  );

  return (
    <div className="space-y-6">
      <PageTitle
        title="Licitações"
        subtitle="Processos de compra pública — modalidade, objeto, valores e vencedor."
      />

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Número</th>
              <th>Abertura</th>
              <th>Modalidade</th>
              <th>Objeto</th>
              <th>Vencedor</th>
              <th>Situação</th>
              <th>Origem</th>
              <th className="text-right">Estimado</th>
              <th className="text-right">Homologado</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap font-medium">{l.numero}</td>
                <td className="whitespace-nowrap">{l.data_abertura}</td>
                <td className="whitespace-nowrap">{l.modalidade}</td>
                <td className="max-w-md">{l.objeto}</td>
                <td>{l.fornecedor_vencedor}</td>
                <td>{l.situacao}</td>
                <td>
                  <FonteBadge fonte={l.fonte} />
                </td>
                <td className="text-right text-slate-500">
                  {l.valor_estimado != null ? <Money value={l.valor_estimado} /> : "—"}
                </td>
                <td className="text-right font-semibold">
                  {l.valor_homologado != null ? <Money value={l.valor_homologado} /> : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
