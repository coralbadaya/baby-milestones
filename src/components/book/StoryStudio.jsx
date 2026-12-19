import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useJourney } from '../../journey/useJourney';
import { duckJourneyMusic } from '../../utils/journeyMusic';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { clampBookMonth } from '../../utils/bookStoryMonth';
import { readStoryChoices, writeStoryChoices } from '../../utils/storyChoices';
import { readStoryVoice, storyVoiceLabel, usableStoryVoice, writeStoryVoice } from '../../utils/storyVoicePref';
import { useStoryPlayer } from '../../hooks/useStoryPlayer';
import { fetchAhead, voiceKey, warmNarration } from '../../utils/storyAudio';
import { ENTITLEMENT_LIMITS, PREMIUM_FEATURES } from '../../constants/premium';
import { getBookChapter } from '../../data/bookChapters';
import { bookAge, bookMonthStates } from '../../utils/bookProgress';
import { bookSampleFor, monthPhotos, photoAlt } from '../../utils/bookSamples';
import { storyAllowanceLine } from '../../utils/storyStyleLine';
import { STORY_PHOTOS_MAX } from '../../utils/storyPrompt';
import { resolveMonthStory } from '../../utils/storyDrafts';
import AddPhotosButton from './AddPhotosButton';
import AnnualTrialOffer from './AnnualTrialOffer';
import MonthStrip from './MonthStrip';
import MonthCover from './story/MonthCover';
import PhotoViewer from './story/PhotoViewer';
import StoryCard from './story/StoryCard';
import StoryEditSheet from './story/StoryEditSheet';
import StoryHistoryList from './story/StoryHistoryList';
import StoryReader from './story/StoryReader';
import StoryShareSheet from './story/StoryShareSheet';
import StorySignInSheet from './story/StorySignInSheet';
import StoryVoiceSheet from './story/StoryVoiceSheet';

// How long a parent stays on a story before its first page is fetched: long
// enough that flicking through the months fetches nothing.
const FETCH_AHEAD_AFTER_MS = 1500;

/**
 * One month of the book, laid out as a page of it: the month's photos as the
 * cover, then its story. Everything else opens in a sheet over the page: the
 * photos one by one, the story as a storybook, its words and style, the
 * voice that reads it, and the ways to keep and share it. One read-aloud
 * player is shared by the page and the storybook.
 *
 * `babyAgeMonths` is the month being shown (1 to 12); `currentMonth` is the
 * baby's real month of life, or null with no birth date.
 */
function StoryStudio({
  babyName = 'little one',
  babyAgeMonths = 6,
  currentMonth,
  photos = [],
  uploadPhoto,
  removePhoto,
  setCover,
  canSetCover = false,
  onMonthChange,
}) {
  const { user, loading: authLoading } = useAuth();
  const month = babyAgeMonths;
  const { babyProfileId } = useBabyIdentity();
  const { canUseFeature, recordStoryGeneration, offerAnnualTrial, isPlus, state } = useEntitlements();
  const { stories, drafts, generateStory, generating, saveEditedStory } = useBabyStories();
  const { profiles, createProfile, uploadVoiceSample, makeVoice } = useVoiceProfiles();

  // Story choices are remembered for each child.
  const [choices, setChoices] = useState(() => readStoryChoices(babyProfileId));
  const [choicesFor, setChoicesFor] = useState(babyProfileId);
  if (choicesFor !== babyProfileId) {
    setChoicesFor(babyProfileId);
    setChoices(readStoryChoices(babyProfileId));
  }
  const { activeLanguage, sceneId, folkEnabled, folkTemplateId, persona, artStyle } = choices;
  const setChoice = (key, value) => setChoices((prev) => ({ ...prev, [key]: value }));
  const setActiveLanguage = (value) => setChoice('activeLanguage', value);

  // One thing sits over the page at a time; the voice sheet can sit over the reader.
  const [sheet, setSheet] = useState(null);
  const [viewerAt, setViewerAt] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [pickedVoice, setPickedVoice] = useState(() => readStoryVoice());
  const [activeStory, setActiveStory] = useState(null);
  const [showTrial, setShowTrial] = useState(false);
  const [parentProfile, setParentProfile] = useState(null);
  const [saveError, setSaveError] = useState(null);
  // What the parent told the writer about each month, kept while they are here.
  const [notesByMonth, setNotesByMonth] = useState({});
  const [usePhotos, setUsePhotos] = useState(true);

  // A story opened by hand belongs to the month it was opened on. Moving to
  // another month shows that month's own story, or the one just picked for it.
  const [shownMonth, setShownMonth] = useState(month);
  const [pickedForMonth, setPickedForMonth] = useState(null);
  if (shownMonth !== month) {
    setShownMonth(month);
    setActiveStory(pickedForMonth);
    setPickedForMonth(null);
    setSaveError(null);
    setSheet(null);
    setVoiceOpen(false);
  }

  useEffect(() => {
    writeStoryChoices(babyProfileId, choices);
  }, [babyProfileId, choices]);

  // Wake the storyteller while the parent is still looking at the page, so
  // the first tap on Listen does not wait for it. Costs nothing.
  const signedInId = user?.id;
  useEffect(() => {
    if (signedInId) warmNarration();
  }, [signedInId, month]);

  const parentVoiceProfile = profiles.find((p) => p.role === 'parent') || parentProfile;
  const canGenerate = canUseFeature(PREMIUM_FEATURES.aiStory);
  const storiesRemaining = state?.stories?.remaining ?? ENTITLEMENT_LIMITS.storiesTotal;
  // Family members' voices the parent approved and that have been made.
  const familyVoices = profiles.filter((p) => p.role === 'grandparent' && p.status === 'active' && p.clone_provider_id);
  // A recorded voice reads only once it has been made; until then the storyteller does.
  const readyVoices = [...(parentVoiceProfile ? [parentVoiceProfile] : []), ...familyVoices];
  const voice = usableStoryVoice(pickedVoice, readyVoices);
  const voiceLabel = storyVoiceLabel(voice, readyVoices);
  const chooseVoice = (next) => {
    setPickedVoice(next);
    writeStoryVoice(next);
  };

  // Every month has a story: one picked by hand, else the newest saved for
  // this month, else the parent's edits kept in this browser, else the sample.
  const resolved = activeStory
    ? { story: activeStory, kind: 'saved' }
    : resolveMonthStory({ month, stories, drafts, babyName });
  const shownStory = resolved.story;
  const storyKind = resolved.kind;

  // A saved story is shown in each language it was written in. Changing the
  // style changes the next story, not this one. Samples and drafts are English.
  const savedVariants = storyKind === 'saved' ? (shownStory?.language_variants || shownStory?.languageVariants) : null;
  const storyVariants = savedVariants && Object.keys(savedVariants).length > 0 ? savedVariants : undefined;
  const storyLanguage = storyVariants ? activeLanguage : (shownStory?.language || 'en');

  // The words being shown, in the language being read: what is read aloud and shared.
  const readStory = useMemo(() => {
    const variant = storyVariants?.[storyLanguage];
    return variant ? { ...shownStory, title: variant.title || shownStory.title, pages: variant.pages || shownStory.pages } : shownStory;
  }, [shownStory, storyVariants, storyLanguage]);
  const readTexts = useMemo(
    () => (readStory?.pages || []).map((page) => page?.text).filter(Boolean),
    [readStory],
  );
  const player = useStoryPlayer({ texts: readTexts, language: storyLanguage, voice });

  // The journey's music steps back while a story is read aloud.
  const readingAloud = player.busy;
  useEffect(() => {
    duckJourneyMusic(readingAloud);
  }, [readingAloud]);
  useEffect(() => () => duckJourneyMusic(false), []);

  // The Album journey's Stories stop opens this month's story and reads it
  // aloud (`?listen=1`). It does so once per visit to the stop.
  const journey = useJourney();
  const onJourney = Boolean(journey?.walking && journey.stopId === 'story');
  const [searchParams] = useSearchParams();
  const listen = searchParams.get('listen') === '1';
  const listened = useRef(false);
  const hasStory = Boolean(shownStory);
  useEffect(() => {
    if (!listen || !onJourney || !hasStory || listened.current) return;
    listened.current = true;
    setSheet('reader');
    player.play(0);
    // Once, on arriving; the player is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listen, onJourney, hasStory]);

  // Once the parent has stayed on the story for a moment, fetch its first
  // page, so Listen starts at once. The storyteller needs about two seconds
  // to say a first word; this spends them before the tap. Made once and kept.
  const firstPage = readTexts[0] || '';
  const voiceId = voiceKey(voice);
  useEffect(() => {
    if (!signedInId || !firstPage) return undefined;
    const timer = setTimeout(() => {
      if (document.visibilityState !== 'hidden') fetchAhead({ text: firstPage, voice, language: storyLanguage });
    }, FETCH_AHEAD_AFTER_MS);
    return () => clearTimeout(timer);
    // The id stands for the voice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedInId, firstPage, voiceId, storyLanguage]);

  const mine = useMemo(() => monthPhotos(photos, month), [photos, month]);

  const handleGenerate = async () => {
    setSaveError(null);
    player.stop();
    // The writer may look at photos already kept in the account, never ones still on this phone.
    const photoIds = usePhotos
      ? mine.filter((photo) => /^[0-9a-f-]{36}$/i.test(String(photo.id))).slice(0, STORY_PHOTOS_MAX).map((photo) => photo.id)
      : [];
    let result;
    try {
      result = await generateStory(
        {
          babyName,
          babyAgeMonths: month,
          language: activeLanguage,
          sceneId: folkEnabled ? null : sceneId,
          folkTemplateId: folkEnabled ? folkTemplateId : null,
          persona,
          artStyle,
          notes: notesByMonth[month] || '',
          photoIds,
        },
        isPlus ? null : recordStoryGeneration,
      );
    } catch {
      setSaveError('This story could not be saved.');
      return;
    }

    if (result?.blocked) {
      setSaveError(`You have used your ${ENTITLEMENT_LIMITS.storiesTotal} free stories.`);
      return;
    }

    if (result?.ok === false) {
      setSaveError(result.error || 'This story could not be saved.');
      return;
    }

    if (result?.story) {
      setActiveStory(result.story);
      if (result.story.language) setActiveLanguage(result.story.language);
      setSheet(null);
    }

    if (result?.quota?.offer_annual_trial) {
      setShowTrial(true);
    }
  };

  const handleSelectHistory = (story) => {
    if (story.language) setActiveLanguage(story.language);
    const storyMonth = clampBookMonth(story.story_month);
    if (storyMonth != null && storyMonth !== month && onMonthChange) {
      // It was written for another month: open it there.
      setPickedForMonth(story);
      onMonthChange(storyMonth);
      return;
    }
    setActiveStory(story);
  };

  const handleCreateParentProfile = async () => {
    const p = await createProfile({ role: 'parent', displayName: 'You', language: activeLanguage });
    setParentProfile(p);
    return p;
  };

  const handleVoiceRecorded = async (blob) => {
    // The profile may have been made a moment ago, inside the same sheet.
    const profile = parentVoiceProfile || await handleCreateParentProfile();
    return uploadVoiceSample(profile.id, blob);
  };

  const states = useMemo(
    () => bookMonthStates({ photos, stories: [...stories, ...drafts], currentMonth }),
    [photos, stories, drafts, currentMonth],
  );
  const chapter = getBookChapter(month);
  const age = bookAge(currentMonth);
  const ahead = age != null && month > age ? month - age : 0;
  const signedOut = !authLoading && !user;
  const hasPhotos = mine.length > 0;

  const write = () => {
    if (signedOut) {
      // A story is saved to an account: ask for the sign-in before any writing starts.
      setSheet('signin');
      return;
    }
    handleGenerate();
  };

  // The month's own picture, for the story's cover and what is sent to family.
  const coverPhoto = mine[0] ? { src: mine[0].data_url, alt: photoAlt(mine[0], month) } : null;
  // On the journey a visitor with no birth date still sees the sample picture.
  const sample = !hasPhotos && ((age != null && month <= age) || onJourney) ? bookSampleFor(month) : null;

  const openReader = (page = 0) => {
    if (page !== player.page) player.seek(page);
    setSheet('reader');
  };

  const saveEdit = async ({ title, pages }) => {
    const result = await saveEditedStory({
      month,
      title,
      pages,
      storyId: storyKind === 'saved' ? shownStory?.id : null,
      language: storyLanguage,
    });
    if (result?.ok && activeStory && result.kind === 'saved') setActiveStory(result.story);
    return result;
  };

  const closeReader = () => {
    player.stop();
    setSheet(null);
  };

  const closeSheet = () => {
    setSaveError(null);
    setSheet(null);
  };

  return (
    <div className="book-month">
      <MonthStrip month={month} states={states} />
      <p className="sr-only" aria-live="polite">Month {month}: {chapter.title}</p>

      <div className="book-month__layout">
        <div className="book-month__photos">
          <MonthCover
            month={month}
            currentMonth={currentMonth}
            photos={mine}
            onUpload={uploadPhoto}
            onOpenPhoto={(index) => { setViewerAt(index); setSheet('viewer'); }}
          />

          {hasPhotos ? (
            <ul className="book-photo-grid" aria-label={`Month ${month} photos`}>
              {mine.map((photo, index) => (
                <li key={photo.id}>
                  <button
                    type="button"
                    className="book-photo-grid__item"
                    onClick={() => { setViewerAt(index); setSheet('viewer'); }}
                    aria-label={`Open photo ${index + 1} of ${mine.length}: ${photoAlt(photo, month)}`}
                  >
                    <img src={photo.data_url} alt="" loading="lazy" decoding="async" />
                  </button>
                </li>
              ))}
              <li>
                <AddPhotosButton onUpload={uploadPhoto} label="Add" variant="tile" />
              </li>
            </ul>
          ) : (
            <AddPhotosButton
              onUpload={uploadPhoto}
              label="Add your photos"
              variant="primary"
              className="book-month__add"
            />
          )}

          {ahead > 0 && (
            <p className="book-month__note">
              Month {month} is about {ahead} {ahead === 1 ? 'month' : 'months'} away. You can add to it now.
            </p>
          )}
        </div>

        <div className="book-month__story">
          <StoryCard
            month={month}
            story={shownStory}
            kind={storyKind}
            variants={storyVariants}
            language={storyLanguage}
            allowance={signedOut ? null : storyAllowanceLine({
              isPlus,
              remaining: storiesRemaining,
              total: ENTITLEMENT_LIMITS.storiesTotal,
            })}
            canWrite={signedOut || canGenerate}
            writing={generating && sheet === null}
            error={sheet === null ? saveError : null}
            photo={coverPhoto}
            player={player}
            voiceLabel={voiceLabel}
            onRead={openReader}
            onListen={player.toggle}
            onEdit={() => setSheet('edit')}
            onWrite={() => setSheet('write')}
            onVoice={() => setVoiceOpen(true)}
            onShare={() => { player.stop(); setSheet('share'); }}
          />

          {stories.length > 1 && (
            <StoryHistoryList
              stories={stories}
              activeStoryId={shownStory?.id}
              onSelect={handleSelectHistory}
            />
          )}
        </div>
      </div>

      {(sheet === 'edit' || sheet === 'write') && shownStory && (
        <StoryEditSheet
          key={`${shownStory.id}:${storyLanguage}`}
          month={month}
          story={readStory}
          startOn={sheet === 'write' ? 'ai' : 'words'}
          signedOut={signedOut}
          onSave={saveEdit}
          onClose={closeSheet}
          choices={choices}
          onChoice={setChoice}
          isPlus={isPlus}
          notes={notesByMonth[month] || ''}
          onNotes={(text) => setNotesByMonth((prev) => ({ ...prev, [month]: text }))}
          photos={signedOut ? [] : mine}
          usePhotos={usePhotos}
          onUsePhotos={setUsePhotos}
          canWrite={signedOut || canGenerate}
          writing={generating}
          writeError={saveError}
          allowance={signedOut ? null : storyAllowanceLine({
            isPlus,
            remaining: storiesRemaining,
            total: ENTITLEMENT_LIMITS.storiesTotal,
          })}
          keepsOld={storyKind === 'saved'}
          onWrite={write}
          onSignIn={() => setSheet('signin')}
        />
      )}

      {sheet === 'viewer' && hasPhotos && (
        <PhotoViewer
          month={month}
          photos={mine}
          startAt={viewerAt}
          canSetCover={canSetCover && Boolean(setCover)}
          onSetCover={setCover}
          onRemove={removePhoto}
          onClose={() => setSheet(null)}
        />
      )}

      {sheet === 'reader' && shownStory && (
        <StoryReader
          story={shownStory}
          variants={storyVariants}
          language={storyLanguage}
          onLanguageChange={setActiveLanguage}
          month={month}
          pictures={mine}
          sample={sample}
          player={player}
          voiceLabel={voiceLabel}
          onChooseVoice={() => setVoiceOpen(true)}
          onClose={closeReader}
          onPastEnd={onJourney ? journey.next : undefined}
          onBeforeStart={onJourney ? journey.back : undefined}
        />
      )}

      {sheet === 'share' && shownStory && (
        <StoryShareSheet
          story={readStory}
          saved={storyKind === 'saved' ? shownStory : null}
          month={month}
          babyName={babyName}
          photoUrl={coverPhoto?.src || ''}
          language={storyLanguage}
          voice={voice}
          voiceLabel={voiceLabel}
          signedOut={signedOut}
          onClose={() => setSheet(null)}
        />
      )}

      {voiceOpen && (
        <StoryVoiceSheet
          voice={voice}
          onVoiceChange={chooseVoice}
          sampleText={readTexts[0] || 'Once upon a time, a very small someone arrived.'}
          language={storyLanguage}
          signedOut={signedOut}
          isPlus={isPlus}
          profile={parentVoiceProfile}
          familyVoices={familyVoices}
          onCreateProfile={handleCreateParentProfile}
          onRecorded={handleVoiceRecorded}
          onRetry={() => makeVoice(parentVoiceProfile.id)}
          onClose={() => setVoiceOpen(false)}
        />
      )}

      {sheet === 'signin' && <StorySignInSheet month={month} onClose={() => setSheet(null)} />}

      <AnnualTrialOffer
        open={showTrial}
        onClose={() => setShowTrial(false)}
        onAccept={async () => {
          await offerAnnualTrial();
          setShowTrial(false);
        }}
      />
    </div>
  );
}

export default StoryStudio;
