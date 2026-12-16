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
| Story | `story/StoryCard.jsx`. Every month has a story from the start (the month's starter from [`defaultMonthStories.js`](../src/data/defaultMonthStories.js), with no label on it); it becomes the parent's when they edit it or have one written. Top to bottom: the story's cover (the month's own photo, or its number), title, **4 pages · 1 min aloud**; **Listen** (play, pause, carry on, listen again) and **Read**; the pages side by side in a row to swipe, each opening the storybook on that page; **Edit the words** and **Write it with AI**; then **Where this story goes**: *In your album* (to the Flipbook; a starter story says *Into your album* and opens the editor), *At bedtime* (the voice), *Keep and share*. While a story is being written the card is a shimmer. The allowance (**3 of 5 free stories left**) shows only when there is a limit. |
| Stories you have written | `story/StoryHistoryList.jsx`, only when there is more than one. A story written for another month opens on that month. |

Sheets on this screen:

| Sheet | Opens from | Holds |
|-------|-----------|-------|
| Month N's story (`story/StoryEditSheet.jsx`) | **Edit the words**, **Write it with AI** | Two tabs. *Your words*: the title and each page as a box to type in. *Write with AI*: **What happened this month?** (up to 600 characters), a switch to let the writer look at up to three of the month's photos, and the style (`story/StoryStylePanels.jsx`: Dream, Language, Tone, Folk tale; remembered per child in `yarntrailsStoryChoices`). Signed out, its button asks for the sign-in. |
| Photo viewer (`story/PhotoViewer.jsx`) | Tapping a photo | The month's photos to swipe, shown whole. **Use as cover**, and **Remove** with a confirm in place. |
| Storybook (`story/StoryReader.jsx`) | **Read**, or a page in the row | One page at a time: a picture from the month (the parent's photos in turn; a tagged sample for a month with none), the words in large type, a bar per page, and a player (start again, back, play or pause, on, voice). Pages turn with the voice, a swipe, or the arrow keys. |
| Who reads it aloud (`story/StoryVoiceSheet.jsx`) | **At bedtime**, or the voice button in the storybook | Four storyteller voices, each with a button to hear a line of this story first, and **Your own voice**: a passage to read (25 to 60 seconds), consent, then what happened to the recording in words (ready, saved but not made, why it failed). It sits over the storybook; Back closes it first. The pick is kept in `yarntrailsStoryVoice`. |
| Keep and share (`story/StoryShareSheet.jsx`) | **Keep and share** | The story as a picture (made as the sheet opens, 1080 × 1350, with the month's own photo) to send or save; **Print, or save as a PDF**; **Save the sound** (MP3, signed in); **Copy the words**; and, for a saved story, **Share a link** (`/story/preview/:token`, [`StoryPreview.jsx`](../src/pages/StoryPreview.jsx), which shows the story and can read it aloud). |
| Sign in (`story/StorySignInSheet.jsx`) | **Write…** when signed out | Why a story needs an account. Signing in returns to the same month (`location.state.from`). |

**Photos.** Add from Home or the month. **Remove** (`removePhoto` in [`useMonthlyAlbum.js`](../src/hooks/useMonthlyAlbum.js)) deletes the album row and its stored file, or the local entry when signed out. **Cover** (`setCover`) marks one photo per month; it needs `album_photos.is_cover`. Until that column exists the newest photo is the cover and the choice is hidden (`canChooseCover`).

**Samples.** [`src/utils/bookSamples.js`](../src/utils/bookSamples.js): a parent's own photo always wins; until there is one, a month the baby has reached shows the project's own picture of that month ([`journeyMonthImages.js`](../src/data/journeyMonthImages.js)), always tagged **Sample**. A month ahead, or any month with no birth date, shows its number only. A sample is never uploaded, never goes on the drawn book's cover, and never enters the Flipbook or a download. The small copies (320px and 640px WebP in `public/images/journey/book/`) come from `node scripts/build-journey-thumbs.mjs`.

**Reading aloud.** One player ([`storyAudio.js`](../src/utils/storyAudio.js), [`useStoryPlayer.js`](../src/hooks/useStoryPlayer.js)) is shared by the card and the storybook. Signed in, each page is asked of [`narrate-story-page`](../supabase/functions/narrate-story-page/index.ts) once per voice and kept in the browser (Cache Storage `yt-story-audio-v3`), so replaying is instant and free, and the saved sound file is those pages joined. Signed out, or when the function cannot answer, the phone's own voice reads (the best one it has, never a novelty voice) and a line says so.

**Time to first sound.** A parent waits in silence after tapping Listen, so three things keep that short. The function checks the caller's sign-in token itself ([`_shared/caller.ts`](../supabase/functions/_shared/caller.ts)) and does not ask the sign-in service (that trip took about 0.75 s). A storyteller's sound is sent as it is made, raw (24 kHz, 16-bit, one channel), and the browser plays each piece as it arrives (`createPcmPlayer`), so the first words are heard while the rest of the page is still coming; the finished page is kept as a WAV. And the month page wakes the function before any tap (`warmNarration`). A parent's own voice still arrives whole, as an MP3.

Those three took a tap from about 3.0 s to about 2.3 s (measured on production, 16 December 2026). What is left is the speech service's own start-up, 1 to 3 s before it sends anything, which no change on our side shortens. So the first page is fetched before the tap (`fetchAhead`, from `StoryStudio.jsx`): once a signed-in parent has stayed on a story for a second and a half, its first page is made in the voice they have picked and kept. A tap after that plays in about 0.1 s; a tap while the page is still arriving joins it and plays what has come so far (about 0.3 to 0.5 s). The cost is one page of speech, and one of the day's 150, for each story a parent looks at and does not play, once per story, voice and browser. It is skipped where the phone has asked to save data, and a page that could not be made is not tried again until a tap. Under sound played in pieces a silent loop plays on an `<audio>` element, which is what keeps an iPhone playing aloud with its ring switch on silent (not yet checked on an iPhone).

**The storytellers are Gemini voices.** OpenAI's documentation says `gpt-4o-mini-tts` shuts down on 6 January 2027, and its replacement is a conversational model with no `fable` or `onyx`. So since December 2026 the four storytellers are read by Gemini (`gemini-3.8-flash-tts`, no shutdown announced): Warm is Sulafat, Calm Vindemiatrix, Storybook Achernar and Deep Enceladus, picked by ear from samples on 16 December 2026 ([`storyPrompt.js`](../src/utils/storyPrompt.js)). Gemini treats the words as a verbatim transcript and takes the reading directions (`NARRATION_STYLE`) beside them. It streams the same raw sound the player already plays as it arrives; [`geminiSpeech.js`](../src/utils/geminiSpeech.js) unwraps it from Gemini's events. Gemini takes a little longer to start (about 2.7 s against 2.0 s, before the first page is fetched ahead) and reads the same words more slowly (about 17 s against 12 s for a 30-word page). If Gemini fails before any sound has come, OpenAI reads the page in its own voice of the same name, until it shuts down; an older copy of the app that does not ask for raw sound also still gets OpenAI's MP3. Changing the voices let go of every page kept in the old ones (the cache moved to `v3`).

**In the album.** [`chapterAlbum.js`](../src/utils/chapterAlbum.js) puts a month's story (saved, or the words kept in this browser; never the starter) on that month's first page; [`albumHtml.js`](../src/book/albumHtml.js) prints it on the page of words and steps the type down until it fits; [`pageLayouts.js`](../src/book/pageLayouts.js) never gives that page the two-facing-photos layout.

## Story pipeline

```mermaid
sequenceDiagram
  participant UI as StoryStudio
  participant EF as generate-baby-story
  participant RPC as record_story_generation
  participant DB as baby_stories

  UI->>EF: name, month, style, notes, photo ids
  EF-->>UI: title + pages (+ English beside another language), or why not
  UI->>RPC: count it (Basic only), now that there is a story
  RPC-->>UI: allowed / blocked
  UI->>DB: persist story
  UI->>UI: AnnualTrialOffer if first story
```

What the writer is asked, and how its answer is checked, is in [`storyPrompt.js`](../src/utils/storyPrompt.js) (shared with the function). A failure costs the parent nothing and is said in words; no template is passed off as a written story.

**Edge Functions:** `generate-baby-story`, `clone-voice-profile`, `narrate-story-page`, `generate-book-idea`, `segment-photo-depth`, `cleanup-photo`

The three story functions need a signed-in caller and these secrets. Without a secret each answers "not switched on" and the app says so.

| Function | Secret | Optional |
|----------|--------|----------|
| `generate-baby-story` | `OPENAI_API_KEY` | `STORY_MODEL` (default `gpt-4o`) |
| `narrate-story-page` | `GEMINI_API_KEY` (storytellers), `OPENAI_API_KEY` (storytellers if Gemini fails, until 6 January 2027), `ELEVENLABS_API_KEY` (a parent's own voice) | `GEMINI_SPEECH_MODEL` (default `gemini-3.8-flash-tts`; `gemini-3.8-flash-lite-tts` is cheaper), `STORY_SPEECH_MODEL` (OpenAI, default `gpt-4o-mini-tts`) |
| `clone-voice-profile` | `ELEVENLABS_API_KEY` | |

**Daily cap.** Each function takes one from the caller's allowance for the day before it asks an AI service for anything, and hands it back if the service fails. The count is kept in `ai_usage_daily` and taken with `use_ai_allowance` (migration `20261215230000_ai_usage_daily.sql`), which only the functions may call; the rules and the wording are in [`aiAllowance.js`](../src/utils/aiAllowance.js). The day is the UTC day (it turns over at 5:30 am in India). Past the limit a function answers 429 `daily_limit` with a sentence for the parent; reading aloud then carries on in the phone's own voice.

| Use | Function | A day, per parent | Secret to change it |
|-----|----------|-------------------|---------------------|
| A story written | `generate-baby-story` | 10 | `STORY_DAILY_LIMIT` |
| A page read aloud (not replays: the browser keeps those) | `narrate-story-page` | 150 | `NARRATION_DAILY_LIMIT` |
| A voice made from a recording | `clone-voice-profile` | 3 | `VOICE_DAILY_LIMIT` |
| A special page laid out from photos | `generate-book-idea` | 20 | `IDEA_DAILY_LIMIT` |

If the counter cannot be reached (the migration is missing, say) the call goes through and the function logs `ai allowance not counted`.

```bash
supabase functions deploy generate-baby-story narrate-story-page clone-voice-profile
supabase secrets set OPENAI_API_KEY=… ELEVENLABS_API_KEY=…
```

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
| A month | `StoryStudio.jsx`, `MonthStrip.jsx`, `story/MonthCover.jsx`, `story/StoryCard.jsx`, `story/PhotoViewer.jsx`, `story/StoryReader.jsx`, `story/StoryEditSheet.jsx`, `story/StoryStylePanels.jsx`, `story/StoryVoiceSheet.jsx`, `story/StoryShareSheet.jsx`, `story/StorySignInSheet.jsx`, `story/*`, `src/utils/storyPrompt.js`, `src/utils/storyAudio.js`, `src/utils/storyExport.js`, `src/utils/storyVoicePref.js`, `src/hooks/useStoryPlayer.js`, `src/utils/storyStyleLine.js`, `LanguageSwitchDemo.jsx`, `FolkTaleToggle.jsx`, `AnnualTrialOffer.jsx`, `AddPhotosButton.jsx` |
| Special pages | `idea-studio/IdeaStudio.jsx`, `IdeaCollection.jsx`, `IdeaCard.jsx`, `IdeaPreview.jsx`, `MemorySourceSection.jsx`, `IdeaCreationFlow.jsx`, `src/utils/ideaPreview.js` |
| Flipbook | `FlipBookViewer.jsx`, `src/book/albumHtml.js`, `src/utils/chapterAlbum.js` |
| Family | `FamilyCircleTab.jsx`, `FamilyCirclePanel.jsx`, `VoiceBlessingsFeed.jsx`, `FamilyLetter.jsx`, `GrandparentInviteFlow.jsx`, `src/hooks/useFamilyLetter.js`, `src/utils/familyLetter.js`, `src/data/printTiers.js` |
| Hooks | `useBabyStories.js`, `useVoiceProfiles.js`, `useBookIdeas.js`, `useBabyProfiles.js`, `useMonthlyAlbum.js` |
| Data | `storyLanguages.js`, `storyScenes.js`, `bookChapters.js`, `folkTaleTemplates.js`, `festivalCalendar.js` |
| Tiers | `src/constants/premium.js`, `src/utils/entitlements.js` |
