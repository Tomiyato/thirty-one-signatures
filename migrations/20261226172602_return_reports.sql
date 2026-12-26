-- Anonymous "why was it sent back" reports: three codes, never free text, so nobody can be named.
create table public.return_reports (
  id         bigint generated always as identity primary key,
  office     text not null check (office in (
    'head','viceDean','dean','deptSecretary','councilSecretary','adviser','teacherA','teacherB','registrar',
    'intlCoordinator','digital','process','academic','staff','science','infosec','planning','accounting')),
  sheet      text not null check (sheet in (
    'application','schedule','agreementEn','agreementRu','plan','deptMinutes','councilMinutes')),
  reason     text not null check (reason in (
    'dates','credits','wording','form','missingSheet','missingSignature','translation')),
  created_at timestamptz not null default now()
);
create index return_reports_created_idx on public.return_reports (created_at);

-- No grants and no policies: the table is reachable only through the two functions below.
alter table public.return_reports enable row level security;

create function public.return_counts()
returns table (office text, reason text, total bigint)
language sql stable security definer set search_path = ''
as $$ select r.office, r.reason, count(*) from public.return_reports r group by r.office, r.reason $$;

-- Visitors have no accounts, so a global hourly cap limits flooding.
create function public.report_return(p_office text, p_sheet text, p_reason text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if (select count(*) from public.return_reports where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Too many reports this hour' using errcode = 'P0001';
  end if;
  insert into public.return_reports (office, sheet, reason) values (p_office, p_sheet, p_reason);
end $$;

revoke execute on function public.return_counts() from public;
revoke execute on function public.report_return(text, text, text) from public;
grant execute on function public.return_counts() to anon, authenticated;
grant execute on function public.report_return(text, text, text) to anon, authenticated;
