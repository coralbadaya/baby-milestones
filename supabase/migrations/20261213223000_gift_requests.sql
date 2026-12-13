-- The first gift boxes, packed by hand.
--
-- The Lullabook worker inserts with the service role. Nobody else can read
-- or write the table: addresses stay off the public key. Fulfilment is a
-- status change in this table (requested, packing, sent).

create table if not exists public.gift_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'requested' check (status in ('requested', 'packing', 'sent')),
  name text not null,
  phone text not null,
  email text,
  ship_to text not null,
  address text not null,
  city text not null,
  state text not null,
  pin text not null,
  note text,
  box jsonb not null,
  user_id uuid
);

alter table public.gift_requests enable row level security;

revoke all on table public.gift_requests from public, anon, authenticated;
