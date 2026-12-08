-- Garante que mudancas no caderno cheguem ao outro aparelho em tempo real.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'cadernos'
  ) then
    alter publication supabase_realtime add table public.cadernos;
  end if;
end $$;

alter table public.cadernos replica identity full;
