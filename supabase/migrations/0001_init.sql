-- ===========================================================================
-- Auditoria GV — Schema inicial
-- Dados abertos da Prefeitura e Câmara de Governador Valadares (MG)
-- ===========================================================================
-- Convenções:
--  * Valores monetários em NUMERIC(16,2) (reais).
--  * Toda linha guarda a fonte (origem) e o lote de ingestão para auditoria.
--  * `competencia` = AAAA-MM (mês de referência) quando aplicável.
-- ===========================================================================

create extension if not exists "pg_trgm";       -- busca textual / fuzzy
create extension if not exists "unaccent";       -- busca ignorando acentos

-- ---------------------------------------------------------------------------
-- Entidades públicas (poder/órgão que originou o dado)
-- ---------------------------------------------------------------------------
create table if not exists orgaos (
  id            bigint generated always as identity primary key,
  nome          text not null,
  sigla         text,
  poder         text not null check (poder in ('executivo', 'legislativo')),
  tipo          text,                       -- prefeitura, camara, fundo, autarquia, fundacao
  cnpj          text,
  criado_em     timestamptz not null default now(),
  unique (nome, poder)
);

-- ---------------------------------------------------------------------------
-- Fornecedores / favorecidos (pessoa física ou jurídica)
-- ---------------------------------------------------------------------------
create table if not exists fornecedores (
  id            bigint generated always as identity primary key,
  documento     text,                       -- CNPJ ou CPF (mascarado quando PF)
  tipo_pessoa   text check (tipo_pessoa in ('PJ', 'PF', 'outro')),
  nome          text not null,
  criado_em     timestamptz not null default now(),
  unique (documento, nome)
);

create index if not exists idx_fornecedores_nome_trgm
  on fornecedores using gin (nome gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Registro de ingestões (auditoria das coletas)
-- ---------------------------------------------------------------------------
create table if not exists ingestao_log (
  id            bigint generated always as identity primary key,
  fonte         text not null,              -- prefeitura | camara | federal
  dominio       text not null,              -- despesas | receitas | servidores | licitacoes | contratos
  iniciado_em   timestamptz not null default now(),
  finalizado_em timestamptz,
  registros     integer default 0,
  status        text not null default 'em_andamento'
                  check (status in ('em_andamento', 'sucesso', 'erro')),
  detalhe       text
);

-- ---------------------------------------------------------------------------
-- DESPESAS (empenho -> liquidação -> pagamento)
-- ---------------------------------------------------------------------------
create table if not exists despesas (
  id              bigint generated always as identity primary key,
  orgao_id        bigint references orgaos(id),
  fornecedor_id   bigint references fornecedores(id),
  fase            text not null check (fase in ('empenho', 'liquidacao', 'pagamento')),
  numero_empenho  text,
  data            date not null,
  competencia     text,                     -- AAAA-MM
  valor           numeric(16,2) not null default 0,
  funcao          text,                     -- função de governo (saúde, educação...)
  subfuncao       text,
  elemento_despesa text,                    -- natureza da despesa
  unidade_gestora text,
  historico       text,
  fonte           text not null,            -- prefeitura | camara
  ingestao_id     bigint references ingestao_log(id),
  hash_origem     text unique,              -- idempotência da coleta
  criado_em       timestamptz not null default now()
);

create index if not exists idx_despesas_data on despesas (data);
create index if not exists idx_despesas_orgao on despesas (orgao_id);
create index if not exists idx_despesas_fornecedor on despesas (fornecedor_id);
create index if not exists idx_despesas_funcao on despesas (funcao);
create index if not exists idx_despesas_competencia on despesas (competencia);

-- ---------------------------------------------------------------------------
-- RECEITAS
-- ---------------------------------------------------------------------------
create table if not exists receitas (
  id              bigint generated always as identity primary key,
  orgao_id        bigint references orgaos(id),
  data            date not null,
  competencia     text,
  categoria       text,                     -- tributária, transferências, etc.
  origem          text,
  descricao       text,
  valor_previsto  numeric(16,2) default 0,
  valor_arrecadado numeric(16,2) not null default 0,
  fonte           text not null,
  ingestao_id     bigint references ingestao_log(id),
  hash_origem     text unique,
  criado_em       timestamptz not null default now()
);

create index if not exists idx_receitas_data on receitas (data);
create index if not exists idx_receitas_categoria on receitas (categoria);

-- ---------------------------------------------------------------------------
-- SERVIDORES (folha de pagamento)
-- ---------------------------------------------------------------------------
create table if not exists servidores (
  id              bigint generated always as identity primary key,
  orgao_id        bigint references orgaos(id),
  nome            text not null,
  cargo           text,
  funcao          text,
  vinculo         text,                     -- efetivo, comissionado, contratado...
  lotacao         text,                     -- unidade/secretaria
  competencia     text not null,            -- AAAA-MM
  remuneracao_bruta numeric(16,2) default 0,
  descontos       numeric(16,2) default 0,
  remuneracao_liquida numeric(16,2) default 0,
  fonte           text not null,
  ingestao_id     bigint references ingestao_log(id),
  hash_origem     text unique,
  criado_em       timestamptz not null default now()
);

create index if not exists idx_servidores_competencia on servidores (competencia);
create index if not exists idx_servidores_lotacao on servidores (lotacao);
create index if not exists idx_servidores_nome_trgm
  on servidores using gin (nome gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- LICITAÇÕES
-- ---------------------------------------------------------------------------
create table if not exists licitacoes (
  id              bigint generated always as identity primary key,
  orgao_id        bigint references orgaos(id),
  numero          text,
  modalidade      text,                     -- pregão, concorrência, dispensa...
  objeto          text,
  data_abertura   date,
  valor_estimado  numeric(16,2),
  valor_homologado numeric(16,2),
  situacao        text,
  fornecedor_vencedor_id bigint references fornecedores(id),
  fonte           text not null,
  ingestao_id     bigint references ingestao_log(id),
  hash_origem     text unique,
  criado_em       timestamptz not null default now()
);

create index if not exists idx_licitacoes_data on licitacoes (data_abertura);
create index if not exists idx_licitacoes_modalidade on licitacoes (modalidade);
create index if not exists idx_licitacoes_objeto_trgm
  on licitacoes using gin (objeto gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- CONTRATOS
-- ---------------------------------------------------------------------------
create table if not exists contratos (
  id              bigint generated always as identity primary key,
  orgao_id        bigint references orgaos(id),
  fornecedor_id   bigint references fornecedores(id),
  licitacao_id    bigint references licitacoes(id),
  numero          text,
  objeto          text,
  data_inicio     date,
  data_fim        date,
  valor           numeric(16,2) not null default 0,
  situacao        text,
  fonte           text not null,
  ingestao_id     bigint references ingestao_log(id),
  hash_origem     text unique,
  criado_em       timestamptz not null default now()
);

create index if not exists idx_contratos_fornecedor on contratos (fornecedor_id);
create index if not exists idx_contratos_objeto_trgm
  on contratos using gin (objeto gin_trgm_ops);

-- ===========================================================================
-- VIEWS para os dashboards
-- ===========================================================================

-- Total de despesas (pagas) por função de governo
create or replace view vw_despesas_por_funcao as
select
  coalesce(funcao, 'Não informado') as funcao,
  fonte,
  count(*)                          as qtd,
  sum(valor)                        as total
from despesas
where fase = 'pagamento'
group by 1, 2;

-- Despesas pagas por mês
create or replace view vw_despesas_mensal as
select
  competencia,
  fonte,
  sum(valor) as total
from despesas
where fase = 'pagamento' and competencia is not null
group by 1, 2
order by 1;

-- Maiores fornecedores por valor pago
create or replace view vw_top_fornecedores as
select
  f.id,
  f.nome,
  f.documento,
  count(d.id)   as qtd_pagamentos,
  sum(d.valor)  as total_recebido
from despesas d
join fornecedores f on f.id = d.fornecedor_id
where d.fase = 'pagamento'
group by f.id, f.nome, f.documento
order by total_recebido desc;

-- Receita arrecadada por categoria
create or replace view vw_receitas_por_categoria as
select
  coalesce(categoria, 'Não informado') as categoria,
  fonte,
  sum(valor_arrecadado)                as total
from receitas
group by 1, 2;

-- ===========================================================================
-- Row Level Security: dados públicos -> leitura liberada, escrita só service role
-- ===========================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'orgaos','fornecedores','despesas','receitas',
    'servidores','licitacoes','contratos','ingestao_log'
  ] loop
    execute format('alter table %I enable row level security;', t);
    execute format(
      'drop policy if exists "leitura_publica" on %I;', t);
    execute format(
      'create policy "leitura_publica" on %I for select using (true);', t);
  end loop;
end $$;
