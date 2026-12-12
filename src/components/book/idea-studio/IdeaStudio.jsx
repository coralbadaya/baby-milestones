import { useEffect, useMemo, useState } from 'react';
import { IDEA_COLLECTIONS } from '../../../data/bookIdeasConfig';
import { buildSelectablePhotos } from '../../../utils/ideaStudioPhotos';
import { useVoiceProfiles } from '../../../hooks/useVoiceProfiles';
import { useFamilyLetter } from '../../../hooks/useFamilyLetter';
import MemorySourceSection from './MemorySourceSection';
import IdeaCollection from './IdeaCollection';
import IdeaCreationFlow from './IdeaCreationFlow';
import { LetterSheet } from '../FamilyLetter';
import { trackIdeaStudio } from './trackIdeaStudio';
import { openIdeaDestination } from '../../../utils/bookIdeaLayout';

/**
 * Special pages: extra pages for the book, made from the photos already in
 * it. Each one is a card with a small drawing of the page it makes; picking
 * one opens a sheet that says what it needs and makes it.
 */
function IdeaStudio({
  ideas = [],
  ideasLoading = false,
  albumPhotos = [],
  firstMoments = {},
  birthDate,
  generating,
  onGenerate,
  uploadPhoto,
}) {
  const { blessings } = useVoiceProfiles();
  const [activeIdea, setActiveIdea] = useState(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const letter = useFamilyLetter(birthDate);

  const selectablePhotos = useMemo(
    () => buildSelectablePhotos(albumPhotos, firstMoments),
    [albumPhotos, firstMoments],
  );

  const ideasById = useMemo(() => {
    const map = {};
    ideas.forEach((idea) => { map[idea.id] = idea; });
    return map;
  }, [ideas]);

  useEffect(() => {
    trackIdeaStudio('studio_view');
  }, []);

  const handleGenerate = async (conceptId, matchedPhotoIds, meta) => {
    return onGenerate(conceptId, matchedPhotoIds, meta);
  };

  return (
    <div className="idea-studio">
      <MemorySourceSection
        photos={selectablePhotos}
        onUpload={uploadPhoto}
      />

      {ideasLoading && (
        <p className="idea-studio__loading baby-book-section-sub" role="status">
          Loading the pages you have started…
        </p>
      )}

      <div className="idea-studio__collections">
        {IDEA_COLLECTIONS.map((collection) => (
          <IdeaCollection
            key={collection.id}
            collection={collection}
            ideasById={ideasById}
            photos={selectablePhotos}
            generating={generating}
            onOpenIdea={(idea) => {
              trackIdeaStudio('card_view', { ideaId: idea.id });
              // The letter is the same one Family holds: it opens the same sheet.
              if (openIdeaDestination(idea.id) === 'letter') setLetterOpen(true);
              else setActiveIdea(idea);
            }}
          />
        ))}
      </div>

      {activeIdea && (
        <IdeaCreationFlow
          idea={activeIdea}
          photos={selectablePhotos}
          blessingCount={blessings?.length || 0}
          uploadPhoto={uploadPhoto}
          onClose={() => setActiveIdea(null)}
          onGenerate={handleGenerate}
        />
      )}

      {letterOpen && <LetterSheet letter={letter} onClose={() => setLetterOpen(false)} />}
    </div>
  );
}

export default IdeaStudio;
