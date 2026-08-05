"use client";

import { useMemo, useState } from "react";
import { PageTitle, Kpi } from "@/components/ui";
import {
  calcularCLT,
  calcularPJ,
  SALARIO_MINIMO,
  LIMITE_SIMPLES,
} from "@/lib/pj-clt";

const brl = (v: number) =>
  v.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  });

const pct = (v: number) =>
  (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + "%";

function CampoNumero({
  label,
  value,
  onChange,
  step = 100,
  min = 0,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <input
        type="number"
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        value={Number.isFinite(value) ? value : ""}
        min={min}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export default function PjCltPage() {
  const [salario, setSalario] = useState(10000);
  const [mesmoValor, setMesmoValor] = useState(true);
  const [faturamento, setFaturamento] = useState(10000);
  const [dependentes, setDependentes] = useState(0);
  const [beneficios, setBeneficios] = useState(0);
  const [proLabore, setProLabore] = useState(SALARIO_MINIMO);
  const [contador, setContador] = useState(300);
  const [sujeitoFatorR, setSujeitoFatorR] = useState(true);

  const fatPJ = mesmoValor ? salario : faturamento;

  const clt = useMemo(
    () =>
      calcularCLT({
        salarioBruto: salario,
        dependentes,
        beneficiosMensais: beneficios,
        ratPct: 0.02,
      }),
    [salario, dependentes, beneficios]
  );

  const pj = useMemo(
    () =>
      calcularPJ({
        faturamentoMensal: fatPJ,
        proLabore,
        dependentes,
        contadorMensal: contador,
        sujeitoFatorR,
      }),
    [fatPJ, proLabore, dependentes, contador, sujeitoFatorR]
  );

  const melhorPJ = pj.melhor;
  const diferenca = melhorPJ
    ? melhorPJ.liquidoMensal - clt.mediaMensalComFgts
    : 0;
  const vantagemPJ = melhorPJ !== null && diferenca > 0;

  return (
    <div>
      <PageTitle
        title="Calculadora PJ × CLT"
        subtitle="Compare o líquido como CLT (INSS, IRRF, 13º, férias, FGTS) com o líquido como PJ no Simples Nacional (DAS, pró-labore, Fator R). Tabelas de 2025."
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">
            Parâmetros
          </h2>
          <div className="space-y-3">
            <CampoNumero
              label="Salário bruto CLT (mensal)"
              value={salario}
              onChange={setSalario}
            />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={mesmoValor}
                onChange={(e) => setMesmoValor(e.target.checked)}
              />
              Faturamento PJ igual ao salário CLT
            </label>
            {!mesmoValor && (
              <CampoNumero
                label="Faturamento PJ (mensal)"
                value={faturamento}
                onChange={setFaturamento}
                hint="Em propostas PJ é comum ofertarem 20% a 40% acima do salário CLT."
              />
            )}
            <CampoNumero
              label="Dependentes (IRRF)"
              value={dependentes}
              onChange={(v) => setDependentes(Math.max(0, Math.round(v)))}
              step={1}
            />
            <CampoNumero
              label="Benefícios CLT (VR/VA, plano etc.)"
              value={beneficios}
              onChange={setBeneficios}
              hint="Valor mensal que você deixaria de receber como PJ."
            />
            <CampoNumero
              label="Pró-labore PJ"
              value={proLabore}
              onChange={setProLabore}
              hint={`Mínimo: 1 salário mínimo (${brl(SALARIO_MINIMO)}).`}
            />
            <CampoNumero
              label="Contador (mensal)"
              value={contador}
              onChange={setContador}
              step={50}
            />
            <label className="flex items-start gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={sujeitoFatorR}
                onChange={(e) => setSujeitoFatorR(e.target.checked)}
              />
              <span>
                Atividade sujeita ao Fator R (consultoria, TI, engenharia etc. —
                Anexo V vira Anexo III quando a folha ≥ 28% da receita)
              </span>
            </label>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <div className={`card border-2 ${vantagemPJ ? "border-sky-300" : "border-emerald-300"}`}>
            {melhorPJ ? (
              <>
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Resultado
                </div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {vantagemPJ ? "PJ é mais vantajoso" : "CLT é mais vantajoso"}
                  {" — diferença de "}
                  <span className={vantagemPJ ? "text-sky-700" : "text-emerald-700"}>
                    {brl(Math.abs(diferenca))}/mês
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Comparando o líquido mensal PJ ({brl(melhorPJ.liquidoMensal)})
                  com a média mensal CLT incluindo 13º, terço de férias,
                  benefícios e FGTS ({brl(clt.mediaMensalComFgts)}). Sem contar o
                  FGTS, a média CLT é {brl(clt.mediaMensalSemFgts)}.
                </p>
              </>
            ) : (
              <p className="text-sm text-rose-700">
                Faturamento anual de {brl(pj.rbt12)} ultrapassa o limite do
                Simples Nacional ({brl(LIMITE_SIMPLES)}). A comparação exige
                Lucro Presumido, fora do escopo desta calculadora.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Kpi
              label="Líquido CLT (mês)"
              value={brl(clt.liquidoMensal)}
              hint="Salário − INSS − IRRF"
            />
            <Kpi
              label="Média CLT c/ 13º, férias e FGTS"
              value={brl(clt.mediaMensalComFgts)}
              tone="positive"
            />
            {melhorPJ && (
              <Kpi
                label="Líquido PJ (mês)"
                value={brl(melhorPJ.liquidoMensal)}
                hint={`Anexo ${melhorPJ.anexo} · DAS efetivo ${pct(melhorPJ.aliquotaEfetiva)}`}
                tone="positive"
              />
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th colSpan={2}>CLT — detalhamento mensal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Salário bruto</td>
                    <td className="text-right tabular-nums">{brl(clt.bruto)}</td>
                  </tr>
                  <tr>
                    <td>(−) INSS</td>
                    <td className="text-right tabular-nums text-rose-700">
                      {brl(clt.inss)}
                    </td>
                  </tr>
                  <tr>
                    <td>(−) IRRF</td>
                    <td className="text-right tabular-nums text-rose-700">
                      {brl(clt.irrf)}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-semibold">Líquido mensal</td>
                    <td className="text-right font-semibold tabular-nums">
                      {brl(clt.liquidoMensal)}
                    </td>
                  </tr>
                  <tr>
                    <td>(+) 13º líquido (anual)</td>
                    <td className="text-right tabular-nums">
                      {brl(clt.decimoTerceiroLiquido)}
                    </td>
                  </tr>
                  <tr>
                    <td>(+) Terço de férias líquido (anual)</td>
                    <td className="text-right tabular-nums">
                      {brl(clt.tercoFeriasLiquido)}
                    </td>
                  </tr>
                  <tr>
                    <td>(+) FGTS depositado (anual)</td>
                    <td className="text-right tabular-nums">
                      {brl(clt.fgtsAnual)}
                    </td>
                  </tr>
                  {clt.beneficiosMensais > 0 && (
                    <tr>
                      <td>(+) Benefícios (mensal)</td>
                      <td className="text-right tabular-nums">
                        {brl(clt.beneficiosMensais)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="font-semibold">Média mensal total</td>
                    <td className="text-right font-semibold tabular-nums">
                      {brl(clt.mediaMensalComFgts)}
                    </td>
                  </tr>
                  <tr>
                    <td className="text-slate-500">
                      Custo para o empregador (INSS patronal 20% + RAT 2% +
                      terceiros 5,8% + FGTS 8% + provisões)
                    </td>
                    <td className="text-right tabular-nums text-slate-500">
                      {brl(clt.custoEmpresaMensal)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {melhorPJ && (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th colSpan={2}>
                        PJ (Simples Nacional) — {melhorPJ.descricao}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Faturamento mensal</td>
                      <td className="text-right tabular-nums">
                        {brl(pj.faturamentoMensal)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        (−) DAS Anexo {melhorPJ.anexo} (
                        {pct(melhorPJ.aliquotaEfetiva)} efetivo)
                      </td>
                      <td className="text-right tabular-nums text-rose-700">
                        {brl(melhorPJ.das)}
                      </td>
                    </tr>
                    <tr>
                      <td>
                        (−) INSS 11% sobre pró-labore de{" "}
                        {brl(melhorPJ.proLabore)}
                      </td>
                      <td className="text-right tabular-nums text-rose-700">
                        {brl(melhorPJ.inssProLabore)}
                      </td>
                    </tr>
                    <tr>
                      <td>(−) IRRF sobre pró-labore</td>
                      <td className="text-right tabular-nums text-rose-700">
                        {brl(melhorPJ.irrfProLabore)}
                      </td>
                    </tr>
                    <tr>
                      <td>(−) Contador</td>
                      <td className="text-right tabular-nums text-rose-700">
                        {brl(melhorPJ.contador)}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold">Líquido mensal</td>
                      <td className="text-right font-semibold tabular-nums">
                        {brl(melhorPJ.liquidoMensal)}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-slate-500">Fator R (folha ÷ receita)</td>
                      <td className="text-right tabular-nums text-slate-500">
                        {pct(melhorPJ.fatorR)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {pj.cenarios.length > 1 && (
            <div className="card">
              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                Cenários de pró-labore simulados
              </h3>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Cenário</th>
                      <th>Pró-labore</th>
                      <th>Anexo</th>
                      <th>DAS</th>
                      <th>INSS + IRRF</th>
                      <th className="text-right">Líquido</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pj.cenarios.map((c) => (
                      <tr key={c.descricao}>
                        <td>
                          {c.descricao}
                          {c === melhorPJ && (
                            <span className="badge badge-prefeitura ml-2">
                              melhor
                            </span>
                          )}
                        </td>
                        <td className="tabular-nums">{brl(c.proLabore)}</td>
                        <td>
                          {c.anexo} ({pct(c.aliquotaEfetiva)})
                        </td>
                        <td className="tabular-nums">{brl(c.das)}</td>
                        <td className="tabular-nums">
                          {brl(c.inssProLabore + c.irrfProLabore)}
                        </td>
                        <td className="text-right font-semibold tabular-nums">
                          {brl(c.liquidoMensal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card text-xs leading-relaxed text-slate-500">
            <strong className="text-slate-600">Premissas e limitações:</strong>{" "}
            tabelas de INSS e IRRF vigentes em 2025; Simples Nacional Anexos III
            e V (serviços) com Fator R de 28%; INSS de 11% sobre o pró-labore
            (contribuinte individual); no Anexo III/V a CPP patronal já está
            incluída no DAS. Não considera: Lucro Presumido, ISS fixo de
            sociedades uniprofissionais, IRPF anual (restituição/ajuste),
            verbas rescisórias (multa de 40% do FGTS, seguro-desemprego, aviso
            prévio), férias como descanso remunerado nem custos de emissão de
            NF. A CLT também embute proteções (estabilidades, licenças,
            afastamento por doença) que não têm preço direto aqui. Valores
            estimativos — confirme com um contador antes de decidir.
          </div>
        </div>
      </div>
    </div>
  );
}
