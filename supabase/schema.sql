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

-- 브라우저에서는 이 표를 직접 읽거나 쓸 수 없고, 앱 서버(secret key)만 쓸 수 있다.
alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select, insert, update, delete on public.products to service_role;
