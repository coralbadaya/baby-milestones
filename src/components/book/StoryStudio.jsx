import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { readStoryChoices, writeStoryChoices } from '../../utils/storyChoices';
import { generateDemoStory } from '../../utils/storyGeneration';
import { readAloudPages, stopReadAloud, isReadAloudSupported } from '../../utils/storyNarration';
import { ENTITLEMENT_LIMITS, PREMIUM_FEATURES } from '../../constants/premium';
import { ROUTES } from '../../routes';
import Icon from '../Icon';
import LanguageSwitchDemo from './LanguageSwitchDemo';
import FolkTaleToggle from './FolkTaleToggle';
import AnnualTrialOffer from './AnnualTrialOffer';
import StoryChapterBanner from './story/StoryChapterBanner';
import StoryQuotaChip from './story/StoryQuotaChip';
import StoryHowItWorks from './story/StoryHowItWorks';
import StorySourcePhotos from './story/StorySourcePhotos';
import StoryScenePicker from './story/StoryScenePicker';
import StoryPersonaPicker from './story/StoryPersonaPicker';
import StoryPreviewPanel from './story/StoryPreviewPanel';
import StoryHistoryList from './story/StoryHistoryList';
import StoryPreviewActions from './story/StoryPreviewActions';
import StoryVoiceMode from './story/StoryVoiceMode';

function buildPreviewVariants(opts) {
  return generateDemoStory(opts).languageVariants;
}

function StoryStudio({
  babyName = 'little one',
  babyAgeMonths = 6,
  currentMonth,
  photos = [],
  uploadPhoto,
  onMonthChange,
}) {
  const navigate = useNavigate();
  const { babyProfileId } = useBabyIdentity();
  const { canUseFeature, recordStoryGeneration, offerAnnualTrial, isPlus, state } = useEntitlements();
  const { stories, generateStory, generating } = useBabyStories();
  const { profiles, createProfile, uploadVoiceSample } = useVoiceProfiles();

  const [choices, setChoices] = useState(() => readStoryChoices(babyProfileId));
  const profileRef = useRef(babyProfileId);
  if (profileRef.current !== babyProfileId) {
    profileRef.current = babyProfileId;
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
  const [languageVariants, setLanguageVariants] = useState(() =>
    buildPreviewVariants({ babyName, babyAgeMonths, sceneId: 'astronaut' }),
  );
  const [showTrial, setShowTrial] = useState(false);
  const [parentProfile, setParentProfile] = useState(null);
  const [saveError, setSaveError] = useState(null);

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

  const previewOpts = {
    babyName,
    babyAgeMonths,
    sceneId: folkEnabled ? null : sceneId,
    folkTemplateId: folkEnabled ? folkTemplateId : null,
    persona,
    artStyle,
  };

  useEffect(() => {
    setLanguageVariants(buildPreviewVariants(previewOpts));
  }, [babyName, babyAgeMonths, sceneId, folkEnabled, folkTemplateId, persona, artStyle]);

  const syncVariantsFromStory = (story) => {
    const variants = story?.language_variants || story?.languageVariants;
    if (variants) {
      setLanguageVariants(variants);
      return;
    }
    setLanguageVariants(buildPreviewVariants(previewOpts));
  };

  const handleGenerate = async () => {
    setSaveError(null);
    let result;
    try {
      result = await generateStory(
        {
          babyName,
          babyAgeMonths,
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
      syncVariantsFromStory(result.story);
    }

    if (result?.quota?.offer_annual_trial) {
      setShowTrial(true);
    }
  };

  const handleSelectHistory = (story) => {
    setActiveStory(story);
    syncVariantsFromStory(story);
    if (story.language) setActiveLanguage(story.language);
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

    const variant = languageVariants[activeLanguage];
    const texts = (variant?.pages || []).map((p) => p.text);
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

  const previewStory = activeStory || null;
  const canReadAloud = isReadAloudSupported()
    && (voiceMode === 'storyteller' || (voiceMode === 'clone' && hasVoiceClone));

  return (
    <div className="baby-book-studio">
      <StoryChapterBanner
        storyMonth={babyAgeMonths}
        currentMonth={currentMonth}
        onMonthChange={onMonthChange}
      />
      <p className="baby-book-studio__lead">We’ll write an illustrated story for this month.</p>
      <StoryQuotaChip isPlus={isPlus} storiesRemaining={storiesRemaining} />

      <div className="baby-book-studio__cta-row">
        {canGenerate ? (
          <button
            type="button"
            className={`baby-book-btn baby-book-btn--primary${generating ? ' baby-book-btn--generating' : ''}`}
            onClick={handleGenerate}
            disabled={generating}
          >
            {generating ? 'Creating story…' : `Generate Month ${babyAgeMonths}'s story`}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="baby-book-btn baby-book-btn--primary"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? 'Creating…' : 'Try your free story'}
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

      <details className="baby-book-fold" open>
        <summary>Change this story</summary>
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
          <StorySourcePhotos photos={photos} onUpload={uploadPhoto} />
        </div>
      </details>

      {previewStory && (
        <>
          <StoryPreviewPanel
            story={previewStory}
            activeLanguage={activeLanguage}
            languageVariants={languageVariants}
            hasVoiceProfile={voiceMode === 'clone' && hasVoiceClone}
          />
          <StoryPreviewActions
            story={previewStory}
            isPlus={isPlus}
            onOpenBook={() => navigate(ROUTES.babyBookTab('book'))}
          />
        </>
      )}

      <details className="baby-book-fold">
        <summary>Read it in your voice</summary>
        <div className="baby-book-fold__body">
          <StoryHowItWorks />
          <button
            type="button"
            className="baby-book-btn baby-book-btn--ghost"
            onClick={handleReadAloud}
            disabled={!canReadAloud}
            title={canReadAloud ? 'Read story aloud' : 'Record your voice or use storyteller mode'}
          >
            <Icon name={narrating ? 'stop' : 'play'} size={16} weight="fill" />
            {narrating ? 'Stop' : 'Read it aloud'}
          </button>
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
        activeStoryId={activeStory?.id}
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
