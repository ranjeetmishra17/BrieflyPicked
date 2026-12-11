-- Phase 12: Enforce client_viewer scoping across all workspace RLS policies and storage.objects

drop policy if exists "clients_select_member" on public.clients;
create policy "clients_select_member" on public.clients
  for select using (public.can_view_client_record(clients.workspace_id, clients.id));

drop policy if exists "roles_select_member" on public.roles;
create policy "roles_select_member" on public.roles
  for select using (public.can_view_client_record(roles.workspace_id, roles.client_id));

drop policy if exists "candidates_select_member" on public.candidates;
create policy "candidates_select_member" on public.candidates
  for select using (
    public.can_manage_workspace(candidates.workspace_id)
    or exists (
      select 1 from public.roles r
      where r.id = candidates.role_id
        and r.workspace_id = candidates.workspace_id
        and public.can_view_client_record(candidates.workspace_id, r.client_id)
    )
  );

drop policy if exists "sessions_select_member" on public.interview_sessions;
create policy "sessions_select_member" on public.interview_sessions
  for select using (
    public.can_manage_workspace(interview_sessions.workspace_id)
    or exists (
      select 1 from public.roles r
      where r.id = interview_sessions.role_id
        and r.workspace_id = interview_sessions.workspace_id
        and public.can_view_client_record(interview_sessions.workspace_id, r.client_id)
    )
  );

drop policy if exists "reports_select_member" on public.reports;
create policy "reports_select_member" on public.reports
  for select using (
    public.can_manage_workspace(reports.workspace_id)
    or exists (
      select 1 from public.roles r
      where r.id = reports.role_id
        and r.workspace_id = reports.workspace_id
        and public.can_view_client_record(reports.workspace_id, r.client_id)
    )
  );

drop policy if exists "report_shares_select_member" on public.report_shares;
create policy "report_shares_select_member" on public.report_shares
  for select using (
    public.can_manage_workspace(report_shares.workspace_id)
    or exists (
      select 1 from public.reports rep
      join public.roles r on r.id = rep.role_id
      where rep.id = report_shares.report_id
        and rep.workspace_id = report_shares.workspace_id
        and public.can_view_client_record(report_shares.workspace_id, r.client_id)
    )
  );

drop policy if exists "offers_select_member" on public.offers;
create policy "offers_select_member" on public.offers
  for select using (
    public.can_manage_workspace(offers.workspace_id)
    or exists (
      select 1 from public.roles r
      where r.id = offers.role_id
        and r.workspace_id = offers.workspace_id
        and public.can_view_client_record(offers.workspace_id, r.client_id)
    )
  );

drop policy if exists "resumes_select_member" on storage.objects;
create policy "resumes_select_member" on storage.objects
  for select using (
    bucket_id = 'resumes'
    and (
      public.can_manage_workspace((storage.foldername(name))[1]::uuid)
      or exists (
        select 1 from public.candidates c
        join public.roles r on r.id = c.role_id
        where c.id = (storage.foldername(name))[2]::uuid
          and c.workspace_id = (storage.foldername(name))[1]::uuid
          and public.can_view_client_record(c.workspace_id, r.client_id)
      )
    )
  );
