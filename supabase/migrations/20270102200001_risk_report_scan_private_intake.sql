-- Candidate only. Existing owner must review exact production definitions and
-- use the existing protected migration/preview lane. No direct SQL execution.
-- Preserve both existing policy conditions; deny untrusted inserts of the new
-- risk kind, which is accepted only by service-role-owned original intake.
alter policy scan_toevoegen_anon on public.scan_inzendingen
  with check ((organisatie_id is null) and (tenant_identity_status = any(array['demo'::text,'unverified'::text])) and soort IS DISTINCT FROM 'bedrijfsrisico_scan');
alter policy scan_toevoegen_authenticated on public.scan_inzendingen
  with check ((((tenant_identity_status='verified'::text) and (organisatie_id in (select intern.mijn_organisaties() as mijn_organisaties))) or ((tenant_identity_status = any(array['demo'::text,'unverified'::text])) and (organisatie_id is null))) and soort IS DISTINCT FROM 'bedrijfsrisico_scan');
