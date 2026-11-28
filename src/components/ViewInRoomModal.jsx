import { useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { ArtworkMedia } from './ArtworkMedia.jsx';

const WALL_PRESETS = [
  { id: 'cream', label: 'Warm Plaster', bg: '#FBF3E3' },
  { id: 'blush', label: 'Soft Blush', bg: '#F7E2DF' },
  { id: 'sage', label: 'Morning Linen', bg: '#E9ECE3' },
];

export function ViewInRoomModal() {
  const { viewInRoomPrint, setViewInRoomPrint } = useStore();
  const [wallBg, setWallBg] = useState(WALL_PRESETS[0].bg);

  if (!viewInRoomPrint) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`View ${viewInRoomPrint.title} in room`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(58, 53, 80, 0.36)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={() => setViewInRoomPrint(null)}
    >
      <div
        style={{
          width: 'min(740px, 100%)',
          background: 'var(--page)',
          border: '1px solid var(--ink-35)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--ink-15)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            Room Preview — {viewInRoomPrint.title}
          </span>
          <button
            type="button"
            aria-label="Close room preview"
            onClick={() => setViewInRoomPrint(null)}
            style={{ width: '28px', height: '28px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            background: wallBg,
            padding: '48px 24px 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transition: 'background 0.25s ease',
          }}
        >
          <div
            style={{
              width: 'min(220px, 52vw)',
              aspectRatio: '3 / 4.08',
              boxShadow:
                '0 0 0 8px #F6EAD8, 0 0 0 15px #D3AA72, 0 22px 44px rgba(58,53,80,0.18)',
              marginBottom: '48px',
            }}
          >
            <ArtworkMedia
              media={viewInRoomPrint.media}
              alt={viewInRoomPrint.title}
              style={{ width: '100%', height: '100%' }}
            />
          </div>

          <div
            style={{
              width: '100%',
              height: '56px',
              background: '#EAD5B3',
              borderTop: '1px solid rgba(58,53,80,0.12)',
            }}
          />
        </div>

        <div
          style={{
            padding: '14px 20px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {WALL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`zw-chip ${wallBg === preset.bg ? 'is-selected' : ''}`}
                onClick={() => setWallBg(preset.bg)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'var(--ink-60)',
            }}
          >
            Shown in Classic Oak Frame (A2 scale)
          </span>
        </div>
      </div>
    </div>
  );
}
