-- ============================================================
-- Platoon Task Manager — Database Schema
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================
create type user_role as enum ('ADMIN', 'COMMANDER', 'SOLDIER');
create type assignment_status as enum ('ACTIVE', 'CANCELLED');

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  personal_id varchar(7) not null unique,
  full_name text not null,
  role user_role not null default 'SOLDIER',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists unit_settings (
  id uuid primary key default gen_random_uuid(),
  operational_start_date date not null,
  updated_by uuid references users(id),
  updated_at timestamptz not null default now()
);

create table if not exists task_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  default_soldiers_required integer not null default 1,
  active boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  task_type_id uuid not null references task_types(id) on delete cascade,
  title text not null,
  soldiers_required integer not null default 1,
  shift_start_time time not null,
  shift_end_time time not null,
  -- active_days: index 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  active_days boolean[] not null default '{true,true,true,true,true,true,true}',
  valid_from date not null,
  valid_until date,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists competency_matrix (
  id uuid primary key default gen_random_uuid(),
  soldier_id uuid not null references users(id) on delete cascade,
  task_type_id uuid not null references task_types(id) on delete cascade,
  is_qualified boolean not null default false,
  updated_by uuid references users(id),
  updated_at timestamptz not null default now(),
  unique(soldier_id, task_type_id)
);

create table if not exists assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  soldier_id uuid not null references users(id) on delete cascade,
  assignment_date date not null,
  assigned_by uuid references users(id),
  assigned_at timestamptz not null default now(),
  status assignment_status not null default 'ACTIVE',
  notes text
);

create table if not exists availability (
  id uuid primary key default gen_random_uuid(),
  soldier_id uuid not null references users(id) on delete cascade,
  unavailable_date date not null,
  reason text,
  set_by uuid references users(id),
  created_at timestamptz not null default now(),
  unique(soldier_id, unavailable_date)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_assignments_date on assignments(assignment_date);
create index if not exists idx_assignments_soldier on assignments(soldier_id);
create index if not exists idx_assignments_task on assignments(task_id);
create index if not exists idx_availability_soldier_date on availability(soldier_id, unavailable_date);
create index if not exists idx_tasks_type on tasks(task_type_id);
create index if not exists idx_competency_soldier on competency_matrix(soldier_id);
create index if not exists idx_competency_task_type on competency_matrix(task_type_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table users enable row level security;
alter table unit_settings enable row level security;
alter table task_types enable row level security;
alter table tasks enable row level security;
alter table competency_matrix enable row level security;
alter table assignments enable row level security;
alter table availability enable row level security;

-- Helper function to get current user's role
create or replace function get_current_user_role()
returns user_role
language sql
security definer
stable
as $$
  select role from users where id = auth.uid()
$$;

-- Helper function to get current user's id from personal_id token claim
create or replace function get_current_user_id()
returns uuid
language sql
security definer
stable
as $$
  select id from users where id = auth.uid()
$$;

-- ----------------------------------------------------------------
-- users table policies
-- ----------------------------------------------------------------
create policy "users_select_own" on users
  for select using (id = auth.uid() or get_current_user_role() in ('ADMIN', 'COMMANDER'));

create policy "users_insert_admin" on users
  for insert with check (get_current_user_role() = 'ADMIN');

create policy "users_update_admin" on users
  for update using (get_current_user_role() = 'ADMIN');

create policy "users_delete_admin" on users
  for delete using (get_current_user_role() = 'ADMIN');

-- ----------------------------------------------------------------
-- unit_settings policies
-- ----------------------------------------------------------------
create policy "unit_settings_select_all" on unit_settings
  for select using (get_current_user_role() in ('ADMIN', 'COMMANDER'));

create policy "unit_settings_modify_admin" on unit_settings
  for all using (get_current_user_role() = 'ADMIN');

-- ----------------------------------------------------------------
-- task_types policies
-- ----------------------------------------------------------------
create policy "task_types_select_all" on task_types
  for select using (get_current_user_role() in ('ADMIN', 'COMMANDER', 'SOLDIER'));

create policy "task_types_modify_admin" on task_types
  for all using (get_current_user_role() = 'ADMIN');

-- ----------------------------------------------------------------
-- tasks policies
-- ----------------------------------------------------------------
create policy "tasks_select_all" on tasks
  for select using (get_current_user_role() in ('ADMIN', 'COMMANDER', 'SOLDIER'));

create policy "tasks_modify_admin" on tasks
  for all using (get_current_user_role() = 'ADMIN');

-- ----------------------------------------------------------------
-- competency_matrix policies
-- ----------------------------------------------------------------
create policy "matrix_select_all" on competency_matrix
  for select using (get_current_user_role() in ('ADMIN', 'COMMANDER', 'SOLDIER'));

create policy "matrix_modify_admin" on competency_matrix
  for all using (get_current_user_role() = 'ADMIN');

-- ----------------------------------------------------------------
-- assignments policies
-- ----------------------------------------------------------------
create policy "assignments_select_own" on assignments
  for select using (
    soldier_id = auth.uid()
    or get_current_user_role() in ('ADMIN', 'COMMANDER')
  );

create policy "assignments_insert_commander" on assignments
  for insert with check (get_current_user_role() in ('ADMIN', 'COMMANDER'));

create policy "assignments_update_commander" on assignments
  for update using (get_current_user_role() in ('ADMIN', 'COMMANDER'));

-- ----------------------------------------------------------------
-- availability policies
-- ----------------------------------------------------------------
create policy "availability_select_own" on availability
  for select using (
    soldier_id = auth.uid()
    or get_current_user_role() in ('ADMIN', 'COMMANDER')
  );

create policy "availability_insert_commander" on availability
  for insert with check (get_current_user_role() in ('ADMIN', 'COMMANDER'));

create policy "availability_update_commander" on availability
  for update using (get_current_user_role() in ('ADMIN', 'COMMANDER'));

create policy "availability_delete_commander" on availability
  for delete using (get_current_user_role() in ('ADMIN', 'COMMANDER'));

-- ============================================================
-- UPDATED_AT trigger
-- ============================================================
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_updated_at before update on tasks
  for each row execute function update_updated_at();
