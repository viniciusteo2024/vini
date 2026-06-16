import { brl } from "@/lib/data";

export function Kpi({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative";
}) {
  const toneClass =
    tone === "positive"
      ? "text-emerald-700"
      : tone === "negative"
      ? "text-rose-700"
      : "text-slate-900";
  return (
    <div className="card">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold ${toneClass}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function FonteBadge({ fonte }: { fonte: string }) {
  const cls =
    fonte === "camara"
      ? "badge-camara"
      : fonte === "federal"
      ? "badge-federal"
      : "badge-prefeitura";
  const label =
    fonte === "camara" ? "Câmara" : fonte === "federal" ? "Federal" : "Prefeitura";
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function Money({ value }: { value: number }) {
  return <span className="tabular-nums">{brl(value)}</span>;
}

export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}
