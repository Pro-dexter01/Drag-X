alter table public.huds add column if not exists hud_code text not null default '';\ncreate table if not exists public.huds (
 id uuid primary key default gen_random_uuid(),
 title text not null,
 description text not null default '',
 game_mode text not null default 'BOTH' check(game_mode in ('BATTLE ROYALE','CLASH SQUAD','BOTH')),
 device_label text,
 image_path text not null,
 is_published boolean not null default false,
 sort_order integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists huds_published_order_idx on public.huds(is_published,sort_order,created_at desc);
alter table public.huds enable row level security;
revoke all on public.huds from anon,authenticated;
grant all on public.huds to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('drag-x-huds','drag-x-huds',false,8388608,array['image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
