# AI Baby Book — Feature Plan

> Yarn Trails Plus: emotional payoff (stories, flip-book, voice, HD photos). Basic: recording habit free forever.

**Status:** Shipped (v2 UI + pipeline stubs)  
**Last updated:** July 2026

---

## Product principle

**Free = the recording habit.** Milestone tracking, captions, and community browse stay free.  
**Paid = the magic rendering.** Gate AI stories (after 5 free), flip-book themes, voice clone, HD uploads, export, print, and viewer seats.

Editorial/travel/shopping/assistant perks remain bundled in **Plus** (layered model).

---

## Look (Daybreak, in lilac)

The baby book uses the site's Daybreak look — warm paper, white cards, plum ink and buttons — with **lilac** as its own hue for labels, links and the selected thing. The earlier dark "twilight" shell with a starfield is gone: it read as a different product. Today links to the book through its one plum card (`BookPortal.jsx`).

| Element | Spec |
|---------|------|
| Route | `/baby/book/:tab` — tabs: `home`, `stories`, `ideas`, `book`, `family`. Stories keeps the first-year chapter in the query: `/baby/book/stories?month=1..12`. Missing or invalid `month` writes the default chapter (current age, capped at 12; Month 6 with no age). |
| Prototype | [`docs/prototypes/baby-book.html`](prototypes/baby-book.html) (self-contained stakeholder demo) |
| Styles | [`src/styles/baby-book.css`](../src/styles/baby-book.css) — scoped under `.baby-book-shell` |
| Headings | **Bricolage Grotesque** 700, upright (`--book-font-heading`) — the site's display face |
| Story voice | **Newsreader**, often italic (`--book-font-display`) — story text, chapter quotes, blessings, the album title and the book's own pages only |
| Body type | **Manrope**, 14px minimum for anything a parent has to read |
| Background | Warm paper with a soft lilac and peach wash at the top. No starfield |
| Cards | White, 24px radius, hairline border, soft shadow (`.baby-book-glass`). Lilac tint marks the selected or current thing |
| Icons | Phosphor in a 44px tile in a job's hue (`.baby-book-tile--gold/coral/lilac/mint/rose/sky`). No emoji |
| Buttons | Pills, 48px tall; primary is plum with white text, secondary is lilac tint. Gold marks Plus |
| Tab bar | Home · Stories · Ideas · Flipbook · Family. Phone: five equal tabs, icon above the label, so Flipbook and Family stay on screen. From 960px: a centered row under the title. |
| Wide screens | Content column widens to 960px; months go four across |
| Plus gate | While `PLUS_PROMO_OPEN` is on, gates stay closed. The open promo is explained only on the Plus page. Paid Plus checkout is unchanged. |
| 3D album | The viewer in `src/book/albumHtml.js` is its own document (also the downloadable copy) and keeps its dark stage; it sits in a rounded frame |

Entry CTA: **My Baby** → “Open baby book” band → `/baby/book/home`.

---

## Tiers

While the promo is on, Basic accounts can use the Plus column. The table below is the paid product after the promo ends.

| | Basic (free) | Plus |
|---|--------------|------|
| Milestone tracking + captions | Unlimited | Unlimited |
| Monthly album photos | 2/month, 2D | Unlimited HD |
| AI stories | 5 ever (full quality) | Unlimited, 12 languages, folk-tale mode |
| Voice clone narration | — | Parent + grandparent invite |
| Voice notes | 3 × 30s | Unlimited |
| Flip-book | 2D preview + watermark | Full 3D parallax (+ pop-up/snow-globe stubs) |
| AI photo-book ideas | Preview cards | One-tap generate |
| 4K export | — | Yes |
| Print | Full price | 20% off + free shipping + sealed capsule page |
| Viewer seats | — | 2 |
| Editorial perks | Teaser | Full |

---

## Universal native-language storytelling

Three layers (Stories tab):

1. **Language** — 12 locales in [`src/constants/storyLanguages.js`](../src/constants/storyLanguages.js). Live switch demo via `language_variants` jsonb — culturally adapted, not translated.
2. **Voice** — 60s sample → ElevenLabs clone (Edge Function `clone-voice-profile`). Grandparent invite at `/book/voice-invite/:token` with owner approval gate.
3. **Folk-tale** — Original templates in [`src/data/folkTaleTemplates.js`](../src/data/folkTaleTemplates.js). UI copy: *“Inspired by folk traditions worldwide — an original Yarn Trails story.”*

### Stories tab layout (Story Studio)

Full studio lives at `/baby/book/stories` inside the book shell — **not** on My Baby (ivory surfaces). My Baby shows a sand-band teaser linking to the Stories tab.

Vertical workflow (`.baby-book-studio` in [`baby-book.css`](../src/styles/baby-book.css)):

| Section | Component |
|---------|-----------|
| Selected month | `story/StoryChapterBanner.jsx` — chapter from [`bookChapters.js`](../src/data/bookChapters.js), `?month=`, previous/next (`replace`). Title is **This month's story** when the chapter matches the baby’s age, else **Month N's story**. The month reminder stays on Home, not on this banner. |
| One line | **We’ll write an illustrated story for this month.** |
| Quota | `story/StoryQuotaChip.jsx` — while `PLUS_PROMO_OPEN` is on, **Unlimited stories — promo**. After the promo: five free stories on Basic, then Plus unlimited |
| Generate CTA | `StoryStudio.jsx` — **Generate Month N's story**, immediately under the line, quota-gated via [`useEntitlements`](../src/hooks/useEntitlements.js). A failed save shows **This story could not be saved.** Photos uploaded here use that month as `photo_month`. |
| Change this story | Closed `<details>`. Dream (`story/StoryScenePicker.jsx`), language pills only (`LanguageSwitchDemo.jsx`), narrator and art (`story/StoryPersonaPicker.jsx`), folk tale (`FolkTaleToggle.jsx`), photos (`story/StorySourcePhotos.jsx`). Defaults stay English, Astronaut, gentle, watercolor, and the choices are remembered per child (`yarntrailsStoryChoices`). |
| Preview | After a story exists: `story/StoryPreviewPanel.jsx` + `story/StoryPreviewActions.jsx` — one story, Open in Flipbook. The language picker does not print the pages. |
| Read it in your voice | Closed `<details>`. Three short lines in `story/StoryHowItWorks.jsx`, **Read it aloud**, then `story/StoryVoiceMode.jsx`, `VoiceCloneRecorder.jsx`, `GrandparentInviteFlow.jsx`. |
| History | `story/StoryHistoryList.jsx` — [`useBabyStories`](../src/hooks/useBabyStories.js) |

Demo content: [`storyGeneration.js`](../src/utils/storyGeneration.js) + [`storyScenes.js`](../src/data/storyScenes.js) — scene lines, month-aware pages, persona/art closing, `getFolkBeatLabels()`.

Read aloud: `speechSynthesis` (Storyteller) or [`narrate-story-page`](../supabase/functions/narrate-story-page/index.ts) via [`narrateStory.js`](../src/utils/narrateStory.js) when clone exists.

### Home tab

| Block | Component |
|-------|-----------|
| Hero + stats | `home/BookHomeHero.jsx` — name, month age, memory count |
| What you can do here | Five rows in `BookHomeTab.jsx`, all visible on a phone. Home is the current page. Stories, Ideas, Flipbook, and Family each say how that tab is different and open it. |
| Sync | Signed in: photos, stories, voice messages, and the letter are saved to this account; flipbook edits stay in this browser. Signed out: sign in to keep them on the account; right now they stay in this browser. |
| Reminder | existing banner → `/baby/book/stories?month=N` for the month the baby is in now (capped at 12). A 6-month-old writes month 6. |
| Month list | `home/BookMonthList.jsx` — [`bookChapters.js`](../src/data/bookChapters.js). Tap opens Stories for that month. Phone: a 3×4 grid of compact tiles. From 960px: four columns. |

Personalization: [`babyName`](../src/utils/babyName.js) localStorage key + auth profile fallback.

Prototype reference: [`docs/prototypes/yarntrails-v2.html`](prototypes/yarntrails-v2.html)

Entry points: baby book Stories tab · My Baby teaser · [`GuideStoryCta.jsx`](../src/components/book/GuideStoryCta.jsx) → `ROUTES.babyBookTab('stories')`.

---

## AI photo-book ideas (Ideas tab)

**Idea Studio UI:** [`src/components/book/idea-studio/`](../src/components/book/idea-studio/) — hero, photo strip, four editorial collections, per-idea creation modal (photo select, letter, milestones, festival confirm). Metadata in [`src/data/bookIdeasConfig.js`](../src/data/bookIdeasConfig.js). Photos are added on the baby book, not on My Baby. My Baby stays milestones and life firsts.

10 concepts — detection in [`src/utils/bookIdeaDetection.js`](../src/utils/bookIdeaDetection.js):

`sameSpotSeries` · `littleHandsFeet` · `thenAndNow` · `sleepGallery` · `firstTastes` · `letterAt18` · `familyConstellation` · `festivalFirsts` · `growthChart` · `alphabetOfYou`

Edge Function: `generate-book-idea` (layout job stub).

---

## Flipbook

The Flipbook tab plays the same album as `personal/first-year-3d-album.html`. [`src/book/albumHtml.js`](../src/book/albumHtml.js) builds that document, and [`FlipBookViewer.jsx`](../src/components/book/FlipBookViewer.jsx) shows it in the page. It opens on the linen hardcover, then the contents, then the photographs. **Download a copy** saves that same book. The closed cover is how the printed hardcover looks. A private folder still feeds localhost. Without it, the tab uses the first-year months and any monthly album photos.

| Style | What the parent sees |
|-------|--------|
| Printed | Photograph flat on the page. This is the look that starts open. |
| Lifted photo | Under **More styles**. That photograph lifts off a darkened copy. Engine id `parallax`. |
| Standing photo | Under **More styles**. The photograph lifts further off the page. Engine id `popup`. |
| Glass ball | Under **More styles**. The photograph sits in a glass orb. Engine id `snowglobe`. |

The page turn is one engine, [`src/book/engine`](../src/book/engine). The open book eases one sheet for 1.9 seconds. The reel uses the five rigid poses. The phone uses those Y angles and its own X curve, still for 1.9 seconds, with cubic in-out on the native driver. [`src/book/pageFold.js`](../src/book/pageFold.js) keeps the old names and writes the same math into the downloaded album, which has to open with no imports. Until the sheet is edge-on you see the right-hand page. After that you see its back, the next left page, right-reading. There is no crease line and no mirrored text. Going back reverses that. The open book stays a left page and a right page, and each page carries its number.

On a settled page, **Edit page** turns the spread into a slide: drag a photograph, the words, the month, or the name; resize from the corner; add a text line; nudge with the arrow keys. Those positions stay in the browser for that file (`yt-album-pieces`). Reset page clears the two pages on screen. Inside the app the toolbar stays visible while editing and while making a video. **Turn pages** leaves the video. On a phone the controls stack in full-width rows under the book. The downloaded file still hides the toolbar for a full-screen video. The Flipbook tab uses the same column width as the other tabs.

Each spread has a layout from [`src/book/pageLayouts.js`](../src/book/pageLayouts.js): photo and story, story and photo, two facing photographs, two photographs with the words beside them, or a month page. The phone book uses the same five.

Lifted photo, Standing photo, and Glass ball are looks of that same album, not separate books. The downloaded file keeps all three, plus hand turns, a timer, a closing page, and a vertical video for Instagram, WhatsApp, or Facebook. The button is **Make a video**.

A private folder `personal/` (gitignored) feeds this tab on localhost. `personal/album.json` orders photos by capture time. The dev server serves them at `/api/personal-album`. When that folder is absent the route returns `{ pages: [] }` so the book shell does not see a 404. Download writes `personal/first-year-3d-album.html` beside the photos. Those photos are never bundled or deployed. The player itself is part of the app.

Plus books are generated per login. [`src/book/albumStore.js`](../src/book/albumStore.js) is the store: `save(accountId, book)` and `read(accountId)`. The local driver writes `data/books/{accountId}/` (gitignored). `publishBook` in [`scripts/personal-album.mjs`](../scripts/personal-album.mjs) fills that folder with `book.json` and `book.html`. Image files stay beside that HTML; `page.file` is the file name. A Supabase or Vercel Blob driver can replace the local one later if it keeps the same two methods. The local preview account is `local-preview` and only records a manifest, because its HTML has to stay next to the photos.

Depth segmentation: Edge Function `segment-photo-depth` (Replicate when `REPLICATE_API_TOKEN` set). Cache: `book_page_layers` table.

---

## Family tab

- **Letter** — “A letter to open on {name}’s 18th birthday.” Sealed until that birthday for the child and for print. The parent can read, edit, and delete their own letter.
- **Invite someone** — the circle button and the empty Voice blessings state open the same invite. The name starts empty. The count is real people only.
- **Grandparent gift** — $59.99 SKU → Premium page
- **Voice blessings** — `voice_blessings` feed
- **Sibling profiles** — `baby_profiles` table (second child = separate subscription check — future)

Smart reminder: [`src/utils/bookReminders.js`](../src/utils/bookReminders.js) on Home tab.

---

## Story pipeline

```mermaid
sequenceDiagram
  participant UI as StoryStudio
  participant RPC as record_story_generation
  participant EF as generate-baby-story
  participant DB as baby_stories

  UI->>RPC: check quota (Basic only)
  RPC-->>UI: allowed / blocked
  UI->>EF: age, language, folkTemplate
  EF-->>UI: pages + language_variants
  UI->>DB: persist story
  UI->>UI: AnnualTrialOffer if first story
```

**Edge Functions:** `generate-baby-story`, `clone-voice-profile`, `narrate-story-page`, `generate-book-idea`, `segment-photo-depth`, `cleanup-photo`

---

## Database (v2)

Migration: [`supabase/migrations/20250703120000_baby_book_v2.sql`](../supabase/migrations/20250703120000_baby_book_v2.sql)

| Table | Purpose |
|-------|---------|
| `baby_stories` + language columns | Multilingual stories |
| `voice_profiles` | Parent/grandparent voice clones |
| `voice_blessings` | Family voice messages |
| `time_capsules` | Sealed letters |
| `baby_profiles` | Sibling support |
| `book_ideas` | AI concept jobs |
| `book_page_layers` | Depth segmentation cache |

Base tables: [`20250702120000_plus_entitlements.sql`](../supabase/migrations/20250702120000_plus_entitlements.sql)

---

## Trial rule

- **No trial on signup.** New users start as Basic.
- After **first AI story**: offer **7-day Plus trial on annual plan only**.
- Monthly plan: no free trial.

---

## Acceptance criteria (v2)

- [x] `/baby/book` shell with 5 tabs
- [x] Stories: EN → हिन्दी → Español live switch (demo + Edge Function)
- [x] “Tell it as a folk tale” toggle with original templates
- [x] Voice recorder + grandparent invite + approval flow
- [x] Ideas: 10 cards with photo counts from album + first moments
- [x] Flipbook: parallax renderer + More styles (Lifted photo, Standing photo, Glass ball)
- [x] Family: letter for the 18th birthday + gift/print tiers + blessings feed + Invite someone
- [x] Home: monthly reminder + five rows for Home, Stories, Ideas, Flipbook, and Family
- [x] Home: heading, what you can do, sync line, then the month grid (3×4 on a phone)
- [x] Stories: `?month=1..12`, banner, and generate CTA follow the selected chapter
- [x] Stories: scene picker + storyteller/voice toggle + read-aloud
- [x] Flipbook: open spread + page-turn animation
- [x] Ideas/Family v2 card polish
- [x] Stripe checkout creates `memberships.plan=plus` (webhook + unit test)
- [ ] Production ElevenLabs + Replicate API keys wired in deployed env

---

## Code map

| Area | Files |
|------|-------|
| Shell | `src/pages/BabyBook.jsx`, `src/components/book/BabyBookShell.jsx` |
| Home | `BookHomeTab.jsx`, `home/BookHomeHero.jsx`, `home/BookMonthList.jsx` |
| Stories | `StoryStudio.jsx`, `story/*`, `LanguageSwitchDemo.jsx`, `FolkTaleToggle.jsx`, `AnnualTrialOffer.jsx` |
| 3D | `FlipBookViewer.jsx`, `src/book/albumHtml.js` |
| Family | `FamilyCircleTab.jsx`, `FamilyCirclePanel.jsx`, `PrintTierCards.jsx`, `VoiceBlessingsFeed.jsx` |
| Hooks | `useBabyStories.js`, `useVoiceProfiles.js`, `useBookIdeas.js`, `useBabyProfiles.js`, `useMonthlyAlbum.js` |
| Data | `storyLanguages.js`, `storyScenes.js`, `bookChapters.js`, `folkTaleTemplates.js`, `festivalCalendar.js` |
| Tiers | `src/constants/premium.js`, `src/utils/entitlements.js` |
