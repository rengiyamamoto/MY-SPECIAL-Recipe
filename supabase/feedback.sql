-- MY SPECIAL Recipe: 앱 개선 의견 테이블
-- Supabase 대시보드 → SQL Editor에 붙여 넣고 Run 하세요.
-- 이용자(anon)는 '보내기'만 할 수 있고, 읽기·수정·삭제는 할 수 없어요.
-- 받은 의견은 대시보드 → Table Editor → feedback 에서 운영자만 볼 수 있어요.

create table if not exists public.feedback (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  rating      smallint check (rating between 1 and 5),
  good        text not null default '' check (char_length(good) <= 1000),
  bad         text not null default '' check (char_length(bad) <= 1000),
  contact     text not null default '' check (char_length(contact) <= 100),
  context     jsonb check (context is null or pg_column_size(context) <= 8000),
  app_version text check (char_length(app_version) <= 20),
  constraint feedback_not_empty check (rating is not null or good <> '' or bad <> '')
);

alter table public.feedback enable row level security;

-- 누구나 의견 '보내기'만 가능 (읽기 정책은 만들지 않아서 아무도 API로 읽을 수 없음)
drop policy if exists "anyone can send feedback" on public.feedback;
create policy "anyone can send feedback"
  on public.feedback for insert
  to anon, authenticated
  with check (true);

-- 혹시 모를 노출 방지: anon/authenticated의 읽기·수정·삭제 권한 제거
revoke select, update, delete on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;

-- 스팸 대비: 전체 의견이 1분에 30개를 넘으면 잠시 거절
create or replace function public.feedback_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.feedback where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'too many feedback submissions, try again later';
  end if;
  return new;
end $$;

drop trigger if exists feedback_rate_limit on public.feedback;
create trigger feedback_rate_limit before insert on public.feedback
  for each row execute function public.feedback_rate_limit();
