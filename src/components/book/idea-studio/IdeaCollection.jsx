import IdeaCard from './IdeaCard';

/**
 * One group of special pages: a short label over a shelf of cards. A phone
 * swipes the shelf sideways; a wide screen lays the cards out in a grid.
 */
function IdeaCollection({ collection, ideasById, photos = [], onOpenIdea, generating }) {
  const ideas = collection.ideaIds
    .map((id) => ideasById[id])
    .filter(Boolean);

  if (ideas.length === 0) return null;

  return (
    <section className="idea-collection" aria-labelledby={`collection-${collection.id}`}>
      <h2 id={`collection-${collection.id}`} className="idea-collection__title">
        {collection.heading}
      </h2>
      <ul className="idea-shelf">
        {ideas.map((idea, index) => (
          <li key={idea.id} style={{ '--i': index }}>
            <IdeaCard idea={idea} photos={photos} generating={generating} onOpen={onOpenIdea} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default IdeaCollection;
