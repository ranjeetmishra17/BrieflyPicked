-- Phase 2: Workspace invites, client_viewer client scoping, and table grants

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated, service_role;

-- Fix circular RLS on workspace_members bootstrap insert
create or replace function public.is_workspace_creator(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspaces w
    where w.id = target_workspace_id and w.created_by = auth.uid()
  );
$$;

drop policy if exists "members_insert_admin_or_bootstrap" on public.workspace_members;
create policy "members_insert_admin_or_bootstrap" on public.workspace_members for insert with check (
  public.is_workspace_admin(workspace_id)
  or (user_id = auth.uid() and role = 'owner' and public.is_workspace_creator(workspace_id))
);

alter table public.workspace_members
  add column if not exists client_id uuid references public.clients(id) on delete set null;

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role public.member_role not null default 'recruiter',
  client_id uuid references public.clients(id) on delete set null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists idx_invites_workspace on public.workspace_invites(workspace_id);
create index if not exists idx_invites_email on public.workspace_invites(lower(email));

alter table public.workspace_invites enable row level security;

drop policy if exists "invites_select_admin" on public.workspace_invites;
create policy "invites_select_admin" on public.workspace_invites
  for select using (public.is_workspace_admin(workspace_id));

drop policy if exists "invites_insert_admin" on public.workspace_invites;
create policy "invites_insert_admin" on public.workspace_invites
  for insert with check (
    public.is_workspace_admin(workspace_id) and created_by = auth.uid()
  );

drop policy if exists "invites_delete_admin" on public.workspace_invites;
create policy "invites_delete_admin" on public.workspace_invites
  for delete using (public.is_workspace_admin(workspace_id));

-- Helper to check client_viewer scoping in RLS
create or replace function public.can_view_client_record(target_workspace_id uuid, target_client_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = target_workspace_id
      and m.user_id = auth.uid()
      and (
        m.role in ('owner', 'admin', 'recruiter', 'interviewer')
        or (m.role = 'client_viewer' and m.client_id is not null and m.client_id = target_client_id)
      )
  );
$$;
