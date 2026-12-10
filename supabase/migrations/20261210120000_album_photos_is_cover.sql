-- One photo per month can be the cover of that month's page in the baby book.
-- Until this runs the app shows the newest photo as the cover and hides the choice.
alter table public.album_photos
  add column if not exists is_cover boolean not null default false;

-- At most one cover per child per month.
create unique index if not exists album_photos_one_cover_per_month
  on public.album_photos (user_id, baby_profile_id, photo_month)
  where is_cover;
