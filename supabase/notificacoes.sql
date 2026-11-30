-- Agendador dos lembretes: chama a função "lembretes" a cada minuto.
-- Rode no SQL Editor DEPOIS de criar a Edge Function "lembretes".
-- Troque COLE_O_CRON_SECRET_AQUI pelo mesmo valor do secret CRON_SECRET.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('lembretes-organizador') where exists (select 1 from cron.job where jobname = 'lembretes-organizador');

select cron.schedule(
  'lembretes-organizador',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://auinsuavixwhpetfyhfa.supabase.co/functions/v1/lembretes',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'COLE_O_CRON_SECRET_AQUI'),
    body := '{}'::jsonb
  );
  $$
);

-- limpeza semanal do histórico de lembretes enviados
select cron.unschedule('limpa-lembretes') where exists (select 1 from cron.job where jobname = 'limpa-lembretes');
select cron.schedule('limpa-lembretes', '0 4 * * 0', $$ delete from public.notifications_sent where sent_at < now() - interval '7 days' $$);
