-- ============================================
-- Food & Feel: what someone ate and how their pain is, theirs alone
-- ============================================
-- Run after 20261115090000_drawing_tapes.sql (docs/DATABASE.md). Additive.
-- Laurie asked for it first; anyone in the family can keep one. It is health
-- information, so it is kept like a journal: every row is readable, writable and
-- removable by its keeper and by no one else. No parent override, no family
-- read, and no Edge Function reads these tables, so nothing here reaches Claude
-- (docs/DECISIONS-LOG.md, 2026-11-30; tests/migrations.test.mjs checks).
--
-- The buttons it offers are learned from these rows on the phone
-- (src/lib/feel.js): a food or a word written often becomes a button by itself,
-- with no new code or migration, and the trigger finder works from them on the
-- phone too. Only what the keeper chose (a button added or taken away, the
-- patterns already read, a test under way) is kept, in feel_settings.prefs.

-- ---- An entry: what was eaten, how the pain is, or both, at a moment -------------------
create table public.feel_entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default public.my_member_id() references public.family_members (id) on delete cascade,
  at timestamptz not null default now(),                -- when it happened (now, or earlier that day)
  on_date date not null,                                -- the day at home it belongs to
  meal text check (meal is null or meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  foods text[] not null default '{}' check (coalesce(array_length(foods, 1), 0) <= 40 and length(array_to_string(foods, '|')) <= 4000),
  pain smallint check (pain is null or pain between 0 and 10),
  words text[] not null default '{}' check (coalesce(array_length(words, 1), 0) <= 30 and length(array_to_string(words, '|')) <= 2000),
  body text[] not null default '{}' check (coalesce(array_length(body, 1), 0) <= 20 and length(array_to_string(body, '|')) <= 1000),
  note text check (note is null or length(note) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- An entry holds something: a food, a pain reading or a note
  check (coalesce(array_length(foods, 1), 0) > 0 or pain is not null or coalesce(length(note), 0) > 0)
);
create index feel_entries_by_time on public.feel_entries (member_id, at desc);
create trigger feel_entries_touch before update on public.feel_entries for each row execute function public.touch_updated_at();

-- ---- The keeper's own choices --------------------------------------------------------
-- { "chips": { "foods": { "pinned": [...], "hidden": [...] }, "words": {...}, "body": {...} },
--   "seen": [patterns already read], "unread": n, "test": { a test under way } }
create table public.feel_settings (
  member_id uuid primary key default public.my_member_id() references public.family_members (id) on delete cascade,
  prefs jsonb not null default '{}' check (jsonb_typeof(prefs) = 'object' and length(prefs::text) <= 20000),
  updated_at timestamptz not null default now()
);
create trigger feel_settings_touch before update on public.feel_settings for each row execute function public.touch_updated_at();

-- ---- Row-level security: the keeper only ---------------------------------------------
alter table public.feel_entries enable row level security;
alter table public.feel_settings enable row level security;

create policy fentries_read on public.feel_entries for select to authenticated using (member_id = (select public.my_member_id()));
create policy fentries_add on public.feel_entries for insert to authenticated with check (member_id = (select public.my_member_id()));
create policy fentries_change on public.feel_entries for update to authenticated using (member_id = (select public.my_member_id())) with check (member_id = (select public.my_member_id()));
create policy fentries_remove on public.feel_entries for delete to authenticated using (member_id = (select public.my_member_id()));

create policy fsettings_read on public.feel_settings for select to authenticated using (member_id = (select public.my_member_id()));
create policy fsettings_add on public.feel_settings for insert to authenticated with check (member_id = (select public.my_member_id()));
create policy fsettings_change on public.feel_settings for update to authenticated using (member_id = (select public.my_member_id())) with check (member_id = (select public.my_member_id()));

-- ---- Grants: signed-in users only, never the anonymous key -----------------------------
revoke all on public.feel_entries, public.feel_settings from anon;
grant select, insert, update, delete on public.feel_entries to authenticated;
grant select, insert, update on public.feel_settings to authenticated;
