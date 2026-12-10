import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { clampBookMonth } from '../../utils/bookStoryMonth';
import { readStoryChoices, writeStoryChoices } from '../../utils/storyChoices';
import { readAloudPages, stopReadAloud, isReadAloudSupported } from '../../utils/storyNarration';
import { ENTITLEMENT_LIMITS, PREMIUM_FEATURES } from '../../constants/premium';
import { ROUTES } from '../../routes';
import Icon from '../Icon';
import LanguageSwitchDemo from './LanguageSwitchDemo';
import FolkTaleToggle from './FolkTaleToggle';
import AnnualTrialOffer from './AnnualTrialOffer';
import MonthHeader from './story/MonthHeader';
import MonthPhotos from './story/MonthPhotos';
import StoryQuotaChip from './story/StoryQuotaChip';
import StoryScenePicker from './story/StoryScenePicker';
import StoryPersonaPicker from './story/StoryPersonaPicker';
import StoryPreviewPanel from './story/StoryPreviewPanel';
import StoryHistoryList from './story/StoryHistoryList';
import StoryPreviewActions from './story/StoryPreviewActions';
import StoryVoiceMode from './story/StoryVoiceMode';

/**
 * One month of the book: its photos first, then its story.
 * `babyAgeMonths` is the month being shown (1 to 12); `currentMonth` is the
 * baby's real month of life, or null with no birth date.
 */
function StoryStudio({
  babyName = 'little one',
  babyAgeMonths = 6,
  currentMonth,
  photos = [],
  uploadPhoto,
  onMonthChange,
}) {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const month = babyAgeMonths;
  const { babyProfileId } = useBabyIdentity();
  const { canUseFeature, recordStoryGeneration, offerAnnualTrial, isPlus, state } = useEntitlements();
  const { stories, generateStory, generating } = useBabyStories();
  const { profiles, createProfile, uploadVoiceSample } = useVoiceProfiles();

  // Story choices are remembered for each child.
  const [choices, setChoices] = useState(() => readStoryChoices(babyProfileId));
  const [choicesFor, setChoicesFor] = useState(babyProfileId);
  if (choicesFor !== babyProfileId) {
    setChoicesFor(babyProfileId);
    setChoices(readStoryChoices(babyProfileId));
  }
  const { activeLanguage, sceneId, folkEnabled, folkTemplateId, persona, artStyle } = choices;
  const setActiveLanguage = (value) => setChoices((prev) => ({ ...prev, activeLanguage: value }));
  const setSceneId = (value) => setChoices((prev) => ({ ...prev, sceneId: value }));
  const setFolkEnabled = (value) => setChoices((prev) => ({ ...prev, folkEnabled: value }));
  const setFolkTemplateId = (value) => setChoices((prev) => ({ ...prev, folkTemplateId: value }));
  const setPersona = (value) => setChoices((prev) => ({ ...prev, persona: value }));
  const setArtStyle = (value) => setChoices((prev) => ({ ...prev, artStyle: value }));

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

  // The story already written for this month, newest first, when there is one.
  const monthStory = stories.find((story) => clampBookMonth(story.story_month) === month) || null;
  const shownStory = activeStory || monthStory;

  // The story on the page is the one that was saved, in each language it was written in.
  // Changing the style below changes the next story, not this one.
  const savedVariants = shownStory?.language_variants || shownStory?.languageVariants;
  const storyVariants = savedVariants && Object.keys(savedVariants).length > 0 ? savedVariants : undefined;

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

    if (result?.blocked) return;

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
          languageCode: activeLanguage,
          voiceId: parentVoiceProfile.clone_provider_id,
          useClone: true,
        });
      } else if (voiceMode === 'storyteller') {
        await readAloudPages(texts, activeLanguage);
      }
    } catch {
      /* speech unsupported or blocked */
    } finally {
      setNarrating(false);
    }
  };

  const canReadAloud = isReadAloudSupported()
    && (voiceMode === 'storyteller' || (voiceMode === 'clone' && hasVoiceClone));

  const writeLabel = shownStory ? `Write a new story for month ${month}` : `Write month ${month}’s story`;
  // With a story on the page, opening the flipbook is the main button; writing another is the quiet one.
  const writeClass = `baby-book-btn baby-book-btn--${shownStory ? 'ghost' : 'primary'}${generating ? ' baby-book-btn--generating' : ''}`;

  return (
    <div className="baby-book-studio">
      <MonthHeader month={month} currentMonth={currentMonth} onMonthChange={onMonthChange} />

      <MonthPhotos month={month} photos={photos} onUpload={uploadPhoto} />

      <section className="baby-book-studio__section baby-book-glass" aria-labelledby="month-story-heading">
        <div className="baby-book-month-story__head">
          <h2 id="month-story-heading" className="baby-book-studio__section-title">Story</h2>
          <StoryQuotaChip isPlus={isPlus} storiesRemaining={storiesRemaining} />
        </div>

        {shownStory ? (
          <>
            <StoryPreviewPanel
              story={shownStory}
              activeLanguage={activeLanguage}
              languageVariants={storyVariants}
            />
            <StoryPreviewActions
              story={shownStory}
              isPlus={isPlus}
              onOpenBook={() => navigate(ROUTES.babyBookTab('book'))}
              leading={(
                <button
                  type="button"
                  className="baby-book-btn baby-book-btn--ghost"
                  onClick={handleReadAloud}
                  disabled={!canReadAloud}
                  title={canReadAloud ? 'Read the story aloud' : 'Record your voice, or choose Storyteller below'}
                >
                  <Icon name={narrating ? 'stop' : 'play'} size={16} weight="fill" />
                  {narrating ? 'Stop' : 'Read it aloud'}
                </button>
              )}
            />
          </>
        ) : (
          <p className="baby-book-section-sub baby-book-studio__section-sub">
            We write an illustrated story for month {month}. You can read it aloud once it is written.
          </p>
        )}

        <div className="baby-book-studio__cta-row">
          {!authLoading && !user ? (
            // A story is saved to an account: ask for the sign-in before any writing starts.
            <Link to={ROUTES.login} className="baby-book-btn baby-book-btn--primary">
              Sign in to write month {month}’s story
            </Link>
          ) : canGenerate ? (
            <button type="button" className={writeClass} onClick={handleGenerate} disabled={generating}>
              {generating ? 'Writing the story…' : writeLabel}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="baby-book-btn baby-book-btn--primary"
                onClick={handleGenerate}
                disabled={generating}
              >
                {generating ? 'Writing…' : 'Try your free story'}
              </button>
              <Link to={ROUTES.premium} className="baby-book-btn baby-book-btn--ghost">
                Upgrade for unlimited
              </Link>
            </>
          )}
        </div>
        {saveError && (
          <p className="baby-book-studio__error" role="alert">{saveError}</p>
        )}

        <details className="baby-book-fold baby-book-fold--inside">
          <summary>Change the style</summary>
          <div className="baby-book-fold__body">
            <StoryScenePicker sceneId={sceneId} onSceneChange={setSceneId} />
            <LanguageSwitchDemo
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
            />
            <StoryPersonaPicker
              persona={persona}
              artStyle={artStyle}
              onPersonaChange={setPersona}
              onArtStyleChange={setArtStyle}
              isPlus={isPlus}
            />
            <FolkTaleToggle
              enabled={folkEnabled}
              onChange={setFolkEnabled}
              selectedTemplateId={folkTemplateId}
              onTemplateChange={setFolkTemplateId}
            />
          </div>
        </details>
      </section>

      <details className="baby-book-fold">
        <summary>Read it in your voice</summary>
        <div className="baby-book-fold__body">
          <p className="baby-book-section-sub baby-book-studio__section-sub">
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
        </div>
      </details>

      <StoryHistoryList
        stories={stories}
        activeStoryId={shownStory?.id}
        onSelect={handleSelectHistory}
      />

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
