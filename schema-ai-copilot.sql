-- EBOS — AI Copilot: cached advisor findings.
-- Run after schema-commerce.sql in the Supabase SQL Editor.
-- Mirrors src/lib/supabase/database.types.ts — keep both in sync.
--
-- One row per (company, agent) — a fresh generation overwrites the
-- previous finding rather than accumulating history. Findings are
-- regenerated on every dashboard visit (see copilot.service.ts), so this
-- table is a cache/fallback (shown if a live Claude call fails), not a log.

create table public.agent_findings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  agent_id text not null check (agent_id in ('cfo', 'ceo', 'cmo', 'cdo', 'coo', 'chro', 'cto')),
  finding_text text not null,
  generated_at timestamptz not null default now(),
  unique (company_id, agent_id)
);

create index idx_agent_findings_company on public.agent_findings (company_id);

alter table public.agent_findings enable row level security;

create policy "member full access to own agent_findings" on public.agent_findings
  for all
  using (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()))
  with check (company_id in (select company_id from public.user_company_roles where user_id = auth.uid()));
