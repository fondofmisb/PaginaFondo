-- FMISB · esquema inicial
-- Fondo Monetario de Inversiones Sánchez Barón
-- Reglas: ver docs/reglas-del-fondo.md

-- ============================================================
-- Tipos
-- ============================================================
create type public.user_role as enum ('admin', 'socio');
create type public.contribution_status as enum ('pendiente', 'aprobado', 'rechazado');
create type public.movement_kind as enum (
  'aporte',          -- aporte mensual aprobado
  'rendimiento',     -- parte de rendimientos de inversiones (según saldo)
  'interes',         -- parte de intereses de préstamos (según saldo)
  'rifa',            -- parte de la utilidad de rifas (partes iguales)
  'gasto',           -- parte de costos, comisiones o impuestos
  'retiro',          -- retiro de dinero del socio
  'ajuste'           -- corrección manual del administrador
);
create type public.distribution_rule as enum ('saldo', 'iguales', 'socio', 'ninguno');
create type public.fund_tx_kind as enum ('rendimiento', 'interes', 'rifa', 'gasto', 'retiro', 'ajuste');
create type public.raffle_status as enum ('abierta', 'sorteada', 'cerrada');
create type public.loan_status as enum ('solicitado', 'devuelto', 'aprobado', 'negado', 'pagado', 'cancelado');
create type public.poll_status as enum ('abierta', 'cerrada');
create type public.investment_kind as enum ('cuenta', 'cdt', 'acciones', 'otro');

-- ============================================================
-- Perfiles y configuración
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  cedula text unique,
  phone text,
  email text not null,
  role public.user_role not null default 'socio',
  is_member boolean not null default true,       -- participa como socio (aporta, vota, recibe reparto)
  active boolean not null default true,
  color text not null default '#0F6B57',          -- color en el tablero de la rifa
  reminders boolean not null default true,
  data_consent_at timestamptz,                    -- autorización Ley 1581 de 2012
  created_at timestamptz not null default now()
);

create table public.settings (
  id boolean primary key default true check (id),  -- una sola fila
  monthly_contribution numeric(14,2) not null default 0,
  contribution_due_day smallint not null default 5 check (contribution_due_day between 1 and 28),
  usura_ea numeric(6,3) not null default 29.27,     -- tasa de usura E.A. vigente (%)
  loan_spread_points numeric(6,3) not null default 5, -- puntos por debajo de la usura
  platform_bonus_pct numeric(5,2) not null default 3, -- cláusula novena del contrato
  updated_at timestamptz not null default now()
);
insert into public.settings default values;

-- Tasa mensual de préstamos: (1 + (usura - puntos)/100)^(1/12) - 1, en %
create or replace function public.loan_monthly_rate()
returns numeric language sql stable as $$
  select round(((power(1 + (usura_ea - loan_spread_points) / 100.0, 1.0 / 12) - 1) * 100)::numeric, 4)
  from public.settings where id
$$;

-- ============================================================
-- Funciones de acceso
-- ============================================================
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active)
$$;

create or replace function public.is_active_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_member and active)
$$;

-- ============================================================
-- Aportes
-- ============================================================
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id),
  period date not null check (extract(day from period) = 1),  -- mes del aporte
  amount numeric(14,2) not null check (amount > 0),
  paid_on date not null,
  method text not null,
  receipt_path text not null,
  status public.contribution_status not null default 'pendiente',
  review_note text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.contributions (member_id, period);
create index on public.contributions (status);

-- ============================================================
-- Movimientos de cada socio (libro mayor). Saldo = suma de amount.
-- ============================================================
create table public.fund_transactions (
  id uuid primary key default gen_random_uuid(),
  kind public.fund_tx_kind not null,
  amount numeric(14,2) not null,                 -- positivo entra al fondo, negativo sale
  distribution public.distribution_rule not null,
  member_id uuid references public.profiles (id), -- solo si distribution = 'socio'
  description text not null,
  support_path text,
  occurred_on date not null default current_date,
  created_by uuid references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now(),
  check ((distribution = 'socio') = (member_id is not null))
);

create table public.movements (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id),
  kind public.movement_kind not null,
  amount numeric(14,2) not null,
  description text not null,
  support_path text,
  contribution_id uuid references public.contributions (id),
  fund_transaction_id uuid references public.fund_transactions (id) on delete cascade,
  occurred_on date not null default current_date,
  created_by uuid references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.movements (member_id, occurred_on);

create view public.member_balances with (security_invoker = true) as
  select p.id as member_id, p.full_name, coalesce(sum(m.amount), 0)::numeric(14,2) as balance
  from public.profiles p
  left join public.movements m on m.member_id = p.id
  where p.is_member
  group by p.id, p.full_name;

-- Al aprobar un aporte se crea su movimiento; al revertir se borra.
create or replace function public.on_contribution_review()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'aprobado' and old.status is distinct from 'aprobado' then
    insert into movements (member_id, kind, amount, description, support_path, contribution_id, occurred_on, created_by)
    values (new.member_id, 'aporte', new.amount,
            'Aporte ' || to_char(new.period, 'MM/YYYY'), new.receipt_path, new.id, new.paid_on, auth.uid());
  elsif old.status = 'aprobado' and new.status <> 'aprobado' then
    delete from movements where contribution_id = new.id;
  end if;
  if new.status <> old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end $$;
create trigger contribution_review before update of status on public.contributions
  for each row execute function public.on_contribution_review();

-- Reparte una transacción del fondo entre los socios activos.
-- 'saldo': proporcional al saldo antes de la transacción. 'iguales': partes iguales.
-- El residuo de centavos se asigna al socio con mayor parte para que la suma cuadre exacta.
create or replace function public.on_fund_transaction()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_kind movement_kind;
  v_total numeric;
  v_count int;
  v_assigned numeric;
  v_top uuid;
begin
  v_kind := case new.kind
    when 'rendimiento' then 'rendimiento' when 'interes' then 'interes' when 'rifa' then 'rifa'
    when 'gasto' then 'gasto' when 'retiro' then 'retiro' else 'ajuste' end;

  if new.distribution = 'ninguno' then
    return new;
  elsif new.distribution = 'socio' then
    insert into movements (member_id, kind, amount, description, support_path, fund_transaction_id, occurred_on, created_by)
    values (new.member_id, v_kind, new.amount, new.description, new.support_path, new.id, new.occurred_on, new.created_by);
    return new;
  end if;

  select count(*), sum(greatest(b.balance, 0)) into v_count, v_total
  from member_balances b join profiles p on p.id = b.member_id
  where p.active and p.is_member;
  if v_count = 0 then
    raise exception 'No hay socios activos para repartir';
  end if;
  if new.distribution = 'saldo' and coalesce(v_total, 0) = 0 then
    raise exception 'Los socios no tienen saldo; use reparto en partes iguales';
  end if;

  insert into movements (member_id, kind, amount, description, support_path, fund_transaction_id, occurred_on, created_by)
  select b.member_id, v_kind,
         round(case when new.distribution = 'saldo' then new.amount * greatest(b.balance, 0) / v_total
                    else new.amount / v_count end, 2),
         new.description, new.support_path, new.id, new.occurred_on, new.created_by
  from member_balances b join profiles p on p.id = b.member_id
  where p.active and p.is_member;

  select sum(amount) into v_assigned from movements where fund_transaction_id = new.id;
  if v_assigned <> new.amount then
    -- el residuo de centavos va al socio con mayor parte
    select member_id into v_top from movements where fund_transaction_id = new.id
      order by abs(amount) desc, member_id limit 1;
    update movements set amount = amount + (new.amount - v_assigned)
      where fund_transaction_id = new.id and member_id = v_top;
  end if;
  return new;
end $$;
create trigger fund_transaction_distribute after insert on public.fund_transactions
  for each row execute function public.on_fund_transaction();

-- ============================================================
-- Inversiones (para "dónde está la plata")
-- ============================================================
create table public.investments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind public.investment_kind not null,
  amount numeric(14,2) not null check (amount >= 0),
  rate_ea numeric(6,3),
  start_on date not null default current_date,
  end_on date,
  active boolean not null default true,
  support_path text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Rifas
-- ============================================================
create table public.raffles (
  id uuid primary key default gen_random_uuid(),
  draw_date date not null unique,
  ticket_price numeric(14,2) not null check (ticket_price > 0),
  prize_pct numeric(5,2) not null default 50,
  quota_per_member smallint not null check (quota_per_member between 1 and 100),
  leftover_seller_id uuid references public.profiles (id),
  lottery_name text,
  lottery_result text,                          -- número completo de la lotería
  winning_number smallint check (winning_number between 0 and 99),
  result_support_path text,
  status public.raffle_status not null default 'abierta',
  created_at timestamptz not null default now()
);

create table public.raffle_tickets (
  raffle_id uuid not null references public.raffles (id) on delete cascade,
  number smallint not null check (number between 0 and 99),
  seller_id uuid not null references public.profiles (id),
  buyer_name text not null,
  paid boolean not null default false,
  sold_at timestamptz not null default now(),
  primary key (raffle_id, number)                -- un número solo lo puede tomar un socio
);

-- Cupo: cada socio vende hasta quota_per_member; el vendedor de sobrantes puede vender los que queden
-- cuando ya no haya cupo libre de otros. La regla simple aplicada: el vendedor de sobrantes tiene
-- cupo + (100 - cupo * socios activos).
create or replace function public.check_ticket_quota()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r raffles;
  v_sold int;
  v_members int;
  v_limit int;
begin
  select * into r from raffles where id = new.raffle_id;
  if r.status <> 'abierta' then
    raise exception 'La rifa ya no está abierta';
  end if;
  if is_admin() then
    return new;   -- el administrador puede registrar ventas a nombre de cualquiera
  end if;
  select count(*) into v_members from profiles where is_member and active;
  v_limit := r.quota_per_member;
  if new.seller_id = r.leftover_seller_id then
    v_limit := v_limit + greatest(0, 100 - r.quota_per_member * v_members);
  end if;
  select count(*) into v_sold from raffle_tickets where raffle_id = new.raffle_id and seller_id = new.seller_id;
  if v_sold >= v_limit then
    raise exception 'Ya vendiste tu cupo de % boletas', v_limit;
  end if;
  return new;
end $$;
create trigger raffle_ticket_quota before insert on public.raffle_tickets
  for each row execute function public.check_ticket_quota();

create view public.raffle_summary with (security_invoker = true) as
  select r.id as raffle_id, r.draw_date, r.ticket_price, r.prize_pct, r.status, r.winning_number,
         count(t.number) as sold,
         (count(t.number) * r.ticket_price)::numeric(14,2) as collected,
         round(count(t.number) * r.ticket_price * r.prize_pct / 100, 2) as prize,
         (select seller_id from raffle_tickets w where w.raffle_id = r.id and w.number = r.winning_number) as winner_seller_id,
         (select buyer_name from raffle_tickets w where w.raffle_id = r.id and w.number = r.winning_number) as winner_buyer
  from public.raffles r left join public.raffle_tickets t on t.raffle_id = r.id
  group by r.id;

-- ============================================================
-- Préstamos
-- ============================================================
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id),
  requested_amount numeric(14,2) not null check (requested_amount > 0),
  requested_installments smallint not null check (requested_installments between 1 and 60),
  amount numeric(14,2) not null check (amount > 0),        -- propuesta vigente
  installments smallint not null check (installments between 1 and 60),
  monthly_rate numeric(7,4) not null default public.loan_monthly_rate(),
  status public.loan_status not null default 'solicitado',
  disbursed_on date,
  created_at timestamptz not null default now()
);

create table public.loan_events (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans (id) on delete cascade,
  actor_id uuid references public.profiles (id) default auth.uid(),
  action text not null,         -- solicitado, devuelto, aceptado, aprobado, negado, cuota_pagada, cancelado
  message text,                 -- mensaje opcional
  created_at timestamptz not null default now()
);

create table public.loan_installments (
  loan_id uuid not null references public.loans (id) on delete cascade,
  n smallint not null,
  due_on date not null,
  payment numeric(14,2) not null,
  principal numeric(14,2) not null,
  interest numeric(14,2) not null,
  paid_on date,
  support_path text,
  primary key (loan_id, n)
);

-- Cuota fija (sistema francés). Devuelve el plan sin guardarlo; sirve también para el simulador.
create or replace function public.loan_schedule(p_amount numeric, p_installments int, p_monthly_rate numeric, p_start date default current_date)
returns table (n int, due_on date, payment numeric, principal numeric, interest numeric)
language plpgsql immutable as $$
declare
  r numeric := p_monthly_rate / 100;
  pay numeric;
  bal numeric := p_amount;
  i int;
  int_part numeric;
  prin numeric;
begin
  pay := case when r = 0 then p_amount / p_installments
              else p_amount * r / (1 - power(1 + r, -p_installments)) end;
  pay := round(pay, 0);
  for i in 1..p_installments loop
    int_part := round(bal * r, 0);
    prin := case when i = p_installments then bal else pay - int_part end;
    bal := bal - prin;
    n := i; due_on := (p_start + make_interval(months => i))::date;
    principal := prin; interest := int_part; payment := prin + int_part;
    return next;
  end loop;
end $$;

-- Flujo: socio solicita -> admin aprueba / devuelve con cambios / niega (mensaje opcional)
-- -> si se devolvió, el socio acepta (queda aprobado) o cancela.
create or replace function public.loan_request(p_amount numeric, p_installments int, p_message text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not is_active_member() then raise exception 'Solo los socios activos pueden pedir préstamos'; end if;
  insert into loans (member_id, requested_amount, requested_installments, amount, installments)
  values (auth.uid(), p_amount, p_installments, p_amount, p_installments) returning id into v_id;
  insert into loan_events (loan_id, action, message) values (v_id, 'solicitado', nullif(trim(p_message), ''));
  return v_id;
end $$;

create or replace function public.loan_activate(p_loan uuid)
returns void language plpgsql security definer set search_path = public as $$
declare l loans;
begin
  select * into l from loans where id = p_loan;
  update loans set status = 'aprobado', disbursed_on = current_date where id = p_loan;
  insert into loan_installments (loan_id, n, due_on, payment, principal, interest)
  select p_loan, s.n, s.due_on, s.payment, s.principal, s.interest
  from loan_schedule(l.amount, l.installments, l.monthly_rate, current_date) s;
end $$;
revoke execute on function public.loan_activate(uuid) from public, anon, authenticated;

create or replace function public.loan_decide(p_loan uuid, p_action text, p_message text default null,
                                              p_amount numeric default null, p_installments int default null, p_rate numeric default null)
returns void language plpgsql security definer set search_path = public as $$
declare l loans;
begin
  if not is_admin() then raise exception 'Solo el administrador decide préstamos'; end if;
  select * into l from loans where id = p_loan for update;
  if l.status not in ('solicitado') then raise exception 'Este préstamo no está esperando decisión'; end if;
  if p_action = 'aprobar' then
    perform loan_activate(p_loan);
  elsif p_action = 'devolver' then
    update loans set status = 'devuelto',
      amount = coalesce(p_amount, amount), installments = coalesce(p_installments, installments),
      monthly_rate = coalesce(p_rate, monthly_rate)
    where id = p_loan;
  elsif p_action = 'negar' then
    update loans set status = 'negado' where id = p_loan;
  else
    raise exception 'Acción no válida: %', p_action;
  end if;
  insert into loan_events (loan_id, action, message)
  values (p_loan, case p_action when 'aprobar' then 'aprobado' when 'devolver' then 'devuelto' else 'negado' end,
          nullif(trim(p_message), ''));
end $$;

create or replace function public.loan_respond(p_loan uuid, p_accept boolean, p_message text default null)
returns void language plpgsql security definer set search_path = public as $$
declare l loans;
begin
  select * into l from loans where id = p_loan for update;
  if l.member_id <> auth.uid() then raise exception 'Este préstamo no es tuyo'; end if;
  if l.status <> 'devuelto' then raise exception 'No hay cambios por responder'; end if;
  if p_accept then
    perform loan_activate(p_loan);
    insert into loan_events (loan_id, action, message) values (p_loan, 'aceptado', nullif(trim(p_message), ''));
  else
    update loans set status = 'cancelado' where id = p_loan;
    insert into loan_events (loan_id, action, message) values (p_loan, 'cancelado', nullif(trim(p_message), ''));
  end if;
end $$;

-- Pagar una cuota: los intereses se reparten entre los socios según su saldo.
create or replace function public.loan_pay_installment(p_loan uuid, p_n int, p_support text default null)
returns void language plpgsql security definer set search_path = public as $$
declare i loan_installments; v_name text;
begin
  if not is_admin() then raise exception 'Solo el administrador registra pagos'; end if;
  select * into i from loan_installments where loan_id = p_loan and n = p_n for update;
  if i.paid_on is not null then raise exception 'Esa cuota ya está pagada'; end if;
  update loan_installments set paid_on = current_date, support_path = p_support where loan_id = p_loan and n = p_n;
  select p.full_name into v_name from loans l join profiles p on p.id = l.member_id where l.id = p_loan;
  if i.interest > 0 then
    insert into fund_transactions (kind, amount, distribution, description, support_path)
    values ('interes', i.interest, 'saldo', 'Intereses cuota ' || p_n || ' préstamo de ' || v_name, p_support);
  end if;
  insert into loan_events (loan_id, action, message) values (p_loan, 'cuota_pagada', 'Cuota ' || p_n);
  if not exists (select 1 from loan_installments where loan_id = p_loan and paid_on is null) then
    update loans set status = 'pagado' where id = p_loan;
  end if;
end $$;

-- ============================================================
-- Votaciones
-- ============================================================
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  description text,
  image_url text,        -- imagen por enlace
  image_path text,       -- o imagen subida
  link_url text,
  closes_at timestamptz not null,
  status public.poll_status not null default 'abierta',
  created_by uuid references public.profiles (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  member_id uuid not null references public.profiles (id) default auth.uid(),
  choice boolean not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, member_id)               -- un voto por socio
);

create view public.poll_results with (security_invoker = true) as
  select p.id as poll_id,
         count(*) filter (where v.choice) as yes,
         count(*) filter (where not v.choice) as no,
         (select count(*) from public.profiles where is_member and active) as eligible
  from public.polls p left join public.poll_votes v on v.poll_id = p.id
  group by p.id;

-- ============================================================
-- Cierre de mes (cláusula novena)
-- ============================================================
create table public.month_closings (
  month date primary key check (extract(day from month) = 1),
  investment_returns numeric(14,2) not null,
  loan_interest numeric(14,2) not null,
  raffle_profit numeric(14,2) not null,
  costs numeric(14,2) not null,       -- costos, comisiones, impuestos y pérdidas (positivo)
  net_profit numeric(14,2) not null,
  platform_bonus numeric(14,2) not null,
  closed_by uuid references public.profiles (id) default auth.uid(),
  closed_at timestamptz not null default now()
);

-- Ganancia neta = rendimientos + intereses + utilidad rifas - costos. Sin aportes ni capital.
-- Bonificación = 3% si la ganancia es positiva; si no, 0.
create or replace function public.month_summary(p_month date)
returns table (investment_returns numeric, loan_interest numeric, raffle_profit numeric, costs numeric,
               net_profit numeric, platform_bonus numeric)
language sql stable security definer set search_path = public as $$
  with t as (
    select
      coalesce(sum(amount) filter (where kind = 'rendimiento'), 0) as ret,
      coalesce(sum(amount) filter (where kind = 'interes'), 0) as intr,
      coalesce(sum(amount) filter (where kind = 'rifa'), 0) as raf,
      coalesce(-sum(amount) filter (where kind = 'gasto'), 0) as cst
    from fund_transactions
    where date_trunc('month', occurred_on) = date_trunc('month', p_month)
  )
  select ret, intr, raf, cst, ret + intr + raf - cst,
         case when ret + intr + raf - cst > 0
              then round((ret + intr + raf - cst) * (select platform_bonus_pct from settings) / 100, 2)
              else 0 end
  from t
$$;

create or replace function public.close_month(p_month date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Solo el administrador cierra el mes'; end if;
  insert into month_closings (month, investment_returns, loan_interest, raffle_profit, costs, net_profit, platform_bonus)
  select date_trunc('month', p_month)::date, s.* from month_summary(p_month) s;
end $$;

-- No se pueden registrar movimientos en un mes cerrado.
create or replace function public.block_closed_month()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.month_closings where month = date_trunc('month', new.occurred_on)::date) then
    raise exception 'El mes % ya está cerrado', to_char(new.occurred_on, 'MM/YYYY');
  end if;
  return new;
end $$;
create trigger fund_tx_closed before insert on public.fund_transactions
  for each row execute function public.block_closed_month();
create trigger movement_closed before insert on public.movements
  for each row execute function public.block_closed_month();

-- ============================================================
-- Registro de cambios (quién, qué, cuándo)
-- ============================================================
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid default auth.uid(),
  table_name text not null,
  action text not null,
  row_id text,
  old_data jsonb,
  new_data jsonb
);
create index on public.audit_log (at desc);

create or replace function public.audit()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_row jsonb := to_jsonb(coalesce(new, old));
begin
  insert into audit_log (table_name, action, row_id, old_data, new_data)
  values (tg_table_name, lower(tg_op),
          coalesce(v_row ->> 'id', v_row ->> 'loan_id', v_row ->> 'raffle_id', v_row ->> 'poll_id', v_row ->> 'month'),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','settings','contributions','fund_transactions','investments','raffles',
                           'raffle_tickets','loans','loan_installments','polls','month_closings']
  loop
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I
                    for each row execute function public.audit()', t);
  end loop;
end $$;

-- ============================================================
-- Seguridad por filas: cada socio ve solo lo suyo; el admin ve todo.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.contributions enable row level security;
alter table public.fund_transactions enable row level security;
alter table public.movements enable row level security;
alter table public.investments enable row level security;
alter table public.raffles enable row level security;
alter table public.raffle_tickets enable row level security;
alter table public.loans enable row level security;
alter table public.loan_events enable row level security;
alter table public.loan_installments enable row level security;
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
alter table public.month_closings enable row level security;
alter table public.audit_log enable row level security;

-- Perfiles: todos los socios ven nombre y color de los demás (para el tablero de la rifa);
-- los datos sensibles se leen desde la vista member_directory.
create policy "perfil propio o admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "admin gestiona perfiles" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "socio edita sus datos de contacto" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Un socio no puede cambiar su rol, estado ni cédula.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if not public.is_admin() then
    if new.role <> old.role or new.is_member <> old.is_member or new.active <> old.active
       or new.cedula is distinct from old.cedula or new.email <> old.email or new.full_name <> old.full_name then
      raise exception 'Solo el administrador puede cambiar esos datos';
    end if;
  end if;
  return new;
end $$;
create trigger profile_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

create view public.member_directory with (security_invoker = false) as
  select id, full_name, color, is_member, active from public.profiles;
revoke all on public.member_directory from anon;
grant select on public.member_directory to authenticated;

create policy "todos leen configuración" on public.settings for select to authenticated using (true);
create policy "admin edita configuración" on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "socio ve sus aportes" on public.contributions for select to authenticated
  using (member_id = auth.uid() or public.is_admin());
create policy "socio registra su aporte" on public.contributions for insert to authenticated
  with check (member_id = auth.uid() and status = 'pendiente' and public.is_active_member());
create policy "socio reenvía aporte rechazado" on public.contributions for update to authenticated
  using (member_id = auth.uid() and status = 'rechazado')
  with check (member_id = auth.uid() and status = 'pendiente');
create policy "admin valida aportes" on public.contributions for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin registra aportes" on public.contributions for insert to authenticated
  with check (public.is_admin());

create policy "socio ve sus movimientos" on public.movements for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

-- Transparencia: todos los socios ven las transacciones del fondo, las inversiones y los cierres.
create policy "socios ven transacciones del fondo" on public.fund_transactions for select to authenticated using (true);
create policy "admin registra transacciones" on public.fund_transactions for insert to authenticated
  with check (public.is_admin());
create policy "socios ven inversiones" on public.investments for select to authenticated using (true);
create policy "admin gestiona inversiones" on public.investments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "socios ven cierres" on public.month_closings for select to authenticated using (true);

create policy "socios ven rifas" on public.raffles for select to authenticated using (true);
create policy "admin gestiona rifas" on public.raffles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "socios ven tablero" on public.raffle_tickets for select to authenticated using (true);
create policy "socio registra su venta" on public.raffle_tickets for insert to authenticated
  with check ((seller_id = auth.uid() and public.is_active_member()) or public.is_admin());
create policy "socio corrige su venta" on public.raffle_tickets for update to authenticated
  using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());
create policy "socio libera su número" on public.raffle_tickets for delete to authenticated
  using ((seller_id = auth.uid() and exists (select 1 from public.raffles r where r.id = raffle_id and r.status = 'abierta'))
         or public.is_admin());

create policy "socio ve sus préstamos" on public.loans for select to authenticated
  using (member_id = auth.uid() or public.is_admin());
create policy "eventos de mis préstamos" on public.loan_events for select to authenticated
  using (public.is_admin() or exists (select 1 from public.loans l where l.id = loan_id and l.member_id = auth.uid()));
create policy "cuotas de mis préstamos" on public.loan_installments for select to authenticated
  using (public.is_admin() or exists (select 1 from public.loans l where l.id = loan_id and l.member_id = auth.uid()));

create policy "socios ven votaciones" on public.polls for select to authenticated using (true);
create policy "admin gestiona votaciones" on public.polls for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- El voto es secreto entre socios: cada uno ve el suyo; el admin ve quién votó.
create policy "ver mi voto" on public.poll_votes for select to authenticated
  using (member_id = auth.uid() or public.is_admin());
create policy "socio vota" on public.poll_votes for insert to authenticated
  with check (member_id = auth.uid() and public.is_active_member()
              and exists (select 1 from public.polls p where p.id = poll_id and p.status = 'abierta' and p.closes_at > now()));

create policy "admin ve registro de cambios" on public.audit_log for select to authenticated using (public.is_admin());

-- Las vistas con security_invoker respetan RLS; estas dos deben ver todo para mostrar totales.
alter view public.poll_results set (security_invoker = false);
alter view public.raffle_summary set (security_invoker = false);
revoke all on public.poll_results, public.raffle_summary from anon;

-- ============================================================
-- Archivos (comprobantes, soportes, imágenes de votaciones)
-- Rutas: <bucket>/<id del socio>/<archivo>
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('comprobantes', 'comprobantes', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('soportes', 'soportes', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('votaciones', 'votaciones', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "socio sube su comprobante" on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "socio ve su comprobante" on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "socios ven soportes e imágenes" on storage.objects for select to authenticated
  using (bucket_id in ('soportes', 'votaciones'));
create policy "admin sube soportes" on storage.objects for insert to authenticated
  with check (bucket_id in ('soportes', 'votaciones') and public.is_admin());
