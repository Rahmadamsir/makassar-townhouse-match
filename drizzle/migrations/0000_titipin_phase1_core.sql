
create type public.app_role as enum ('admin','petugas','penghuni');
create type public.membership_status as enum ('pending','approved','rejected');
create type public.package_status as enum ('diterima','menunggu_pengambilan','sudah_diambil','bermasalah','dikembalikan');
create type public.package_size as enum ('kecil','sedang','besar');
create type public.package_condition as enum ('baik','rusak_ringan','kemasan_terbuka','perlu_pemeriksaan');

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  whatsapp text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  address text not null default '',
  timezone text not null default 'Asia/Makassar',
  is_demo boolean not null default false,
  demo_seeded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  number text not null,
  created_at timestamptz not null default now(),
  unique (property_id, number)
);

create table public.property_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  room_id uuid references public.rooms(id) on delete set null,
  requested_room text not null default '',
  status public.membership_status not null default 'pending',
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, property_id)
);
create index property_memberships_property_idx on public.property_memberships (property_id, status);
create index property_memberships_room_idx on public.property_memberships (room_id);

create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  email text not null,
  role public.app_role not null check (role in ('admin','petugas')),
  invited_by uuid,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (property_id, email)
);
create index staff_invitations_email_idx on public.staff_invitations (lower(email));

create table public.storage_shelves (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  code text not null,
  name text not null,
  max_capacity integer not null check (max_capacity > 0),
  supported_sizes public.package_size[] not null default '{kecil,sedang,besar}',
  current_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (property_id, code)
);

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  tracking_number text not null,
  courier text not null,
  recipient_id uuid not null references public.profiles(id),
  room_id uuid references public.rooms(id) on delete set null,
  package_type text not null,
  size public.package_size not null,
  condition public.package_condition not null default 'baik',
  shelf_id uuid references public.storage_shelves(id) on delete set null,
  notes text not null default '',
  status public.package_status not null default 'diterima',
  received_at timestamptz not null default now(),
  received_by uuid references public.profiles(id),
  received_by_name text not null default '',
  collected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index packages_tracking_unique on public.packages (property_id, courier, lower(tracking_number));
create index packages_property_received_idx on public.packages (property_id, received_at desc);
create index packages_recipient_idx on public.packages (recipient_id, received_at desc);
create index packages_shelf_idx on public.packages (shelf_id);
create index packages_room_idx on public.packages (room_id);
create index packages_status_idx on public.packages (property_id, status);
create index packages_received_by_idx on public.packages (received_by);

create table public.package_photos (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
create index package_photos_package_idx on public.package_photos (package_id);

create table public.package_events (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  event_type text not null,
  title text not null,
  description text not null default '',
  actor_id uuid,
  sort_order smallint not null default 0,
  occurred_at timestamptz not null default now()
);
create index package_events_package_idx on public.package_events (package_id, occurred_at, sort_order);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  package_id uuid references public.packages(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_package_idx on public.notifications (package_id);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  actor_id uuid,
  actor_name text not null default '',
  action text not null,
  package_id uuid references public.packages(id) on delete set null,
  package_ref text not null default '',
  previous_status text,
  new_status text,
  created_at timestamptz not null default now()
);
create index activity_logs_property_idx on public.activity_logs (property_id, created_at desc);
create index activity_logs_package_idx on public.activity_logs (package_id);

-- ---------- grants ----------
grant select on public.profiles to authenticated;
grant update (full_name, whatsapp, avatar_url) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select on public.properties to authenticated;
grant update (name, address, timezone) on public.properties to authenticated;
grant select on public.rooms to authenticated;
grant select on public.property_memberships to authenticated;
grant select, delete on public.staff_invitations to authenticated;
grant select, insert on public.storage_shelves to authenticated;
grant update (code, name, max_capacity, supported_sizes, is_active) on public.storage_shelves to authenticated;
grant select on public.packages to authenticated;
grant select on public.package_photos to authenticated;
grant select on public.package_events to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.activity_logs to authenticated;
grant all on public.profiles, public.user_roles, public.properties, public.rooms, public.property_memberships,
  public.staff_invitations, public.storage_shelves, public.packages, public.package_photos, public.package_events,
  public.notifications, public.activity_logs to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.properties enable row level security;
alter table public.rooms enable row level security;
alter table public.property_memberships enable row level security;
alter table public.staff_invitations enable row level security;
alter table public.storage_shelves enable row level security;
alter table public.packages enable row level security;
alter table public.package_photos enable row level security;
alter table public.package_events enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- ---------- helper functions ----------
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.staff_property_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select m.property_id from public.property_memberships m
  where m.user_id = auth.uid() and m.status = 'approved'
    and exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role in ('admin','petugas'))
$$;

create or replace function public.admin_property_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select m.property_id from public.property_memberships m
  where m.user_id = auth.uid() and m.status = 'approved'
    and exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin')
$$;

create or replace function public.member_property_ids(_approved_only boolean)
returns setof uuid language sql stable security definer set search_path = public as $$
  select m.property_id from public.property_memberships m
  where m.user_id = auth.uid() and (not _approved_only or m.status = 'approved')
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger packages_updated_at before update on public.packages for each row execute function public.set_updated_at();

-- ---------- policies ----------
create policy "Read own profile or profiles in managed property" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select m.user_id from public.property_memberships m where m.property_id in (select public.staff_property_ids())));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Members read their property" on public.properties for select to authenticated
  using (id in (select public.member_property_ids(false)));
create policy "Admins update their property" on public.properties for update to authenticated
  using (id in (select public.admin_property_ids())) with check (id in (select public.admin_property_ids()));

create policy "Approved members read rooms" on public.rooms for select to authenticated
  using (property_id in (select public.member_property_ids(true)));

create policy "Read own membership or managed property memberships" on public.property_memberships for select to authenticated
  using (user_id = (select auth.uid()) or property_id in (select public.staff_property_ids()));

create policy "Admins read invitations" on public.staff_invitations for select to authenticated
  using (property_id in (select public.admin_property_ids()));
create policy "Admins cancel pending invitations" on public.staff_invitations for delete to authenticated
  using (property_id in (select public.admin_property_ids()) and accepted_at is null);

create policy "Approved members read shelves" on public.storage_shelves for select to authenticated
  using (property_id in (select public.member_property_ids(true)));
create policy "Staff add shelves" on public.storage_shelves for insert to authenticated
  with check (property_id in (select public.staff_property_ids()) and current_count = 0);
create policy "Staff update shelves" on public.storage_shelves for update to authenticated
  using (property_id in (select public.staff_property_ids())) with check (property_id in (select public.staff_property_ids()));

create policy "Recipient or staff read packages" on public.packages for select to authenticated
  using (recipient_id = (select auth.uid()) or property_id in (select public.staff_property_ids()));

create policy "Read photos of visible packages" on public.package_photos for select to authenticated
  using (package_id in (select id from public.packages));
create policy "Read events of visible packages" on public.package_events for select to authenticated
  using (package_id in (select id from public.packages));

create policy "Read own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "Staff read activity logs" on public.activity_logs for select to authenticated
  using (property_id in (select public.staff_property_ids()));

-- ---------- shelf occupancy ----------
create or replace function public.sync_shelf_counts()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE','DELETE') and old.shelf_id is not null then
    update public.storage_shelves s set current_count = (
      select count(*) from public.packages p where p.shelf_id = s.id and p.status in ('diterima','menunggu_pengambilan','bermasalah'))
    where s.id = old.shelf_id;
  end if;
  if tg_op in ('INSERT','UPDATE') and new.shelf_id is not null then
    update public.storage_shelves s set current_count = (
      select count(*) from public.packages p where p.shelf_id = s.id and p.status in ('diterima','menunggu_pengambilan','bermasalah'))
    where s.id = new.shelf_id;
  end if;
  return null;
end $$;
create trigger packages_sync_shelf after insert or update of shelf_id, status or delete on public.packages
  for each row execute function public.sync_shelf_counts();

create or replace function public.guard_shelf_capacity()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.max_capacity < new.current_count then
    raise exception 'Kapasitas tidak boleh lebih kecil dari jumlah paket yang sedang tersimpan (%)', new.current_count;
  end if;
  return new;
end $$;
create trigger shelves_guard_capacity before update of max_capacity on public.storage_shelves
  for each row execute function public.guard_shelf_capacity();

-- ---------- signup ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  _inv record;
  _prop_id uuid;
  _code text;
  _has_inv boolean := false;
begin
  insert into public.profiles (id, full_name, email, whatsapp)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''), 120), coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'whatsapp',''), 30))
  on conflict (id) do nothing;

  for _inv in select * from public.staff_invitations where lower(email) = lower(new.email) and accepted_at is null loop
    insert into public.user_roles (user_id, role) values (new.id, _inv.role) on conflict do nothing;
    insert into public.property_memberships (user_id, property_id, status, decided_by, decided_at)
    values (new.id, _inv.property_id, 'approved', _inv.invited_by, now())
    on conflict (user_id, property_id) do update set status = 'approved', decided_at = now();
    update public.staff_invitations set accepted_at = now() where id = _inv.id;
    _has_inv := true;
  end loop;
  if _has_inv then return new; end if;

  _code := upper(trim(coalesce(new.raw_user_meta_data->>'property_code','')));
  if _code <> '' then
    select id into _prop_id from public.properties where upper(code) = _code and not is_demo;
    if _prop_id is not null then
      insert into public.user_roles (user_id, role) values (new.id, 'penghuni') on conflict do nothing;
      insert into public.property_memberships (user_id, property_id, requested_room, status)
      values (new.id, _prop_id, left(trim(coalesce(new.raw_user_meta_data->>'room_number','')), 20), 'pending')
      on conflict (user_id, property_id) do nothing;
    end if;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- RPCs ----------
create or replace function public.check_property_code(_code text)
returns text language sql stable security definer set search_path = public as $$
  select name from public.properties where upper(code) = upper(trim(_code)) and not is_demo
$$;

create or replace function public.join_property(_code text, _room text)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _prop_id uuid;
begin
  if _uid is null then raise exception 'Anda harus masuk terlebih dahulu'; end if;
  if exists (select 1 from public.property_memberships where user_id = _uid and status in ('pending','approved')) then
    raise exception 'Akun Anda sudah terdaftar di sebuah tempat tinggal';
  end if;
  if length(trim(coalesce(_room,''))) = 0 then raise exception 'Nomor kamar wajib diisi'; end if;
  select id into _prop_id from public.properties where upper(code) = upper(trim(_code)) and not is_demo;
  if _prop_id is null then raise exception 'Kode tempat tinggal tidak ditemukan'; end if;
  if not exists (select 1 from public.user_roles where user_id = _uid) then
    insert into public.user_roles (user_id, role) values (_uid, 'penghuni');
  end if;
  insert into public.property_memberships (user_id, property_id, requested_room, status)
  values (_uid, _prop_id, left(trim(_room), 20), 'pending')
  on conflict (user_id, property_id) do update set status = 'pending', requested_room = excluded.requested_room, decided_at = null, decided_by = null;
end $$;

create or replace function public.decide_membership(_membership_id uuid, _approve boolean, _room text)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _m public.property_memberships; _room_no text; _room_id uuid; _actor text; _target text;
begin
  select * into _m from public.property_memberships where id = _membership_id for update;
  if not found or _m.property_id not in (select public.admin_property_ids()) then
    raise exception 'Hanya administrator tempat ini yang dapat memproses pendaftaran';
  end if;
  if _m.status <> 'pending' then raise exception 'Pendaftaran ini sudah diproses'; end if;
  select full_name into _actor from public.profiles where id = _uid;
  select full_name into _target from public.profiles where id = _m.user_id;
  if _approve then
    _room_no := left(trim(coalesce(nullif(trim(coalesce(_room,'')), ''), _m.requested_room)), 20);
    if _room_no = '' then raise exception 'Nomor kamar wajib diisi'; end if;
    insert into public.rooms (property_id, number) values (_m.property_id, _room_no)
    on conflict (property_id, number) do update set number = excluded.number returning id into _room_id;
    update public.property_memberships set status = 'approved', room_id = _room_id, decided_by = _uid, decided_at = now() where id = _m.id;
    insert into public.notifications (user_id, type, title, body)
    values (_m.user_id, 'akun_disetujui', 'Pendaftaran disetujui', 'Akun Anda sudah aktif untuk kamar ' || _room_no || '.');
    insert into public.activity_logs (property_id, actor_id, actor_name, action, previous_status, new_status)
    values (_m.property_id, _uid, coalesce(_actor,''), 'Menyetujui penghuni ' || coalesce(_target,''), 'pending', 'approved');
  else
    update public.property_memberships set status = 'rejected', decided_by = _uid, decided_at = now() where id = _m.id;
    insert into public.activity_logs (property_id, actor_id, actor_name, action, previous_status, new_status)
    values (_m.property_id, _uid, coalesce(_actor,''), 'Menolak pendaftaran ' || coalesce(_target,''), 'pending', 'rejected');
  end if;
end $$;

create or replace function public.list_property_members(_property_id uuid)
returns table (membership_id uuid, user_id uuid, full_name text, email text, whatsapp text, room_number text,
  requested_room text, status public.membership_status, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if _property_id not in (select public.staff_property_ids()) then
    raise exception 'Anda tidak berwenang melihat data ini';
  end if;
  return query
  select m.id, m.user_id, p.full_name, p.email, p.whatsapp, r.number, m.requested_room, m.status,
    case when exists (select 1 from public.user_roles ur where ur.user_id = m.user_id and ur.role = 'admin') then 'admin'
         when exists (select 1 from public.user_roles ur where ur.user_id = m.user_id and ur.role = 'petugas') then 'petugas'
         else 'penghuni' end,
    m.created_at
  from public.property_memberships m
  join public.profiles p on p.id = m.user_id
  left join public.rooms r on r.id = m.room_id
  where m.property_id = _property_id
  order by m.created_at desc, m.id;
end $$;

create or replace function public.invite_staff(_property_id uuid, _email text, _role public.app_role)
returns text language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _mail text := lower(trim(_email)); _existing uuid; _actor text;
begin
  if _property_id not in (select public.admin_property_ids()) then
    raise exception 'Hanya administrator yang dapat menambah petugas';
  end if;
  if _role not in ('admin','petugas') then raise exception 'Peran tidak valid'; end if;
  if _mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(_mail) > 255 then raise exception 'Alamat email tidak valid'; end if;
  select full_name into _actor from public.profiles where id = _uid;
  select id into _existing from public.profiles where lower(email) = _mail limit 1;
  if _existing is not null then
    if exists (select 1 from public.property_memberships where user_id = _existing and property_id <> _property_id and status in ('pending','approved')) then
      raise exception 'Akun ini sudah terdaftar di tempat tinggal lain';
    end if;
    insert into public.user_roles (user_id, role) values (_existing, _role) on conflict do nothing;
    insert into public.property_memberships (user_id, property_id, status, decided_by, decided_at)
    values (_existing, _property_id, 'approved', _uid, now())
    on conflict (user_id, property_id) do update set status = 'approved', decided_by = _uid, decided_at = now();
    insert into public.activity_logs (property_id, actor_id, actor_name, action)
    values (_property_id, _uid, coalesce(_actor,''), 'Menambahkan ' || _mail || ' sebagai ' || _role::text);
    return 'granted';
  end if;
  insert into public.staff_invitations (property_id, email, role, invited_by) values (_property_id, _mail, _role, _uid)
  on conflict (property_id, email) do update set role = excluded.role, invited_by = excluded.invited_by, accepted_at = null;
  insert into public.activity_logs (property_id, actor_id, actor_name, action)
  values (_property_id, _uid, coalesce(_actor,''), 'Mengundang ' || _mail || ' sebagai ' || _role::text);
  return 'invited';
end $$;

create or replace function public.remove_staff(_property_id uuid, _user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _actor text; _target text;
begin
  if _property_id not in (select public.admin_property_ids()) then
    raise exception 'Hanya administrator yang dapat menghapus petugas';
  end if;
  if _user_id = _uid then raise exception 'Anda tidak dapat menghapus akses Anda sendiri'; end if;
  if not exists (select 1 from public.property_memberships where user_id = _user_id and property_id = _property_id) then
    raise exception 'Petugas tidak ditemukan';
  end if;
  select full_name into _actor from public.profiles where id = _uid;
  select full_name into _target from public.profiles where id = _user_id;
  delete from public.user_roles where user_id = _user_id and role in ('admin','petugas');
  delete from public.property_memberships where user_id = _user_id and property_id = _property_id;
  insert into public.activity_logs (property_id, actor_id, actor_name, action)
  values (_property_id, _uid, coalesce(_actor,''), 'Mencabut akses petugas ' || coalesce(_target,''));
end $$;

create or replace function public.register_package(
  _property_id uuid, _tracking_number text, _courier text, _recipient_id uuid, _package_type text,
  _size public.package_size, _condition public.package_condition, _shelf_id uuid, _notes text,
  _received_at timestamptz, _photo_path text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _room uuid;
  _shelf public.storage_shelves;
  _pkg uuid;
  _actor text;
  _tn text := trim(coalesce(_tracking_number,''));
  _cr text := trim(coalesce(_courier,''));
  _at timestamptz := coalesce(_received_at, now());
begin
  if _uid is null or _property_id not in (select public.staff_property_ids()) then
    raise exception 'Anda tidak berwenang mendaftarkan paket di tempat ini';
  end if;
  if length(_tn) < 3 or length(_tn) > 60 then raise exception 'Nomor resi harus 3 sampai 60 karakter'; end if;
  if length(_cr) < 2 or length(_cr) > 40 then raise exception 'Nama ekspedisi tidak valid'; end if;
  if length(trim(coalesce(_package_type,''))) < 2 or length(_package_type) > 40 then raise exception 'Jenis paket tidak valid'; end if;
  if length(coalesce(_notes,'')) > 500 then raise exception 'Catatan maksimal 500 karakter'; end if;
  if _at > now() + interval '5 minutes' then raise exception 'Waktu diterima tidak boleh di masa depan'; end if;

  select room_id into _room from public.property_memberships
  where user_id = _recipient_id and property_id = _property_id and status = 'approved' and room_id is not null;
  if not found then raise exception 'Penerima bukan penghuni aktif di tempat ini'; end if;

  if exists (select 1 from public.packages where property_id = _property_id and courier = _cr and lower(tracking_number) = lower(_tn)) then
    raise exception 'Nomor resi % sudah terdaftar untuk ekspedisi %', _tn, _cr;
  end if;

  select * into _shelf from public.storage_shelves where id = _shelf_id and property_id = _property_id for update;
  if not found then raise exception 'Rak tidak ditemukan'; end if;
  if not _shelf.is_active then raise exception 'Rak % sedang tidak aktif', _shelf.code; end if;
  if not (_size = any (_shelf.supported_sizes)) then raise exception 'Rak % tidak mendukung ukuran paket ini', _shelf.code; end if;
  if _shelf.current_count >= _shelf.max_capacity then raise exception 'Rak % sudah penuh', _shelf.code; end if;

  if _photo_path is not null and _photo_path not like _property_id::text || '/%' then
    raise exception 'Lokasi foto tidak valid';
  end if;

  select full_name into _actor from public.profiles where id = _uid;

  insert into public.packages (property_id, tracking_number, courier, recipient_id, room_id, package_type, size, condition,
    shelf_id, notes, status, received_at, received_by, received_by_name)
  values (_property_id, _tn, _cr, _recipient_id, _room, trim(_package_type), _size, _condition,
    _shelf_id, trim(coalesce(_notes,'')), 'menunggu_pengambilan', _at, _uid, coalesce(_actor,''))
  returning id into _pkg;

  if _photo_path is not null then
    insert into public.package_photos (package_id, storage_path) values (_pkg, _photo_path);
  end if;

  insert into public.package_events (package_id, event_type, title, description, actor_id, sort_order, occurred_at) values
    (_pkg, 'diterima', 'Paket diterima', 'Diterima oleh ' || coalesce(_actor,'petugas'), _uid, 1, _at),
    (_pkg, 'disimpan', 'Paket disimpan', 'Disimpan di rak ' || _shelf.code || ' (' || _shelf.name || ')', _uid, 2, greatest(_at, now())),
    (_pkg, 'notifikasi', 'Penghuni diberi notifikasi', 'Notifikasi dikirim di dalam aplikasi', _uid, 3, greatest(_at, now()));

  insert into public.notifications (user_id, type, title, body, package_id)
  values (_recipient_id, 'paket_baru', 'Paket baru diterima', 'Paket ' || _cr || ' (' || _tn || ') sudah tersimpan di rak ' || _shelf.code || '.', _pkg);

  insert into public.activity_logs (property_id, actor_id, actor_name, action, package_id, package_ref, previous_status, new_status)
  values (_property_id, _uid, coalesce(_actor,''), 'Mendaftarkan paket masuk', _pkg, _cr || ' ' || _tn, null, 'menunggu_pengambilan');

  return _pkg;
end $$;

create or replace function public.update_package_status(_package_id uuid, _new_status public.package_status, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid := auth.uid(); _p public.packages; _actor text; _title text; _ntitle text;
begin
  select * into _p from public.packages where id = _package_id for update;
  if not found or _p.property_id not in (select public.staff_property_ids()) then
    raise exception 'Anda tidak berwenang mengubah paket ini';
  end if;
  if _new_status not in ('bermasalah','dikembalikan','menunggu_pengambilan') then
    raise exception 'Perubahan status ini tidak diizinkan';
  end if;
  if _p.status = _new_status then raise exception 'Paket sudah berstatus tersebut'; end if;
  if _p.status in ('sudah_diambil','dikembalikan') then raise exception 'Paket yang sudah selesai tidak dapat diubah'; end if;
  if length(coalesce(_note,'')) > 300 then raise exception 'Catatan maksimal 300 karakter'; end if;
  select full_name into _actor from public.profiles where id = _uid;
  _title := case _new_status when 'bermasalah' then 'Paket ditandai bermasalah'
    when 'dikembalikan' then 'Paket dikembalikan ke ekspedisi' else 'Paket kembali menunggu pengambilan' end;
  _ntitle := case _new_status when 'bermasalah' then 'Paket Anda perlu perhatian'
    when 'dikembalikan' then 'Paket dikembalikan' else 'Paket siap diambil' end;
  update public.packages set status = _new_status where id = _p.id;
  insert into public.package_events (package_id, event_type, title, description, actor_id, sort_order)
  values (_p.id, _new_status::text, _title, trim(coalesce(_note,'')), _uid, 10);
  insert into public.notifications (user_id, type, title, body, package_id)
  values (_p.recipient_id, 'status_paket', _ntitle, 'Paket ' || _p.courier || ' (' || _p.tracking_number || '): ' || _title || '.', _p.id);
  insert into public.activity_logs (property_id, actor_id, actor_name, action, package_id, package_ref, previous_status, new_status)
  values (_p.property_id, _uid, coalesce(_actor,''), _title, _p.id, _p.courier || ' ' || _p.tracking_number, _p.status::text, _new_status::text);
end $$;

create or replace function public.get_property_stats(_property_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare _tz text; _today date; _res jsonb;
begin
  if _property_id not in (select public.staff_property_ids()) then
    raise exception 'Anda tidak berwenang melihat data ini';
  end if;
  select timezone into _tz from public.properties where id = _property_id;
  _today := (now() at time zone _tz)::date;
  select jsonb_build_object(
    'total', (select count(*) from public.packages p where p.property_id = _property_id),
    'waiting', (select count(*) from public.packages p where p.property_id = _property_id and p.status in ('diterima','menunggu_pengambilan')),
    'collected', (select count(*) from public.packages p where p.property_id = _property_id and p.status = 'sudah_diambil'),
    'problem', (select count(*) from public.packages p where p.property_id = _property_id and p.status = 'bermasalah'),
    'returned', (select count(*) from public.packages p where p.property_id = _property_id and p.status = 'dikembalikan'),
    'today_in', (select count(*) from public.packages p where p.property_id = _property_id and (p.received_at at time zone _tz)::date = _today),
    'today_collected', (select count(*) from public.packages p where p.property_id = _property_id and p.collected_at is not null and (p.collected_at at time zone _tz)::date = _today),
    'over_3_days', (select count(*) from public.packages p where p.property_id = _property_id and p.status in ('diterima','menunggu_pengambilan') and p.received_at < now() - interval '3 days'),
    'residents', (select count(*) from public.property_memberships m where m.property_id = _property_id and m.status = 'approved'
        and not exists (select 1 from public.user_roles ur where ur.user_id = m.user_id and ur.role in ('admin','petugas'))),
    'pending_residents', (select count(*) from public.property_memberships m where m.property_id = _property_id and m.status = 'pending'),
    'staff', (select count(*) from public.property_memberships m where m.property_id = _property_id and m.status = 'approved'
        and exists (select 1 from public.user_roles ur where ur.user_id = m.user_id and ur.role in ('admin','petugas'))),
    'capacity_total', (select coalesce(sum(s.max_capacity),0) from public.storage_shelves s where s.property_id = _property_id and s.is_active),
    'capacity_used', (select coalesce(sum(s.current_count),0) from public.storage_shelves s where s.property_id = _property_id and s.is_active),
    'avg_wait_hours', (select round((avg(extract(epoch from (p.collected_at - p.received_at))) / 3600)::numeric, 1) from public.packages p
        where p.property_id = _property_id and p.status = 'sudah_diambil' and p.collected_at is not null),
    'arrivals_7d', (select coalesce(jsonb_agg(jsonb_build_object('date', d.day, 'count',
        (select count(*) from public.packages p where p.property_id = _property_id and (p.received_at at time zone _tz)::date = d.day)) order by d.day), '[]'::jsonb)
        from (select generate_series(_today - 6, _today, interval '1 day')::date as day) d),
    'couriers', (select coalesce(jsonb_agg(jsonb_build_object('courier', c.courier, 'count', c.n) order by c.n desc, c.courier), '[]'::jsonb)
        from (select p.courier, count(*) as n from public.packages p where p.property_id = _property_id group by p.courier) c)
  ) into _res;
  return _res;
end $$;

-- ---------- function privileges ----------
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.staff_property_ids() from public, anon;
revoke execute on function public.admin_property_ids() from public, anon;
revoke execute on function public.member_property_ids(boolean) from public, anon;
revoke execute on function public.join_property(text, text) from public, anon;
revoke execute on function public.decide_membership(uuid, boolean, text) from public, anon;
revoke execute on function public.list_property_members(uuid) from public, anon;
revoke execute on function public.invite_staff(uuid, text, public.app_role) from public, anon;
revoke execute on function public.remove_staff(uuid, uuid) from public, anon;
revoke execute on function public.register_package(uuid, text, text, uuid, text, public.package_size, public.package_condition, uuid, text, timestamptz, text) from public, anon;
revoke execute on function public.update_package_status(uuid, public.package_status, text) from public, anon;
revoke execute on function public.get_property_stats(uuid) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_shelf_counts() from public, anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.staff_property_ids() to authenticated, service_role;
grant execute on function public.admin_property_ids() to authenticated, service_role;
grant execute on function public.member_property_ids(boolean) to authenticated, service_role;
grant execute on function public.join_property(text, text) to authenticated;
grant execute on function public.decide_membership(uuid, boolean, text) to authenticated;
grant execute on function public.list_property_members(uuid) to authenticated;
grant execute on function public.invite_staff(uuid, text, public.app_role) to authenticated;
grant execute on function public.remove_staff(uuid, uuid) to authenticated;
grant execute on function public.register_package(uuid, text, text, uuid, text, public.package_size, public.package_condition, uuid, text, timestamptz, text) to authenticated;
grant execute on function public.update_package_status(uuid, public.package_status, text) to authenticated;
grant execute on function public.get_property_stats(uuid) to authenticated;
grant execute on function public.check_property_code(text) to anon, authenticated;

-- ---------- private photo storage rules ----------
create policy "Staff upload package photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'package-photos' and (storage.foldername(name))[1] in (select x::text from public.staff_property_ids() x));
create policy "Staff or recipient read package photos" on storage.objects for select to authenticated
  using (bucket_id = 'package-photos' and (
    (storage.foldername(name))[1] in (select x::text from public.staff_property_ids() x)
    or name in (select storage_path from public.package_photos)));
create policy "Staff delete package photos" on storage.objects for delete to authenticated
  using (bucket_id = 'package-photos' and (storage.foldername(name))[1] in (select x::text from public.staff_property_ids() x));

-- ---------- demo property ----------
insert into public.properties (id, name, code, address, timezone, is_demo)
values ('00000000-0000-4000-8000-000000000001', 'Kost Harmoni Makassar', 'DEMO-HARMONI', 'Jl. Perintis Kemerdekaan, Makassar (data fiktif)', 'Asia/Makassar', true);
insert into public.storage_shelves (property_id, code, name, max_capacity, supported_sizes, is_active) values
  ('00000000-0000-4000-8000-000000000001', 'A1', 'Rak Kecil Atas', 10, '{kecil}', true),
  ('00000000-0000-4000-8000-000000000001', 'A2', 'Rak Kecil Bawah', 10, '{kecil}', true),
  ('00000000-0000-4000-8000-000000000001', 'B1', 'Rak Tengah Kiri', 8, '{kecil,sedang}', true),
  ('00000000-0000-4000-8000-000000000001', 'B2', 'Rak Tengah Kanan', 8, '{kecil,sedang}', true),
  ('00000000-0000-4000-8000-000000000001', 'C1', 'Rak Sedang', 6, '{sedang}', true),
  ('00000000-0000-4000-8000-000000000001', 'C2', 'Rak Sedang dan Besar', 6, '{sedang,besar}', true),
  ('00000000-0000-4000-8000-000000000001', 'D1', 'Rak Lantai Besar', 4, '{besar}', true),
  ('00000000-0000-4000-8000-000000000001', 'D2', 'Rak Cadangan', 4, '{besar}', false);
