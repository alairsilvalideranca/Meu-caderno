-- Caderno de cada pessoa, guardado inteiro em um documento JSON.
-- O formato e o mesmo que o app ja usava no navegador, entao o que estava salvo
-- no aparelho sobe sem conversao: { secs, tasks, fixed, fixdone }.

create table if not exists public.cadernos (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.cadernos enable row level security;

-- Cada pessoa alcanca apenas a propria linha, em qualquer operacao.
-- auth.uid() vai dentro de um select para ser avaliado uma vez por consulta,
-- e nao uma vez por linha.
drop policy if exists "cada um le o seu caderno" on public.cadernos;
create policy "cada um le o seu caderno"
  on public.cadernos for select
  using ((select auth.uid()) = user_id);

drop policy if exists "cada um cria o seu caderno" on public.cadernos;
create policy "cada um cria o seu caderno"
  on public.cadernos for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "cada um altera o seu caderno" on public.cadernos;
create policy "cada um altera o seu caderno"
  on public.cadernos for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "cada um apaga o seu caderno" on public.cadernos;
create policy "cada um apaga o seu caderno"
  on public.cadernos for delete
  using ((select auth.uid()) = user_id);

-- updated_at e quem decide qual versao e a mais nova quando dois aparelhos
-- gravam, entao o banco o escreve, e nao o navegador.
create or replace function public.toca_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cadernos_updated_at on public.cadernos;
create trigger cadernos_updated_at
  before update on public.cadernos
  for each row execute function public.toca_updated_at();

-- Permite que o outro aparelho receba a mudanca sem precisar recarregar.
alter publication supabase_realtime add table public.cadernos;
