import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useCms } from './CmsContext.jsx';

const BAG_STORAGE_KEY = 'zestwell_bag_v1';
const SAVED_STORAGE_KEY = 'zestwell_saved_v1';
const ORDERS_STORAGE_KEY = 'zestwell_orders_v1';

const StoreContext = createContext(null);

function loadStorageJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const { cms } = useCms();

  const [activePageSlug, setActivePageSlug] = useState('index');
  const [activePrintId, setActivePrintId] = useState(null);
  const [lastPrintId, setLastPrintId] = useState(cms.prints[0]?.id || null);

  const [bag, setBag] = useState(() => {
    const stored = loadStorageJson(BAG_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [savedIds, setSavedIds] = useState(() => {
    const stored = loadStorageJson(SAVED_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [orders, setOrders] = useState(() => {
    const stored = loadStorageJson(ORDERS_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });

  const [bagOpen, setBagOpen] = useState(false);
  const [cmsOpen, setCmsOpen] = useState(false);
  const [adminSession, setAdminSession] = useState(null); // { token, email } in memory only
  const [searchOpen, setSearchOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [viewInRoomPrint, setViewInRoomPrint] = useState(null);

  // Track flyer source rect & reveal timing when opening a print
  const [flyerPayload, setFlyerPayload] = useState(null);
  const galleryReturnHandlerRef = useRef(null);

  // Sync cart, saved prints, and orders to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }, [bag]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore
    }
  }, [orders]);

  const activePage = useMemo(
    () =>
      cms.pages.find((p) => p.slug === activePageSlug) ||
      cms.pages[0] ||
      null,
    [cms.pages, activePageSlug],
  );

  const activePrint = useMemo(
    () => cms.prints.find((p) => p.id === activePrintId) || null,
    [cms.prints, activePrintId],
  );

  const isProductOpen = Boolean(activePrint);
  const isOverlayPageOpen =
    isProductOpen || (activePage && activePage.template !== 'gallery');

  const navigateToPage = useCallback((slug) => {
    setActivePrintId(null);
    setFlyerPayload(null);
    setActivePageSlug(slug);
    setSearchOpen(false);
    setSavedOpen(false);
  }, []);

  const returnToGallery = useCallback(
    (targetPrintId) => {
      const printToFocus = targetPrintId || lastPrintId || cms.prints[0]?.id;
      setActivePrintId(null);
      setFlyerPayload(null);
      setActivePageSlug('index');
      setSearchOpen(false);
      setSavedOpen(false);
      if (galleryReturnHandlerRef.current && printToFocus) {
        const idx = cms.prints.findIndex((p) => p.id === printToFocus);
        if (idx >= 0) {
          galleryReturnHandlerRef.current(idx);
        }
      }
    },
    [cms.prints, lastPrintId],
  );

  const openPrint = useCallback((printId, sourceRect = null) => {
    setActivePrintId(printId);
    setLastPrintId(printId);
    setSearchOpen(false);
    setSavedOpen(false);
    setFlyerPayload(
      sourceRect
        ? { printId, sourceRect, id: Date.now() }
        : { printId, sourceRect: null, id: Date.now() },
    );
  }, []);

  const registerGalleryReturnHandler = useCallback((fn) => {
    galleryReturnHandlerRef.current = fn;
  }, []);

  const addToBag = useCallback((print, config) => {
    const { paper, size, signature, frame, quantity } = config;
    const lineKey = `${print.id}__${paper}__${size}__${signature}__${frame}`;
    const qty = Math.max(1, Math.min(9, Number(quantity) || 1));

    const snapshot = {
      id: print.id,
      title: print.title,
      artist: print.artist,
      price: print.price,
      media: print.media,
    };

    setBag((prev) => {
      const existing = prev.find((item) => item.lineKey === lineKey);
      const now = Date.now();
      if (existing) {
        return prev.map((item) =>
          item.lineKey === lineKey
            ? {
                ...item,
                quantity: Math.min(9, item.quantity + qty),
                addedAt: now,
                snapshot,
              }
            : item,
        );
      }
      return [
        ...prev,
        {
          lineKey,
          printId: print.id,
          paper,
          size,
          signature,
          frame,
          quantity: qty,
          addedAt: now,
          snapshot,
        },
      ];
    });
    setBagOpen(true);
  }, []);

  const updateBagQty = useCallback((lineKey, delta) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.lineKey === lineKey
            ? {
                ...item,
                quantity: Math.max(0, Math.min(9, item.quantity + delta)),
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeFromBag = useCallback((lineKey) => {
    setBag((prev) => prev.filter((item) => item.lineKey !== lineKey));
  }, []);

  const clearBag = useCallback(() => {
    setBag([]);
  }, []);

  const toggleSaved = useCallback((printId) => {
    setSavedIds((prev) =>
      prev.includes(printId)
        ? prev.filter((id) => id !== printId)
        : [...prev, printId],
    );
  }, []);

  // Orders CRUD backed by localStorage
  const saveOrder = useCallback((orderInput) => {
    const orderRecord = {
      id:
        orderInput.id ||
        `ZW-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: orderInput.createdAt || new Date().toISOString(),
      status: orderInput.status || 'Pending',
      currency: orderInput.currency || 'USD',
      subtotalUsd: Number(orderInput.subtotalUsd) || 0,
      customer: {
        name: orderInput.customer?.name || 'Guest Collector',
        email: orderInput.customer?.email || '',
        address: orderInput.customer?.address || '',
        city: orderInput.customer?.city || '',
        postal: orderInput.customer?.postal || '',
      },
      items: Array.isArray(orderInput.items) ? orderInput.items : [],
    };

    setOrders((prev) => [orderRecord, ...prev]);
    return orderRecord;
  }, []);

  const getOrdersFromStorage = useCallback(() => {
    const stored = loadStorageJson(ORDERS_STORAGE_KEY, []);
    const list = Array.isArray(stored) ? stored : [];
    setOrders(list);
    return list;
  }, []);

  const updateOrderStatus = useCallback((orderId, status) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o)),
    );
  }, []);

  const deleteOrder = useCallback((orderId) => {
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  const importOrdersJson = useCallback((jsonString) => {
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed)) {
      throw new Error('Orders JSON must be an array of order records.');
    }
    setOrders(parsed);
  }, []);

  const logoutAdmin = useCallback(async () => {
    const token = adminSession?.token;
    setAdminSession(null);
    if (!token) return;
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // Ignore network errors on logout
    }
  }, [adminSession]);

  const bagCount = useMemo(
    () => bag.reduce((sum, item) => sum + item.quantity, 0),
    [bag],
  );

  const bagSubtotalUsd = useMemo(
    () =>
      bag.reduce((sum, item) => {
        const p =
          cms.prints.find((x) => x.id === item.printId) || item.snapshot;
        return sum + (p ? Number(p.price) || 0 : 0) * item.quantity;
      }, 0),
    [bag, cms.prints],
  );

  const value = useMemo(
    () => ({
      activePageSlug,
      activePage,
      activePrintId,
      activePrint,
      lastPrintId,
      isProductOpen,
      isOverlayPageOpen,
      flyerPayload,
      bag,
      bagCount,
      bagSubtotalUsd,
      bagOpen,
      setBagOpen,
      cmsOpen,
      setCmsOpen,
      adminSession,
      setAdminSession,
      logoutAdmin,
      searchOpen,
      setSearchOpen,
      savedIds,
      savedOpen,
      setSavedOpen,
      toggleSaved,
      viewInRoomPrint,
      setViewInRoomPrint,
      orders,
      saveOrder,
      getOrdersFromStorage,
      updateOrderStatus,
      deleteOrder,
      importOrdersJson,
      navigateToPage,
      returnToGallery,
      openPrint,
      registerGalleryReturnHandler,
      addToBag,
      updateBagQty,
      removeFromBag,
      clearBag,
    }),
    [
      activePageSlug,
      activePage,
      activePrintId,
      activePrint,
      lastPrintId,
      isProductOpen,
      isOverlayPageOpen,
      flyerPayload,
      bag,
      bagCount,
      bagSubtotalUsd,
      bagOpen,
      cmsOpen,
      adminSession,
      logoutAdmin,
      searchOpen,
      savedIds,
      savedOpen,
      toggleSaved,
      viewInRoomPrint,
      orders,
      saveOrder,
      getOrdersFromStorage,
      updateOrderStatus,
      deleteOrder,
      importOrdersJson,
      navigateToPage,
      returnToGallery,
      openPrint,
      registerGalleryReturnHandler,
      addToBag,
      updateBagQty,
      removeFromBag,
      clearBag,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
