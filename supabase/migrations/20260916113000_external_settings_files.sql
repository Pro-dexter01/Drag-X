-- DRAG X external settings distribution (MediaFire-style download flow)
create table if not exists public.external_settings_files (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  version text not null default 'v1',
  enabled boolean not null default true,
  recommended boolean not null default false,
  compatibility jsonb not null default '{}'::jsonb,
  download_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists external_settings_enabled_idx on public.external_settings_files(enabled, recommended, created_at desc);

alter table public.external_settings_files enable row level security;
create policy "public can read enabled external settings"
  on public.external_settings_files for select using (enabled = true);

-- Private bucket: downloads are issued through the server after entitlement/access validation.
insert into storage.buckets (id, name, public)
values ('drag-x-settings', 'drag-x-settings', false)
on conflict (id) do nothing;

create or replace function public.increment_external_settings_download(file_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.external_settings_files
  set download_count = download_count + 1,
      updated_at = now()
  where id = file_id and enabled = true;
$$;

revoke all on function public.increment_external_settings_download(uuid) from public, anon, authenticated;
