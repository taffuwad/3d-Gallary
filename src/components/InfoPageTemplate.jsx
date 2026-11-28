import { useMemo } from 'react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { AccordionList } from './AccordionList.jsx';
import { ProductCard } from './ProductCard.jsx';

export function InfoPageTemplate() {
  const { cms } = useCms();
  const { activePage, isProductOpen, openPrint, returnToGallery, setCmsOpen } =
    useStore();

  const isOpen =
    !isProductOpen && activePage && activePage.template === 'info';

  const featuredPrints = useMemo(() => {
    if (!activePage || !Array.isArray(activePage.featuredPrintIds)) {
      return cms.prints.slice(0, 3);
    }
    const idSet = new Set(activePage.featuredPrintIds);
    const list = cms.prints.filter((p) => idSet.has(p.id));
    return list.length > 0 ? list : cms.prints.slice(0, 3);
  }, [activePage, cms.prints]);

  return (
    <section
      className={`zw-list ${isOpen ? 'is-open' : ''}`}
      aria-hidden={!isOpen}
    >
      {activePage && activePage.template === 'info' && (
        <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ink-60)',
              }}
            >
              {activePage.kicker || 'ZESTWELL ARCHIVE'}
            </span>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setCmsOpen(true)}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  borderBottom: '1px solid var(--ink-35)',
                  paddingBottom: '2px',
                  minHeight: '24px',
                }}
              >
                Edit Page in CMS
              </button>
              <button
                type="button"
                onClick={() => returnToGallery()}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  borderBottom: '1px solid var(--ink)',
                  paddingBottom: '2px',
                  minHeight: '24px',
                }}
              >
                Return to 3D Gallery →
              </button>
            </div>
          </div>

          <h1
            className="zw-list-title"
            style={{
              fontSize: 'clamp(34px, 4.2vw, 56px)',
              lineHeight: 0.94,
              marginBottom: '14px',
            }}
          >
            {activePage.title}
          </h1>

          {activePage.subtitle && (
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontStyle: 'italic',
                fontSize: 'clamp(17px, 1.5vw, 22px)',
                lineHeight: 1.45,
                color: 'var(--ink-60)',
                maxWidth: '64ch',
                margin: '0 0 42px 0',
              }}
            >
              {activePage.subtitle}
            </p>
          )}

          {Array.isArray(activePage.sections) && activePage.sections.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '32px',
                paddingTop: '28px',
                borderTop: '1px solid var(--ink-15)',
                marginBottom: '44px',
              }}
            >
              {activePage.sections.map((sec, i) => (
                <article key={`${sec.heading}-${i}`}>
                  <h2
                    style={{
                      fontFamily: 'var(--font-condensed)',
                      fontWeight: 500,
                      fontSize: '20px',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      margin: '0 0 10px 0',
                    }}
                  >
                    {sec.heading}
                  </h2>
                  <p
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '15.5px',
                      lineHeight: 1.65,
                      color: 'var(--ink-60)',
                      margin: 0,
                    }}
                  >
                    {sec.body}
                  </p>
                </article>
              ))}
            </div>
          )}

          {Array.isArray(activePage.accordions) &&
            activePage.accordions.length > 0 && (
              <div style={{ maxWidth: '720px', marginBottom: '56px' }}>
                <AccordionList items={activePage.accordions} />
              </div>
            )}

          {featuredPrints.length > 0 && (
            <div
              style={{
                background: '#FBF3E4',
                padding: '28px 28px 36px',
                marginTop: '24px',
              }}
            >
              <h2
                style={{
                  fontFamily: 'var(--font-condensed)',
                  fontWeight: 600,
                  fontSize: '26px',
                  textTransform: 'uppercase',
                  margin: '0 0 22px 0',
                }}
              >
                CURATED EDITIONS
              </h2>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '32px',
                }}
              >
                {featuredPrints.map((print) => (
                  <ProductCard
                    key={print.id}
                    print={print}
                    onSelect={(picked, rect) => openPrint(picked.id, rect)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
