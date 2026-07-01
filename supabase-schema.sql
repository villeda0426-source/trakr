-- ============================================================
-- Trakr
-- Run this entire file in your Supabase SQL Editor
-- ============================================================

-- PROFILES (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text not null default 'standard_user' check (role in ('admin', 'standard_user')),
  is_active boolean not null default false,
  avatar_url text,
  created_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- MATERIALS
create table public.materials (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  category text not null,
  description text,
  unit text not null default 'each',
  material_type text not null check (material_type in ('DURABLE', 'CONSUMABLE')),
  tracking_type text not null default 'NONE' check (tracking_type in ('NONE', 'GPS_TRACKER')),
  trak4_device_id text,
  last_seen_lat double precision,
  last_seen_lng double precision,
  last_seen_at timestamptz,
  total_quantity numeric not null default 0,
  available_quantity numeric not null default 0,
  checked_out_quantity numeric not null default 0,
  low_stock_threshold numeric not null default 5,
  location text,
  condition text check (condition in ('new', 'good', 'fair', 'needs_repair')),
  qr_code_url text,
  qr_code_id text unique,
  date_added timestamptz default now(),
  added_by uuid references public.profiles(id),
  last_updated timestamptz default now(),
  is_deleted boolean default false
);

-- PROJECTS
create table public.projects (
  id uuid default gen_random_uuid() primary key,
  project_name text not null,
  address text,
  status text not null default 'active' check (status in ('active', 'completed', 'on_hold')),
  start_date date,
  end_date date,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- INVENTORY TRANSACTIONS
create table public.inventory_transactions (
  id uuid default gen_random_uuid() primary key,
  material_id uuid references public.materials(id) not null,
  project_id uuid references public.projects(id),
  user_id uuid references public.profiles(id) not null,
  action text not null check (action in ('CHECK_IN','CHECK_OUT','RETURN','ADJUST','RESTOCK')),
  quantity numeric not null,
  notes text,
  timestamp timestamptz default now(),
  before_quantity numeric not null,
  after_quantity numeric not null
);

-- NOTIFICATIONS
create table public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  type text not null,
  title text not null,
  message text,
  related_material_id uuid references public.materials(id),
  is_read boolean default false,
  created_at timestamptz default now()
);

-- PUSH SUBSCRIPTIONS (for web push notifications)
create table public.push_subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  created_at timestamptz default now()
);

-- INDEXES
create index on public.inventory_transactions(material_id);
create index on public.inventory_transactions(user_id);
create index on public.inventory_transactions(project_id);
create index on public.inventory_transactions(timestamp desc);
create index on public.materials(name);
create index on public.materials(category);
create index on public.materials(is_deleted);
create index on public.materials(tracking_type);
create index on public.materials(trak4_device_id);
create index on public.notifications(user_id, is_read);

-- ATOMIC QUANTITY UPDATE (prevents race conditions)
create or replace function update_material_quantity(
  p_material_id uuid,
  p_action text,
  p_quantity numeric
) returns void language plpgsql security definer as $$
begin
  if p_action = 'CHECK_OUT' then
    update public.materials set
      available_quantity = available_quantity - p_quantity,
      checked_out_quantity = checked_out_quantity + p_quantity,
      last_updated = now()
    where id = p_material_id and available_quantity >= p_quantity;
    if not found then
      raise exception 'Insufficient stock or material not found';
    end if;
  elsif p_action = 'RETURN' then
    update public.materials set
      available_quantity = available_quantity + p_quantity,
      checked_out_quantity = greatest(0, checked_out_quantity - p_quantity),
      last_updated = now()
    where id = p_material_id;
  elsif p_action in ('CHECK_IN', 'RESTOCK') then
    update public.materials set
      available_quantity = available_quantity + p_quantity,
      total_quantity = total_quantity + p_quantity,
      last_updated = now()
    where id = p_material_id;
  end if;
end;
$$;

-- Helper: check admin role without triggering RLS recursion.
-- SECURITY DEFINER runs as the function owner (postgres), bypassing RLS
-- on the profiles table so policies that call this function don't recurse.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.projects enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;

-- Profiles RLS
create policy "Users can read own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Admins read all profiles"
  on public.profiles for select
  using (public.is_admin());

create policy "Admins update all profiles"
  on public.profiles for update
  using (public.is_admin());

create policy "Users update own profile"
  on public.profiles for update using (auth.uid() = id);

-- Materials RLS
create policy "Auth users read materials"
  on public.materials for select using (auth.role() = 'authenticated');

create policy "Auth users insert materials"
  on public.materials for insert with check (auth.role() = 'authenticated');

create policy "Auth users update materials"
  on public.materials for update using (auth.role() = 'authenticated');

create policy "Admins delete materials"
  on public.materials for delete
  using (public.is_admin());

-- Projects RLS
create policy "Auth users read projects"
  on public.projects for select using (auth.role() = 'authenticated');

create policy "Auth users manage projects"
  on public.projects for all using (auth.role() = 'authenticated');

-- Transactions RLS
create policy "Auth users read transactions"
  on public.inventory_transactions for select using (auth.role() = 'authenticated');

create policy "Auth users insert transactions"
  on public.inventory_transactions for insert with check (auth.role() = 'authenticated');

-- Notifications RLS
create policy "Users read own notifications"
  on public.notifications for select using (auth.uid() = user_id);

create policy "Users update own notifications"
  on public.notifications for update using (auth.uid() = user_id);

create policy "Service role insert notifications"
  on public.notifications for insert with check (true);

-- Push subscriptions RLS
create policy "Users manage own subscriptions"
  on public.push_subscriptions for all using (auth.uid() = user_id);

-- ============================================================
-- After running this SQL, go to:
-- Dashboard → Database → Replication
-- Enable realtime for: materials, inventory_transactions, notifications
-- ============================================================

-- ============================================================
-- MIGRATION: Jobs module additions (run after initial schema)
-- ============================================================
alter table public.projects
  add column if not exists job_number    text,
  add column if not exists foreman_name  text,
  add column if not exists notes         text;

alter table public.materials
  add column if not exists tracking_type text not null default 'NONE' check (tracking_type in ('NONE', 'GPS_TRACKER')),
  add column if not exists trak4_device_id text,
  add column if not exists last_seen_lat double precision,
  add column if not exists last_seen_lng double precision,
  add column if not exists last_seen_at timestamptz;

-- Optional: index for job_number lookups
create index if not exists idx_projects_job_number on public.projects(job_number);
create index if not exists idx_materials_tracking_type on public.materials(tracking_type);
create index if not exists idx_materials_trak4_device_id on public.materials(trak4_device_id);
-- ============================================================
