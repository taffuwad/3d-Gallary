import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bookmark, Box } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { getDomCropStyle } from '../utils/artworkCrop.js';
import { ArtworkMedia } from './ArtworkMedia.jsx';
import { OptionChipGroup } from './OptionChipGroup.jsx';
import { AccordionList } from './AccordionList.jsx';
import { ProductCard } from './ProductCard.jsx';

export function ProductDetailView() {
  const { cms, formatPrice } = useCms();
  const {
    activePrint,
    flyerPayload,
    openPrint,
    addToBag,
    savedIds,
    toggleSaved,
    setViewInRoomPrint,
    returnToGallery,
  } = useStore();

  const pageRef = useRef(null);
  const stageRef = useRef(null);

  const [paper, setPaper] = useState(cms.productOptions.papers[0]);
  const [size, setSize] = useState(cms.productOptions.sizes[0]);
  const [signature, setSignature] = useState(cms.productOptions.signatures[0]);
  const [frame, setFrame] = useState(cms.productOptions.frames[0].label);
  const [quantity, setQuantity] = useState(1);

  const [imageLanded, setImageLanded] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);

  // Reset selections when switching prints
  useEffect(() => {
    if (!activePrint) return;
    setPaper(cms.productOptions.papers[0]);
    setSize(cms.productOptions.sizes[0]);
    setSignature(cms.productOptions.signatures[0]);
    setFrame(cms.productOptions.frames[0].label);
    setQuantity(1);
    if (pageRef.current) {
      pageRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activePrint?.id, cms.productOptions]);

  // Flyer WAAPI animation + 1000ms detail reveal
  useEffect(() => {
    if (!activePrint) {
      setImageLanded(false);
      setDetailsVisible(false);
      return undefined;
    }

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (reducedMotion || !flyerPayload?.sourceRect) {
      setImageLanded(true);
      setDetailsVisible(true);
      return undefined;
    }

    setImageLanded(false);
    setDetailsVisible(false);

    let flyerEl = null;
    const rafId = window.requestAnimationFrame(() => {
      const targetEl = stageRef.current;
      if (!targetEl) {
        setImageLanded(true);
        return;
      }

      const src = flyerPayload.sourceRect;
      const dst = targetEl.getBoundingClientRect();

      flyerEl = document.createElement('div');
      flyerEl.style.position = 'fixed';
      flyerEl.style.left = `${src.left}px`;
      flyerEl.style.top = `${src.top}px`;
      flyerEl.style.width = `${src.width}px`;
      flyerEl.style.height = `${src.height}px`;
      flyerEl.style.zIndex = '35';
      flyerEl.style.pointerEvents = 'none';
      flyerEl.style.transformOrigin = 'top left';
      flyerEl.style.overflow = 'hidden';
      flyerEl.style.backgroundColor = '#F6EAD8';

      if (activePrint.media?.type === 'sheet') {
        const crop = getDomCropStyle(activePrint.media, src.width, src.height);
        Object.assign(flyerEl.style, crop);
      } else if (activePrint.media?.src) {
        const img = document.createElement('img');
        img.src = activePrint.media.src;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        flyerEl.appendChild(img);
      }

      document.body.appendChild(flyerEl);

      const dx = dst.left - src.left;
      const dy = dst.top - src.top;
      const sx = dst.width / Math.max(1, src.width);
      const sy = dst.height / Math.max(1, src.height);

      const anim = flyerEl.animate(
        [
          { transform: 'translate(0px, 0px) scale(1, 1)' },
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        ],
        {
          duration: 300,
          easing: 'cubic-bezier(0.25, 0.75, 0.25, 1)',
          fill: 'forwards',
        },
      );

      anim.onfinish = () => {
        setImageLanded(true);
        if (flyerEl && flyerEl.parentNode) {
          flyerEl.parentNode.removeChild(flyerEl);
        }
        flyerEl = null;
      };
    });

    const detailsTimer = window.setTimeout(() => {
      setDetailsVisible(true);
    }, 1000);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(detailsTimer);
      if (flyerEl && flyerEl.parentNode) {
        flyerEl.parentNode.removeChild(flyerEl);
      }
    };
  }, [activePrint, flyerPayload]);

  const collectionRow = useMemo(() => {
    if (!activePrint || cms.prints.length === 0) return [];
    const startIdx = cms.prints.findIndex((p) => p.id === activePrint.id);
    const count = Math.min(4, cms.prints.length);
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push(cms.prints[(startIdx + i) % cms.prints.length]);
    }
    return items;
  }, [activePrint, cms.prints]);

  const frameStyle = useMemo(() => {
    const found = cms.productOptions.frames.find((f) => f.label === frame);
    return found ? found.style : 'none';
  }, [cms.productOptions.frames, frame]);

  const isSaved = activePrint ? savedIds.includes(activePrint.id) : false;

  return (
    <section
      id="page"
      ref={pageRef}
      className={`zw-page ${activePrint ? 'is-open' : ''}`}
      aria-hidden={!activePrint}
    >
      {activePrint && (
        <>
          <div
            style={{
              paddingTop: 'max(68px, calc(76 * var(--w)))',
              paddingLeft: '0px',
              paddingRight: 'max(20px, calc(48 * var(--w)))',
            }}
          >
            <button
              type="button"
              onClick={() => returnToGallery(activePrint.id)}
              className="zw-chip"
              style={{
                position: 'relative',
                left: '0px',
                gap: '8px',
                borderRadius: '99px',
                background: 'rgba(255, 255, 255, 0.55)',
              }}
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
              <span>Back to Home</span>
            </button>
          </div>

          <div
            className="zw-page-grid"
            style={{ paddingTop: 'max(18px, calc(20 * var(--w)))' }}
          >
            <div className="zw-page-sticky">
              <div
                ref={stageRef}
                className="zw-print-stage"
                style={{ opacity: imageLanded ? 1 : 0 }}
              >
                <ArtworkMedia
                  media={activePrint.media}
                  alt={`${activePrint.title} by ${activePrint.artist}`}
                  frameVariant={frameStyle}
                  style={{ width: '100%', height: '100%' }}
                />
              </div>

              <div
                className="zw-print-meta zw-details-fade"
                style={{ opacity: detailsVisible ? 1 : 0 }}
              >
                <span>1/1</span>

                <button
                  type="button"
                  onClick={() => setViewInRoomPrint(activePrint)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '24px',
                  }}
                >
                  <Box
                    style={{ width: 'calc(17 * var(--w))', minWidth: '16px' }}
                    strokeWidth={1.6}
                  />
                  <span>View in room</span>
                </button>

                <button
                  type="button"
                  aria-label={isSaved ? 'Remove bookmark' : 'Bookmark print'}
                  onClick={() => toggleSaved(activePrint.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minWidth: '24px',
                    minHeight: '24px',
                  }}
                >
                  <Bookmark
                    style={{ width: 'calc(17 * var(--w))', minWidth: '16px' }}
                    strokeWidth={1.6}
                    fill={isSaved ? 'var(--ink)' : 'none'}
                  />
                </button>
              </div>
            </div>

            <div
              className="zw-page-details zw-details-fade"
              style={{ opacity: detailsVisible ? 1 : 0 }}
            >

              <h1 className="zw-print-title">{activePrint.title}</h1>
              <div className="zw-print-artist">{activePrint.artist}</div>
              <p className="zw-print-desc">{activePrint.description}</p>

              <div className="zw-print-price">
                {formatPrice(activePrint.price, { spaced: true })}
              </div>
              <div className="zw-tax-line">{cms.site.taxNote}</div>

              <div className="zw-option-stack">
                <OptionChipGroup
                  label="Paper"
                  selectedValue={paper}
                  options={cms.productOptions.papers}
                  onSelect={setPaper}
                />

                <OptionChipGroup
                  label="Size"
                  selectedValue={size}
                  options={cms.productOptions.sizes}
                  onSelect={setSize}
                />

                <OptionChipGroup
                  label="Signature"
                  selectedValue={signature}
                  options={cms.productOptions.signatures}
                  onSelect={setSignature}
                />

                <OptionChipGroup
                  label="Frame"
                  variant="frame"
                  selectedValue={frame}
                  options={cms.productOptions.frames}
                  onSelect={setFrame}
                  previewMedia={activePrint.media}
                />
              </div>

              <div className="zw-buy-row">
                <div className="zw-qty-box" aria-label="Quantity selector">
                  <button
                    type="button"
                    className="zw-qty-btn"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    className="zw-qty-btn"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(9, q + 1))}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="zw-add-btn"
                  onClick={() =>
                    addToBag(activePrint, {
                      paper,
                      size,
                      signature,
                      frame,
                      quantity,
                    })
                  }
                >
                  ADD TO BAG
                </button>
              </div>

              <AccordionList items={cms.productOptions.accordions} />
            </div>
          </div>

          <div
            className="zw-collection-band zw-details-fade"
            style={{ opacity: detailsVisible ? 1 : 0 }}
          >
            <h2 className="zw-collection-heading">GET THE COLLECTION</h2>
            <div className="zw-collection-row">
              {collectionRow.map((item) => (
                <ProductCard
                  key={item.id}
                  print={item}
                  onSelect={(picked, rect) => openPrint(picked.id, rect)}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
