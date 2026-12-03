-- Endurecimiento según el asesor de seguridad de Supabase.
-- Nadie sin sesión ejecuta funciones; las funciones de trigger no se llaman por la API.
do $$
declare f text;
begin
  foreach f in array array[
    'public.audit()', 'public.check_ticket_quota()', 'public.on_contribution_review()',
    'public.on_fund_transaction()', 'public.block_closed_month()', 'public.protect_profile_fields()']
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.close_month(date)', 'public.fund_history(int)', 'public.fund_overview()',
    'public.is_active_member()', 'public.is_admin()',
    'public.loan_decide(uuid, text, text, numeric, int, numeric)',
    'public.loan_pay_installment(uuid, int, text)', 'public.loan_request(numeric, int, text)',
    'public.loan_respond(uuid, boolean, text)', 'public.month_summary(date)',
    'public.loan_monthly_rate()', 'public.loan_schedule(numeric, int, numeric, date)']
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

alter function public.block_closed_month() set search_path = public;
alter function public.loan_monthly_rate() set search_path = public;
alter function public.loan_schedule(numeric, int, numeric, date) set search_path = public;
alter function public.protect_profile_fields() set search_path = public;

-- Las funciones nuevas que se creen en public no quedan abiertas a anon por defecto.
alter default privileges in schema public revoke execute on functions from public, anon;
