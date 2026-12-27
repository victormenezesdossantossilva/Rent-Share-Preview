
DO $schedule$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'swapstay-geocode-destinations'
  ) THEN
    PERFORM cron.schedule(
      'swapstay-geocode-destinations',
      '*/15 * * * *',
      $command$
        SELECT net.http_post(
          url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='luma_project_url')
                 || '/functions/v1/swapstay-geocode-destinations',
          headers := jsonb_build_object(
            'Content-Type','application/json',
            'x-luma-scheduler-token',(SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name='luma_scheduler_token')
          ),
          body := '{}'::jsonb,
          timeout_milliseconds := 30000
        ) AS request_id;
      $command$
    );
  END IF;
END;
$schedule$;
