import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ArtworkMedia } from './ArtworkMedia.jsx';

export function SearchModal() {
  const { cms, formatPrice } = useCms();
  const { searchOpen, setSearchOpen, openPrint, navigateToPage, returnToGallery } =
    useStore();

  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const trimmed = query.trim().toLowerCase();

  const matchingPrints = useMemo(() => {
    if (!trimmed) return cms.prints.slice(0, 6);
    return cms.prints.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.artist.toLowerCase().includes(trimmed) ||
        p.year.includes(trimmed) ||
        p.description.toLowerCase().includes(trimmed),
    );
  }, [cms.prints, trimmed]);

  const matchingPages = useMemo(() => {
    if (!trimmed) return cms.pages;
    return cms.pages.filter(
      (pg) =>
        pg.navLabel.toLowerCase().includes(trimmed) ||
        pg.title.toLowerCase().includes(trimmed),
    );
  }, [cms.pages, trimmed]);

  if (!searchOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Zestwell catalog"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(58, 53, 80, 0.28)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '80px 16px 24px',
      }}
      onClick={() => setSearchOpen(false)}
    >
      <div
        style={{
          width: 'min(640px, 100%)',
          maxHeight: '78vh',
          background: 'var(--page)',
          border: '1px solid var(--ink-35)',
          boxShadow: '0 24px 60px rgba(58, 53, 80, 0.16)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid var(--ink-15)',
          }}
        >
          <Search size={18} strokeWidth={1.6} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prints, artists, years, or pages…"
            style={{
              flex: 1,
              border: 0,
              outline: 0,
              background: 'transparent',
              fontFamily: 'var(--font-serif)',
              fontSize: '16px',
              color: 'var(--ink)',
            }}
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
            style={{
              width: '28px',
              height: '28px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', padding: '16px 20px 22px' }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--ink-60)',
              marginBottom: '10px',
            }}
          >
            Prints ({matchingPrints.length})
          </div>

          {matchingPrints.length === 0 ? (
            <p
              style={{
                fontFamily: 'var(--font-serif)',
                fontStyle: 'italic',
                color: 'var(--ink-60)',
                margin: '0 0 18px 0',
              }}
            >
              No matching prints found.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
              {matchingPrints.map((print) => (
                <button
                  key={print.id}
                  type="button"
                  onClick={(e) => {
                    const thumb = e.currentTarget.querySelector('.zw-search-thumb');
                    const rect = thumb ? thumb.getBoundingClientRect() : null;
                    openPrint(print.id, rect);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '8px',
                    textAlign: 'left',
                    border: '1px solid var(--ink-15)',
                    background: 'rgba(255,255,255,0.45)',
                  }}
                >
                  <ArtworkMedia
                    media={print.media}
                    alt={print.title}
                    className="zw-search-thumb"
                    style={{ width: '44px', aspectRatio: '3 / 4', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '15px' }}>
                      {print.title}
                    </div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: '13px', color: 'var(--ink-60)' }}>
                      {print.artist} · {print.year}
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                    {formatPrice(print.price, { spaced: true })}
                  </div>
                </button>
              ))}
            </div>
          )}

          {matchingPages.length > 0 && (
            <>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--ink-60)',
                  marginBottom: '10px',
                }}
              >
                Pages ({matchingPages.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {matchingPages.map((pg) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => {
                      if (pg.template === 'gallery') returnToGallery();
                      else navigateToPage(pg.slug);
                    }}
                    className="zw-chip"
                  >
                    {pg.navLabel} — {pg.template}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
