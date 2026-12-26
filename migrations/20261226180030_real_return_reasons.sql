-- Two reasons a real packet was sent back for that the first list missed: too few courses, stained paper.
alter table public.return_reports drop constraint return_reports_reason_check;
alter table public.return_reports add constraint return_reports_reason_check check (reason in (
  'dates','credits','courses','damaged','wording','form','missingSheet','missingSignature','translation'));
