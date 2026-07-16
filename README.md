# Auditoria GV

**Dashboards e pesquisa sobre os dados abertos da Prefeitura e Câmara de Governador Valadares (MG)**, para auditoria cidadã de amplo aspecto: despesas, receitas, servidores, licitações e contratos.

> ⚠️ Projeto independente de auditoria cidadã. Sem vínculo oficial com a Prefeitura ou a Câmara.

---

## O que o sistema faz

- **Visão Geral**: KPIs (receita, despesa, saldo, folha) e gráficos de evolução.
- **Despesas**: para onde o dinheiro vai — por função, unidade gestora e fornecedor.
- **Receitas**: de onde vem o dinheiro — por categoria e origem.
- **Servidores**: folha de pagamento por cargo, vínculo e lotação.
- **Licitações e Contratos**: compras públicas, fornecedores e valores.
- **Pesquisa**: busca global cruzando todas as bases (fornecedor, servidor, objeto…).

A interface **já funciona com dados de exemplo** (um banner avisa). Assim que o
Supabase é configurado e os coletores rodam, o app passa a ler dados reais
automaticamente.

## Stack

- **Next.js 14** (App Router) + TypeScript + Tailwind CSS
- **Supabase** (Postgres) como banco
- **Recharts** para os gráficos
- **Vercel** para deploy

## Arquitetura

```
┌──────────────┐   coleta    ┌──────────────┐   leitura   ┌──────────────┐
│  Portais de  │ ──────────► │   Supabase   │ ──────────► │   Next.js    │
│ transparência│  coletores  │  (Postgres)  │   lib/data  │  dashboards  │
└──────────────┘             └──────────────┘             └──────────────┘
 prefeitura/câmara/federal
```

- `supabase/migrations/` — schema (tabelas, índices, views, RLS).
- `collectors/` — ingestão. Um adaptador por fonte (`federal`, `prefeitura`, `camara`).
- `lib/data.ts` — camada de leitura; usa Supabase quando configurado, senão os dados de exemplo.
- `app/` — páginas (dashboards e pesquisa).

## Como rodar localmente

```bash
npm install
cp .env.example .env.local   # opcional — sem isso, roda com dados de exemplo
npm run dev                  # http://localhost:3000
```

## Conectando aos dados reais

1. **Crie um projeto no Supabase** e rode a migração `supabase/migrations/0001_init.sql`
   (pelo SQL Editor do painel ou pela Supabase CLI).
2. **Preencha o `.env.local`** com `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
3. **Coleta federal** (já pronta): cadastre um token gratuito em
   <https://portaldatransparencia.gov.br/api-de-dados/cadastrar-email>, coloque
   em `PORTAL_TRANSPARENCIA_FEDERAL_TOKEN` e rode:
   ```bash
   npm run collect -- --fonte=federal --dominio=despesas
   ```
4. **Coleta prefeitura/câmara**: os portais municipais não publicam uma API
   documentada. É preciso **descobrir a API interna** que as páginas usam
   (instruções passo a passo no topo de `collectors/sources/prefeitura.ts`),
   preencher os `ENDPOINTS` no adaptador e rodar:
   ```bash
   npm run collect -- --fonte=prefeitura
   npm run collect -- --fonte=camara
   ```

### ⚠️ Nota sobre acesso de rede

Os portais de `transparencia.valadares.mg.gov.br` e `camaragv.mg.gov.br`
bloqueiam requisições automatizadas (retornam 403). A coleta precisa rodar de
um ambiente com **acesso de rede liberado a esses hosts** — sua máquina, um
GitHub Action, ou um ambiente com a política de rede ajustada. O ambiente do
Claude Code na web, por padrão, bloqueia esses hosts.

## PDF → Markdown (editais, contratos, folhas)

Muitos documentos (editais, contratos, folhas) só existem em **PDF**. O módulo
`collectors/pdf/` converte esses PDFs em **Markdown** pronto para indexar e
pesquisar, preservando tabelas.

- **Digital vs. escaneado**: cada página é classificada. Páginas com camada de
  texto são extraídas com `pymupdf4llm` (boa fidelidade de tabela); páginas
  escaneadas caem para **OCR** (Tesseract) automaticamente.
- **Por que essa escolha**: `pymupdf4llm` entrega Markdown com tabelas melhor
  que o `markitdown`, e é mais preciso que o `pdftotext`/Poppler puro (que só
  gera texto). O Poppler é ótimo para texto, mas não estrutura Markdown; o
  `markitdown` cobre muitos formatos, mas a extração de tabelas de PDF é fraca.

### Instalação (uma vez)

```bash
pip install -r collectors/pdf/requirements.txt
# OCR (opcional, para PDFs escaneados):
sudo apt-get install tesseract-ocr tesseract-ocr-por   # Debian/Ubuntu
```

### Conferir se a máquina está pronta

```bash
python collectors/pdf/doctor.py     # ou: npm run pdf2md:doctor
```
Imprime um relatório ✓/✗ do Python, das libs e do Tesseract (com o comando de
correção de cada item que faltar).

### Uso

```bash
# CLI Python direto:
python collectors/pdf/pdf_to_markdown.py edital.pdf --out edital.md

# Ou pelo pipeline Node (retorna { markdown, meta }):
```
```ts
import { pdfParaMarkdown } from "./collectors/pdf/pdfToMarkdown";
const { markdown, meta } = await pdfParaMarkdown("edital.pdf");
```

## Deploy na Vercel

1. Importe o repositório na Vercel.
2. Configure as variáveis de ambiente (as mesmas do `.env.example`).
3. Deploy. Os coletores podem ser agendados via **Vercel Cron** ou **GitHub Actions**.

## Roadmap

- [ ] Descobrir e plugar as APIs internas dos portais municipais.
- [ ] Filtros avançados (período, órgão, fornecedor) nas páginas.
- [ ] Alertas de anomalias (ex.: fornecedor com crescimento atípico).
- [ ] Exportação CSV de qualquer visão.
- [ ] Agendamento automático das coletas.
