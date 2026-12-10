-- The first-year month (1 to 12) a story was written for, so the baby book's
-- home can show which months already have a story.
-- Stories saved before this stay null: the app shows them without a month.
-- The app saves stories with or without this column, so it is safe to apply
-- before or after the code that uses it.
-- @see docs/ai-baby-book-plan.md

alter table public.baby_stories
  add column if not exists story_month smallint
    check (story_month between 1 and 12);
