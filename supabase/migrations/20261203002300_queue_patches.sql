-- Several sections of one video can be asked for at once (the open-source patch runs them side by side): here
-- they wait in line for the video. So a project may have more than one job waiting, but still only one running.
drop index public.jobs_one_active_per_project_idx;
create unique index jobs_one_running_per_project_idx on public.jobs (project_id) where status = 'running';
