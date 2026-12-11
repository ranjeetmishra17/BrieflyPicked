-- BrieflyPicked pilot schema
-- Run in a new Supabase project. Review policies with real auth users before production.
create extension if not exists pgcrypto;

create type public.workspace_type as enum ('agency', 'company');
create type public.member_role as enum ('owner', 'admin', 'recruiter', 'interviewer', 'client_viewer');
create type public.candidate_stage as enum ('applied', 'screening', 'technical', 'report_ready', 'offer', 'rejected');
create type public.report_decision as enum ('pending', 'advance', 'hold', 'reject');
create type public.offer_status as enum ('draft', 'sent', 'accepted', 'declined', 'expired');
create type public.session_status as enum ('scheduled', 'live', 'completed', 'cancelled', 'expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type public.workspace_type not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'recruiter',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  contact_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  title text not null,
  level text,
  jd text not null,
  skills text[] not null default '{}',
  rubric jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  name text not null,
  email text not null,
  stage public.candidate_stage not null default 'applied',
  resume_path text,
  resume_claims text[] not null default '{}',
  consent_at timestamptz,
  consent_version text,
  retention_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  interviewer_id uuid references public.profiles(id) on delete set null,
  status public.session_status not null default 'scheduled',
  scheduled_at timestamptz,
  guest_token_hash text not null unique,
  guest_token_expires_at timestamptz not null,
  ai_assistance_policy text not null default 'restricted' check (ai_assistance_policy in ('allowed', 'restricted', 'not_allowed')),
  recording_consent_at timestamptz,
  transcription_consent_at timestamptz,
  code_snapshot text,
  notes text,
  rubric jsonb not null default '{}'::jsonb,
  test_results jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  session_id uuid references public.interview_sessions(id) on delete set null,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  overall numeric(3,1) not null check (overall >= 0 and overall <= 10),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  strengths jsonb not null default '[]'::jsonb,
  gaps jsonb not null default '[]'::jsonb,
  follow_ups jsonb not null default '[]'::jsonb,
  claim_verification jsonb not null default '[]'::jsonb,
  rubric jsonb not null default '{}'::jsonb,
  decision public.report_decision not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  model_version text not null,
  rubric_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.report_shares (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  report_id uuid not null references public.reports(id) on delete cascade,
  token_hash text not null unique,
  recipient_email text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  title text not null,
  compensation text,
  body text,
  status public.offer_status not null default 'draft',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  session_id uuid references public.interview_sessions(id) on delete set null,
  provider text not null,
  event_type text not null,
  quantity numeric not null default 0,
  unit text,
  estimated_cost_inr numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_members_user on public.workspace_members(user_id);
create index idx_clients_workspace on public.clients(workspace_id);
create index idx_roles_workspace on public.roles(workspace_id);
create index idx_candidates_workspace_stage on public.candidates(workspace_id, stage);
create index idx_sessions_workspace_status on public.interview_sessions(workspace_id, status);
create index idx_reports_workspace on public.reports(workspace_id, created_at desc);
create index idx_offers_workspace_status on public.offers(workspace_id, status);
create index idx_audit_workspace_created on public.audit_logs(workspace_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_workspaces_updated before update on public.workspaces for each row execute function public.set_updated_at();
create trigger trg_clients_updated before update on public.clients for each row execute function public.set_updated_at();
create trigger trg_roles_updated before update on public.roles for each row execute function public.set_updated_at();
create trigger trg_candidates_updated before update on public.candidates for each row execute function public.set_updated_at();
create trigger trg_sessions_updated before update on public.interview_sessions for each row execute function public.set_updated_at();
create trigger trg_reports_updated before update on public.reports for each row execute function public.set_updated_at();
create trigger trg_offers_updated before update on public.offers for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_workspace_member(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_manage_workspace(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace_id and user_id = auth.uid()
      and role in ('owner', 'admin', 'recruiter', 'interviewer')
  );
$$;

create or replace function public.is_workspace_admin(target_workspace_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = target_workspace_id and user_id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.roles enable row level security;
alter table public.candidates enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.reports enable row level security;
alter table public.report_shares enable row level security;
alter table public.offers enable row level security;
alter table public.usage_events enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles_select_self" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_self" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "workspaces_select_member" on public.workspaces for select using (public.is_workspace_member(id));
create policy "workspaces_insert_creator" on public.workspaces for insert with check (created_by = auth.uid());
create policy "workspaces_update_admin" on public.workspaces for update using (public.is_workspace_admin(id)) with check (public.is_workspace_admin(id));
create policy "workspaces_delete_admin" on public.workspaces for delete using (public.is_workspace_admin(id));

create policy "members_select_member" on public.workspace_members for select using (public.is_workspace_member(workspace_id) or user_id = auth.uid());
create policy "members_insert_admin_or_bootstrap" on public.workspace_members for insert with check (
  public.is_workspace_admin(workspace_id)
  or (user_id = auth.uid() and role = 'owner' and exists (
    select 1 from public.workspaces w where w.id = workspace_id and w.created_by = auth.uid()
  ))
);
create policy "members_update_admin" on public.workspace_members for update using (public.is_workspace_admin(workspace_id)) with check (public.is_workspace_admin(workspace_id));
create policy "members_delete_admin" on public.workspace_members for delete using (public.is_workspace_admin(workspace_id));

-- Workspace-scoped operational tables.
create policy "clients_select_member" on public.clients for select using (public.is_workspace_member(workspace_id));
create policy "clients_write_manager" on public.clients for all using (public.can_manage_workspace(workspace_id)) with check (
  public.can_manage_workspace(workspace_id)
  and exists (select 1 from public.workspaces w where w.id = workspace_id and w.type = 'agency')
);

create policy "roles_select_member" on public.roles for select using (public.is_workspace_member(workspace_id));
create policy "roles_write_manager" on public.roles for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "candidates_select_member" on public.candidates for select using (public.is_workspace_member(workspace_id));
create policy "candidates_write_manager" on public.candidates for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "sessions_select_member" on public.interview_sessions for select using (public.is_workspace_member(workspace_id));
create policy "sessions_write_manager" on public.interview_sessions for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "reports_select_member" on public.reports for select using (public.is_workspace_member(workspace_id));
create policy "reports_write_manager" on public.reports for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "report_shares_select_member" on public.report_shares for select using (public.is_workspace_member(workspace_id));
create policy "report_shares_write_manager" on public.report_shares for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id) and created_by = auth.uid());

create policy "offers_select_member" on public.offers for select using (public.is_workspace_member(workspace_id));
create policy "offers_write_manager" on public.offers for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "usage_select_member" on public.usage_events for select using (public.is_workspace_member(workspace_id));
create policy "usage_write_manager" on public.usage_events for all using (public.can_manage_workspace(workspace_id)) with check (public.can_manage_workspace(workspace_id));

create policy "audit_select_admin" on public.audit_logs for select using (workspace_id is not null and public.is_workspace_admin(workspace_id));
create policy "audit_insert_member" on public.audit_logs for insert with check (
  actor_id = auth.uid() and (workspace_id is null or public.is_workspace_member(workspace_id))
);

-- Private resume bucket. Object path convention: <workspace_id>/<candidate_id>/<filename>
insert into storage.buckets (id, name, public)
values ('resumes', 'resumes', false)
on conflict (id) do nothing;

create policy "resumes_select_member" on storage.objects for select using (
  bucket_id = 'resumes'
  and public.is_workspace_member((storage.foldername(name))[1]::uuid)
);
create policy "resumes_insert_manager" on storage.objects for insert with check (
  bucket_id = 'resumes'
  and public.can_manage_workspace((storage.foldername(name))[1]::uuid)
);
create policy "resumes_update_manager" on storage.objects for update using (
  bucket_id = 'resumes'
  and public.can_manage_workspace((storage.foldername(name))[1]::uuid)
) with check (
  bucket_id = 'resumes'
  and public.can_manage_workspace((storage.foldername(name))[1]::uuid)
);
create policy "resumes_delete_manager" on storage.objects for delete using (
  bucket_id = 'resumes'
  and public.can_manage_workspace((storage.foldername(name))[1]::uuid)
);

-- Guest interview/report access is intentionally NOT exposed through anon RLS.
-- Production should validate hashed, expiring tokens in server routes using
-- the service-role key, rate limits, and audit logging.
