import { useEffect, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { ArtworkMedia } from './ArtworkMedia.jsx';

export function BagDrawer() {
  const { cms, currencyCode, formatPrice } = useCms();
  const {
    bag,
    bagOpen,
    setBagOpen,
    bagSubtotalUsd,
    updateBagQty,
    removeFromBag,
    clearBag,
    saveOrder,
    setCmsOpen,
  } = useStore();

  const [step, setStep] = useState('bag'); // 'bag' | 'checkout' | 'confirmed'
  const [orderNumber, setOrderNumber] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    postal: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && bagOpen) {
        setBagOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bagOpen, setBagOpen]);

  useEffect(() => {
    if (!bagOpen && step === 'confirmed') {
      setStep('bag');
    }
  }, [bagOpen, step]);

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.address.trim()) {
      setFormError('Please enter your name, email, and shipping address.');
      return;
    }
    setFormError('');
    const num = `ZW-${Math.floor(1000 + Math.random() * 9000)}`;

    const orderItems = bag.map((item) => {
      const print =
        cms.prints.find((p) => p.id === item.printId) || item.snapshot || {};
      return {
        printId: item.printId,
        title: print.title || 'Studio Print',
        artist: print.artist || '',
        unitPriceUsd: Number(print.price) || 0,
        quantity: item.quantity,
        paper: item.paper,
        size: item.size,
        signature: item.signature,
        frame: item.frame,
      };
    });

    saveOrder({
      id: num,
      customer: { ...form },
      currency: currencyCode,
      subtotalUsd: bagSubtotalUsd,
      items: orderItems,
    });

    setOrderNumber(num);
    clearBag();
    setStep('confirmed');
  };

  return (
    <>
      <div
        className={`zw-drawer-backdrop ${bagOpen ? 'is-open' : ''}`}
        onClick={() => setBagOpen(false)}
      />

      <aside
        className={`zw-drawer ${bagOpen ? 'is-open' : ''} ${
          step === 'checkout' ? 'is-checkout' : ''
        }`}
        aria-label="Shopping bag"
        aria-hidden={!bagOpen}
      >
        <div
          className="zw-drawer-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: '18px',
            borderBottom: '1px solid var(--ink-15)',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--font-condensed)',
              fontWeight: 600,
              fontSize: 'max(22px, calc(26 * var(--w)))',
              textTransform: 'uppercase',
              margin: 0,
            }}
          >
            {step === 'checkout'
              ? 'CHECKOUT'
              : step === 'confirmed'
                ? 'ORDER CONFIRMED'
                : 'YOUR BAG'}
          </h2>
          <button
            type="button"
            aria-label="Close bag"
            onClick={() => setBagOpen(false)}
            style={{
              width: '32px',
              height: '32px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={20} strokeWidth={1.6} />
          </button>
        </div>

        <div
          className="zw-drawer-content"
          style={{ flex: 1, overflowY: 'auto', padding: '16px 0' }}
        >
          {step === 'confirmed' ? (
            <div style={{ paddingTop: '24px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '99px',
                  background: 'var(--ink)',
                  color: 'var(--wall)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                }}
              >
                <Check size={20} />
              </div>
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  margin: '0 0 8px 0',
                }}
              >
                ORDER #{orderNumber}
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '16px',
                  lineHeight: 1.5,
                  margin: '0 0 18px 0',
                }}
              >
                Thank you, {form.name}. Your order has been saved and your
                archival prints are queued for dispatch to {form.address}
                {form.city ? `, ${form.city}` : ''}.
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: 'var(--ink-60)',
                  marginBottom: '18px',
                }}
              >
                Receipt sent to {form.email}
              </p>
              <button
                type="button"
                className="zw-chip"
                onClick={() => {
                  setBagOpen(false);
                  setCmsOpen(true);
                }}
              >
                View Order in Admin →
              </button>
            </div>
          ) : step === 'checkout' ? (
            <form
              id="zw-checkout-form"
              className="zw-checkout-form"
              onSubmit={handlePlaceOrder}
            >
              <button
                type="button"
                onClick={() => setStep('bag')}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--ink-60)',
                  marginBottom: '16px',
                  minHeight: '24px',
                }}
              >
                ← Back to bag
              </button>

              <div className="zw-checkout-fields">
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    Full Name
                  </span>
                  <input
                    className="zw-checkout-input"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Clara Lindholm"
                    style={{
                      background: 'rgba(255,255,255,0.6)',
                      border: '1px solid var(--ink-35)',
                      padding: '10px 12px',
                      fontFamily: 'var(--font-serif)',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    Email
                  </span>
                  <input
                    className="zw-checkout-input"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="clara@example.com"
                    style={{
                      background: 'rgba(255,255,255,0.6)',
                      border: '1px solid var(--ink-35)',
                      padding: '10px 12px',
                      fontFamily: 'var(--font-serif)',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    Shipping Address
                  </span>
                  <input
                    className="zw-checkout-input"
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="42 Sunlit Terrace"
                    style={{
                      background: 'rgba(255,255,255,0.6)',
                      border: '1px solid var(--ink-35)',
                      padding: '10px 12px',
                      fontFamily: 'var(--font-serif)',
                    }}
                  />
                </label>

                <div className="zw-checkout-city-postal">
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                      City
                    </span>
                    <input
                      className="zw-checkout-input"
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Copenhagen"
                      style={{
                        background: 'rgba(255,255,255,0.6)',
                        border: '1px solid var(--ink-35)',
                        padding: '10px 12px',
                        fontFamily: 'var(--font-serif)',
                      }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                      Postal Code
                    </span>
                    <input
                      className="zw-checkout-input"
                      type="text"
                      value={form.postal}
                      onChange={(e) => setForm({ ...form, postal: e.target.value })}
                      placeholder="1150"
                      style={{
                        background: 'rgba(255,255,255,0.6)',
                        border: '1px solid var(--ink-35)',
                        padding: '10px 12px',
                        fontFamily: 'var(--font-serif)',
                      }}
                    />
                  </label>
                </div>

                {formError && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#8f2230', margin: 0 }}>
                    {formError}
                  </p>
                )}
              </div>
            </form>
          ) : bag.length === 0 ? (
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                letterSpacing: '0.12em',
                textAlign: 'center',
                marginTop: 'calc(120 * var(--w))',
                color: 'var(--ink-60)',
              }}
            >
              YOUR BAG IS EMPTY
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {bag.map((item) => {
                const print =
                  cms.prints.find((p) => p.id === item.printId) ||
                  item.snapshot;
                if (!print) return null;
                const isJustAdded = Date.now() - item.addedAt < 1200;

                return (
                  <div
                    key={item.lineKey}
                    className={isJustAdded ? 'zw-bag-item-rise' : ''}
                    style={{
                      '--bag-delay': isJustAdded ? '750ms' : '0ms',
                      display: 'flex',
                      gap: '14px',
                      paddingBottom: '16px',
                      borderBottom: '1px solid var(--ink-15)',
                    }}
                  >
                    <ArtworkMedia
                      media={print.media}
                      alt={print.title}
                      style={{
                        width: 'max(58px, calc(66 * var(--w)))',
                        aspectRatio: '3 / 4',
                        flexShrink: 0,
                      }}
                    />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '8px',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontFamily: 'var(--font-serif)',
                              fontWeight: 500,
                              fontSize: 'max(14px, calc(14 * var(--w)))',
                            }}
                          >
                            {print.title}
                          </div>
                          <div
                            style={{
                              fontFamily: 'var(--font-serif)',
                              fontStyle: 'italic',
                              fontSize: 'max(12px, calc(13 * var(--w)))',
                              color: 'var(--ink-60)',
                            }}
                          >
                            {print.artist}
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${print.title}`}
                          onClick={() => removeFromBag(item.lineKey)}
                          style={{
                            width: '24px',
                            height: '24px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--ink-60)',
                          }}
                        >
                          <Trash2 size={14} strokeWidth={1.6} />
                        </button>
                      </div>

                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 'max(11px, calc(11 * var(--w)))',
                          color: 'var(--ink-60)',
                          marginTop: '4px',
                        }}
                      >
                        {item.size} · {item.frame}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: '10px',
                        }}
                      >
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid var(--ink-35)',
                            height: '26px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                          }}
                        >
                          <button
                            type="button"
                            aria-label="Decrease bag item quantity"
                            onClick={() => updateBagQty(item.lineKey, -1)}
                            style={{ width: '24px', height: '24px' }}
                          >
                            −
                          </button>
                          <span style={{ minWidth: '20px', textAlign: 'center' }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase bag item quantity"
                            onClick={() => updateBagQty(item.lineKey, 1)}
                            style={{ width: '24px', height: '24px' }}
                          >
                            +
                          </button>
                        </div>

                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                          }}
                        >
                          {formatPrice(print.price * item.quantity, {
                            spaced: true,
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div
          className="zw-drawer-footer"
          style={{
            borderTop: '1px solid var(--ink-35)',
            paddingTop: '16px',
          }}
        >
          {step !== 'confirmed' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '14px',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
              }}
            >
              <span>Subtotal</span>
              <span>{formatPrice(bagSubtotalUsd, { spaced: true })}</span>
            </div>
          )}

          {step === 'bag' ? (
            <button
              type="button"
              disabled={bag.length === 0}
              onClick={() => setStep('checkout')}
              style={{
                width: '100%',
                height: 'max(46px, calc(50 * var(--w)))',
                background: 'var(--ink)',
                color: 'var(--wall)',
                fontFamily: 'var(--font-condensed)',
                fontWeight: 500,
                fontSize: 'max(16px, calc(17 * var(--w)))',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                opacity: bag.length === 0 ? 0.4 : 1,
                cursor: bag.length === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              CHECKOUT →
            </button>
          ) : step === 'checkout' ? (
            <button
              type="submit"
              form="zw-checkout-form"
              style={{
                width: '100%',
                height: 'max(46px, calc(50 * var(--w)))',
                background: 'var(--ink)',
                color: 'var(--wall)',
                fontFamily: 'var(--font-condensed)',
                fontWeight: 500,
                fontSize: 'max(16px, calc(17 * var(--w)))',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              PLACE ORDER →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBagOpen(false)}
              style={{
                width: '100%',
                height: 'max(46px, calc(50 * var(--w)))',
                background: 'var(--ink)',
                color: 'var(--wall)',
                fontFamily: 'var(--font-condensed)',
                fontWeight: 500,
                fontSize: 'max(16px, calc(17 * var(--w)))',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              CONTINUE BROWSING
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
