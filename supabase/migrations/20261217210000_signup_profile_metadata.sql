create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  requested_username text;
  requested_display_name text;
begin
  requested_username :=
    nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'username'), '');
  requested_display_name :=
    nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'display_name'), '');

  if requested_username is null then
    requested_username := pg_catalog.replace(new.id::text, '-', '');
  elsif requested_username !~ '^[A-Za-z0-9_]{3,32}$' then
    raise exception using
      errcode = '23514',
      message = 'Invalid signup username.';
  end if;

  if requested_display_name is not null
    and pg_catalog.char_length(requested_display_name) > 80 then
    raise exception using
      errcode = '23514',
      message = 'Invalid signup display name.';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, requested_username, requested_display_name);

  return new;
end;
$function$;
