-- Rendering a carousel's slides (the open-source skills/personal-brand-os/scripts/render-carousel.mjs) is a job
-- on the user's brand workspace, not on a video project: such a job has no project.
alter table public.jobs alter column project_id drop not null;
alter table public.jobs drop constraint jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check
  check (kind in ('stills', 'sketch', 'make', 'cut', 'footage', 'patch', 'undo', 'trim', 'voice', 'template', 'clip', 'style', 'preview', 'frames', 'pace', 'lean', 'carousel'));
alter table public.jobs add constraint jobs_project_or_carousel check ((kind = 'carousel') = (project_id is null));
-- One carousel at a time per user, as one job at a time per project.
create unique index jobs_one_active_carousel_per_owner_idx on public.jobs (owner_id) where project_id is null and status in ('queued', 'running');
