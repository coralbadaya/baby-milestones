import { useState } from 'react';
import { Link } from 'react-router-dom';
import TrustShell from './TrustShell';
import { interact } from '../utils/haptics';

function TrustPortrait({ portrait }) {
  const [failed, setFailed] = useState(false);
  if (!portrait?.src) return null;
  const initial = (portrait.alt || 'C').trim().charAt(0).toUpperCase() || 'C';

  return (
    <figure className="trust-portrait">
      {failed ? (
        <span className="trust-portrait__fallback" aria-hidden="true">{initial}</span>
      ) : (
        <img
          src={portrait.src}
          alt={portrait.alt || ''}
          width="220"
          height="275"
          onError={() => setFailed(true)}
        />
      )}
    </figure>
  );
}

/**
 * Renders a structured long-form content page (legal / company / trust).
 * Guide articles keep `.content-page` and do not use this shell.
 * @param {{ page: import('../data/legalContent').PAGES[string], breadcrumb?: import('react').ReactNode }} props
 */
function ContentPage({ page, breadcrumb }) {
  if (!page) return null;

  const layout = page.layout === 'policy' ? 'policy' : 'brief';

  return (
    <TrustShell
      icon={page.icon}
      title={page.title}
      updated={page.updated}
      breadcrumb={breadcrumb}
      related={page.related}
      heroSurface={page.surface || 'ivory'}
      bodySurface={page.surface || (layout === 'brief' ? 'ivory' : 'white')}
    >
      {page.note && <p className="trust-note">{page.note}</p>}
      <div className={`trust-blocks trust-blocks--${layout}`}>
        {page.body.map((block, i) => {
          const showPortrait = i === 0 && page.portrait;
          return (
            <section
              key={block.heading || i}
              className={`trust-block${block.tone === 'boundary' ? ' trust-block--boundary' : ''}${showPortrait ? ' trust-block--with-portrait' : ''}`}
            >
              <div className={showPortrait ? 'trust-block__copy' : undefined}>
                {block.heading && <h2>{block.heading}</h2>}
                {block.sources?.length > 0 && (
                  <ul className="trust-chips">
                    {block.sources.map((source) => (
                      <li key={source.label}>
                        <Link to={source.to} onClick={() => interact('tap', 'light')}>
                          {source.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {block.paragraphs?.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {block.facts && (
                  <dl className="trust-facts">
                    {block.facts.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>
                          {Array.isArray(value)
                            ? value.map((link) => (
                              <a key={link.href} href={link.href} onClick={() => interact('tap', 'light')}>
                                {link.text}
                              </a>
                            ))
                            : value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {block.list && (
                  <ul>
                    {block.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
              {showPortrait ? <TrustPortrait portrait={page.portrait} /> : null}
            </section>
          );
        })}
      </div>
      {page.offerings?.list?.length ? (
        <section className="trust-offerings" aria-labelledby="trust-offerings-title">
          <h2 id="trust-offerings-title">{page.offerings.heading}</h2>
          <ul>
            {page.offerings.list.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </TrustShell>
  );
}

export default ContentPage;
