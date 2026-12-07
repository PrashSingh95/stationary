create table if not exists store_settings (
  id boolean primary key default true check (id),
  name text not null,
  phone text not null,
  display_phone text not null,
  address text not null,
  hours text not null,
  updated_at timestamptz not null default now()
);

insert into store_settings (id, name, phone, display_phone, address, hours)
values (
  true,
  'BABA PUSTAK BHANDAR',
  '919410676746',
  '+91 94106 76746',
  'Shivpuri Market, Opposite DAV Degree College, Bulandshahr, Uttar Pradesh, India',
  'Mon-Sat, 8:00 AM-8:00 PM'
)
on conflict (id) do nothing;
