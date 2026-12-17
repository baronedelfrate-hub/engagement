-- Regime tributário do fornecedor, consultado na base pública da Receita (BrasilAPI / CNPJ.ws).
-- Todos os campos são opcionais: nada do que já existe muda.
alter table public.fornecedores
  add column if not exists regime_tributario text
    check (regime_tributario is null or regime_tributario in ('mei','simples','normal','nao_identificado')),
  add column if not exists optante_simples boolean,
  add column if not exists data_opcao_simples date,
  add column if not exists data_exclusao_simples date,
  add column if not exists optante_mei boolean,
  add column if not exists regime_declarado text,        -- última forma de tributação declarada, ex.: 'LUCRO PRESUMIDO (2024)'
  add column if not exists regime_consultado_em timestamptz;

comment on column public.fornecedores.regime_tributario is 'mei | simples | normal (não optante) | nao_identificado. Vem da consulta do CNPJ na Receita.';
comment on column public.fornecedores.regime_declarado is 'Última forma de tributação que aparece na base da Receita (Lucro Real/Presumido/Arbitrado), com o ano.';
