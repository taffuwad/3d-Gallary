import { useState } from 'react';
import {
  ChevronDown,
  Heart,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

export function Navbar() {
  const { cms, currencyCode, setCurrency } = useCms();
  const {
    activePageSlug,
    isProductOpen,
    isOverlayPageOpen,
    bagCount,
    savedIds,
    setBagOpen,
    setCmsOpen,
    setSearchOpen,
    setSavedOpen,
    navigateToPage,
    returnToGallery,
  } = useStore();

  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);

  const navPages = cms.pages.filter((p) => p.showInNav !== false);
  const currencies = Object.keys(cms.site.currencies || { USD: true });

  const handleNavClick = (page) => {
    if (page.template === 'gallery') {
      returnToGallery();
    } else {
      navigateToPage(page.slug);
    }
  };

  return (
    <header className={`zw-nav ${isOverlayPageOpen ? 'is-page-open' : ''}`}>
      <button
        type="button"
        className="zw-nav-logo zw-nav-anim"
        style={{ '--delay': '550ms' }}
        onClick={() => returnToGallery()}
      >
        {cms.site.brandName || 'Zestwell'}
      </button>

      <nav className="zw-nav-links" aria-label="Primary navigation">
        {navPages.map((page, idx) => {
          const isActive =
            !isProductOpen &&
            (activePageSlug === page.slug ||
              (page.template === 'gallery' && !isOverlayPageOpen));
          return (
            <button
              key={page.id}
              type="button"
              className={`zw-nav-link zw-nav-anim ${isActive ? 'is-active' : ''}`}
              style={{ '--delay': `${610 + idx * 50}ms` }}
              onClick={() => handleNavClick(page)}
            >
              {page.navLabel}
            </button>
          );
        })}
      </nav>

      <div className="zw-nav-right">
        <button
          type="button"
          className="zw-search-pill zw-nav-anim"
          style={{ '--delay': '850ms' }}
          onClick={() => setSearchOpen(true)}
          aria-label="Search prints and pages"
        >
          <Search style={{ width: 'calc(12 * var(--u))', minWidth: '12px' }} strokeWidth={1.6} />
          <span>Search…</span>
          <kbd className="zw-kbd">⌘K</kbd>
        </button>

        <div
          className="zw-currency-wrap zw-nav-anim"
          style={{ '--delay': '910ms' }}
        >
          <button
            type="button"
            className="zw-currency-pill"
            onClick={() => setCurrencyMenuOpen((v) => !v)}
            aria-expanded={currencyMenuOpen}
            aria-label="Select currency"
          >
            <span>{currencyCode}</span>
            <ChevronDown size={8} strokeWidth={1.8} />
          </button>

          {currencyMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                right: 0,
                background: 'var(--page)',
                border: '1px solid var(--ink-35)',
                borderRadius: '8px',
                padding: '4px',
                minWidth: '84px',
                boxShadow: '0 8px 24px rgba(58, 53, 80, 0.12)',
                zIndex: 50,
              }}
            >
              {currencies.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setCurrency(code);
                    setCurrencyMenuOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '6px 10px',
                    borderRadius: '5px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    background:
                      code === currencyCode ? 'var(--chip-on)' : 'transparent',
                  }}
                >
                  <span>{code}</span>
                  <span>{cms.site.currencies[code].symbol}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="zw-cms-btn zw-nav-desktop-only zw-nav-anim"
          style={{ '--delay': '940ms' }}
          onClick={() => setCmsOpen(true)}
          title="Open Admin Panel"
        >
          <SlidersHorizontal size={12} strokeWidth={1.6} />
          <span>Admin</span>
        </button>

        <button
          type="button"
          className="zw-icon-btn zw-nav-desktop-only zw-nav-anim"
          style={{ '--delay': '970ms' }}
          aria-label="Open admin panel"
          onClick={() => setCmsOpen(true)}
        >
          <User style={{ width: 'calc(18 * var(--u))', minWidth: '18px' }} strokeWidth={1.6} />
        </button>

        <button
          type="button"
          className="zw-icon-btn zw-nav-desktop-only zw-nav-anim"
          style={{ '--delay': '1020ms' }}
          aria-label="Saved prints"
          onClick={() => setSavedOpen(true)}
        >
          <Heart
            style={{ width: 'calc(18 * var(--u))', minWidth: '18px' }}
            strokeWidth={1.6}
            fill={savedIds.length > 0 ? 'var(--blush)' : 'none'}
          />
          {savedIds.length > 0 && (
            <span className="zw-bag-badge">{savedIds.length}</span>
          )}
        </button>

        <button
          type="button"
          className="zw-icon-btn zw-nav-bag-btn zw-nav-anim"
          style={{ '--delay': '1070ms' }}
          aria-label="Open shopping bag"
          onClick={() => setBagOpen(true)}
        >
          <ShoppingBag
            style={{ width: 'calc(18 * var(--u))', minWidth: '18px' }}
            strokeWidth={1.6}
          />
          {bagCount > 0 && <span className="zw-bag-badge">{bagCount}</span>}
        </button>
      </div>
    </header>
  );
}
