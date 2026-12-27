do $$
begin
 if not exists(select 1 from cron.job where jobname='swapstay-rci-directory-refresh') then
  perform cron.schedule(
   'swapstay-rci-directory-refresh',
   '15 7 1 * *',
   $job$
    select net.http_post(
     url := (select decrypted_secret from vault.decrypted_secrets where name='luma_project_url') || '/functions/v1/rci-directory-sync',
     headers := jsonb_build_object('Content-Type','application/json','x-luma-scheduler-token',(select decrypted_secret from vault.decrypted_secrets where name='luma_scheduler_token')),
     body := '{}'::jsonb,
     timeout_milliseconds := 120000
    );
   $job$
  );
 end if;
end $$;
