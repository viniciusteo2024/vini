import { getContratos } from "@/lib/data";
import { PageTitle, Money, FonteBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ContratosPage() {
  const contratos = await getContratos();
  const linhas = [...contratos].sort((a, b) => b.valor - a.valor);

  return (
    <div className="space-y-6">
      <PageTitle
        title="Contratos"
        subtitle="Contratos firmados — objeto, fornecedor, vigência e valor."
      />

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Número</th>
              <th>Objeto</th>
              <th>Fornecedor</th>
              <th>Início</th>
              <th>Fim</th>
              <th>Situação</th>
              <th>Origem</th>
              <th className="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((c) => (
              <tr key={c.id}>
                <td className="whitespace-nowrap font-medium">{c.numero}</td>
                <td className="max-w-md">{c.objeto}</td>
                <td>{c.fornecedor_nome}</td>
                <td className="whitespace-nowrap">{c.data_inicio}</td>
                <td className="whitespace-nowrap">{c.data_fim}</td>
                <td>{c.situacao}</td>
                <td>
                  <FonteBadge fonte={c.fonte} />
                </td>
                <td className="text-right font-semibold">
                  <Money value={c.valor} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
