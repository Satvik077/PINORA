alter table public.pins
  add column creator_name text not null default 'Pinora member',
  add column source_pin_id text;

alter table public.pins
  add constraint pins_creator_name_length
    check (char_length(btrim(creator_name)) between 1 and 80),
  add constraint pins_source_pin_id_length
    check (
      source_pin_id is null
      or char_length(source_pin_id) between 1 and 128
    );

create unique index pins_owner_source_pin_idx
  on public.pins (owner_id, source_pin_id);
