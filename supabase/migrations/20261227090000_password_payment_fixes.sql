-- 1) İlk girişte zorunlu şifre belirleme -------------------------------------------------
alter table public.profiles add column if not exists must_change_password boolean not null default false;
comment on column public.profiles.must_change_password is 'Admin geçici şifre verdi; kullanıcı kendi şifresini belirleyene kadar panel açılmaz. Şifre değişince auth.users trigger''ı temizler.';

-- Kullanıcı bu işareti kendisi kaldıramaz (yalnızca şifresini gerçekten değiştirince kalkar)
create or replace function public.prevent_role_escalation()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Rol değiştirme yetkiniz yok' using errcode = '42501';
  end if;
  if new.must_change_password is distinct from old.must_change_password
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Bu alan değiştirilemez' using errcode = '42501';
  end if;
  if new.id is distinct from old.id then
    raise exception 'Profil kimliği değiştirilemez' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.clear_must_change_password()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update public.profiles set must_change_password = false where id = new.id and must_change_password;
  return new;
end;
$$;
revoke all on function public.clear_must_change_password() from public, anon, authenticated;

drop trigger if exists on_auth_user_password_changed on auth.users;
create trigger on_auth_user_password_changed
  after update of encrypted_password on auth.users
  for each row when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.clear_must_change_password();

-- 2) Öğrencinin ödeme durumu borç ve ödemelerden hesaplanır (Türkçe) -----------------------
create or replace function public.refresh_student_payment_status(p_student uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare
  v_due numeric; v_paid numeric;
begin
  if p_student is null then return; end if;
  select coalesce(sum(amount), 0) into v_due from student_charges where student_id = p_student and not is_cancelled;
  if v_due = 0 then
    select coalesce(payment_amount, 0) into v_due from students where id = p_student;
  end if;
  select coalesce(sum(amount), 0) into v_paid from payment_history where student_id = p_student;
  update students s
     set payment_status = case when v_paid > 0 and v_paid >= coalesce(v_due, 0) then 'Ödendi'
                               when v_paid > 0 then 'Kısmi Ödeme'
                               else 'Bekliyor' end
   where s.id = p_student
     and s.payment_status is distinct from (case when v_paid > 0 and v_paid >= coalesce(v_due, 0) then 'Ödendi'
                               when v_paid > 0 then 'Kısmi Ödeme'
                               else 'Bekliyor' end);
end;
$$;
revoke all on function public.refresh_student_payment_status(uuid) from public, anon, authenticated;

create or replace function public.trg_refresh_payment_status()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op <> 'INSERT' then perform refresh_student_payment_status(old.student_id); end if;
  if tg_op <> 'DELETE' then
    perform refresh_student_payment_status(new.student_id);
  end if;
  return null;
end;
$$;
revoke all on function public.trg_refresh_payment_status() from public, anon, authenticated;

drop trigger if exists payment_history_refresh_status on public.payment_history;
create trigger payment_history_refresh_status after insert or update or delete on public.payment_history
  for each row execute function public.trg_refresh_payment_status();
drop trigger if exists student_charges_refresh_status on public.student_charges;
create trigger student_charges_refresh_status after insert or update or delete on public.student_charges
  for each row execute function public.trg_refresh_payment_status();

-- 3) Ödeme düzeltme/silme izi ---------------------------------------------------------------
create table if not exists public.payment_audit (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null,
  student_id uuid,
  student_name text,
  branch_id uuid,
  action text not null check (action in ('update','delete')),
  old_row jsonb not null,
  new_row jsonb,
  changed_by uuid,
  changed_by_name text,
  changed_at timestamptz not null default now()
);
create index if not exists payment_audit_changed_at_idx on public.payment_audit (changed_at desc);
alter table public.payment_audit enable row level security;
drop policy if exists payment_audit_read on public.payment_audit;
create policy payment_audit_read on public.payment_audit for select to authenticated using (public.is_management());
revoke all on public.payment_audit from anon;
revoke insert, update, delete, truncate on public.payment_audit from authenticated;

create or replace function public.log_payment_change()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if tg_op = 'UPDATE' and new is not distinct from old then return null; end if;
  insert into payment_audit (payment_id, student_id, student_name, branch_id, action, old_row, new_row, changed_by, changed_by_name)
  values (old.id, old.student_id, (select name from students where id = old.student_id), old.branch_id,
          lower(tg_op), to_jsonb(old), case when tg_op = 'UPDATE' then to_jsonb(new) end,
          auth.uid(), (select coalesce(full_name, email) from profiles where id = auth.uid()));
  return null;
end;
$$;
revoke all on function public.log_payment_change() from public, anon, authenticated;
drop trigger if exists payment_history_audit on public.payment_history;
create trigger payment_history_audit after update or delete on public.payment_history
  for each row execute function public.log_payment_change();
