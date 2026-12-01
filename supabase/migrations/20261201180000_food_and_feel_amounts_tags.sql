-- ============================================
-- Food & Feel: how much was eaten, and a few quick notes about the day
-- ============================================
-- Run after 20261130210000_food_and_feel.sql (docs/DATABASE.md). Additive: the
-- table's policies are unchanged (its keeper only), and nothing here is read by an
-- Edge Function or sent to Claude.
--
-- portions: how much of a food, where she said ({ "Garlic": "lot", "Rice": "little" };
--   a food not named was a normal amount). Reactions can depend on the amount.
-- tags: quick notes the trigger finder weighs (src/lib/triggers.js): took something for
--   the pain (its readings are left out for a few hours), slept badly, a stressful day,
--   her period (each looked at like a habit).

alter table public.feel_entries
  add column portions jsonb not null default '{}' check (jsonb_typeof(portions) = 'object' and length(portions::text) <= 4000),
  add column tags text[] not null default '{}' check (coalesce(array_length(tags, 1), 0) <= 10 and tags <@ array['meds', 'sleep', 'stress', 'period']::text[]);

-- An entry may now hold only a tag ("slept badly"), so "holds something" counts tags too.
-- (The first migration's unnamed table check is named feel_entries_check by Postgres.)
alter table public.feel_entries drop constraint if exists feel_entries_check;
alter table public.feel_entries add constraint feel_entries_holds_something
  check (coalesce(array_length(foods, 1), 0) > 0 or pain is not null or coalesce(length(note), 0) > 0 or coalesce(array_length(tags, 1), 0) > 0);
