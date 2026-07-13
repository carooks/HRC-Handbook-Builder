-- Handbook builder: initial schema (§3 of the porting plan).
-- Not yet wired to the frontend — the repo layer (src/modules/*/repo/) currently
-- serves mock data. When Supabase is connected, swap repo internals only.

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  brand_primary text,
  brand_secondary text,
  created_at timestamptz not null default now()
);

create table handbook_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  body_md text not null,
  placeholders jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table handbooks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  template_id uuid references handbook_templates(id),
  profile jsonb not null default '{}'::jsonb, -- company_name, states[], is_at_will, remote_policy, pto_model...
  status text not null default 'intake',      -- intake | drafting | in_review | delivered
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table handbook_sections (
  id uuid primary key default gen_random_uuid(),
  handbook_id uuid not null references handbooks(id) on delete cascade,
  key text not null,
  title text not null,
  body_md text not null default '',
  sort_order int not null default 0,
  state_tags text[] not null default '{}',
  unique (handbook_id, key)
);

-- Seed from src/modules/handbook/engine/stateRules.js (which itself is a port
-- slot for project/src/lib/handbook/state_rules.ts). DB-resident so non-devs can edit.
create table state_rules (
  id uuid primary key default gen_random_uuid(),
  state text not null,             -- 2-letter code
  rule_code text not null unique,  -- e.g. ca-paid-sick-leave
  anchor text,                     -- section key; null for addendum-mode rules
  mode text not null check (mode in ('override', 'append', 'addendum')),
  title text not null,
  content_md text not null
);

create table handbook_exports (
  id uuid primary key default gen_random_uuid(),
  handbook_id uuid not null references handbooks(id) on delete cascade,
  format text not null check (format in ('pdf', 'docx', 'md')),
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- RLS: on from day one, keyed by client membership.
create table client_members (
  client_id uuid not null references clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'consultant', -- consultant | admin | client_viewer
  primary key (client_id, user_id)
);

alter table clients enable row level security;
alter table handbook_templates enable row level security;
alter table handbooks enable row level security;
alter table handbook_sections enable row level security;
alter table state_rules enable row level security;
alter table handbook_exports enable row level security;
alter table client_members enable row level security;

create policy "members read clients" on clients for select
  using (id in (select client_id from client_members where user_id = auth.uid()));

create policy "members read handbooks" on handbooks for all
  using (client_id in (select client_id from client_members where user_id = auth.uid()));

create policy "members read sections" on handbook_sections for all
  using (handbook_id in (
    select h.id from handbooks h
    join client_members m on m.client_id = h.client_id
    where m.user_id = auth.uid()
  ));

create policy "members read exports" on handbook_exports for all
  using (handbook_id in (
    select h.id from handbooks h
    join client_members m on m.client_id = h.client_id
    where m.user_id = auth.uid()
  ));

-- Templates and state rules are firm-wide assets: readable by any signed-in user,
-- writable via service role / admin tooling only.
create policy "authenticated read templates" on handbook_templates for select
  using (auth.role() = 'authenticated');

create policy "authenticated read state rules" on state_rules for select
  using (auth.role() = 'authenticated');

create policy "own memberships" on client_members for select
  using (user_id = auth.uid());

-- Later (copy pattern from hba_section_versions / hba_publications):
-- create table handbook_versions ( ... snapshot on publish ... );
