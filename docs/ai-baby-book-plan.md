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
| Route | `/baby/book/:tab` — screens: `home`, `stories` (a month), `ideas` (Special pages), `book` (Flipbook), `family`. A month keeps its number in the query: `/baby/book/stories?month=1..12`. Missing or invalid `month` writes the default month (current age, capped at 12; Month 6 with no age). |
| Prototype | [`docs/prototypes/baby-book.html`](prototypes/baby-book.html) (self-contained stakeholder demo) |
| Styles | [`src/styles/baby-book.css`](../src/styles/baby-book.css) — scoped under `.baby-book-shell` |
| Headings | **Bricolage Grotesque** 700, upright (`--book-font-heading`) — the site's display face |
| Story voice | **Newsreader**, often italic (`--book-font-display`) — story text, chapter quotes, blessings, the album title and the book's own pages only |
| Body type | **Manrope**, 14px minimum for anything a parent has to read |
| Background | Warm paper with a soft lilac and peach wash at the top. No starfield |
| Cards | White, 24px radius, hairline border, soft shadow (`.baby-book-glass`). Lilac tint marks the selected or current thing |
| Icons | Phosphor in a 44px tile in a job's hue (`.baby-book-tile--gold/coral/lilac/mint/rose/sky`). No emoji |
| Buttons | Pills, 48px tall; primary is plum with white text, secondary is lilac tint. Gold marks Plus |
| Navigation | **Home is the menu.** There is no tab strip. Home shows the year and three rows (Flipbook, Special pages, Family); every other screen starts with a **‹ Baby book** link and one title. The phone's bottom bar is the app's own. |
| Wide screens | Content column widens to 960px; months go four across |
| Plus gate | While `PLUS_PROMO_OPEN` is on, gates stay closed. The open promo is explained only on the Plus page. Paid Plus checkout is unchanged. |
| 3D album | The viewer in `src/book/albumHtml.js` is its own document (also the downloadable copy) and keeps its dark stage; it sits in a rounded frame |

Entry CTA: **My Baby** → “Open baby book” band → `/baby/book/home`.

**One vocabulary.** The book has 12 months. A month has photos and a story. Extras are special pages. The words chapter, memory and page are not used for a month.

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

Three layers (a month's story):

1. **Language** — 12 locales in [`src/constants/storyLanguages.js`](../src/constants/storyLanguages.js). Live switch demo via `language_variants` jsonb — culturally adapted, not translated.
2. **Voice** — 60s sample → ElevenLabs clone (Edge Function `clone-voice-profile`). Grandparent invite at `/book/voice-invite/:token` with owner approval gate.
3. **Folk-tale** — Original templates in [`src/data/folkTaleTemplates.js`](../src/data/folkTaleTemplates.js). UI copy: *“Inspired by folk traditions worldwide — an original Yarn Trails story.”*

### A month (the Stories screen)

`/baby/book/stories?month=N` is one month of the book: its photos first, then its story. It is reached by tapping a month on Home, or from Home's next step. My Baby shows a sand-band teaser linking to it.

Top to bottom (`.baby-book-studio` in [`baby-book.css`](../src/styles/baby-book.css)):

| Section | Component |
|---------|-----------|
| Title, once | `story/MonthHeader.jsx` — **Month N** (with **· This month** only when the baby's real age says so), the month's title from [`bookChapters.js`](../src/data/bookChapters.js) as the screen's one heading, its caption, and buttons to the months either side (`replace`). |
| Photos | `story/MonthPhotos.jsx` — the photos added to this month (`photo_month`), all of them, and **Add photos**. They are this month's pages in the flipbook. |
| Story | `StoryStudio.jsx` — the quota chip (`story/StoryQuotaChip.jsx`) and one main button, **Write month N's story**, quota-gated via [`useEntitlements`](../src/hooks/useEntitlements.js). Signed out, the button is **Sign in to write month N's story**: a story is saved to an account, so nothing is written first. A failed save shows **This story could not be saved.** |
| The story | When this month has a story (the newest with `story_month = N`, or one just written or picked): `story/StoryPreviewPanel.jsx` shows the saved story in the chosen language, then **Read it aloud**, **Open in Flipbook** and share (`story/StoryPreviewActions.jsx`). The main button becomes the quiet **Write a new story for month N**. |
| Change the style | Closed `<details>` inside the story card. Dream (`story/StoryScenePicker.jsx`), language (`LanguageSwitchDemo.jsx`), narrator and art (`story/StoryPersonaPicker.jsx`), folk tale (`FolkTaleToggle.jsx`). Choices apply to the next story, and are remembered per child (`yarntrailsStoryChoices`). |
| Read it in your voice | Closed `<details>`. One line, then `story/StoryVoiceMode.jsx`, `VoiceCloneRecorder.jsx`, `GrandparentInviteFlow.jsx`. |
| Stories you have written | `story/StoryHistoryList.jsx` — [`useBabyStories`](../src/hooks/useBabyStories.js). A story written for another month opens on that month. |

Demo content: [`storyGeneration.js`](../src/utils/storyGeneration.js) + [`storyScenes.js`](../src/data/storyScenes.js) — scene lines, month-aware pages, persona/art closing, `getFolkBeatLabels()`.

Read aloud: `speechSynthesis` (Storyteller) or [`narrate-story-page`](../supabase/functions/narrate-story-page/index.ts) via [`narrateStory.js`](../src/utils/narrateStory.js) when clone exists.

### Home

Home is the book, and the book's only menu. Nothing on it guesses: with no birth date there is no month marked, no count, and one question.

| Block | Component |
|-------|-----------|
| Title + progress | `home/BookHomeHero.jsx` — **{Name}'s first year** (or **Your baby's first year**), the page's one heading. **N of 12 months started** with a bar, once there is a birth date or a month that holds something. |
| One next step | `home/BookNextStep.jsx`, decided by `bookNextStep` in [`bookProgress.js`](../src/utils/bookProgress.js): no birth date → **When was your baby born?** with the birth-date sheet opening on the page; the baby's month has no photos → **Add photos for month N** (uploads here); photos but no story → **Write month N's story**; both → **Flip through the book**. Past the first year it works on month 12. |
| The year | `home/BookMonthList.jsx` — twelve tiles from `bookMonthStates`: the month's newest photo, a tick when it has a story, **Now** on the baby's month. A tile opens that month. Phone: three across. From 960px: four. |
| The rest of the book | Three rows in `BookHomeTab.jsx`: Flipbook, Special pages, Family, each with one line. |
| Sync | Signed in: photos, stories, voice messages, and the letter are saved to this account; flipbook edits stay in this browser. Signed out: sign in to keep them on the account; right now they stay in this browser. |

Personalization: [`babyName`](../src/utils/babyName.js) localStorage key + auth profile fallback.

Prototype reference: [`docs/prototypes/yarntrails-v2.html`](prototypes/yarntrails-v2.html)

Entry points: a month on the baby book's Home · My Baby teaser · [`GuideStoryCta.jsx`](../src/components/book/GuideStoryCta.jsx) → `ROUTES.babyBookTab('stories')`.

---

## Special pages (the Ideas screen)

**Special pages UI:** [`src/components/book/idea-studio/`](../src/components/book/idea-studio/) — the screen is titled **Special pages**. One line, the **Your photos** strip with **Add photos**, then four labelled groups of short rows (`IdeaCard.jsx`): an icon, the page's name, one plain line (from `makes`), and what it needs. The whole row opens the per-idea creation flow (photo select, letter, milestones, festival confirm), which carries the longer description. Metadata in [`src/data/bookIdeasConfig.js`](../src/data/bookIdeasConfig.js). Photos are added on the baby book, not on My Baby. My Baby stays milestones and life firsts.

10 concepts — detection in [`src/utils/bookIdeaDetection.js`](../src/utils/bookIdeaDetection.js):

`sameSpotSeries` · `littleHandsFeet` · `thenAndNow` · `sleepGallery` · `firstTastes` · `letterAt18` · `familyConstellation` · `festivalFirsts` · `growthChart` · `alphabetOfYou`

Edge Function: `generate-book-idea` (layout job stub).

---

## Flipbook

The Flipbook tab plays the same album as `personal/first-year-3d-album.html`. [`src/book/albumHtml.js`](../src/book/albumHtml.js) builds that document, and [`FlipBookViewer.jsx`](../src/components/book/FlipBookViewer.jsx) shows it in the page. It opens on the linen hardcover, then the contents, then the photographs. **Download a copy** saves that same book. The closed cover is how the printed hardcover looks. A private folder still feeds localhost. Without it, the screen uses the first-year months and the album photos ([`chapterAlbum.js`](../src/utils/chapterAlbum.js)): each photo sits on the month it was added to, oldest first, one page per photo; a month with none still gets its page; photos with no first-year month fill the months that have none.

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

## Family

- **Voice messages** — one card (`FamilyCirclePanel.jsx`): who is in the circle, their messages (`VoiceBlessingsFeed.jsx`, from `voice_blessings`), and one **Invite someone** button. One empty message. The count is real people only. The invite's name starts empty.
- **Letter** — “A letter to open on {name}’s 18th birthday.” Sealed until that birthday for the child and for print. The parent can read, edit, and delete their own letter. Written only: there is no record choice until recording exists.
- **Print and gift** — one card with two rows, both to the Plus page: a printed book (prices in [`src/data/printTiers.js`](../src/data/printTiers.js)) and the grandparent gift ($59.99 SKU).
- **Sibling profiles** — `baby_profiles` table (second child = separate subscription check — future)

The letter's heading comes from [`src/utils/bookReminders.js`](../src/utils/bookReminders.js). Home's next step is decided in [`src/utils/bookProgress.js`](../src/utils/bookProgress.js).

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
| `baby_stories` + language columns | Multilingual stories. `story_month` (1 to 12, optional; [`20261208120000_baby_stories_story_month.sql`](../supabase/migrations/20261208120000_baby_stories_story_month.sql)) is the month a story was written for. The app saves with or without the column (`insertStoryRow`), so the migration can be applied before or after the code. |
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

- [x] `/baby/book` shell: Home is the menu; four inner screens, each with a back link and one title
- [x] Stories: EN → हिन्दी → Español live switch (demo + Edge Function)
- [x] “Tell it as a folk tale” toggle with original templates
- [x] Voice recorder + grandparent invite + approval flow
- [x] Special pages: 10 short rows with photo counts from album + first moments
- [x] Flipbook: parallax renderer + More styles (Lifted photo, Standing photo, Glass ball)
- [x] Family: voice messages with one Invite someone, the letter for the 18th birthday, one print-and-gift card
- [x] Home: one heading, progress, one next step, the year (3×4 on a phone) with each month's photo and story tick, three rows for the rest, one sync line
- [x] Home never guesses an age: with no birth date it asks for it on the page
- [x] A month: `?month=1..12`; photos first, then the story; the style choices are folded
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
| Home | `BookHomeTab.jsx`, `home/BookHomeHero.jsx`, `home/BookNextStep.jsx`, `home/BookMonthList.jsx`, `src/utils/bookProgress.js` |
| A month | `StoryStudio.jsx`, `story/MonthHeader.jsx`, `story/MonthPhotos.jsx`, `story/*`, `LanguageSwitchDemo.jsx`, `FolkTaleToggle.jsx`, `AnnualTrialOffer.jsx`, `AddPhotosButton.jsx` |
| Special pages | `idea-studio/IdeaStudio.jsx`, `IdeaCollection.jsx`, `IdeaCard.jsx`, `MemorySourceSection.jsx`, `IdeaCreationFlow.jsx` |
| Flipbook | `FlipBookViewer.jsx`, `src/book/albumHtml.js`, `src/utils/chapterAlbum.js` |
| Family | `FamilyCircleTab.jsx`, `FamilyCirclePanel.jsx`, `VoiceBlessingsFeed.jsx`, `src/data/printTiers.js` |
| Hooks | `useBabyStories.js`, `useVoiceProfiles.js`, `useBookIdeas.js`, `useBabyProfiles.js`, `useMonthlyAlbum.js` |
| Data | `storyLanguages.js`, `storyScenes.js`, `bookChapters.js`, `folkTaleTemplates.js`, `festivalCalendar.js` |
| Tiers | `src/constants/premium.js`, `src/utils/entitlements.js` |
