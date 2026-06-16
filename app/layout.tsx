import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import { usingSampleData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Auditoria GV — Dados abertos de Governador Valadares",
  description:
    "Dashboards e pesquisa sobre despesas, receitas, servidores, licitações e contratos da Prefeitura e Câmara de Governador Valadares (MG).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        <Nav />
        {usingSampleData && (
          <div className="bg-amber-100 px-4 py-2 text-center text-xs text-amber-900">
            ⚠️ Exibindo <strong>dados de exemplo (demonstração)</strong>. Configure
            o Supabase e rode os coletores para ver dados reais.
          </div>
        )}
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          Projeto de auditoria cidadã · dados abertos · sem vínculo oficial com a
          Prefeitura ou Câmara de Governador Valadares.
        </footer>
      </body>
    </html>
  );
}
