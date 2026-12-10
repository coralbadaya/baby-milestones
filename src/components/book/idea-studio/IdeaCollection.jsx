import IdeaCard from './IdeaCard';

/** One group of special pages under a short label. */
function IdeaCollection({
  collection,
  ideasById,
  albumCount = 0,
  onOpenIdea,
  generating,
}) {
  const ideas = collection.ideaIds
    .map((id) => ideasById[id])
    .filter(Boolean);

  if (ideas.length === 0) return null;

  return (
    <section className="idea-collection" aria-labelledby={`collection-${collection.id}`}>
      <h2 id={`collection-${collection.id}`} className="idea-collection__title">
        {collection.heading}
      </h2>
      <ul className="idea-collection__list">
        {ideas.map((idea) => (
          <li key={idea.id}>
            <IdeaCard
              idea={idea}
              albumCount={albumCount}
              generating={generating}
              onOpen={onOpenIdea}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default IdeaCollection;
