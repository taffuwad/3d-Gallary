import { useMemo } from 'react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ProductCard } from './ProductCard.jsx';

export function CollectionTemplate() {
  const { cms } = useCms();
  const { activePage, isProductOpen, openPrint, setCmsOpen, returnToGallery } =
    useStore();

  const isOpen =
    !isProductOpen && activePage && activePage.template === 'collection';

  const printsToShow = useMemo(() => {
    if (!activePage || !Array.isArray(activePage.printIds) || activePage.printIds.length === 0) {
      return cms.prints;
    }
    const idSet = new Set(activePage.printIds);
    const filtered = cms.prints.filter((p) => idSet.has(p.id));
    return filtered.length > 0 ? filtered : cms.prints;
  }, [activePage, cms.prints]);

  return (
    <section
      id="list"
      className={`zw-list ${isOpen ? 'is-open' : ''}`}
      aria-hidden={!isOpen}
    >
      {activePage && (
        <>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '16px',
              marginBottom: 'calc(24 * var(--w))',
            }}
          >
            <div>
              <h1 className="zw-list-title" style={{ marginBottom: '6px' }}>
                {activePage.title}
              </h1>
              {activePage.subtitle && (
                <p
                  style={{
                    fontFamily: 'var(--font-serif)',
                    fontStyle: 'italic',
                    fontSize: 'max(14px, calc(16 * var(--w)))',
                    color: 'var(--ink-60)',
                    margin: 0,
                  }}
                >
                  {activePage.subtitle}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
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
                Admin Panel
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
                3D Gallery →
              </button>
            </div>
          </div>

          <div className="zw-list-grid">
            {printsToShow.map((print) => (
              <ProductCard
                key={print.id}
                print={print}
                onSelect={(picked, rect) => openPrint(picked.id, rect)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
