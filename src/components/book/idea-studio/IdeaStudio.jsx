import { useEffect, useMemo, useState } from 'react';
import { IDEA_COLLECTIONS } from '../../../data/bookIdeasConfig';
import { buildSelectablePhotos } from '../../../utils/ideaStudioPhotos';
import { useBabyIdentity } from '../../../hooks/useBabyIdentity';
import { useVoiceProfiles } from '../../../hooks/useVoiceProfiles';
import MemorySourceSection from './MemorySourceSection';
import IdeaCollection from './IdeaCollection';
import IdeaCreationFlow from './IdeaCreationFlow';
import { trackIdeaStudio } from './trackIdeaStudio';

/**
 * Special pages: extra pages for the book, made from the photos already in
 * it. The screen is a short list; what each page does in detail is said in
 * the flow that opens when one is picked.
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
  const { babyProfileId } = useBabyIdentity();
  const { blessings } = useVoiceProfiles();
  const [activeIdea, setActiveIdea] = useState(null);

  const selectablePhotos = useMemo(
    () => buildSelectablePhotos(albumPhotos, firstMoments),
    [albumPhotos, firstMoments],
  );

  const albumCount = selectablePhotos.length;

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
      <p className="baby-book-section-sub idea-studio__lead">
        Extra pages for the book, made from your photos. Pick one to start it.
      </p>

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
            albumCount={albumCount}
            generating={generating}
            onOpenIdea={(idea) => {
              trackIdeaStudio('card_view', { ideaId: idea.id });
              setActiveIdea(idea);
            }}
          />
        ))}
      </div>

      {activeIdea && (
        <IdeaCreationFlow
          idea={activeIdea}
          photos={selectablePhotos}
          birthDate={birthDate}
          babyProfileId={babyProfileId}
          blessingCount={blessings?.length || 0}
          uploadPhoto={uploadPhoto}
          onClose={() => setActiveIdea(null)}
          onGenerate={handleGenerate}
        />
      )}
    </div>
  );
}

export default IdeaStudio;
