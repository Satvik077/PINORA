create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null
    constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,32}$'),
  display_name text
    constraint profiles_display_name_length check (
      display_name is null
      or char_length(btrim(display_name)) between 1 and 80
    ),
  avatar_url text
    constraint profiles_avatar_url_https check (
      avatar_url is null
      or (
        char_length(avatar_url) <= 2048
        and avatar_url ~ '^https://[^[:space:]]+$'
      )
    ),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create unique index profiles_username_lower_idx
  on public.profiles (pg_catalog.lower(username));

create table public.pins (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  image_url text not null
    constraint pins_image_url_https check (
      char_length(image_url) <= 2048
      and image_url ~ '^https://[^[:space:]]+$'
    ),
  storage_path text
    constraint pins_storage_path_owner_folder check (
      storage_path is null
      or (
        char_length(storage_path) > char_length(owner_id::text) + 1
        and storage_path like owner_id::text || '/%'
      )
    ),
  title text not null
    constraint pins_title_length check (
      char_length(btrim(title)) between 1 and 100
    ),
  description text not null default ''
    constraint pins_description_length check (char_length(description) <= 500),
  category text not null
    constraint pins_category_known check (
      category in (
        'Interiors',
        'Architecture',
        'Travel',
        'Food',
        'Fashion',
        'Photography',
        'Art'
      )
    ),
  visibility text not null default 'private'
    constraint pins_visibility_valid check (visibility in ('private', 'public')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint pins_storage_path_unique unique (storage_path)
);

create index pins_owner_created_idx
  on public.pins (owner_id, created_at desc);

create index pins_public_created_idx
  on public.pins (created_at desc)
  where visibility = 'public';

create index pins_public_category_created_idx
  on public.pins (category, created_at desc)
  where visibility = 'public';

create table public.boards (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null
    constraint boards_name_length check (char_length(btrim(name)) between 1 and 100),
  description text not null default ''
    constraint boards_description_length check (char_length(description) <= 500),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create unique index boards_owner_name_lower_idx
  on public.boards (owner_id, pg_catalog.lower(name));

create index boards_owner_created_idx
  on public.boards (owner_id, created_at desc);

create table public.board_pins (
  board_id uuid not null references public.boards (id) on delete cascade,
  pin_id uuid not null references public.pins (id) on delete cascade,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (board_id, pin_id)
);

create index board_pins_pin_id_idx on public.board_pins (pin_id);

create table public.saved_pins (
  user_id uuid not null references auth.users (id) on delete cascade,
  pin_id uuid not null references public.pins (id) on delete cascade,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (user_id, pin_id)
);

create index saved_pins_pin_id_idx on public.saved_pins (pin_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger pins_set_updated_at
before update on public.pins
for each row execute function public.set_updated_at();

create trigger boards_set_updated_at
before update on public.boards
for each row execute function public.set_updated_at();

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, username)
  values (new.id, pg_catalog.replace(new.id::text, '-', ''));
  return new;
end;
$function$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.pins enable row level security;
alter table public.boards enable row level security;
alter table public.board_pins enable row level security;
alter table public.saved_pins enable row level security;

create policy profiles_public_read
  on public.profiles for select to anon, authenticated
  using (true);

create policy profiles_owner_update
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy pins_read_public_or_owner
  on public.pins for select to anon, authenticated
  using (visibility = 'public' or owner_id = (select auth.uid()));

create policy pins_owner_insert
  on public.pins for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy pins_owner_update
  on public.pins for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy pins_owner_delete
  on public.pins for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy boards_owner_select
  on public.boards for select to authenticated
  using (owner_id = (select auth.uid()));

create policy boards_owner_insert
  on public.boards for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy boards_owner_update
  on public.boards for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy boards_owner_delete
  on public.boards for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy board_pins_owner_select
  on public.board_pins for select to authenticated
  using (
    exists (
      select 1
      from public.boards
      where boards.id = board_pins.board_id
        and boards.owner_id = (select auth.uid())
    )
  );

create policy board_pins_owner_insert
  on public.board_pins for insert to authenticated
  with check (
    exists (
      select 1
      from public.boards
      where boards.id = board_pins.board_id
        and boards.owner_id = (select auth.uid())
    )
    and exists (
      select 1
      from public.pins
      where pins.id = board_pins.pin_id
        and (
          pins.owner_id = (select auth.uid())
          or pins.visibility = 'public'
        )
    )
  );

create policy board_pins_owner_delete
  on public.board_pins for delete to authenticated
  using (
    exists (
      select 1
      from public.boards
      where boards.id = board_pins.board_id
        and boards.owner_id = (select auth.uid())
    )
  );

create policy saved_pins_owner_select
  on public.saved_pins for select to authenticated
  using (user_id = (select auth.uid()));

create policy saved_pins_owner_insert
  on public.saved_pins for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.pins
      where pins.id = saved_pins.pin_id
        and (
          pins.owner_id = (select auth.uid())
          or pins.visibility = 'public'
        )
    )
  );

create policy saved_pins_owner_delete
  on public.saved_pins for delete to authenticated
  using (user_id = (select auth.uid()));

grant usage on schema public to anon, authenticated;
revoke all privileges on table
  public.profiles,
  public.pins,
  public.boards,
  public.board_pins,
  public.saved_pins
from public, anon, authenticated;

grant select (id, username, display_name, avatar_url)
  on public.profiles to anon, authenticated;
grant update (username, display_name, avatar_url)
  on public.profiles to authenticated;

grant select on public.pins to anon, authenticated;
grant insert, update, delete on public.pins to authenticated;

grant select, insert, update, delete on public.boards to authenticated;
grant select, insert, delete on public.board_pins to authenticated;
grant select, insert, delete on public.saved_pins to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'pinora-images',
  'pinora-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
);

create policy pinora_images_owner_upload
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'pinora-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy pinora_images_owner_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'pinora-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'pinora-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy pinora_images_owner_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'pinora-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy pinora_images_owner_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'pinora-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
