-- The composed special page: frames, crops, captions, and measurements.
alter table public.book_ideas
  add column if not exists layout jsonb;
