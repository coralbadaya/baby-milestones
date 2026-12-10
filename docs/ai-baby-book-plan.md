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
| Styles | [`src/styles/baby-book.css`](../src/styles/baby-book.css). It loads with the book only (imported by `BabyBookShell.jsx`, `VoiceInvite.jsx` and `StoryPreview.jsx`), not on every page. Colours and motion are set on `.baby-book-shell` and on `.book-scope`, the class a sheet carries because it is drawn outside the shell. Round 2 classes are `book-*`; older ones are `baby-book-*`. |
| Headings | **Bricolage Grotesque** 700, upright (`--book-font-heading`) — the site's display face |
| Story voice | **Newsreader**, often italic (`--book-font-display`) — story text, chapter quotes, blessings, the album title and the book's own pages only |
| Body type | **Manrope**. Nothing under 13px; 15px or more for anything a parent has to read |
| Background | Warm paper with a soft lilac and peach wash at the top. No starfield |
| Cards | White, 24px radius, hairline border, soft shadow (`.baby-book-glass`). Lilac tint marks the selected or current thing |
| Icons | Phosphor in a 44px tile in a job's hue (`.baby-book-tile--gold/coral/lilac/mint/rose/sky`). No emoji |
| Buttons | Pills, 48px tall (52px for a screen's main one). **One plum button per screen**: the next missing thing (add photos, then write the story, then read it). Everything else is lilac tint or outline. Gold marks Plus; red only on **Remove photo** |
| Navigation | **Home is the menu.** There is no tab strip. Home shows the book, the year and two rows (Special pages, Family); the drawn book at the top opens the Flipbook. Every other screen starts with a **‹ Baby book** link and one title. The phone's bottom bar is the app's own. |
| History | Each screen has its own page title (`Month 10: Cruising · Baby book`). Month to month replaces the entry, so one Back leaves the months. **‹ Baby book** goes back when Home is the step before (`location.state.fromBookHome`, set by `BookLink`) and replaces otherwise, so Back never loops into the screen just left. Back closes an open sheet (`src/hooks/useBackToClose.js`). Focus moves to the new screen's heading. |
| Glass | Frosted glass only on what floats: the sticky month strip, the caption and chips over a cover photo, sheet headers and footers. Tokens `--book-glass*`. Cards stay solid white. Ink on glass passes 4.5:1 over any photo; without `backdrop-filter` the glass turns solid. |
| Motion | One curve (`--book-spring`) and three lengths (160, 240, 320ms). A month tile grows into that month's cover and screens cross-fade (View Transitions, `src/utils/viewTransition.js`; browsers without it just navigate). Tiles rise in, progress dots fill in turn, a written story fades up, writing shows a shimmer in the card's final shape. All of it is off under `prefers-reduced-motion`. |
| Sheets | One shared sheet, `src/components/Sheet.jsx` (bottom sheet on a phone, centred from 640px; focus trap, Escape, backdrop, Back; focus returns to the opener). The book's is `BookSheet.jsx`: title, close, scrolling body, sticky actions. |
| Carousels | `src/components/Carousel.jsx`: CSS scroll-snap, arrow keys, previous and next for a mouse, a spoken "Photo 2 of 5". No library. |
| Wide screens | Content column widens to 960px. Month tiles go four across from 600px and six from 960px. From 900px a month is two columns: photos on the left (cover and a photo grid with an Add tile), story on the right, kept in view. No button is wider than about 22rem |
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

`/baby/book/stories?month=N` is one month, laid out as a page of the book: its photos as the cover, then its story. Everything else opens in a sheet over the page. It is reached by tapping a month on Home, from Home's next step, or from the month strip. My Baby shows a sand-band teaser linking to it.

Top to bottom on a phone (`.book-month` in [`baby-book.css`](../src/styles/baby-book.css)):

| Section | Component |
|---------|-----------|
| Month strip | `MonthStrip.jsx` — twelve chips in one row, sticky and frosted. The open month is filled, the baby's month is ringed, a month with a photo or a story has a dot. A chip replaces the history entry. |
| Cover | `story/MonthCover.jsx` — 4:3 (square on a tall phone, 3:2 on a short one). The month's photos in a carousel with a count (**2 / 5**) and a small **+ Add**. Over the bottom, on glass: **Month N** (with **· This month** only when the baby's real age says so), the month's title from [`bookChapters.js`](../src/data/bookChapters.js) as the screen's one heading, and its quote. Tapping a photo opens the photo viewer. With no photo, a month the baby has reached shows the sample picture, tagged **Sample**, with the main button **Add your photos** under it; a month still ahead shows its number and one line (**Month N is about X months away. You can add to it now.**). |
| Photo grid | From 900px only: every photo and an **Add** tile, under the cover. |
| Story | `story/StoryCard.jsx`, by state. *Not written:* the style in one row (`storyStyleLine`, e.g. **Astronaut · English**; on Plus also narrator and art) that opens the style sheet, and **Write month N's story**. *Writing:* a shimmer and **Writing month N's story…**. *Written* (the newest story with `story_month = N`, or one just written or picked): its title and opening lines, **Read the story**, then three small actions: **Read aloud**, **Flipbook**, **Share**; **Write a new story** is a quiet link that opens the style sheet first. *Failed:* the message and **Try again**. The allowance (**3 of 5 free stories left**) shows only when there is a limit. |
| Stories you have written | `story/StoryHistoryList.jsx`, only when there is more than one. A story written for another month opens on that month. |

Sheets on this screen:

| Sheet | Opens from | Holds |
|-------|-----------|-------|
| Story style (`story/StoryStyleSheet.jsx`) | **Edit** on the style row, or **Write a new story** | Dream (`story/StoryScenePicker.jsx`), language (`LanguageSwitchDemo.jsx`), narrator and art (`story/StoryPersonaPicker.jsx`), folk tale (`FolkTaleToggle.jsx`). Choices apply to the next story and are remembered per child (`yarntrailsStoryChoices`). |
| Photo viewer (`story/PhotoViewer.jsx`) | Tapping a photo | The month's photos to swipe, shown whole. **Use as cover**, and **Remove** with a confirm in place. |
| Story reader (`story/StoryReader.jsx`) | **Read the story** | One page per slide in large type, the languages the story was written in, **Read aloud**, and **Voice**. |
| Voice | **Voice** in the reader | `story/StoryVoiceMode.jsx`, `VoiceCloneRecorder.jsx`, `GrandparentInviteFlow.jsx`. It sits over the reader; Back closes it first. |
| Sign in (`story/StorySignInSheet.jsx`) | **Write…** when signed out | Why a story needs an account. Signing in returns to the same month (`location.state.from`). |

**Photos.** Add from Home or the month. **Remove** (`removePhoto` in [`useMonthlyAlbum.js`](../src/hooks/useMonthlyAlbum.js)) deletes the album row and its stored file, or the local entry when signed out. **Cover** (`setCover`) marks one photo per month; it needs `album_photos.is_cover`. Until that column exists the newest photo is the cover and the choice is hidden (`canChooseCover`).

**Samples.** [`src/utils/bookSamples.js`](../src/utils/bookSamples.js): a parent's own photo always wins; until there is one, a month the baby has reached shows the project's own picture of that month ([`journeyMonthImages.js`](../src/data/journeyMonthImages.js)), always tagged **Sample**. A month ahead, or any month with no birth date, shows its number only. A sample is never uploaded, never goes on the drawn book's cover, and never enters the Flipbook or a download. The small copies (320px and 640px WebP in `public/images/journey/book/`) come from `node scripts/build-journey-thumbs.mjs`.

Demo content: [`storyGeneration.js`](../src/utils/storyGeneration.js) + [`storyScenes.js`](../src/data/storyScenes.js) — scene lines, month-aware pages, persona/art closing, `getFolkBeatLabels()`.

Read aloud: `speechSynthesis` (Storyteller) or [`narrate-story-page`](../supabase/functions/narrate-story-page/index.ts) via [`narrateStory.js`](../src/utils/narrateStory.js) when clone exists.

### Home

Home is the book, and the book's only menu. Nothing on it guesses: with no birth date there is no month marked, no sample, and one question.

| Block | Component |
|-------|-----------|
| The book | `home/BookCoverCard.jsx` — a drawn hardcover with the baby's name and the parent's own cover photo (`bookCoverPhoto`), beside the eyebrow **Baby book** and the page's one heading, **{Name}'s first year** (or **Your baby's first year**). The hardcover opens the Flipbook, as does **Flip through** (hidden when the next step already says it). |
| Progress | `home/ProgressDots.jsx` — twelve dots: filled for a month with a photo or a story, ringed for the baby's month, with **N of 12 months started**. It reads at zero. |
| One next step | `home/BookNextStep.jsx`, decided by `bookNextStep` in [`bookProgress.js`](../src/utils/bookProgress.js). One row (the month's own photo or its number, **This month · Month N**, its title, what it holds) that opens the month, and the page's one plum button: no birth date → **When was your baby born?** with the birth-date sheet opening on the page; no photos → **Add photos for month N** (uploads here); photos but no story → **Write month N's story**; both → **Flip through the book**. Past the first year it works on month 12. |
| The year | `home/BookMonthList.jsx` — twelve numbered tiles from `bookMonthStates` and `monthPicture`: the parent's photo, or a tagged sample for a month the baby has reached, or the number alone for a month ahead. A tick when the story is written; a ring and the word **Now** on the baby's month. Phone: three across. 600px: four. 960px: six. |
| More of the book | Two rows in `BookHomeTab.jsx`: Special pages and Family, side by side from 600px. Signed out, a third row: **Sign in to keep your book**. |
| Sync | Signed in: one line saying what is saved to the account, and that flipbook edits stay in this browser. |

Personalization: [`babyName`](../src/utils/babyName.js) localStorage key + auth profile fallback.

Prototype reference: [`docs/prototypes/yarntrails-v2.html`](prototypes/yarntrails-v2.html)

Entry points: a month on the baby book's Home · My Baby teaser · [`GuideStoryCta.jsx`](../src/components/book/GuideStoryCta.jsx) → `ROUTES.babyBookTab('stories')`.

---

## Special pages (the Ideas screen)

**Special pages UI:** [`src/components/book/idea-studio/`](../src/components/book/idea-studio/) — the screen is titled **Special pages**.

| Block | Component |
|-------|-----------|
| Top | `MemorySourceSection.jsx` — one line (**Extra pages for the book, made from the N photos in it.**) and **Add more photos**. The photos are on the months; they are not listed again here. With no photos, the line says the pages are shown with sample pictures, and **Add photos** is the screen's one plum button. |
| Shelves | Four labelled groups (`IdeaCollection.jsx`). A phone swipes each shelf sideways, the next card showing at the edge; from 900px every card shows in a three-column grid. |
| A card | `IdeaCard.jsx` — a small drawing of the page it makes (`IdeaPreview.jsx`), its name, and one plain line (from `makes`). A count shows only when the parent has some photos but not enough (**Needs 1 more photo**). **Suggested for you** and a saved status show as a badge. Without Plus the card links to the Plus page. |
| The drawing | [`src/utils/ideaPreview.js`](../src/utils/ideaPreview.js) gives each page a layout (`series`, `quad`, `trio`, `pair`, `feature`, `alphabet`, `orbit`, `chart`, `night`, `letter`) and its pictures: the parent's own once there are enough for that layout, else the project's sample pictures with a **Sample** tag. Own photos and samples are never mixed in one drawing. |
| Making a page | `IdeaCreationFlow.jsx`, in the shared sheet: the drawing, one line, the photo picker, **Make this page**. While it is made: a shimmer. |
| The letter | **Letter to you at 18** opens the same letter sheet as Family (`FamilyLetter.jsx`). It is one letter, written one way. |

10 concepts — detection in [`src/utils/bookIdeaDetection.js`](../src/utils/bookIdeaDetection.js):

`sameSpotSeries` · `littleHandsFeet` · `thenAndNow` · `sleepGallery` · `firstTastes` · `letterAt18` · `familyConstellation` · `festivalFirsts` · `growthChart` · `alphabetOfYou`

Edge Function: `generate-book-idea` (layout job stub).

---

## Flipbook

The Flipbook tab plays the same album as `personal/first-year-3d-album.html`. [`src/book/albumHtml.js`](../src/book/albumHtml.js) builds that document, and [`FlipBookViewer.jsx`](../src/components/book/FlipBookViewer.jsx) shows it in the page. It opens on the linen hardcover, then the contents, then the photographs. **Download a copy** saves that same book. The closed cover is how the printed hardcover looks. A private folder still feeds localhost. Without it, the screen uses the first-year months and the album photos ([`chapterAlbum.js`](../src/utils/chapterAlbum.js)): each photo sits on the month it was added to, oldest first, one page per photo; a month with none still gets its page; photos with no first-year month fill the months that have none.

**In the app the book has the stage.** The screen is one screen tall and nothing scrolls: the album fills it, with one row of controls under the book, **Cover · ‹ · Play · › · Options** (48px each; Play is the gold one). **Options** opens the rest in named groups (Speed, Look, Layout, Page, Share): a drawer over the bottom of the book on a phone, a side panel from 800px. Escape or a tap on the book closes it; **Make a video**, **Edit page** and **Add text** close it themselves, because they need the whole book in view. This is `body.embedded` in `albumHtml.js`; the downloaded copy keeps every control on the page (`.option-groups` is `display: contents` there). While the album is put together the stage shows a shimmering book and **Opening the book…**.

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

- **Voice messages** — one card (`FamilyCirclePanel.jsx`). With no one in the circle: one line and **Invite someone**. Once someone has left a message: a row of the people (a letter on a tint, their name) ending in a dashed **Invite** circle, then their messages (`VoiceBlessingsFeed.jsx`, from `voice_blessings`), one to a card in the story voice, as a carousel when there is more than one. The count is real people only. A message plays as text: there is no audio playback yet.
- **Inviting** — **Invite someone** opens `GrandparentInviteFlow.jsx` in a sheet. The name starts empty.
- **Letter** — `FamilyLetter.jsx`: an envelope beside “A letter to open on {name}’s 18th birthday (year)”. Unwritten, the flap stands open and the button is **Write the letter**. Sealed, the flap is down under a wax seal, with **Sealed until {day}** and the letter's first words, and the button is **Read or change it**. Both open the letter sheet: ruled paper in the story voice, **Seal letter** or **Save letter**, and **Delete letter**, which asks first (**Delete this letter? It cannot be brought back.**). Signed out, the sheet says why an account is needed before anything is typed. `src/hooks/useFamilyLetter.js` holds the one copy of the letter that the card and the sheet share; dates and the first-words line are in [`src/utils/familyLetter.js`](../src/utils/familyLetter.js). Written only: there is no record choice until recording exists.
- **One plum button** — `familyMainAction`: **Invite someone** while the circle is empty, then **Write the letter**, then none.
- **Print and gift** — two drawn books, Softcover and Linen hardcover, with what each holds and its price (from [`src/data/printTiers.js`](../src/data/printTiers.js)), and a row for the grandparent gift ($59.99 SKU). All three go to the Plus page.
- **Wide screens** — from 900px, voice messages and the letter sit side by side, with print and gift across three columns under them.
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
| `album_photos.is_cover` | One cover photo per child per month ([`20261210120000_album_photos_is_cover.sql`](../supabase/migrations/20261210120000_album_photos_is_cover.sql)). Optional: without it the newest photo is the cover and the choice is hidden. |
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
| Shared | `src/components/Sheet.jsx`, `src/components/Carousel.jsx` (+ `src/styles/carousel.css`), `src/hooks/useBackToClose.js`, `src/utils/viewTransition.js`, `BookSheet.jsx`, `BookLink.jsx` (links between screens, the back link, the tile-to-cover morph) |
| Home | `BookHomeTab.jsx`, `home/BookCoverCard.jsx`, `home/ProgressDots.jsx`, `home/BookNextStep.jsx`, `home/BookMonthList.jsx`, `src/utils/bookProgress.js`, `src/utils/bookSamples.js` |
| A month | `StoryStudio.jsx`, `MonthStrip.jsx`, `story/MonthCover.jsx`, `story/StoryCard.jsx`, `story/PhotoViewer.jsx`, `story/StoryReader.jsx`, `story/StoryStyleSheet.jsx`, `story/StorySignInSheet.jsx`, `story/*`, `src/utils/storyStyleLine.js`, `LanguageSwitchDemo.jsx`, `FolkTaleToggle.jsx`, `AnnualTrialOffer.jsx`, `AddPhotosButton.jsx` |
| Special pages | `idea-studio/IdeaStudio.jsx`, `IdeaCollection.jsx`, `IdeaCard.jsx`, `IdeaPreview.jsx`, `MemorySourceSection.jsx`, `IdeaCreationFlow.jsx`, `src/utils/ideaPreview.js` |
| Flipbook | `FlipBookViewer.jsx`, `src/book/albumHtml.js`, `src/utils/chapterAlbum.js` |
| Family | `FamilyCircleTab.jsx`, `FamilyCirclePanel.jsx`, `VoiceBlessingsFeed.jsx`, `FamilyLetter.jsx`, `GrandparentInviteFlow.jsx`, `src/hooks/useFamilyLetter.js`, `src/utils/familyLetter.js`, `src/data/printTiers.js` |
| Hooks | `useBabyStories.js`, `useVoiceProfiles.js`, `useBookIdeas.js`, `useBabyProfiles.js`, `useMonthlyAlbum.js` |
| Data | `storyLanguages.js`, `storyScenes.js`, `bookChapters.js`, `folkTaleTemplates.js`, `festivalCalendar.js` |
| Tiers | `src/constants/premium.js`, `src/utils/entitlements.js` |
