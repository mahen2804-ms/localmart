create extension if not exists pgcrypto;

create type public.marketplace_role as enum ('customer', 'shop_member', 'driver', 'support');
create type public.shop_order_status as enum ('pending', 'accepted', 'partially_accepted', 'rejected', 'preparing', 'ready_for_pickup', 'handed_over', 'cancelled', 'timed_out');
create type public.order_status as enum ('awaiting_shop_decisions', 'awaiting_customer_confirmation', 'ready_for_dispatch', 'delivering', 'delivered', 'cancelled', 'support_review');
create type public.delivery_status as enum ('unassigned', 'assigned', 'collecting', 'en_route', 'delivered', 'delivery_failed', 'returning', 'returned', 'support_review');
create type public.payment_status as enum ('requires_authorization', 'authorized', 'capture_pending', 'captured', 'voided', 'partially_refunded', 'refunded', 'disputed', 'failed');
create type public.ledger_entry_type as enum ('handover_credit', 'correction', 'refund_adjustment');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role public.marketplace_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shop_memberships (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  sku text not null,
  name text not null,
  description text not null default '',
  unit text not null,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  unique (shop_id, sku),
  unique (id, shop_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  status public.order_status not null default 'awaiting_shop_decisions',
  delivery_address jsonb not null,
  currency text not null default 'USD' check (currency = 'USD'),
  quoted_total_cents integer not null check (quoted_total_cents >= 0),
  confirmed_total_cents integer check (confirmed_total_cents >= 0),
  customer_confirmation_required boolean not null default false,
  checkout_key text not null,
  version integer not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, checkout_key)
);

create table public.shop_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shop_id uuid not null references public.shops(id),
  status public.shop_order_status not null default 'pending',
  response_deadline timestamptz not null,
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  accepted_at timestamptz,
  handed_over_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id, shop_id),
  unique (id, shop_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  shop_order_id uuid not null,
  shop_id uuid not null,
  product_id uuid not null,
  product_name text not null,
  unit text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  requested_quantity integer not null check (requested_quantity > 0),
  accepted_quantity integer not null default 0 check (accepted_quantity >= 0),
  handed_over_quantity integer not null default 0 check (handed_over_quantity >= 0),
  line_total_cents integer generated always as (unit_price_cents * accepted_quantity) stored,
  foreign key (shop_order_id, shop_id) references public.shop_orders(id, shop_id) on delete cascade,
  foreign key (product_id, shop_id) references public.products(id, shop_id),
  check (accepted_quantity <= requested_quantity),
  check (handed_over_quantity <= accepted_quantity)
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  driver_id uuid references public.profiles(id),
  status public.delivery_status not null default 'unassigned',
  pickup_sequence uuid[] not null default '{}',
  delivery_proof_ref text,
  assigned_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.delivery_events (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries(id) on delete cascade,
  shop_order_id uuid references public.shop_orders(id),
  actor_id uuid not null references public.profiles(id),
  event_type text not null check (event_type in ('pickup_confirmed', 'delivery_attempted', 'delivered', 'return_started', 'returned')),
  item_quantities jsonb not null default '{}',
  evidence_ref text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (actor_id, idempotency_key)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  stripe_payment_intent_id text unique,
  status public.payment_status not null default 'requires_authorization',
  authorized_amount_cents integer not null check (authorized_amount_cents >= 0),
  captured_amount_cents integer not null default 0 check (captured_amount_cents >= 0),
  refunded_amount_cents integer not null default 0 check (refunded_amount_cents >= 0),
  currency text not null default 'USD' check (currency = 'USD'),
  updated_at timestamptz not null default now(),
  check (captured_amount_cents <= authorized_amount_cents),
  check (refunded_amount_cents <= captured_amount_cents)
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id),
  shop_order_id uuid not null references public.shop_orders(id),
  order_item_id uuid references public.order_items(id),
  entry_type public.ledger_entry_type not null,
  quantity integer not null default 0,
  amount_cents integer not null,
  reason text not null,
  source_event_id uuid references public.delivery_events(id),
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  event_type text not null,
  payload jsonb not null default '{}',
  idempotency_key text,
  created_at timestamptz not null default now(),
  unique (order_id, idempotency_key)
);

create table public.stripe_webhook_events (
  stripe_event_id text primary key,
  event_type text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_error text
);

create index shop_orders_shop_status_idx on public.shop_orders(shop_id, status, created_at desc);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index deliveries_driver_status_idx on public.deliveries(driver_id, status, created_at desc);
create index products_shop_available_idx on public.products(shop_id, is_available);
create index ledger_shop_created_idx on public.ledger_entries(shop_id, created_at desc);
create index order_items_shop_order_idx on public.order_items(shop_order_id);

create function public.current_user_is_shop_member(target_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shop_memberships membership
    where membership.shop_id = target_shop_id and membership.user_id = (select auth.uid())
  );
$$;

create function public.current_user_is_order_customer(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders marketplace_order
    where marketplace_order.id = target_order_id and marketplace_order.customer_id = (select auth.uid())
  );
$$;

create function public.current_user_is_assigned_driver(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.deliveries delivery
    where delivery.order_id = target_order_id and delivery.driver_id = (select auth.uid())
  );
$$;

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_memberships enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.shop_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.deliveries enable row level security;
alter table public.delivery_events enable row level security;
alter table public.payments enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.order_events enable row level security;
alter table public.stripe_webhook_events enable row level security;

create policy "Users read their profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update their profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Active shops are public" on public.shops for select to anon, authenticated using (is_active);
create policy "Members read their shop memberships" on public.shop_memberships for select to authenticated using (user_id = (select auth.uid()));
create policy "Shop catalog is public" on public.products for select to anon, authenticated using (
  (is_available and exists (select 1 from public.shops shop where shop.id = shop_id and shop.is_active))
  or public.current_user_is_shop_member(shop_id)
);

create policy "Customer reads own orders" on public.orders for select to authenticated using (customer_id = (select auth.uid()));
create policy "Shop reads parent order for own shop order" on public.orders for select to authenticated using (
  exists (select 1 from public.shop_orders shop_order where shop_order.order_id = id and public.current_user_is_shop_member(shop_order.shop_id))
);
create policy "Assigned driver reads delivery order summary" on public.orders for select to authenticated using (public.current_user_is_assigned_driver(id));

create policy "Customers and own shop members read shop orders" on public.shop_orders for select to authenticated using (
  public.current_user_is_order_customer(order_id) or public.current_user_is_shop_member(shop_id) or public.current_user_is_assigned_driver(order_id)
);
create policy "Customers and own shop members read order items" on public.order_items for select to authenticated using (
  public.current_user_is_order_customer((select order_id from public.shop_orders where id = shop_order_id))
  or public.current_user_is_shop_member(shop_id)
);
create policy "Assigned driver reads pickup item summary" on public.order_items for select to authenticated using (
  handed_over_quantity > 0
  and public.current_user_is_assigned_driver((select order_id from public.shop_orders where id = shop_order_id))
);

create policy "Customer reads own delivery" on public.deliveries for select to authenticated using (
  public.current_user_is_order_customer(order_id) or driver_id = (select auth.uid())
);
create policy "Participants read delivery events" on public.delivery_events for select to authenticated using (
  public.current_user_is_assigned_driver((select order_id from public.deliveries where id = delivery_id))
  or public.current_user_is_order_customer((select order_id from public.deliveries where id = delivery_id))
  or (shop_order_id is not null and exists (select 1 from public.shop_orders shop_order where shop_order.id = shop_order_id and public.current_user_is_shop_member(shop_order.shop_id)))
);

create policy "Customer reads own payment summary" on public.payments for select to authenticated using (public.current_user_is_order_customer(order_id));
create policy "Shop reads own ledger" on public.ledger_entries for select to authenticated using (public.current_user_is_shop_member(shop_id));
create policy "Customer reads own order events" on public.order_events for select to authenticated using (public.current_user_is_order_customer(order_id));
create policy "Shop reads relevant order events" on public.order_events for select to authenticated using (
  exists (select 1 from public.shop_orders shop_order where shop_order.order_id = order_id and public.current_user_is_shop_member(shop_order.shop_id))
);
create policy "Driver reads relevant order events" on public.order_events for select to authenticated using (public.current_user_is_assigned_driver(order_id));

revoke insert, update, delete on public.orders, public.shop_orders, public.order_items, public.deliveries, public.delivery_events, public.payments, public.ledger_entries, public.order_events, public.stripe_webhook_events from anon, authenticated;
revoke insert, update, delete on public.shop_memberships from anon, authenticated;
revoke update, delete on public.ledger_entries, public.order_events, public.stripe_webhook_events from anon, authenticated;
grant select on public.shops, public.products to anon, authenticated;
grant select on public.profiles, public.shop_memberships, public.orders, public.shop_orders, public.order_items, public.deliveries, public.delivery_events, public.payments, public.ledger_entries, public.order_events to authenticated;
grant update (display_name) on public.profiles to authenticated;

grant execute on function public.current_user_is_shop_member(uuid) to authenticated;
grant execute on function public.current_user_is_order_customer(uuid) to authenticated;
grant execute on function public.current_user_is_assigned_driver(uuid) to authenticated;

insert into public.shops (id, name, category, description) values
  ('10000000-0000-4000-8000-000000000001', 'Green Basket', 'Grocery', 'Fresh produce and daily essentials'),
  ('10000000-0000-4000-8000-000000000002', 'Wellness Pharmacy', 'Pharmacy', 'Everyday health and personal care'),
  ('10000000-0000-4000-8000-000000000003', 'Happy Paws', 'Pet supplies', 'Good things for furry friends')
on conflict (id) do nothing;

insert into public.products (id, shop_id, sku, name, description, unit, price_cents) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'apples', 'Gala apples', 'Crisp and naturally sweet', '4 pack', 349),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'avocado', 'Ripe avocados', 'Ready to enjoy today', 'each', 299),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'sourdough', 'Country sourdough', 'Baked fresh this morning', 'loaf', 525),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'vitamin-c', 'Vitamin C tablets', 'Daily wellness, 30 count', 'bottle', 799),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'hand-cream', 'Nourishing hand cream', 'Gentle, fragrance-free care', 'tube', 649),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'dog-treats', 'Salmon dog treats', 'Simple ingredients, 100 g', 'bag', 599),
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000003', 'cat-toy', 'Felt mouse toy', 'A little playtime favorite', 'each', 425)
on conflict (id) do nothing;
