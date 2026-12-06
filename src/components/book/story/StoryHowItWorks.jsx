const STEPS = [
  'Choose a language. The story is retold, not translated.',
  'We write an illustrated story for the month you picked.',
  'Record once, and the story can be read in your voice.',
];

function StoryHowItWorks() {
  return (
    <section aria-labelledby="story-how-heading">
      <h3 id="story-how-heading" className="baby-book-studio__section-title">How it works</h3>
      <ol className="baby-book-fold__steps">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

export default StoryHowItWorks;
