#!/usr/bin/env python3
# ===========================================================================
# PDF -> Markdown para a Auditoria GV.
#
# Estratégia (PDFs dos portais são MISTURADOS: digitais + escaneados):
#   1. Classifica cada página: se tem camada de texto suficiente -> "digital";
#      caso contrário -> "escaneada" (precisa de OCR).
#   2. Páginas digitais: extraídas com pymupdf4llm, que preserva estrutura e
#      TABELAS em Markdown (o que mais importa para auditar despesas/folha).
#   3. Páginas escaneadas: OCR via Tesseract (get_textpage_ocr do PyMuPDF).
#      Se o Tesseract não estiver instalado, a página vira vazia + aviso no
#      stderr (o restante do documento continua sendo extraído).
#
# Uso:
#   python pdf_to_markdown.py entrada.pdf                 # Markdown no stdout
#   python pdf_to_markdown.py entrada.pdf --out saida.md
#   python pdf_to_markdown.py entrada.pdf --json          # {markdown, meta}
#   python pdf_to_markdown.py entrada.pdf --lang por --force-ocr
#
# Dependências: veja requirements.txt. OCR exige o binário `tesseract` e o
# pacote de idioma (ex.: `tesseract-ocr-por`) instalados no sistema.
# ===========================================================================

import argparse
import json
import sys

# Windows (console cp1252) não encoda acentos/símbolos por padrão; força UTF-8
# em stdout/stderr para o Markdown e o JSON saírem corretos.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass


def eprint(*a):
    print(*a, file=sys.stderr)


def _texto_layout(page):
    # Texto na ordem de leitura, preservando as quebras de linha da página.
    # Lê a camada de texto direto, sem detecção de tabela — nenhuma linha
    # (ex.: transações de um extrato) é descartada.
    return page.get_text("text", sort=True).strip()


def extrair(caminho, lang="por", force_ocr=False, sem_tabelas=False,
            min_chars=16, dpi=300):
    try:
        import fitz  # PyMuPDF
        import pymupdf4llm
    except ImportError as e:  # pragma: no cover
        eprint(
            f"[erro] dependência ausente: {e}. "
            "Instale com: pip install -r collectors/pdf/requirements.txt"
        )
        raise

    doc = fitz.open(caminho)
    n = doc.page_count

    # 1. Classifica páginas. Pouco/nenhum texto na camada => provável scan.
    escaneadas = set()
    for i in range(n):
        texto = doc[i].get_text("text").strip()
        if force_ocr or len(texto) < min_chars:
            escaneadas.add(i)
    digitais = [i for i in range(n) if i not in escaneadas]

    partes = {}  # índice 0-based da página -> markdown
    recuperadas = []  # páginas em que o Markdown perdeu conteúdo e caímos p/ texto

    # 2. Páginas digitais -> Markdown com tabelas (pymupdf4llm).
    #    Rede de segurança: a detecção de tabela do pymupdf4llm às vezes
    #    "engole" as linhas (extratos com listas longas e sombreamento
    #    zebrado), deixando a página quase vazia mesmo tendo texto. Detectamos
    #    isso comparando com o texto bruto e caímos para extração com layout.
    if digitais:
        chunks = pymupdf4llm.to_markdown(doc, pages=digitais, page_chunks=True)
        for idx, chunk in zip(digitais, chunks):
            md_page = (chunk.get("text") or "").rstrip()
            if sem_tabelas:
                partes[idx] = _texto_layout(doc[idx])
                continue
            bruto = doc[idx].get_text("text").strip()
            if len(bruto) > len(md_page.strip()) * 1.4 + 100:
                partes[idx] = _texto_layout(doc[idx])
                recuperadas.append(idx + 1)
            else:
                partes[idx] = md_page

    # 3. Páginas escaneadas -> OCR.
    ocr_disponivel = True
    for i in sorted(escaneadas):
        try:
            tp = doc[i].get_textpage_ocr(flags=0, language=lang, dpi=dpi, full=True)
            partes[i] = doc[i].get_text(textpage=tp).strip()
        except Exception as e:  # Tesseract ausente ou falha pontual.
            ocr_disponivel = False
            eprint(f"[aviso] OCR falhou na página {i + 1}: {e}")
            partes[i] = ""

    # Junta na ordem original, separando páginas por regra horizontal.
    markdown = "\n\n---\n\n".join(partes.get(i, "") for i in range(n)).strip()

    meta = {
        "arquivo": caminho,
        "paginas": n,
        "paginas_digitais": [i + 1 for i in digitais],
        "paginas_ocr": [i + 1 for i in sorted(escaneadas)],
        "paginas_recuperadas": recuperadas,
        "ocr_disponivel": ocr_disponivel,
        "caracteres": len(markdown),
    }
    doc.close()
    return markdown, meta


def main():
    p = argparse.ArgumentParser(description="Converte PDF em Markdown (digital + OCR).")
    p.add_argument("pdf", help="Caminho do PDF de entrada.")
    p.add_argument("--out", help="Arquivo .md de saída (padrão: stdout).")
    p.add_argument("--lang", default="por", help="Idioma do OCR (padrão: por).")
    p.add_argument(
        "--force-ocr",
        action="store_true",
        help="Força OCR em todas as páginas, ignorando a camada de texto.",
    )
    p.add_argument(
        "--sem-tabelas",
        action="store_true",
        help="Desliga a detecção de tabela e extrai texto com layout em todas "
             "as páginas (útil em extratos/listas longas).",
    )
    p.add_argument(
        "--json",
        action="store_true",
        help="Emite {markdown, meta} em JSON no stdout.",
    )
    args = p.parse_args()

    markdown, meta = extrair(
        args.pdf, lang=args.lang, force_ocr=args.force_ocr,
        sem_tabelas=args.sem_tabelas,
    )

    if args.json:
        json.dump({"markdown": markdown, "meta": meta}, sys.stdout, ensure_ascii=False)
        sys.stdout.write("\n")
        return

    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(markdown + "\n")
        eprint(f"[ok] {meta['paginas']} páginas -> {args.out} "
               f"({len(meta['paginas_ocr'])} via OCR, "
               f"{len(meta['paginas_recuperadas'])} recuperadas)")
    else:
        sys.stdout.write(markdown + "\n")


if __name__ == "__main__":
    main()
