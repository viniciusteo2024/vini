// ===========================================================================
// Ponte Node -> Python para converter PDF em Markdown.
//
// Os portais de transparência publicam editais, contratos e folhas em PDF.
// Este módulo delega a extração ao script Python (pymupdf4llm + OCR), que
// lida bem com tabelas e com páginas escaneadas, e devolve o Markdown pronto
// para indexar/pesquisar no restante do pipeline de coleta.
//
// Requisitos (uma vez): python3 e as libs do script.
//   pip install -r collectors/pdf/requirements.txt
//   # OCR: instalar também o tesseract-ocr e o idioma (ex.: -por).
// ===========================================================================

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(AQUI, "pdf_to_markdown.py");
const PYTHON = process.env.PYTHON_BIN ?? "python3";

export interface PdfMarkdownMeta {
  arquivo: string;
  paginas: number;
  paginas_digitais: number[];
  paginas_ocr: number[];
  ocr_disponivel: boolean;
  caracteres: number;
}

export interface PdfMarkdownResultado {
  markdown: string;
  meta: PdfMarkdownMeta;
}

export interface PdfMarkdownOpts {
  // Idioma do OCR (padrão: "por"). Ver códigos do Tesseract.
  lang?: string;
  // Força OCR em todas as páginas, ignorando a camada de texto.
  forcarOcr?: boolean;
}

// Converte um PDF em disco para Markdown. Lança se o Python falhar.
export function pdfParaMarkdown(
  caminhoPdf: string,
  opts: PdfMarkdownOpts = {}
): Promise<PdfMarkdownResultado> {
  const args = [SCRIPT, caminhoPdf, "--json", "--lang", opts.lang ?? "por"];
  if (opts.forcarOcr) args.push("--force-ocr");

  return new Promise((resolve, reject) => {
    const proc = spawn(PYTHON, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d));
    proc.stderr.on("data", (d) => (stderr += d));

    proc.on("error", (e) =>
      reject(new Error(`Falha ao iniciar ${PYTHON}: ${e.message}`))
    );

    proc.on("close", (code) => {
      // Avisos de OCR vão para o stderr sem invalidar a extração.
      if (stderr.trim()) console.warn(stderr.trim());
      if (code !== 0) {
        reject(new Error(`pdf_to_markdown.py saiu com código ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout) as PdfMarkdownResultado);
      } catch (e) {
        reject(
          new Error(
            `Saída inválida do conversor: ${(e as Error).message}\n${stdout.slice(0, 500)}`
          )
        );
      }
    });
  });
}
