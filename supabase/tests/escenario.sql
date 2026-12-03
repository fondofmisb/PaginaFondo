-- Escenario de prueba: correr sobre una base con stubs.sql + migraciones.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-00000000000a','victor@x.co'),
 ('00000000-0000-0000-0000-000000000001','laura@x.co'),
 ('00000000-0000-0000-0000-000000000002','carlos@x.co'),
 ('00000000-0000-0000-0000-000000000003','marta@x.co');
insert into profiles (id, full_name, email, role, is_member) values
 ('00000000-0000-0000-0000-00000000000a','Victor','victor@x.co','admin', true),
 ('00000000-0000-0000-0000-000000000001','Laura','laura@x.co','socio', true),
 ('00000000-0000-0000-0000-000000000002','Carlos','carlos@x.co','socio', true),
 ('00000000-0000-0000-0000-000000000003','Marta','marta@x.co','socio', true);

-- Socio Laura registra aporte
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001', true);
insert into contributions (member_id, period, amount, paid_on, method, receipt_path)
values (auth.uid(), '2027-01-01', 100000, '2027-01-03', 'Nequi', '0001/a.jpg');
-- Laura no puede aprobarse sola
do $$ begin
  update contributions set status = 'aprobado';
  if exists (select 1 from contributions where status='aprobado') then raise exception 'FALLA: socio se aprobó'; end if;
end $$;

-- Admin aprueba y registra aportes de los demás
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', true);
update contributions set status = 'aprobado';
insert into contributions (member_id, period, amount, paid_on, method, receipt_path, status) values
 ('00000000-0000-0000-0000-000000000002','2027-01-01', 200000,'2027-01-04','Nequi','x', 'pendiente'),
 ('00000000-0000-0000-0000-000000000003','2027-01-01', 100000,'2027-01-04','Nequi','x', 'pendiente'),
 ('00000000-0000-0000-0000-00000000000a','2027-01-01', 100000,'2027-01-04','Nequi','x', 'pendiente');
update contributions set status = 'aprobado' where status = 'pendiente';
select 'saldos tras aportes' as paso, full_name, balance from member_balances order by full_name;

-- Rendimiento de 50.000 según saldo (total 500.000): Carlos 20.000, los demás 10.000
insert into fund_transactions (kind, amount, distribution, description, occurred_on) values ('rendimiento', 50000, 'saldo', 'CDT enero', '2027-01-25');
-- Utilidad rifa 100.001 en partes iguales (residuo de centavos)
insert into fund_transactions (kind, amount, distribution, description, occurred_on) values ('rifa', 100001, 'iguales', 'Rifa 16 ene', '2027-01-25');
select 'saldos tras reparto' as paso, full_name, balance from member_balances order by full_name;
do $$ begin
  if (select sum(amount) from movements where kind='rifa') <> 100001 then raise exception 'FALLA: reparto no cuadra'; end if;
  if (select amount from movements m join profiles p on p.id=m.member_id where kind='rendimiento' and p.full_name='Carlos') <> 20000 then raise exception 'FALLA: reparto por saldo'; end if;
end $$;

-- Rifa: cupo 25 (100 / 4 socios)
insert into raffles (draw_date, ticket_price, quota_per_member) values ('2027-01-31', 10000, 25);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001', true);
insert into raffle_tickets (raffle_id, number, seller_id, buyer_name)
select r.id, g, auth.uid(), 'Comprador ' || g from raffles r, generate_series(0,24) g;
do $$ begin
  begin
    insert into raffle_tickets (raffle_id, number, seller_id, buyer_name) select id, 50, auth.uid(), 'X' from raffles;
    raise exception 'FALLA: superó el cupo';
  exception when raise_exception then
    if sqlerrm like 'FALLA%' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002', true);
do $$ begin
  begin
    insert into raffle_tickets (raffle_id, number, seller_id, buyer_name) select id, 7, auth.uid(), 'Y' from raffles;
    raise exception 'FALLA: tomó número ajeno';
  exception when unique_violation then null;
  end;
end $$;
-- Carlos ve el tablero completo y los nombres en el directorio, pero no el perfil de Laura
do $$ begin
  if (select count(*) from raffle_tickets) <> 25 then raise exception 'FALLA: tablero'; end if;
  if (select count(*) from profiles) <> 1 then raise exception 'FALLA: ve perfiles ajenos'; end if;
  if (select count(*) from member_directory) <> 4 then raise exception 'FALLA: directorio'; end if;
  if (select count(*) from movements) <> 3 then raise exception 'FALLA: ve movimientos ajenos (%)', (select count(*) from movements); end if;
end $$;

-- Préstamo: Carlos solicita, admin devuelve con cambios, Carlos acepta
select loan_request(1000000, 6, 'Para el carro') as prestamo \gset
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', true);
select loan_decide(:'prestamo', 'devolver', 'Te presto 800.000 a 4 cuotas', 800000, 4);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002', true);
select loan_respond(:'prestamo', true, 'Listo, gracias');
select 'plan de pagos' as paso, n, due_on, payment, principal, interest from loan_installments order by n;
select 'tasa mensual' as paso, loan_monthly_rate();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', true);
select loan_pay_installment(:'prestamo', 1);
do $$ begin
  if (select sum(principal) from loan_installments) <> 800000 then raise exception 'FALLA: capital no cuadra'; end if;
  if (select count(*) from loan_events) <> 4 then raise exception 'FALLA: eventos préstamo'; end if;
end $$;

-- Votación: el voto es único
insert into polls (question, closes_at, link_url, image_url) values ('¿CDT?', now() + interval '2 days', 'https://x', 'https://img');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003', true);
insert into poll_votes (poll_id, choice) select id, true from polls;
do $$ begin
  begin insert into poll_votes (poll_id, choice) select id, false from polls; raise exception 'FALLA: votó dos veces';
  exception when unique_violation then null; end;
end $$;
select 'votación' as paso, yes, no, eligible from poll_results;

-- Cierre de enero: gasto de 1.000 y ganancia neta
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000a', true);
insert into fund_transactions (kind, amount, distribution, description, occurred_on) values ('gasto', -1000, 'saldo', 'Comisión banco', '2027-01-26');
select 'resumen enero' as paso, * from month_summary('2027-01-01');
select close_month('2027-01-01');
do $$ begin
  begin insert into fund_transactions (kind, amount, distribution, description, occurred_on) values ('rendimiento', 5, 'saldo', 'tarde', '2027-01-30');
    raise exception 'FALLA: movió mes cerrado';
  exception when raise_exception then if sqlerrm like 'FALLA%' then raise; end if; end;
end $$;
select 'registro de cambios' as paso, count(*) from audit_log;
select 'TODAS LAS PRUEBAS PASARON' as resultado;
rollback;
