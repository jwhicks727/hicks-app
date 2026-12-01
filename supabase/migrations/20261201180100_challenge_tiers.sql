-- ============================================
-- The family challenges climb a ladder (src/lib/challenges.js)
-- ============================================
-- The challenges now start small and grow with us: six steps from
-- Hatchlings (one tick each) to Soaring (a perfect week). Where the family
-- is on the ladder is never stored: every device works it out from
-- challenge_runs, whose spec already holds what each run asked, now with its
-- step. Admin's changes to a challenge can now put it on a step (`tier`),
-- and say how many ticks a day each of us needs (`per_day`); the new kinds
-- that only ask for ticks are let in. `level` stays for rows written before.
-- Additive: runs once (a second run errors with "already exists").

alter table public.family_challenges
  add column tier smallint check (tier is null or tier between 1 and 6),
  add column per_day smallint check (per_day is null or per_day between 1 and 20);

alter table public.family_challenges drop constraint family_challenges_kind_check;
alter table public.family_challenges add constraint family_challenges_kind_check
  check (kind is null or kind in ('pool', 'each', 'ticks', 'one-list', 'everyone', 'by-time', 'share', 'firsts', 'sun', 'moon'));
