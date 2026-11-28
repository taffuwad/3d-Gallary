import { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { SHEET_URL } from '../utils/artworkCrop.js';
import { ArtworkMedia } from './ArtworkMedia.jsx';

const ORDER_STATUSES = ['Pending', 'Printing', 'Shipped', 'Delivered'];

export function CmsEditorDrawer() {
  const {
    cms,
    formatPrice,
    updateSite,
    addPrint,
    updatePrint,
    deletePrint,
    addPage,
    updatePage,
    deletePage,
    exportCmsJson,
    importCmsJson,
    resetCms,
  } = useCms();
  const {
    cmsOpen,
    setCmsOpen,
    adminSession,
    setAdminSession,
    logoutAdmin,
    orders,
    saveOrder,
    getOrdersFromStorage,
    updateOrderStatus,
    deleteOrder,
    importOrdersJson,
    navigateToPage,
    returnToGallery,
    openPrint,
  } = useStore();

  const [authStatus, setAuthStatus] = useState({
    loading: true,
    configured: false,
    claimed: false,
  });
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState('orders'); // 'orders' | 'products' | 'projects' | 'storage'
  const [selectedPrintId, setSelectedPrintId] = useState(
    cms.prints[0]?.id || '',
  );
  const [selectedPageId, setSelectedPageId] = useState(cms.pages[0]?.id || '');

  // Orders state
  const [statusFilter, setStatusFilter] = useState('All');
  const [orderNotice, setOrderNotice] = useState('');
  const [showNewOrderForm, setShowNewOrderForm] = useState(false);
  const [newOrderForm, setNewOrderForm] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    postal: '',
    printId: cms.prints[0]?.id || '',
    quantity: 1,
    status: 'Pending',
  });

  // New Product quick form state
  const [showNewProductForm, setShowNewProductForm] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    title: '',
    artist: '',
    year: String(new Date().getFullYear()),
    price: 60,
    description:
      'Sunlit studio composition, painted in flat gouache tones. Printed on archival paper with a soft matte finish.',
    mediaType: 'url',
    src: '',
    cropIndex: 0,
  });

  // New Project quick form state
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);
  const [newProjectForm, setNewProjectForm] = useState({
    navLabel: '',
    title: '',
    template: 'collection',
    kicker: 'CURATED PROJECT',
    subtitle: '',
    showInNav: true,
  });

  // Storage / JSON state
  const [jsonInput, setJsonInput] = useState('');
  const [jsonStatus, setJsonStatus] = useState('');

  useEffect(() => {
    if (!cmsOpen) return;
    let active = true;
    setAuthError('');

    const checkAuth = async () => {
      try {
        const statusRes = await fetch('/api/admin/status');
        const statusData = statusRes.ok
          ? await statusRes.json()
          : { configured: false, claimed: false };

        if (adminSession?.token) {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: {
              Authorization: `Bearer ${adminSession.token}`,
            },
          });
          if (!verifyRes.ok && active) {
            setAdminSession(null);
          }
        }

        if (active) {
          setAuthStatus({
            loading: false,
            configured: Boolean(statusData.configured),
            claimed: Boolean(statusData.claimed),
          });
        }
      } catch {
        if (active) {
          setAuthStatus({ loading: false, configured: false, claimed: false });
        }
      }
    };

    checkAuth();
    return () => {
      active = false;
    };
  }, [cmsOpen, adminSession?.token, setAdminSession]);

  if (!cmsOpen) return null;

  const needsSetup = !authStatus.configured && !authStatus.claimed;

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authForm.email.trim(),
          password: authForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        setAuthBusy(false);
        return;
      }
      setAdminSession({ token: data.token, email: data.email });
      setAuthForm({ email: '', password: '' });
      setAuthStatus((prev) => ({ ...prev, claimed: true }));
    } catch {
      setAuthError('Unable to reach authentication server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const activeEditPrint =
    cms.prints.find((p) => p.id === selectedPrintId) || cms.prints[0];
  const activeEditPage =
    cms.pages.find((p) => p.id === selectedPageId) || cms.pages[0];

  const filteredOrders =
    statusFilter === 'All'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const handleGetOrders = () => {
    const loaded = getOrdersFromStorage();
    setOrderNotice(
      `Loaded ${loaded.length} order${loaded.length === 1 ? '' : 's'} from localStorage.`,
    );
  };

  const handleCreateManualOrder = (e) => {
    e.preventDefault();
    const chosenPrint =
      cms.prints.find((p) => p.id === newOrderForm.printId) || cms.prints[0];
    if (!chosenPrint) return;
    const qty = Math.max(1, Math.min(9, Number(newOrderForm.quantity) || 1));
    const created = saveOrder({
      status: newOrderForm.status,
      currency: cms.site.currency || 'USD',
      subtotalUsd: (Number(chosenPrint.price) || 0) * qty,
      customer: {
        name: newOrderForm.name || 'Collector',
        email: newOrderForm.email,
        address: newOrderForm.address,
        city: newOrderForm.city,
        postal: newOrderForm.postal,
      },
      items: [
        {
          printId: chosenPrint.id,
          title: chosenPrint.title,
          artist: chosenPrint.artist,
          unitPriceUsd: Number(chosenPrint.price) || 0,
          quantity: qty,
          paper: cms.productOptions.papers[0],
          size: cms.productOptions.sizes[0],
          signature: cms.productOptions.signatures[0],
          frame: cms.productOptions.frames[0].label,
        },
      ],
    });
    setOrderNotice(`Saved order #${created.id} to localStorage.`);
    setShowNewOrderForm(false);
    setNewOrderForm({
      name: '',
      email: '',
      address: '',
      city: '',
      postal: '',
      printId: cms.prints[0]?.id || '',
      quantity: 1,
      status: 'Pending',
    });
  };

  const handleCreateProduct = (e) => {
    e.preventDefault();
    const media =
      newProductForm.mediaType === 'url' && newProductForm.src.trim()
        ? { type: 'url', src: newProductForm.src.trim() }
        : {
            type: 'sheet',
            cropIndex: Number(newProductForm.cropIndex) || 0,
            sheetUrl: SHEET_URL,
          };

    addPrint({
      title: newProductForm.title.trim() || `Studio Print ${cms.prints.length + 1}`,
      artist: newProductForm.artist.trim() || 'Studio Artist',
      year: newProductForm.year || '2026',
      price: Number(newProductForm.price) || 60,
      description: newProductForm.description,
      media,
    });

    setShowNewProductForm(false);
    setNewProductForm({
      title: '',
      artist: '',
      year: String(new Date().getFullYear()),
      price: 60,
      description:
        'Sunlit studio composition, painted in flat gouache tones. Printed on archival paper with a soft matte finish.',
      mediaType: 'url',
      src: '',
      cropIndex: 0,
    });
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    const label =
      newProjectForm.navLabel.trim() || `Project ${cms.pages.length + 1}`;
    addPage({
      navLabel: label,
      title: newProjectForm.title.trim() || label.toUpperCase(),
      template: newProjectForm.template,
      kicker: newProjectForm.kicker || 'CURATED PROJECT',
      subtitle:
        newProjectForm.subtitle ||
        'Curated project edition managed dynamically from the Admin Panel.',
      showInNav: newProjectForm.showInNav,
      printIds: cms.prints.slice(0, 4).map((p) => p.id),
    });
    setShowNewProjectForm(false);
    setNewProjectForm({
      navLabel: '',
      title: '',
      template: 'collection',
      kicker: 'CURATED PROJECT',
      subtitle: '',
      showInNav: true,
    });
  };

  const handleExportAll = () => {
    setJsonInput(
      JSON.stringify(
        {
          cms: JSON.parse(exportCmsJson()),
          orders,
        },
        null,
        2,
      ),
    );
    setJsonStatus('Exported catalog, projects, and orders JSON.');
  };

  const handleImportAll = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (parsed.cms) {
        importCmsJson(JSON.stringify(parsed.cms));
      } else if (parsed.prints && parsed.pages) {
        importCmsJson(jsonInput);
      }
      if (Array.isArray(parsed.orders)) {
        importOrdersJson(JSON.stringify(parsed.orders));
      }
      setJsonStatus('Imported JSON into localStorage successfully.');
    } catch (err) {
      setJsonStatus(err.message || 'Invalid JSON payload.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 58,
        background: 'rgba(58, 53, 80, 0.28)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={() => setCmsOpen(false)}
    >
      <aside
        aria-label="Zestwell Admin Panel"
        style={{
          width: 'min(680px, 96vw)',
          height: '100%',
          background: 'var(--page)',
          borderLeft: '1px solid var(--ink-35)',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-16px 0 44px rgba(58, 53, 80, 0.14)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--ink-15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-condensed)',
                fontWeight: 600,
                fontSize: '24px',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              ZESTWELL ADMIN PANEL
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                color: 'var(--ink-60)',
                margin: '2px 0 0 0',
                letterSpacing: '0.06em',
              }}
            >
              {adminSession
                ? `SIGNED IN AS ${adminSession.email.toUpperCase()}`
                : 'ORDERS · PRODUCTS · PROJECTS · PROTECTED ACCESS'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {adminSession && (
              <button
                type="button"
                className="zw-chip"
                onClick={logoutAdmin}
                style={{ height: '30px', padding: '0 10px', fontSize: '10px', gap: '5px' }}
              >
                <LogOut size={12} />
                Sign Out
              </button>
            )}
            <button
              type="button"
              aria-label="Close Admin Panel"
              onClick={() => setCmsOpen(false)}
              style={{
                width: '32px',
                height: '32px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {!adminSession ? (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '28px 24px',
            }}
          >
            {authStatus.loading ? (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-60)' }}>
                Checking admin session…
              </p>
            ) : (
              <form
                onSubmit={handleAuthSubmit}
                style={{
                  width: 'min(390px, 100%)',
                  background: '#FBF3E4',
                  border: '1px solid var(--ink-35)',
                  padding: '26px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '99px',
                      background: 'var(--ink)',
                      color: 'var(--wall)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Lock size={16} />
                  </div>
                  <div>
                    <h3
                      style={{
                        fontFamily: 'var(--font-condensed)',
                        fontWeight: 600,
                        fontSize: '20px',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      {needsSetup ? 'Claim Admin Access' : 'Admin Sign In'}
                    </h3>
                    <p
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        color: 'var(--ink-60)',
                        margin: '2px 0 0 0',
                      }}
                    >
                      {needsSetup
                        ? 'FIRST-RUN SETUP · SET YOUR ADMIN ID & PASSWORD'
                        : 'ENTER YOUR ADMIN ID AND PASSWORD'}
                    </p>
                  </div>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    Admin ID (Email)
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    placeholder="admin@example.com"
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, email: e.target.value })
                    }
                    style={{
                      padding: '10px 12px',
                      border: '1px solid var(--ink-35)',
                      background: 'white',
                      fontFamily: 'var(--font-serif)',
                      fontSize: '15px',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    Password
                  </span>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={needsSetup ? 8 : 1}
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                      placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter password'}
                      value={authForm.password}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, password: e.target.value })
                      }
                      style={{
                        width: '100%',
                        padding: '10px 38px 10px 12px',
                        border: '1px solid var(--ink-35)',
                        background: 'white',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                      }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      style={{
                        position: 'absolute',
                        right: '8px',
                        width: '26px',
                        height: '26px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--ink-60)',
                      }}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>

                {authError && (
                  <p
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      color: '#8f2230',
                      margin: 0,
                    }}
                  >
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  style={{
                    height: '44px',
                    background: 'var(--ink)',
                    color: 'var(--wall)',
                    fontFamily: 'var(--font-condensed)',
                    fontWeight: 500,
                    fontSize: '16px',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    opacity: authBusy ? 0.6 : 1,
                  }}
                >
                  {authBusy
                    ? 'VERIFYING…'
                    : needsSetup
                      ? 'SET ADMIN CREDENTIALS →'
                      : 'ENTER ADMIN PANEL →'}
                </button>
              </form>
            )}
          </div>
        ) : (
          <>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            padding: '12px 22px',
            borderBottom: '1px solid var(--ink-15)',
            background: '#FBF3E4',
          }}
        >
          {[
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'products', label: `Products (${cms.prints.length})` },
            { id: 'projects', label: `Projects (${cms.pages.length})` },
            { id: 'storage', label: 'Storage & JSON' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`zw-chip ${tab === item.id ? 'is-selected' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 22px' }}>
          {/* =====================================================
              TAB 1: ORDERS (SAVE / GET / STATUS / DELETE)
              ===================================================== */}
          {tab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {['All', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`zw-chip ${statusFilter === st ? 'is-selected' : ''}`}
                      style={{ height: '28px', padding: '0 10px', fontSize: '10px' }}
                      onClick={() => setStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="zw-chip"
                    onClick={handleGetOrders}
                    style={{ gap: '6px', height: '30px' }}
                  >
                    <RefreshCw size={12} />
                    Get Orders
                  </button>
                  <button
                    type="button"
                    className="zw-chip"
                    onClick={() => setShowNewOrderForm((v) => !v)}
                    style={{ gap: '6px', height: '30px', background: 'var(--chip-on)', borderColor: 'var(--ink)' }}
                  >
                    <Plus size={13} />
                    Save Order
                  </button>
                </div>
              </div>

              {orderNotice && (
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: 'var(--ink)',
                    background: '#FBF3E4',
                    border: '1px solid var(--ink-15)',
                    padding: '8px 12px',
                  }}
                >
                  {orderNotice}
                </div>
              )}

              {showNewOrderForm && (
                <form
                  onSubmit={handleCreateManualOrder}
                  style={{
                    padding: '14px',
                    border: '1px solid var(--ink-35)',
                    background: '#FBF3E4',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Save New Order to localStorage
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      required
                      placeholder="Customer name"
                      value={newOrderForm.name}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, name: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <input
                      type="email"
                      required
                      placeholder="Customer email"
                      value={newOrderForm.email}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, email: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Shipping address"
                      value={newOrderForm.address}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, address: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <input
                      type="text"
                      placeholder="City"
                      value={newOrderForm.city}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, city: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px' }}>
                    <select
                      value={newOrderForm.printId}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, printId: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    >
                      {cms.prints.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} (${p.price})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="9"
                      value={newOrderForm.quantity}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, quantity: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    />
                    <select
                      value={newOrderForm.status}
                      onChange={(e) =>
                        setNewOrderForm({ ...newOrderForm, status: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="zw-chip"
                      onClick={() => setShowNewOrderForm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '0 16px',
                        height: '32px',
                        background: 'var(--ink)',
                        color: 'var(--wall)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        textTransform: 'uppercase',
                      }}
                    >
                      Save Order
                    </button>
                  </div>
                </form>
              )}

              {filteredOrders.length === 0 ? (
                <div
                  style={{
                    border: '1px solid var(--ink-15)',
                    padding: '36px 20px',
                    textAlign: 'center',
                    background: 'rgba(255,255,255,0.4)',
                  }}
                >
                  <Package size={24} strokeWidth={1.4} style={{ margin: '0 auto 10px' }} />
                  <p
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      margin: '0 0 6px 0',
                    }}
                  >
                    No saved orders yet
                  </p>
                  <p
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '14px',
                      color: 'var(--ink-60)',
                      margin: 0,
                    }}
                  >
                    Complete a checkout in the Bag drawer or click “Save Order”
                    above to store orders in localStorage.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      style={{
                        border: '1px solid var(--ink-15)',
                        background: 'rgba(255,255,255,0.65)',
                        padding: '14px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          paddingBottom: '10px',
                          borderBottom: '1px solid var(--ink-15)',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12px',
                              fontWeight: 500,
                            }}
                          >
                            #{order.id}
                          </span>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              color: 'var(--ink-60)',
                              marginLeft: '10px',
                            }}
                          >
                            {new Date(order.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <select
                            aria-label={`Order ${order.id} status`}
                            value={order.status}
                            onChange={(e) =>
                              updateOrderStatus(order.id, e.target.value)
                            }
                            style={{
                              padding: '4px 8px',
                              border: '1px solid var(--ink-35)',
                              background:
                                order.status === 'Delivered'
                                  ? 'var(--chip-on)'
                                  : 'white',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                            }}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            aria-label={`Delete order ${order.id}`}
                            onClick={() => deleteOrder(order.id)}
                            style={{
                              width: '26px',
                              height: '26px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#8f2230',
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                          marginTop: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ fontFamily: 'var(--font-serif)', fontSize: '13.5px' }}>
                          <strong>{order.customer?.name}</strong>
                          {order.customer?.email ? ` · ${order.customer.email}` : ''}
                          <div style={{ color: 'var(--ink-60)', fontSize: '12.5px' }}>
                            {order.customer?.address}
                            {order.customer?.city ? `, ${order.customer.city}` : ''}
                            {order.customer?.postal ? ` ${order.customer.postal}` : ''}
                          </div>
                        </div>

                        <div
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '13px',
                            fontWeight: 500,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {formatPrice(order.subtotalUsd, { spaced: true })}
                        </div>
                      </div>

                      <div
                        style={{
                          marginTop: '10px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        {order.items?.map((item, i) => (
                          <div
                            key={`${order.id}-item-${i}`}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              color: 'var(--ink-60)',
                            }}
                          >
                            <span>
                              {item.quantity}× {item.title} ({item.size}, {item.frame})
                            </span>
                            <span>
                              {formatPrice(item.unitPriceUsd * item.quantity, {
                                spaced: true,
                              })}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =====================================================
              TAB 2: PRODUCTS (ADD / EDIT / REMOVE PRODUCTS)
              ===================================================== */}
          {tab === 'products' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-60)' }}>
                  Catalog persisted in localStorage
                </span>
                <button
                  type="button"
                  className="zw-chip"
                  onClick={() => setShowNewProductForm((v) => !v)}
                  style={{ gap: '6px', background: 'var(--chip-on)', borderColor: 'var(--ink)' }}
                >
                  <Plus size={13} />
                  Add Product
                </button>
              </div>

              {showNewProductForm && (
                <form
                  onSubmit={handleCreateProduct}
                  style={{
                    padding: '14px',
                    border: '1px solid var(--ink-35)',
                    background: '#FBF3E4',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    New Product
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      required
                      placeholder="Product title"
                      value={newProductForm.title}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, title: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Artist name"
                      value={newProductForm.artist}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, artist: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Price (USD)"
                      value={newProductForm.price}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, price: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    />
                    <select
                      value={newProductForm.mediaType}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, mediaType: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    >
                      <option value="url">Image URL</option>
                      <option value="sheet">Sheet Crop (0–8)</option>
                    </select>
                  </div>

                  {newProductForm.mediaType === 'url' ? (
                    <input
                      type="url"
                      placeholder="https://... (standalone image URL)"
                      value={newProductForm.src}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, src: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    />
                  ) : (
                    <input
                      type="number"
                      min="0"
                      max="8"
                      value={newProductForm.cropIndex}
                      onChange={(e) =>
                        setNewProductForm({ ...newProductForm, cropIndex: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    />
                  )}

                  <textarea
                    rows={2}
                    placeholder="Product description"
                    value={newProductForm.description}
                    onChange={(e) =>
                      setNewProductForm({ ...newProductForm, description: e.target.value })
                    }
                    style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                  />

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="zw-chip"
                      onClick={() => setShowNewProductForm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '0 16px',
                        height: '32px',
                        background: 'var(--ink)',
                        color: 'var(--wall)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        textTransform: 'uppercase',
                      }}
                    >
                      Save Product
                    </button>
                  </div>
                </form>
              )}

              {/* Product Inventory List with direct Remove */}
              <div
                style={{
                  border: '1px solid var(--ink-15)',
                  background: 'rgba(255,255,255,0.5)',
                  maxHeight: '220px',
                  overflowY: 'auto',
                }}
              >
                {cms.prints.map((p) => {
                  const isSel = activeEditPrint && p.id === activeEditPrint.id;
                  return (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 12px',
                        borderBottom: '1px solid var(--ink-15)',
                        background: isSel ? '#FBF3E4' : 'transparent',
                      }}
                    >
                      <ArtworkMedia
                        media={p.media}
                        alt={p.title}
                        style={{ width: '30px', aspectRatio: '3 / 4', flexShrink: 0 }}
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedPrintId(p.id)}
                        style={{ flex: 1, textAlign: 'left', minWidth: 0 }}
                      >
                        <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '14px' }}>
                          {p.title}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--ink-60)' }}>
                          {p.artist} · {formatPrice(p.price, { spaced: true })}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedPrintId(p.id)}
                        className="zw-chip"
                        style={{ height: '26px', padding: '0 8px', fontSize: '10px' }}
                      >
                        Edit
                      </button>

                      {cms.prints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deletePrint(p.id)}
                          aria-label={`Remove ${p.title}`}
                          style={{
                            height: '26px',
                            padding: '0 8px',
                            border: '1px solid rgba(143,34,48,0.35)',
                            color: '#8f2230',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Trash2 size={11} />
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active Selected Product Editor */}
              {activeEditPrint && (
                <div
                  style={{
                    borderTop: '1px solid var(--ink-35)',
                    paddingTop: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                      Editing: {activeEditPrint.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        openPrint(activeEditPrint.id, null);
                        setCmsOpen(false);
                      }}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        textTransform: 'uppercase',
                        borderBottom: '1px solid var(--ink)',
                      }}
                    >
                      Open Product Page →
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Title
                      </span>
                      <input
                        type="text"
                        value={activeEditPrint.title}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, { title: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '14px' }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Artist
                      </span>
                      <input
                        type="text"
                        value={activeEditPrint.artist}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, { artist: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '14px' }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Year
                      </span>
                      <input
                        type="text"
                        value={activeEditPrint.year}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, { year: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Base Price (USD)
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={activeEditPrint.price}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, { price: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                      />
                    </label>
                  </div>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                      Description
                    </span>
                    <textarea
                      rows={2}
                      value={activeEditPrint.description}
                      onChange={(e) =>
                        updatePrint(activeEditPrint.id, { description: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13.5px' }}
                    />
                  </label>

                  <div>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <button
                        type="button"
                        className={`zw-chip ${
                          activeEditPrint.media?.type === 'sheet' ? 'is-selected' : ''
                        }`}
                        onClick={() =>
                          updatePrint(activeEditPrint.id, {
                            media: {
                              type: 'sheet',
                              cropIndex: activeEditPrint.media?.cropIndex ?? 0,
                              sheetUrl: SHEET_URL,
                            },
                          })
                        }
                      >
                        Citrus Sheet Crop
                      </button>
                      <button
                        type="button"
                        className={`zw-chip ${
                          activeEditPrint.media?.type === 'url' ? 'is-selected' : ''
                        }`}
                        onClick={() =>
                          updatePrint(activeEditPrint.id, {
                            media: {
                              type: 'url',
                              src: activeEditPrint.media?.src || '',
                            },
                          })
                        }
                      >
                        Standalone Image URL
                      </button>
                    </div>

                    {activeEditPrint.media?.type === 'sheet' ? (
                      <input
                        type="number"
                        min="0"
                        max="8"
                        value={activeEditPrint.media?.cropIndex ?? 0}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, {
                            media: {
                              type: 'sheet',
                              cropIndex: Math.max(
                                0,
                                Math.min(8, Number(e.target.value) || 0),
                              ),
                              sheetUrl: activeEditPrint.media?.sheetUrl || SHEET_URL,
                            },
                          })
                        }
                        style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                      />
                    ) : (
                      <input
                        type="url"
                        placeholder="https://example.com/artwork.jpg"
                        value={activeEditPrint.media?.src || ''}
                        onChange={(e) =>
                          updatePrint(activeEditPrint.id, {
                            media: {
                              type: 'url',
                              src: e.target.value,
                            },
                          })
                        }
                        style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =====================================================
              TAB 3: PROJECTS & DYNAMIC PAGES (ADD / EDIT / REMOVE)
              ===================================================== */}
          {tab === 'projects' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-60)' }}>
                  Projects & Exhibition Pages
                </span>
                <button
                  type="button"
                  className="zw-chip"
                  onClick={() => setShowNewProjectForm((v) => !v)}
                  style={{ gap: '6px', background: 'var(--chip-on)', borderColor: 'var(--ink)' }}
                >
                  <Plus size={13} />
                  Add Project
                </button>
              </div>

              {showNewProjectForm && (
                <form
                  onSubmit={handleCreateProject}
                  style={{
                    padding: '14px',
                    border: '1px solid var(--ink-35)',
                    background: '#FBF3E4',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                    New Project / Page
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <input
                      type="text"
                      required
                      placeholder="Nav label (e.g. Summer 26)"
                      value={newProjectForm.navLabel}
                      onChange={(e) =>
                        setNewProjectForm({ ...newProjectForm, navLabel: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                    />
                    <select
                      value={newProjectForm.template}
                      onChange={(e) =>
                        setNewProjectForm({ ...newProjectForm, template: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                    >
                      <option value="collection">Collection Grid</option>
                      <option value="info">Editorial / Info</option>
                      <option value="gallery">3D Gallery</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Project Headline"
                    value={newProjectForm.title}
                    onChange={(e) =>
                      setNewProjectForm({ ...newProjectForm, title: e.target.value })
                    }
                    style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '14px' }}
                  />

                  <textarea
                    rows={2}
                    placeholder="Project description / subtitle"
                    value={newProjectForm.subtitle}
                    onChange={(e) =>
                      setNewProjectForm({ ...newProjectForm, subtitle: e.target.value })
                    }
                    style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '13px' }}
                  />

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="zw-chip"
                      onClick={() => setShowNewProjectForm(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '0 16px',
                        height: '32px',
                        background: 'var(--ink)',
                        color: 'var(--wall)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        textTransform: 'uppercase',
                      }}
                    >
                      Save Project
                    </button>
                  </div>
                </form>
              )}

              {/* Project List */}
              <div style={{ border: '1px solid var(--ink-15)', background: 'rgba(255,255,255,0.5)' }}>
                {cms.pages.map((pg) => {
                  const isSel = activeEditPage && pg.id === activeEditPage.id;
                  return (
                    <div
                      key={pg.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 12px',
                        borderBottom: '1px solid var(--ink-15)',
                        background: isSel ? '#FBF3E4' : 'transparent',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPageId(pg.id)}
                        style={{ flex: 1, textAlign: 'left' }}
                      >
                        <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 500, fontSize: '14px' }}>
                          {pg.navLabel}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--ink-60)', textTransform: 'uppercase' }}>
                          {pg.template} · {pg.title}
                        </div>
                      </button>

                      <button
                        type="button"
                        className="zw-chip"
                        style={{ height: '26px', padding: '0 8px', fontSize: '10px' }}
                        onClick={() => {
                          if (pg.template === 'gallery') returnToGallery();
                          else navigateToPage(pg.slug);
                          setCmsOpen(false);
                        }}
                      >
                        View
                      </button>

                      {pg.id !== 'index' && pg.id !== 'shop' && (
                        <button
                          type="button"
                          onClick={() => deletePage(pg.id)}
                          aria-label={`Remove ${pg.navLabel}`}
                          style={{
                            height: '26px',
                            padding: '0 8px',
                            border: '1px solid rgba(143,34,48,0.35)',
                            color: '#8f2230',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10px',
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {activeEditPage && (
                <div style={{ borderTop: '1px solid var(--ink-35)', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Nav Label
                      </span>
                      <input
                        type="text"
                        value={activeEditPage.navLabel}
                        onChange={(e) =>
                          updatePage(activeEditPage.id, { navLabel: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '14px' }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                        Template
                      </span>
                      <select
                        value={activeEditPage.template}
                        disabled={activeEditPage.id === 'index'}
                        onChange={(e) =>
                          updatePage(activeEditPage.id, { template: e.target.value })
                        }
                        style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                      >
                        <option value="gallery">gallery</option>
                        <option value="collection">collection</option>
                        <option value="info">info</option>
                      </select>
                    </label>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                    <input
                      type="checkbox"
                      checked={activeEditPage.showInNav !== false}
                      onChange={(e) =>
                        updatePage(activeEditPage.id, { showInNav: e.target.checked })
                      }
                    />
                    Show in top navigation bar
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                      Project Title
                    </span>
                    <input
                      type="text"
                      value={activeEditPage.title || ''}
                      onChange={(e) =>
                        updatePage(activeEditPage.id, { title: e.target.value })
                      }
                      style={{ padding: '7px 9px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-condensed)', fontSize: '17px' }}
                    />
                  </label>

                  {activeEditPage.template === 'collection' && (
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', marginBottom: '6px' }}>
                        Assigned Products (leave all unchecked to include full catalog)
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {cms.prints.map((p) => {
                          const assigned = (activeEditPage.printIds || []).includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className={`zw-chip ${assigned ? 'is-selected' : ''}`}
                              style={{ height: '28px', padding: '0 10px', fontSize: '10.5px' }}
                              onClick={() => {
                                const current = activeEditPage.printIds || [];
                                const next = assigned
                                  ? current.filter((id) => id !== p.id)
                                  : [...current, p.id];
                                updatePage(activeEditPage.id, { printIds: next });
                              }}
                            >
                              {p.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =====================================================
              TAB 4: STORAGE & JSON
              ===================================================== */}
          {tab === 'storage' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                  Brand Name
                </span>
                <input
                  type="text"
                  value={cms.site.brandName}
                  onChange={(e) => updateSite({ brandName: e.target.value })}
                  style={{ padding: '8px 10px', border: '1px solid var(--ink-35)', background: 'white', fontSize: '15px' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase' }}>
                  Tax / Shipping Note
                </span>
                <input
                  type="text"
                  value={cms.site.taxNote}
                  onChange={(e) => updateSite({ taxNote: e.target.value })}
                  style={{ padding: '8px 10px', border: '1px solid var(--ink-35)', background: 'white', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                />
              </label>

              <div style={{ borderTop: '1px solid var(--ink-15)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button type="button" className="zw-chip" onClick={handleExportAll}>
                    Export All JSON
                  </button>
                  <button type="button" className="zw-chip" onClick={handleImportAll}>
                    Import JSON
                  </button>
                  <button
                    type="button"
                    className="zw-chip"
                    onClick={() => {
                      resetCms();
                      setJsonStatus('Reset catalog and projects to Citrus Season defaults.');
                    }}
                    style={{ gap: '6px' }}
                  >
                    <RotateCcw size={12} />
                    Reset Catalog Defaults
                  </button>
                </div>

                {jsonStatus && (
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--ink-60)', margin: '0 0 8px 0' }}>
                    {jsonStatus}
                  </p>
                )}

                <textarea
                  rows={10}
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder="Click Export All JSON to inspect catalog, projects, and saved localStorage orders…"
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    border: '1px solid var(--ink-35)',
                    background: 'white',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                  }}
                />
                </div>
              </div>
            )}
          </div>
          </>
        )}
      </aside>
    </div>
  );
}
