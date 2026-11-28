import { ArtworkMedia } from './ArtworkMedia.jsx';

export function OptionChipGroup({
  label,
  selectedValue,
  options,
  onSelect,
  variant = 'text',
  previewMedia = null,
}) {
  return (
    <div>
      <div className="zw-option-label">
        <span>{label}:</span>
        <span style={{ color: 'var(--ink-60)', textTransform: 'none', letterSpacing: '0.02em' }}>
          {selectedValue}
        </span>
      </div>

      <div className="zw-option-chips">
        {options.map((opt) => {
          const optLabel = typeof opt === 'string' ? opt : opt.label;
          const optStyle = typeof opt === 'object' ? opt.style : 'none';
          const isSelected = selectedValue === optLabel;

          if (variant === 'frame') {
            return (
              <button
                key={optLabel}
                type="button"
                onClick={() => onSelect(optLabel)}
                className={`zw-frame-chip ${isSelected ? 'is-selected' : ''}`}
                aria-pressed={isSelected}
              >
                <ArtworkMedia
                  media={previewMedia}
                  alt={optLabel}
                  frameVariant={optStyle}
                  style={{
                    width: 'calc(38 * var(--w))',
                    minWidth: '34px',
                    aspectRatio: '3 / 4',
                  }}
                />
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 'max(11px, calc(10 * var(--w)))',
                  }}
                >
                  {optLabel}
                </span>
              </button>
            );
          }

          return (
            <button
              key={optLabel}
              type="button"
              onClick={() => onSelect(optLabel)}
              className={`zw-chip ${isSelected ? 'is-selected' : ''}`}
              aria-pressed={isSelected}
            >
              {optLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
