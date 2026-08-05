import Link from "next/link";

const links = [
  { href: "/", label: "Visão Geral" },
  { href: "/despesas", label: "Despesas" },
  { href: "/receitas", label: "Receitas" },
  { href: "/servidores", label: "Servidores" },
  { href: "/licitacoes", label: "Licitações" },
  { href: "/contratos", label: "Contratos" },
  { href: "/pesquisa", label: "Pesquisar" },
  { href: "/pj-clt", label: "PJ × CLT" },
];

export default function Nav() {
  return (
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-lg font-bold">Auditoria GV</span>
          <span className="hidden text-xs text-emerald-100 sm:inline">
            Dados abertos · Governador Valadares/MG
          </span>
        </Link>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded px-2 py-1 text-emerald-50 hover:bg-brand-dark"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
