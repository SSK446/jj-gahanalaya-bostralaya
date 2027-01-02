-- JJ Gahanalaya and Bostralaya — customer_orders schema
-- Run this entire file in your Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to run on a brand-new project OR on a project that already has an older version of this table.
--
-- Security model:
-- All reads/writes go through our Node server (api.js) using SUPABASE_SERVICE_ROLE_KEY.
-- Browsers NEVER read/write this table directly (all table privileges for anon/authenticated are revoked,
-- and USAGE on schema public is revoked from PUBLIC so browser roles cannot reach PostgREST public tables at all).
-- RLS is enabled AND forced with ZERO browser policies: only service_role and postgres (which bypass RLS)
-- and the Supabase project owner can ever see customer details.
-- Note: Supabase Security Advisor may show a warning "RLS Enabled No Policy" for customer_orders.
-- That is INTENTIONAL here — for a server-only table, having no public policy means deny-all for browsers.
--
-- The public anon key in the browser is used ONLY for Supabase Auth (email OTP verification at /auth/v1/*).
--
-- How to delete a fake/spam test order (run in SQL Editor, replacing with the exact order_id):
--   delete from public.customer_orders where order_id = 'JJ-YYYYMMDD-XXXXXX';

create table if not exists public.customer_orders (
  order_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text,
  created_at timestamptz not null default now(),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  total integer not null check (total = subtotal + shipping),
  payment_method text not null default 'Cash on Delivery'
    check (payment_method = 'Cash on Delivery'),
  status text not null default 'placed'
    check (status in ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  cancelled_at timestamptz,
  customer jsonb not null
);

-- Upgrade existing tables from older versions (guest orders + full status flow)
alter table public.customer_orders alter column user_id drop not null;
alter table public.customer_orders alter column customer_email drop not null;

alter table public.customer_orders drop constraint if exists customer_orders_status_check;
alter table public.customer_orders add constraint customer_orders_status_check
  check (status in ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled'));

create index if not exists customer_orders_created_at_idx
  on public.customer_orders (created_at desc);
create index if not exists customer_orders_status_idx
  on public.customer_orders (status);
create index if not exists customer_orders_email_idx
  on public.customer_orders (lower(customer_email));
create index if not exists customer_orders_user_id_idx
  on public.customer_orders (user_id);

-- Lock down direct browser access; only the server (service_role) may access orders.
revoke all on public.customer_orders from anon;
revoke all on public.customer_orders from authenticated;
revoke all on public.customer_orders from public;

-- Explicit server-only grant (required when "auto grant API access to new tables" is off in Supabase)
grant usage on schema public to service_role;
grant select, insert, update, delete on public.customer_orders to service_role;

alter table public.customer_orders enable row level security;
alter table public.customer_orders force row level security;

drop policy if exists "Customers can read own orders" on public.customer_orders;
drop policy if exists "Customers can create own orders" on public.customer_orders;
drop policy if exists "Customers can update own orders" on public.customer_orders;
drop policy if exists "Customers can delete own cancelled orders" on public.customer_orders;

-- Block PostgREST 'public' schema access for browser roles. Revoking from PUBLIC alone does
-- NOT remove a direct grant that was previously given to anon/authenticated, so name all three.
-- This also revokes CREATE on public. service_role/postgres keep explicit USAGE below;
-- Supabase Auth uses the auth schema, not public.
revoke all on schema public from public, anon, authenticated;
grant usage on schema public to service_role;
grant usage on schema public to postgres;

-- Future tables/functions created by postgres in public start with zero browser-role privileges.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, public;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

-- Note: SUPABASE_SERVICE_ROLE_KEY bypasses RLS and is used ONLY inside api.js on the server.
-- Never put SUPABASE_SERVICE_ROLE_KEY in index.html, script.js, or any browser file.
