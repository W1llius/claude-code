-- LocalPulse — initial schema
-- Run with `supabase db push` or paste into the Supabase SQL editor.
-- Every table has Row Level Security enabled. Tables without policies are only
-- reachable with the service role key (server-side code).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text check (char_length(full_name) <= 120),
  role text not null default 'customer' check (role in ('customer', 'admin')),
  locale text not null default 'lt' check (locale in ('lt', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, locale)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 120),
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'lt' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- A user may not promote themselves. Only an admin, the service role or a
-- database owner (SQL editor) may change `role`.
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and not public.is_admin()
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Not allowed to change role';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- businesses & membership
-- ---------------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (char_length(category) <= 60),
  city text not null check (char_length(city) <= 80),
  website text check (char_length(website) <= 300),
  contact_email text check (char_length(contact_email) <= 200),
  google_profile_url text check (char_length(google_profile_url) <= 500),
  google_review_url text check (char_length(google_review_url) <= 500),
  is_healthcare boolean not null default false,
  stripe_customer_id text unique,
  onboarding_completed boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger businesses_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

-- Billing identifiers can only be set by the server (service role).
create or replace function public.guard_business_billing()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stripe_customer_id is distinct from old.stripe_customer_id
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'stripe_customer_id is managed by the server';
  end if;
  return new;
end;
$$;
create trigger businesses_guard_billing before update on public.businesses
  for each row execute function public.guard_business_billing();

create or replace function public.guard_business_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stripe_customer_id is not null and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'stripe_customer_id is managed by the server';
  end if;
  return new;
end;
$$;
create trigger businesses_guard_insert before insert on public.businesses
  for each row execute function public.guard_business_insert();

create table public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'manager', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index business_members_user_idx on public.business_members (user_id);

create or replace function public.is_business_member(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_business(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = auth.uid() and role in ('owner', 'manager')
  ) or public.is_admin();
$$;

create or replace function public.is_business_owner(p_business_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = auth.uid() and role = 'owner'
  );
$$;

-- The creator of a business automatically becomes its owner.
create or replace function public.handle_new_business()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into public.business_members (business_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger on_business_created after insert on public.businesses
  for each row execute function public.handle_new_business();

create table public.business_locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  address text check (char_length(address) <= 200),
  city text check (char_length(city) <= 80),
  google_profile_url text check (char_length(google_profile_url) <= 500),
  google_review_url text check (char_length(google_review_url) <= 500),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index business_locations_business_idx on public.business_locations (business_id);

-- ---------------------------------------------------------------------------
-- reviews & responses
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  location_id uuid references public.business_locations (id) on delete set null,
  source text not null default 'manual' check (source in ('manual', 'csv', 'google')),
  external_id text check (char_length(external_id) <= 200),
  author_name text check (char_length(author_name) <= 120),
  rating smallint not null check (rating between 1 and 5),
  content text check (char_length(content) <= 5000),
  review_date date not null,
  response_status text not null default 'pending'
    check (response_status in ('pending', 'drafted', 'approved', 'responded')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (business_id, source, external_id)
);
create index reviews_business_date_idx on public.reviews (business_id, review_date desc);

create table public.review_responses (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  tone text not null default 'professional'
    check (tone in ('professional', 'friendly', 'formal', 'concise', 'apologetic')),
  language text not null default 'lt' check (language in ('lt', 'en')),
  status text not null default 'draft' check (status in ('draft', 'approved', 'published')),
  generated_by text not null default 'human' check (generated_by in ('ai', 'human')),
  created_by uuid references public.profiles (id) on delete set null,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index review_responses_review_idx on public.review_responses (review_id);
create index review_responses_business_idx on public.review_responses (business_id);
create trigger review_responses_updated_at before update on public.review_responses
  for each row execute function public.set_updated_at();

-- A response cannot be published without prior human approval.
create or replace function public.guard_response_publish()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' and (new.approved_at is null or new.approved_by is null) then
    raise exception 'Response must be approved by a person before publishing';
  end if;
  return new;
end;
$$;
create trigger review_responses_guard before insert or update on public.review_responses
  for each row execute function public.guard_response_publish();

-- ---------------------------------------------------------------------------
-- QR codes, reports, competitors
-- ---------------------------------------------------------------------------
create table public.qr_codes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  target_url text not null check (char_length(target_url) <= 500),
  template text not null default 'table' check (template in ('table', 'counter', 'minimal', 'sticker')),
  fg_color text not null default '#111C17' check (fg_color ~ '^#[0-9A-Fa-f]{6}$'),
  bg_color text not null default '#FFFFFF' check (bg_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text not null default '#A4F5BC' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  headline text check (char_length(headline) <= 80),
  subheadline text check (char_length(subheadline) <= 160),
  logo_data_url text check (char_length(logo_data_url) <= 200000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index qr_codes_business_idx on public.qr_codes (business_id);
create trigger qr_codes_updated_at before update on public.qr_codes
  for each row execute function public.set_updated_at();

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  kind text not null default 'generated' check (kind in ('generated', 'manual')),
  data jsonb not null default '{}'::jsonb,
  notes text check (char_length(notes) <= 5000),
  recommendations text check (char_length(recommendations) <= 5000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);
create index reports_business_idx on public.reports (business_id, period_end desc);

create table public.competitors (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  google_profile_url text check (char_length(google_profile_url) <= 500),
  rating numeric(2, 1) check (rating between 1 and 5),
  review_count integer check (review_count >= 0),
  observed_on date not null default current_date,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index competitors_business_idx on public.competitors (business_id);

-- ---------------------------------------------------------------------------
-- Billing & usage
-- ---------------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  stripe_subscription_id text not null unique,
  stripe_customer_id text not null,
  stripe_price_id text,
  plan text not null check (plan in ('starter', 'growth', 'pro')),
  status text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_business_idx on public.subscriptions (business_id);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table public.usage_limits (
  business_id uuid not null references public.businesses (id) on delete cascade,
  period text not null check (period ~ '^\d{4}-\d{2}$'),
  ai_drafts_used integer not null default 0 check (ai_drafts_used >= 0),
  ai_drafts_limit integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (business_id, period)
);

create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Leads, support, CRM
-- ---------------------------------------------------------------------------
create table public.audit_requests (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 2 and 120),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  email text not null check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  city text check (char_length(city) <= 80),
  website text check (char_length(website) <= 300),
  google_profile_url text check (char_length(google_profile_url) <= 500),
  message text check (char_length(message) <= 2000),
  consent boolean not null check (consent),
  locale text not null default 'lt',
  status text not null default 'new' check (status in ('new', 'in_progress', 'completed', 'rejected')),
  admin_notes text check (char_length(admin_notes) <= 5000),
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  name text check (char_length(name) <= 120),
  email text not null check (char_length(email) <= 200),
  subject text not null check (char_length(subject) between 3 and 160),
  message text not null check (char_length(message) between 10 and 5000),
  source text not null default 'app' check (source in ('app', 'contact')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  admin_reply text check (char_length(admin_reply) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_business_idx on public.support_tickets (business_id);
create trigger support_tickets_updated_at before update on public.support_tickets
  for each row execute function public.set_updated_at();

create table public.sales_leads (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 2 and 120),
  city text check (char_length(city) <= 80),
  industry text check (char_length(industry) <= 80),
  public_email text check (char_length(public_email) <= 200),
  website text check (char_length(website) <= 300),
  source_url text check (char_length(source_url) <= 500),
  legal_entity_status text not null default 'unverified'
    check (legal_entity_status in ('unverified', 'verified', 'not_found')),
  outreach_status text not null default 'not_contacted'
    check (outreach_status in ('not_contacted', 'contacted', 'replied', 'interested', 'not_interested', 'converted')),
  opted_out boolean not null default false,
  follow_up_date date,
  notes text check (char_length(notes) <= 5000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger sales_leads_updated_at before update on public.sales_leads
  for each row execute function public.set_updated_at();

create table public.outreach_suppression (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) <= 200),
  reason text check (char_length(reason) <= 300),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.service_tasks (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 200),
  description text check (char_length(description) <= 2000),
  kind text not null default 'other'
    check (kind in ('review_responses', 'profile_optimization', 'report', 'onboarding', 'other')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  due_date date,
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger service_tasks_updated_at before update on public.service_tasks
  for each row execute function public.set_updated_at();

create table public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  business_id uuid references public.businesses (id) on delete set null,
  action text not null check (char_length(action) <= 80),
  entity_type text check (char_length(entity_type) <= 40),
  entity_id text check (char_length(entity_id) <= 80),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_business_idx on public.activity_logs (business_id, created_at desc);
create index activity_logs_created_idx on public.activity_logs (created_at desc);

-- Google Business Profile connection (feature-flagged). Tokens are stored
-- encrypted by the application and are only readable with the service role.
create table public.google_connections (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  google_account_id text,
  google_location_name text,
  refresh_token_encrypted text,
  status text not null default 'connected' check (status in ('connected', 'revoked', 'error')),
  connected_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);

-- ---------------------------------------------------------------------------
-- Service-role functions
-- ---------------------------------------------------------------------------
create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update set
    count = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.count + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

create or replace function public.consume_ai_draft(p_business_id uuid, p_period text, p_limit integer)
returns table (allowed boolean, used integer) language plpgsql security definer set search_path = public as $$
declare
  v_used integer;
begin
  insert into public.usage_limits (business_id, period, ai_drafts_used, ai_drafts_limit)
  values (p_business_id, p_period, 0, p_limit)
  on conflict (business_id, period) do update set ai_drafts_limit = p_limit, updated_at = now();

  update public.usage_limits
     set ai_drafts_used = ai_drafts_used + 1, updated_at = now()
   where business_id = p_business_id and period = p_period and ai_drafts_used < p_limit
  returning ai_drafts_used into v_used;

  if v_used is null then
    select ai_drafts_used into v_used from public.usage_limits
     where business_id = p_business_id and period = p_period;
    return query select false, v_used;
  else
    return query select true, v_used;
  end if;
end;
$$;

create or replace function public.refund_ai_draft(p_business_id uuid, p_period text)
returns void language sql security definer set search_path = public as $$
  update public.usage_limits set ai_drafts_used = greatest(ai_drafts_used - 1, 0)
   where business_id = p_business_id and period = p_period;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.consume_ai_draft(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.refund_ai_draft(uuid, text) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.consume_ai_draft(uuid, text, integer) to service_role;
grant execute on function public.refund_ai_draft(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.business_locations enable row level security;
alter table public.reviews enable row level security;
alter table public.review_responses enable row level security;
alter table public.qr_codes enable row level security;
alter table public.reports enable row level security;
alter table public.competitors enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_limits enable row level security;
alter table public.stripe_events enable row level security;
alter table public.audit_requests enable row level security;
alter table public.support_tickets enable row level security;
alter table public.sales_leads enable row level security;
alter table public.outreach_suppression enable row level security;
alter table public.service_tasks enable row level security;
alter table public.activity_logs enable row level security;
alter table public.google_connections enable row level security;
alter table public.rate_limits enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- businesses
create policy businesses_select on public.businesses for select to authenticated
  using (public.is_business_member(id) or public.is_admin());
create policy businesses_insert on public.businesses for insert to authenticated
  with check (created_by = auth.uid());
create policy businesses_update on public.businesses for update to authenticated
  using (public.can_edit_business(id)) with check (public.can_edit_business(id));
create policy businesses_delete on public.businesses for delete to authenticated
  using (public.is_business_owner(id) or public.is_admin());

-- business_members
create policy members_select on public.business_members for select to authenticated
  using (user_id = auth.uid() or public.is_business_member(business_id) or public.is_admin());
create policy members_write on public.business_members for all to authenticated
  using (public.is_business_owner(business_id) or public.is_admin())
  with check (public.is_business_owner(business_id) or public.is_admin());

-- Generic tenant-scoped tables: members read, owners/managers write.
create policy locations_select on public.business_locations for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy locations_write on public.business_locations for all to authenticated
  using (public.can_edit_business(business_id)) with check (public.can_edit_business(business_id));

create policy reviews_select on public.reviews for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy reviews_write on public.reviews for all to authenticated
  using (public.can_edit_business(business_id)) with check (public.can_edit_business(business_id));

create policy responses_select on public.review_responses for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy responses_write on public.review_responses for all to authenticated
  using (public.can_edit_business(business_id))
  with check (
    public.can_edit_business(business_id)
    and exists (select 1 from public.reviews r where r.id = review_id and r.business_id = review_responses.business_id)
  );

create policy qr_select on public.qr_codes for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy qr_write on public.qr_codes for all to authenticated
  using (public.can_edit_business(business_id)) with check (public.can_edit_business(business_id));

create policy reports_select on public.reports for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy reports_insert on public.reports for insert to authenticated
  with check (public.can_edit_business(business_id));
create policy reports_delete on public.reports for delete to authenticated
  using (public.can_edit_business(business_id));

create policy competitors_select on public.competitors for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy competitors_write on public.competitors for all to authenticated
  using (public.can_edit_business(business_id)) with check (public.can_edit_business(business_id));

-- Billing data is written by the Stripe webhook (service role) only.
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());
create policy usage_select on public.usage_limits for select to authenticated
  using (public.is_business_member(business_id) or public.is_admin());

-- Audit requests are inserted by the server (service role) and read by admins.
create policy audit_requests_admin on public.audit_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy tickets_select on public.support_tickets for select to authenticated
  using (user_id = auth.uid() or (business_id is not null and public.is_business_member(business_id)) or public.is_admin());
create policy tickets_insert on public.support_tickets for insert to authenticated
  with check (
    user_id = auth.uid() and source = 'app' and status = 'open' and admin_reply is null
    and (business_id is null or public.is_business_member(business_id))
  );
create policy tickets_admin_update on public.support_tickets for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy tickets_admin_delete on public.support_tickets for delete to authenticated
  using (public.is_admin());

create policy leads_admin on public.sales_leads for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy suppression_admin on public.outreach_suppression for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy tasks_select on public.service_tasks for select to authenticated
  using (public.is_admin() or (business_id is not null and public.is_business_member(business_id)));
create policy tasks_admin_write on public.service_tasks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy logs_select on public.activity_logs for select to authenticated
  using (public.is_admin() or (business_id is not null and public.is_business_member(business_id)));
create policy logs_insert on public.activity_logs for insert to authenticated
  with check (actor_id = auth.uid() and (business_id is null or public.is_business_member(business_id) or public.is_admin()));

-- stripe_events, google_connections, rate_limits: no policies (service role only).
