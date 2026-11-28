import { X } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ArtworkMedia } from './ArtworkMedia.jsx';

export function SavedModal() {
  const { cms, formatPrice } = useCms();
  const { savedOpen, setSavedOpen, savedIds, toggleSaved, openPrint } =
    useStore();

  if (!savedOpen) return null;

  const savedPrints = cms.prints.filter((p) => savedIds.includes(p.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved prints"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(58, 53, 80, 0.28)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={() => setSavedOpen(false)}
    >
      <div
        style={{
          width: 'min(480px, 100%)',
          maxHeight: '76vh',
          background: 'var(--page)',
          border: '1px solid var(--ink-35)',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--ink-15)',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-condensed)',
              fontWeight: 600,
              fontSize: '22px',
              margin: 0,
              textTransform: 'uppercase',
            }}
          >
            SAVED PRINTS ({savedPrints.length})
          </h2>
          <button
            type="button"
            aria-label="Close saved prints"
            onClick={() => setSavedOpen(false)}
            style={{ width: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', padding: '18px 20px' }}>
          {savedPrints.length === 0 ? (
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                textAlign: 'center',
                color: 'var(--ink-60)',
                padding: '32px 0',
                margin: 0,
              }}
            >
              NO SAVED PRINTS YET — BOOKMARK ANY PRINT TO KEEP IT HERE
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {savedPrints.map((print) => (
                <div
                  key={print.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px',
                    border: '1px solid var(--ink-15)',
                  }}
                >
                  <ArtworkMedia
                    media={print.media}
                    alt={print.title}
                    style={{ width: '48px', aspectRatio: '3 / 4', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        const rect = e.currentTarget.closest('div')?.parentElement?.querySelector('div')?.getBoundingClientRect();
                        openPrint(print.id, rect || null);
                      }}
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontWeight: 500,
                        fontSize: '15px',
                        textAlign: 'left',
                      }}
                    >
                      {print.title}
                    </button>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        color: 'var(--ink-60)',
                      }}
                    >
                      {print.artist} · {formatPrice(print.price, { spaced: true })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleSaved(print.id)}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      color: 'var(--ink-60)',
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
