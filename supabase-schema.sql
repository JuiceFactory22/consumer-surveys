-- Run this in your Supabase SQL editor

create table reviewers (
  id uuid default gen_random_uuid() primary key,
  first_name text not null,
  phone text not null unique,
  zip_code text not null,
  lat double precision,
  lng double precision,
  status text default 'active' check (status in ('active', 'paid', 'suspended')),
  created_at timestamptz default now()
);

create table review_links (
  id uuid default gen_random_uuid() primary key,
  business_name text not null,
  url text not null,
  zip_code text,
  lat double precision,
  lng double precision,
  active boolean default true,
  created_at timestamptz default now()
);

create table submissions (
  id uuid default gen_random_uuid() primary key,
  reviewer_id uuid references reviewers(id) on delete cascade,
  screenshot_urls text[] not null,
  screenshot_count int default 5,
  status text default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  reviewer_email text,
  tremendous_payment_id text,
  created_at timestamptz default now(),
  paid_at timestamptz
);

-- Storage bucket for screenshots (run in Supabase dashboard > Storage)
-- Create a bucket named "screenshots" and set it to private

-- RLS: disable for now, use service role key from server only
alter table reviewers disable row level security;
alter table review_links disable row level security;
alter table submissions disable row level security;
