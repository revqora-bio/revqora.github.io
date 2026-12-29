-- Upload bytes must pass the Edge Function. Do not trust client MIME headers.
drop policy rb_files_create on storage.objects;
