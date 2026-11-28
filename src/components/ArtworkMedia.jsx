import { useEffect, useRef, useState } from 'react';
import { getDomCropStyle } from '../utils/artworkCrop.js';

export function ArtworkMedia({
  media,
  alt = '',
  className = '',
  style = {},
  frameVariant = 'none',
  innerRef = null,
}) {
  const localRef = useRef(null);
  const targetRef = innerRef || localRef;
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 });
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [media?.src, media?.type, media?.cropIndex]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || media?.type !== 'sheet') return undefined;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize((prev) =>
          Math.abs(prev.w - rect.width) < 0.5 &&
          Math.abs(prev.h - rect.height) < 0.5
            ? prev
            : { w: rect.width, h: rect.height },
        );
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [media?.type, media?.cropIndex, media?.sheetUrl, targetRef]);

  const cropStyle =
    media?.type === 'sheet' ? getDomCropStyle(media, boxSize.w, boxSize.h) : {};

  let frameStyle = {};
  if (frameVariant === 'wood') {
    frameStyle = {
      outline: 'calc(4 * var(--w)) solid #C99A63',
      outlineOffset: '-1px',
    };
  } else if (frameVariant === 'dark') {
    frameStyle = {
      outline: 'calc(5 * var(--w)) solid #1d1b24',
      outlineOffset: '-1px',
    };
  }

  const safeImgSrc =
    media?.type === 'url' &&
    typeof media?.src === 'string' &&
    (/^(https?:\/\/|\/(?!\/))/i.test(media.src.trim()) ||
      /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(media.src.trim()))
      ? media.src.trim()
      : '';

  return (
    <div
      ref={targetRef}
      className={className}
      aria-label={alt}
      style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#F6EAD8',
        ...cropStyle,
        ...frameStyle,
        ...style,
      }}
    >
      {media?.type === 'url' && safeImgSrc && !imgError ? (
        <img
          src={safeImgSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      ) : null}

      {(media?.type === 'url' && (!safeImgSrc || imgError)) && (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            textAlign: 'center',
            background:
              'linear-gradient(155deg, #FBF3E3 0%, #F7D2D1 55%, #FCEB93 100%)',
            color: 'var(--ink)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-serif)',
              fontStyle: 'italic',
              fontSize: '13px',
              lineHeight: 1.3,
            }}
          >
            {alt || 'Studio Print'}
          </span>
        </div>
      )}
    </div>
  );
}
