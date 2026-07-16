#!/usr/bin/env python3
# ===========================================================================
# Diagnóstico do conversor PDF -> Markdown.
#
# Roda uma série de verificações e imprime um relatório do que está pronto e
# do que falta (com o comando de correção). Não precisa de argumentos:
#
#   python collectors/pdf/doctor.py
#   npm run pdf2md:doctor          # atalho equivalente
#
# Sai com código 0 se o essencial (extração digital) funciona, mesmo sem OCR.
# ===========================================================================

import shutil
import subprocess
import sys

# Windows (console cp1252) não encoda símbolos/acentos por padrão; força UTF-8.
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except Exception:
        pass

# Marcadores em ASCII puro, para funcionar em qualquer terminal (Win/mac/Linux).
OK = "[ OK  ]"
FALHA = "[FALHA]"
AVISO = "[AVISO]"


def linha(sinal, titulo, detalhe=""):
    print(f" {sinal}  {titulo}" + (f"\n          {detalhe}" if detalhe else ""))


def main():
    print("\n== Diagnóstico PDF -> Markdown ==\n")
    essencial_ok = True

    # 1. Versão do Python.
    v = sys.version_info
    if v >= (3, 9):
        linha(OK, f"Python {v.major}.{v.minor}.{v.micro}")
    else:
        essencial_ok = False
        linha(FALHA, f"Python {v.major}.{v.minor} (precisa de 3.9+)",
              "Instale um Python mais novo.")

    # 2. Bibliotecas Python.
    try:
        import fitz  # PyMuPDF
        linha(OK, f"PyMuPDF (fitz) {fitz.__doc__.strip().splitlines()[0] if fitz.__doc__ else ''}".strip())
    except ImportError:
        essencial_ok = False
        fitz = None
        linha(FALHA, "PyMuPDF (fitz) ausente",
              "pip install -r collectors/pdf/requirements.txt")

    try:
        import pymupdf4llm  # noqa: F401
        linha(OK, "pymupdf4llm")
    except ImportError:
        essencial_ok = False
        linha(FALHA, "pymupdf4llm ausente",
              "pip install -r collectors/pdf/requirements.txt")

    # 3. Tesseract (OCR) — opcional, só para PDFs escaneados.
    tess = shutil.which("tesseract")
    tem_por = False
    if tess:
        try:
            ver = subprocess.run([tess, "--version"], capture_output=True,
                                 text=True).stdout.splitlines()[0]
        except Exception:
            ver = ""
        linha(OK, f"Tesseract encontrado ({ver})".strip())
        try:
            langs = subprocess.run([tess, "--list-langs"], capture_output=True,
                                   text=True).stdout.split()
            tem_por = "por" in langs
        except Exception:
            langs = []
        if tem_por:
            linha(OK, "Idioma 'por' (português) instalado")
        else:
            linha(AVISO, "Idioma 'por' ausente",
                  "Debian/Ubuntu: sudo apt-get install tesseract-ocr-por | "
                  "macOS: brew install tesseract-lang | ou use --lang eng")
    else:
        linha(AVISO, "Tesseract ausente (OCR indisponível)",
              "Só é preciso para PDFs escaneados. "
              "Debian/Ubuntu: sudo apt-get install tesseract-ocr tesseract-ocr-por | "
              "macOS: brew install tesseract tesseract-lang")

    # 4. Autoteste real: gera um PDF na memória e extrai.
    if fitz and essencial_ok:
        try:
            import pymupdf4llm
            doc = fitz.open()
            doc.new_page().insert_text((72, 72), "Autoteste PDF -> Markdown OK")
            md = pymupdf4llm.to_markdown(doc, pages=[0])
            doc.close()
            if "Autoteste" in md:
                linha(OK, "Autoteste de extração digital passou")
            else:
                essencial_ok = False
                linha(FALHA, "Autoteste rodou mas não extraiu o texto esperado")
        except Exception as e:
            essencial_ok = False
            linha(FALHA, f"Autoteste falhou: {e}")

    # Resumo.
    print()
    if essencial_ok and tess and tem_por:
        print(" Tudo pronto: extração digital + OCR (português).")
    elif essencial_ok and tess:
        print(" Pronto para digital + OCR. Falta só o idioma 'por' (ou use --lang eng).")
    elif essencial_ok:
        print(" Pronto para PDFs digitais. OCR de escaneados indisponível (falta Tesseract).")
    else:
        print(" Faltam dependências essenciais — veja os itens marcados acima.")
    print()

    sys.exit(0 if essencial_ok else 1)


if __name__ == "__main__":
    main()
