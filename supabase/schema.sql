-- Supabase 화면의 SQL Editor에 이 파일 내용을 전부 붙여 넣고 Run을 누르세요.
-- 여러 번 실행해도 이미 저장한 제품은 지워지지 않습니다.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  brand text not null default '',
  category text not null check (
    category in ('클렌징', '토너', '세럼', '로션', '크림', '선크림', '기타')
  ),
  -- 클렌징 제품에만 쓴다
  cleanser_type text check (
    cleanser_type in ('오일', '밤', '폼', '젤', '워터', '밀크')
  ),
  ingredients text[] not null default '{}',
  actives text[] not null default '{}',
  -- 제형 점수 1~5. 모르면 비워 둔다.
  viscosity smallint check (viscosity between 1 and 5),
  moisture smallint check (moisture between 1 and 5),
  weight smallint check (weight between 1 and 5),
  estimated boolean not null default false,
  image_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 3~4단계에서 추가: AI가 정보를 찾은 웹 페이지 주소, 광고 성분
alter table public.products
  add column if not exists source_urls text[] not null default '{}',
  -- 광고에서 앞세우는 성분과 공개된 함량
  add column if not exists concepts jsonb not null default '[]',
  -- 선반에 그릴 용기 모습
  add column if not exists look jsonb,
  -- 유통기한. 모르면 비워 둔다.
  add column if not exists expires_on date;

-- 브라우저에서는 이 표를 직접 읽거나 쓸 수 없고, 앱 서버(secret key)만 쓸 수 있다.
alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select, insert, update, delete on public.products to service_role;

-- 5단계에서 추가: 액티브마다 사용자가 정한 사용 간격
create table if not exists public.active_settings (
  active_name text primary key,
  min_interval_days smallint not null check (min_interval_days between 1 and 60),
  note text not null default ''
);

-- 제품을 한 번 쓸 때마다 한 줄. 제품을 화장대에서 빼도 기록은 남는다.
create table if not exists public.product_uses (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  time text not null check (time in ('am', 'pm')),
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  -- 쓸 때 들어 있던 액티브
  actives text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (date, time, product_id)
);

alter table public.active_settings enable row level security;
alter table public.product_uses enable row level security;
revoke all on public.active_settings, public.product_uses from anon, authenticated;
grant select, insert, update, delete on public.active_settings, public.product_uses to service_role;

-- 7단계에서 추가: 하루에 한 줄. 바른 제품은 product_uses 에 따로 있다.
create table if not exists public.daily_logs (
  date date primary key,
  -- 루틴을 고를 때의 피부 상태
  skin_states text[] not null default '{}',
  -- 그날 아침에 일어났을 때의 피부
  morning text check (morning in ('good', 'normal', 'bad'))
);

-- 피드백 추가: 그날 처음 고른 피부 상태. 전날 바른 제품에 대한 피드백으로 쓴다.
-- 전에 쓰던 morning 칸은 옛 기록을 읽을 때만 쓴다.
alter table public.daily_logs
  add column if not exists feedback text[] not null default '{}';

alter table public.daily_logs enable row level security;
revoke all on public.daily_logs from anon, authenticated;
grant select, insert, update, delete on public.daily_logs to service_role;

-- 8단계에서 추가: 예시 화장대를 구경하며 바꾼 내용. 내 제품과 기록은 여기에 섞이지 않는다.
-- 하루가 지나면 앱이 지운다.
create table if not exists public.example_rows (
  space_id uuid not null,
  table_name text not null,
  date date not null,
  rows jsonb not null,
  primary key (space_id, table_name)
);

alter table public.example_rows enable row level security;
revoke all on public.example_rows from anon, authenticated;
grant select, insert, update, delete on public.example_rows to service_role;

-- 조사 Agent 추가: 성분마다 찾아 둔 논문 근거
create table if not exists public.ingredient_evidence (
  ingredient text primary key,
  -- 성분표에 적히는 다른 이름
  aliases text[] not null default '{}',
  -- 비어 있으면 찾아봤지만 맞는 논문이 없었던 것이다
  papers jsonb not null default '[]',
  queries text[] not null default '{}',
  searched_at date not null
);

-- 조사 Agent가 한 일의 기록. 무엇을 찾고 왜 멈췄는지 다시 볼 수 있다.
create table if not exists public.agent_runs (
  id uuid primary key,
  started_at timestamptz not null,
  product text not null,
  outcome text not null,
  steps jsonb not null default '[]',
  handover text[] not null default '{}',
  used jsonb not null,
  model text not null
);

alter table public.ingredient_evidence enable row level security;
alter table public.agent_runs enable row level security;
revoke all on public.ingredient_evidence, public.agent_runs from anon, authenticated;
grant select, insert, update, delete on public.ingredient_evidence, public.agent_runs to service_role;
