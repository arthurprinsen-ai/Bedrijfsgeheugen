-- 15 dec 2026: bg-bedrijfsnieuws and bg-native-content-generate now require the
-- scheduler token (x-powerhouse-token). Two pg_cron jobs called them without it.
-- Re-point those jobs to public.bg_roep_functie, which sends the token from the vault.
-- Schedules are preserved. Idempotent: only touches jobs that still call the raw URL.
do $$
declare r record;
begin
  for r in
    select jobid, jobname, command from cron.job
    where jobname in ('bg-inhaakpost-genereren','bg-bedrijfsnieuws-werkdagen')
      and command like '%net.http_post%'
  loop
    perform cron.alter_job(
      r.jobid,
      command := case r.jobname
        when 'bg-inhaakpost-genereren' then $c$select public.bg_roep_functie('bg-native-content-generate');$c$
        else $c$select public.bg_roep_functie('bg-bedrijfsnieuws');$c$
      end
    );
  end loop;
end $$;
