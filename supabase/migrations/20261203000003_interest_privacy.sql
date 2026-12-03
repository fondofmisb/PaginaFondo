-- La descripción de los intereses que ven todos los socios no nombra a quien pidió el préstamo.
create or replace function public.loan_pay_installment(p_loan uuid, p_n int, p_support text default null)
returns void language plpgsql security definer set search_path = public as $$
declare i loan_installments;
begin
  if not is_admin() then raise exception 'Solo el administrador registra pagos'; end if;
  select * into i from loan_installments where loan_id = p_loan and n = p_n for update;
  if i.paid_on is not null then raise exception 'Esa cuota ya está pagada'; end if;
  update loan_installments set paid_on = current_date, support_path = p_support where loan_id = p_loan and n = p_n;
  if i.interest > 0 then
    insert into fund_transactions (kind, amount, distribution, description, support_path)
    values ('interes', i.interest, 'saldo', 'Intereses de préstamos', p_support);
  end if;
  insert into loan_events (loan_id, action, message) values (p_loan, 'cuota_pagada', 'Cuota ' || p_n);
  if not exists (select 1 from loan_installments where loan_id = p_loan and paid_on is null) then
    update loans set status = 'pagado' where id = p_loan;
  end if;
end $$;
