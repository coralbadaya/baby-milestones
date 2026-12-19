/**
 * Puts a small Baby Book on the test parent so Stories, Ideas, 3D Book,
 * and Family have something to open.
 *
 * Usage: npm run seed:baby-book
 *        node scripts/seed-baby-book-demo.mjs --photos   (only the sample photos)
 * Sign in as the test parent (Test parent on /login), then reload the book.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

function loadDotEnv() {
  const path = resolve(process.cwd(), '.env');
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadDotEnv();

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SUPABASE_TEST_USER_EMAIL || 'nestbean-test-user@mailinator.com';

if (!url || !serviceKey) {
  console.error('Missing VITE_SUPABASE_URL and SUPABASE_SECRET_KEY in .env');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: ws },
});

const MARK = 'Sample ·';
// Each sample photo is the site's own still for that month, stored inline the
// way an upload is, so every Album screen shows a real picture. (An earlier
// hand-made "tiny JPEG" here was not a valid image and showed as broken.)
function monthPhoto(month) {
  const file = resolve(process.cwd(), `public/images/journey/month-${String(month).padStart(2, '0')}.jpg`);
  return `data:image/jpeg;base64,${readFileSync(file).toString('base64')}`;
}

const PHOTOS = [
  { month: 2, caption: `${MARK} Tiny hand on the blanket` },
  { month: 3, caption: `${MARK} First nap in the crib` },
  { month: 4, caption: `${MARK} Footprints after a bath` },
  { month: 5, caption: `${MARK} Sitting up and smiling` },
  { month: 6, caption: `${MARK} Avocado on a spoon` },
  { month: 7, caption: `${MARK} Evening laugh this month` },
];

const STORY_TITLE = `${MARK} Month 7 — A story for your little one`;

const STORY_PAGES = [
  { type: 'opening', text: 'The evening light found a small explorer already on the move.' },
  { type: 'body', text: 'Every corner of the room became a new country, and every laugh was a map.' },
  { type: 'closing', text: 'And so, wrapped in warmth, sleep came softly.' },
];

async function findUserId() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(error.message);
  const user = data?.users?.find((row) => row.email === email);
  if (!user) throw new Error(`No auth user for ${email}. Run npm run seed:test-users first.`);
  return user.id;
}

async function ensureBabies(userId) {
  const { data, error } = await admin
    .from('baby_profiles')
    .select('id, name, birth_date, is_primary')
    .eq('user_id', userId)
    .order('is_primary', { ascending: false });
  if (error) throw new Error(error.message);

  if (!data?.length) {
    const { data: created, error: insertError } = await admin
      .from('baby_profiles')
      .insert({
        user_id: userId,
        name: 'Your baby',
        birth_date: '2026-05-01',
        is_primary: true,
      })
      .select('id, name, birth_date, is_primary')
      .single();
    if (insertError) throw new Error(insertError.message);
    return [created];
  }

  for (const baby of data) {
    if (baby.birth_date) continue;
    const { error: updateError } = await admin
      .from('baby_profiles')
      .update({ birth_date: '2026-05-01' })
      .eq('id', baby.id);
    if (updateError) throw new Error(updateError.message);
    baby.birth_date = '2026-05-01';
  }
  return data;
}

async function replacePhotos(userId, babyId) {
  const { error: deleteError } = await admin
    .from('album_photos')
    .delete()
    .eq('user_id', userId)
    .eq('baby_profile_id', babyId)
    .like('caption', `${MARK}%`);
  if (deleteError) throw new Error(deleteError.message);

  const rows = PHOTOS.map((photo, index) => ({
    user_id: userId,
    baby_profile_id: babyId,
    caption: photo.caption,
    photo_month: photo.month,
    data_url: monthPhoto(photo.month),
    is_hd: true,
    captured_at: new Date(Date.UTC(2026, photo.month, 10 + index, 8, 0, 0)).toISOString(),
  }));
  const { error } = await admin.from('album_photos').insert(rows);
  if (error) throw new Error(error.message);
  return rows.length;
}

async function replaceStory(userId, babyId) {
  const { error: deleteError } = await admin
    .from('baby_stories')
    .delete()
    .eq('user_id', userId)
    .eq('baby_profile_id', babyId)
    .like('title', `${MARK}%`);
  if (deleteError) throw new Error(deleteError.message);

  const { error } = await admin.from('baby_stories').insert({
    user_id: userId,
    baby_profile_id: babyId,
    title: STORY_TITLE,
    pages: STORY_PAGES,
    language: 'hi',
    language_variants: {
      hi: { title: STORY_TITLE, pages: STORY_PAGES },
      en: { title: STORY_TITLE, pages: STORY_PAGES },
    },
    persona: 'gentle',
    art_style: 'watercolor',
  });
  if (error) throw new Error(error.message);
}

async function ensureLetter(userId, babyId) {
  const text = `${MARK} Dear one, this is a practice letter. You can read it, change it, or delete it.`;
  const { data, error } = await admin
    .from('time_capsules')
    .select('id, content_text')
    .eq('user_id', userId)
    .eq('baby_profile_id', babyId);
  if (error) throw new Error(error.message);

  const sample = (data || []).find((row) => String(row.content_text || '').startsWith(MARK));
  if (sample) {
    const { error: updateError } = await admin
      .from('time_capsules')
      .update({ content_text: text })
      .eq('id', sample.id);
    if (updateError) throw new Error(updateError.message);
    return;
  }
  if ((data || []).length > 0) return;

  const { error: insertError } = await admin.from('time_capsules').insert({
    user_id: userId,
    baby_profile_id: babyId,
    content_text: text,
    unlock_at: '2044-05-01T00:00:00.000Z',
    sealed_for_print: true,
  });
  if (insertError) throw new Error(insertError.message);
}

async function ensureCircle(userId, babyId) {
  const { data: profiles, error } = await admin
    .from('voice_profiles')
    .select('id, display_name')
    .eq('owner_user_id', userId)
    .eq('display_name', 'Nani');
  if (error) throw new Error(error.message);

  let profileId = profiles?.[0]?.id;
  if (!profileId) {
    const { data: created, error: insertError } = await admin
      .from('voice_profiles')
      .insert({
        owner_user_id: userId,
        role: 'grandparent',
        display_name: 'Nani',
        language: 'hi',
        status: 'active',
        consent_signed_at: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (insertError) throw new Error(insertError.message);
    profileId = created.id;
  }

  const transcript = `${MARK} मेरी गुड़िया, हमेशा हँसती रहो।`;
  const { data: blessings, error: blessingError } = await admin
    .from('voice_blessings')
    .select('id, transcript')
    .eq('owner_user_id', userId)
    .eq('profile_id', profileId)
    .eq('baby_profile_id', babyId);
  if (blessingError) throw new Error(blessingError.message);

  const existing = (blessings || []).find((row) => String(row.transcript || '').startsWith(MARK));
  if (existing) return;

  const { error: insertError } = await admin.from('voice_blessings').insert({
    profile_id: profileId,
    baby_profile_id: babyId,
    owner_user_id: userId,
    transcript,
    language: 'hi',
  });
  if (insertError) throw new Error(insertError.message);
}

async function main() {
  const userId = await findUserId();
  const babies = await ensureBabies(userId);
  const lines = [];
  const photosOnly = process.argv.includes('--photos');
  for (const baby of babies) {
    const photos = await replacePhotos(userId, baby.id);
    if (photosOnly) {
      lines.push(`  ${baby.name || 'Your baby'} · born ${baby.birth_date} · ${photos} photos`);
      continue;
    }
    await replaceStory(userId, baby.id);
    await ensureLetter(userId, baby.id);
    await ensureCircle(userId, baby.id);
    lines.push(`  ${baby.name || 'Your baby'} · born ${baby.birth_date} · ${photos} photos`);
  }

  console.log(`Baby book sample data is on ${email}`);
  console.log(lines.join('\n'));
  if (!photosOnly) console.log('  Each child: 1 Hindi story, 1 letter, Nani in the circle');
  console.log('Sign in with Test parent on /login, then open /baby/book/home');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
