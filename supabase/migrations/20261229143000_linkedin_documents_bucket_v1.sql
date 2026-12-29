-- Parent #4198. The company carousel needs a PDF, but bucket `media` (site images and video) refuses
-- application/pdf. Reviewed documents get their own bucket: public to read, PDF only, 8 MB as in the
-- renderer. No insert or update policy is added, so only the service role can write.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('linkedin-documents','linkedin-documents',true,8388608,array['application/pdf'])
on conflict (id) do update
  set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
