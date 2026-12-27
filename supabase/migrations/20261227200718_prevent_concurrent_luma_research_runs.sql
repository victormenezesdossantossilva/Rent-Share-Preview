CREATE UNIQUE INDEX IF NOT EXISTS luma_scheduler_runs_one_running_per_job_idx
  ON public.luma_scheduler_runs (job_name)
  WHERE status = 'running';

COMMENT ON INDEX public.luma_scheduler_runs_one_running_per_job_idx
  IS 'Allows at most one active scheduler run per job name.';