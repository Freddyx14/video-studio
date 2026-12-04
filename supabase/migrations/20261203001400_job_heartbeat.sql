-- A running job says it is alive every few seconds. One that has gone quiet (its
-- worker crashed or was replaced) is marked failed, so it cannot block its project.
alter table public.jobs add column heartbeat_at timestamptz;
