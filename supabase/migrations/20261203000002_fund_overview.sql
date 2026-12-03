-- Resumen del fondo visible para todos los socios (transparencia), sin datos personales.
create or replace function public.fund_overview()
returns table (total numeric, loans_outstanding numeric, invested numeric, cash numeric, members int)
language sql stable security definer set search_path = public as $$
  with t as (select coalesce(sum(amount), 0) as total from movements),
       l as (select coalesce(sum(i.principal), 0) as loans
             from loan_installments i join loans lo on lo.id = i.loan_id
             where lo.status = 'aprobado' and i.paid_on is null),
       v as (select coalesce(sum(amount), 0) as inv from investments where active and kind <> 'cuenta')
  select t.total, l.loans, v.inv, t.total - l.loans - v.inv,
         (select count(*)::int from profiles where is_member and active)
  from t, l, v
$$;
revoke execute on function public.fund_overview() from anon;

-- Historia del total del fondo por mes (para la gráfica del administrador y de los socios).
create or replace function public.fund_history(p_months int default 12)
returns table (month date, total numeric)
language sql stable security definer set search_path = public as $$
  with months as (
    select (date_trunc('month', current_date) - make_interval(months => g))::date as month
    from generate_series(0, p_months - 1) g
  )
  select m.month, coalesce((select sum(amount) from movements where occurred_on < m.month + interval '1 month'), 0)
  from months m order by m.month
$$;
revoke execute on function public.fund_history(int) from anon;
