import { useState } from 'react';

export function AccordionList({ items = [], defaultOpenId = null }) {
  const [openId, setOpenId] = useState(defaultOpenId);

  const toggle = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="zw-accordions">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="zw-acc-item">
            <button
              type="button"
              className="zw-acc-trigger"
              aria-expanded={isOpen}
              onClick={() => toggle(item.id)}
            >
              <span>{item.title}</span>
              <span
                className={`zw-acc-plus ${isOpen ? 'is-open' : ''}`}
                aria-hidden="true"
              >
                +
              </span>
            </button>
            <div
              className="zw-acc-panel"
              style={{
                maxHeight: isOpen ? '260px' : '0px',
                opacity: isOpen ? 1 : 0,
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 'max(13.5px, calc(13.5 * var(--w)))',
                  lineHeight: 1.55,
                  color: 'var(--ink-60)',
                  margin: '0 0 16px 0',
                }}
              >
                {item.body}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
