-- The canonical scan Edge function uses its service-role client for insert
-- with readback, duplicate lookup and event-link/claim updates. Fresh Supabase
-- preview databases cannot rely on production's historical default grants.
-- Keep the existing risk-kind RLS deny policies and client grants unchanged.
-- No DELETE (or other unused privilege) is granted by this migration.
grant select, insert, update on table public.scan_inzendingen to service_role;
