import { useRef } from 'react';
import { useCms } from '../context/CmsContext.jsx';
import { ArtworkMedia } from './ArtworkMedia.jsx';

export function ProductCard({ print, onSelect, className = '' }) {
  const { formatPrice } = useCms();
  const artRef = useRef(null);

  const handleClick = () => {
    const rect = artRef.current ? artRef.current.getBoundingClientRect() : null;
    onSelect?.(print, rect);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`zw-card ${className}`}
    >
      <ArtworkMedia
        innerRef={artRef}
        media={print.media}
        alt={`${print.title} by ${print.artist}`}
        className="zw-card-art"
      />
      <div className="zw-card-title">{print.title}</div>
      <div className="zw-card-artist">{print.artist}</div>
      <div className="zw-card-price">{formatPrice(print.price, { spaced: true })}</div>
    </button>
  );
}
