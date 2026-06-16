import { createHash } from "node:crypto";

// Hash estável de uma linha de origem, usado para idempotência (coluna
// hash_origem). Reexecutar a coleta não duplica registros.
export function hashOrigem(parts: unknown[]): string {
  return createHash("sha1")
    .update(parts.map((p) => (p == null ? "" : String(p))).join("|"))
    .digest("hex");
}

// Fetch com cabeçalhos de navegador. Os portais municipais costumam bloquear
// requisições sem User-Agent. Ajuste aqui se a fonte exigir cookies/origin.
export async function httpJson<T = unknown>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      Accept: "application/json, text/plain, */*",
      ...(init.headers ?? {}),
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} em ${url}`);
  }
  return (await res.json()) as T;
}

// Normaliza valores monetários vindos como "1.234,56" (pt-BR) ou number.
export function parseMoeda(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return 0;
  const limpo = v
    .replace(/[R$\s.]/g, "")
    .replace(",", ".")
    .replace(/[^0-9.-]/g, "");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
}

// AAAA-MM da data atual ou de uma data informada.
export function competenciaDe(data: string | Date): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
