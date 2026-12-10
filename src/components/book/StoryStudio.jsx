import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { clampBookMonth } from '../../utils/bookStoryMonth';
import { readStoryChoices, writeStoryChoices } from '../../utils/storyChoices';
import { readAloudPages, stopReadAloud, isReadAloudSupported } from '../../utils/storyNarration';
import { ENTITLEMENT_LIMITS, PREMIUM_FEATURES } from '../../constants/premium';
import { getBookChapter } from '../../data/bookChapters';
import { bookAge, bookMonthStates } from '../../utils/bookProgress';
import { monthPhotos, photoAlt } from '../../utils/bookSamples';
import { storyAllowanceLine, storyStyleLine } from '../../utils/storyStyleLine';
import { resolveMonthStory } from '../../utils/storyDrafts';
import AddPhotosButton from './AddPhotosButton';
import AnnualTrialOffer from './AnnualTrialOffer';
import BookSheet from './BookSheet';
import MonthStrip from './MonthStrip';
import MonthCover from './story/MonthCover';
import PhotoViewer from './story/PhotoViewer';
import StoryCard from './story/StoryCard';
import StoryEditSheet from './story/StoryEditSheet';
import StoryHistoryList from './story/StoryHistoryList';
import StoryReader from './story/StoryReader';
import StorySignInSheet from './story/StorySignInSheet';
import StoryStyleSheet from './story/StoryStyleSheet';
import StoryVoiceMode from './story/StoryVoiceMode';

/**
 * One month of the book, laid out as a page of it: the month's photos as the
 * cover, then its story. Everything else (the story's style, the photos one
 * by one, the story itself, the voice) opens in a sheet over the page.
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
  const { profiles, createProfile, uploadVoiceSample } = useVoiceProfiles();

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

  const [voiceMode, setVoiceMode] = useState('storyteller');
  const [narrating, setNarrating] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [showTrial, setShowTrial] = useState(false);
  const [parentProfile, setParentProfile] = useState(null);
  const [saveError, setSaveError] = useState(null);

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

  const parentVoiceProfile = profiles.find((p) => p.role === 'parent') || parentProfile;
  const canGenerate = canUseFeature(PREMIUM_FEATURES.aiStory);
  const storiesRemaining = state?.stories?.remaining ?? ENTITLEMENT_LIMITS.storiesTotal;
  const hasVoiceClone = Boolean(
    parentVoiceProfile?.clone_provider_id
    || parentVoiceProfile?.sample_url
    || parentVoiceProfile?.sample_storage_path
    || parentVoiceProfile?.voice_sample_url,
  );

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

  const handleGenerate = async () => {
    setSaveError(null);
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
  };

  const handleVoiceComplete = async (blob, duration) => {
    if (!parentVoiceProfile) return;
    await uploadVoiceSample(parentVoiceProfile.id, blob, duration);
  };

  const handleReadAloud = async () => {
    if (narrating) {
      stopReadAloud();
      setNarrating(false);
      return;
    }

    const pages = storyVariants?.[activeLanguage]?.pages || shownStory?.pages || [];
    const texts = pages.map((p) => p.text).filter(Boolean);
    if (!texts.length) return;

    setNarrating(true);
    try {
      if (voiceMode === 'clone' && hasVoiceClone && parentVoiceProfile?.clone_provider_id) {
        const { narrateStoryPages } = await import('../../utils/narrateStory');
        await narrateStoryPages({
          texts,
          languageCode: storyLanguage,
          voiceId: parentVoiceProfile.clone_provider_id,
          useClone: true,
        });
      } else if (voiceMode === 'storyteller') {
        await readAloudPages(texts, storyLanguage);
      }
    } catch {
      /* speech unsupported or blocked */
    } finally {
      setNarrating(false);
    }
  };

  const canReadAloud = isReadAloudSupported()
    && (voiceMode === 'storyteller' || (voiceMode === 'clone' && hasVoiceClone));

  const mine = useMemo(() => monthPhotos(photos, month), [photos, month]);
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
    setSheet(null);
    handleGenerate();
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
    stopReadAloud();
    setNarrating(false);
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
            language={activeLanguage}
            styleLine={storyStyleLine(choices, { isPlus })}
            allowance={signedOut ? null : storyAllowanceLine({
              isPlus,
              remaining: storiesRemaining,
              total: ENTITLEMENT_LIMITS.storiesTotal,
            })}
            canWrite={signedOut || canGenerate}
            writing={generating}
            error={saveError}
            main={hasPhotos}
            isPlus={isPlus}
            narrating={narrating}
            canReadAloud={canReadAloud}
            onWrite={() => setSheet(signedOut ? 'signin' : 'write')}
            onEditStyle={() => setSheet('style')}
            onEdit={() => setSheet('edit')}
            onRead={() => setSheet('reader')}
            onReadAloud={handleReadAloud}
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

      {(sheet === 'style' || sheet === 'write') && (
        <StoryStyleSheet
          choices={choices}
          onChoice={setChoice}
          isPlus={isPlus}
          onClose={() => setSheet(null)}
          onWrite={sheet === 'write' ? write : null}
          writeLabel={`Write a new story for month ${month}`}
          writing={generating}
        />
      )}

      {sheet === 'edit' && shownStory && (
        <StoryEditSheet
          key={`${shownStory.id}:${storyLanguage}`}
          month={month}
          story={storyVariants?.[storyLanguage] ? { ...shownStory, ...storyVariants[storyLanguage] } : shownStory}
          signedOut={signedOut}
          onSave={saveEdit}
          onClose={() => setSheet(null)}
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
          language={storyVariants ? activeLanguage : storyLanguage}
          onLanguageChange={setActiveLanguage}
          narrating={narrating}
          canReadAloud={canReadAloud}
          onReadAloud={handleReadAloud}
          voiceLabel={voiceMode === 'clone' ? 'Your voice' : 'Storyteller'}
          onChooseVoice={() => setVoiceOpen(true)}
          onClose={closeReader}
        />
      )}

      {voiceOpen && (
        <BookSheet title="Who reads it aloud" onClose={() => setVoiceOpen(false)} size="wide">
          <p className="book-sheet__text">
            Record once, and every story can be read aloud in your voice.
          </p>
          <StoryVoiceMode
            voiceMode={voiceMode}
            onVoiceModeChange={setVoiceMode}
            isPlus={isPlus}
            profile={parentVoiceProfile}
            onComplete={handleVoiceComplete}
            onCreateProfile={handleCreateParentProfile}
            showInvite
          />
        </BookSheet>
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
