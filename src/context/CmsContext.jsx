import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CMS_DATA } from '../data/defaultCmsData.js';

const STORAGE_KEY = 'zestwell_cms_v1';

const CmsContext = createContext(null);

function loadInitialCms() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CMS_DATA;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.prints) || !Array.isArray(parsed.pages)) {
      return DEFAULT_CMS_DATA;
    }
    return {
      ...DEFAULT_CMS_DATA,
      ...parsed,
      site: {
        ...DEFAULT_CMS_DATA.site,
        ...(parsed.site || {}),
        currencies: DEFAULT_CMS_DATA.site.currencies,
      },
      productOptions: {
        ...DEFAULT_CMS_DATA.productOptions,
        ...(parsed.productOptions || {}),
      },
    };
  } catch {
    return DEFAULT_CMS_DATA;
  }
}

export function CmsProvider({ children }) {
  const [cms, setCms] = useState(loadInitialCms);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cms));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [cms]);

  const currencyCode = cms.site.currency || 'USD';
  const currencyConfig =
    cms.site.currencies[currencyCode] || cms.site.currencies.USD;

  const setCurrency = useCallback((nextCode) => {
    setCms((prev) => ({
      ...prev,
      site: {
        ...prev.site,
        currency: prev.site.currencies[nextCode] ? nextCode : 'USD',
      },
    }));
  }, []);

  const formatPrice = useCallback(
    (usdAmount, { spaced = true } = {}) => {
      const converted = (Number(usdAmount) || 0) * (currencyConfig.rate || 1);
      const formatted = converted.toFixed(2);
      return spaced
        ? `${currencyConfig.symbol} ${formatted}`
        : `${currencyConfig.symbol}${formatted}`;
    },
    [currencyConfig],
  );

  const updateSite = useCallback((patch) => {
    setCms((prev) => ({
      ...prev,
      site: {
        ...prev.site,
        ...patch,
      },
    }));
  }, []);

  const addPrint = useCallback((newPrint) => {
    setCms((prev) => {
      const slugBase = (newPrint.title || 'untitled-print')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const uniqueId = `${slugBase || 'print'}-${Date.now().toString(36)}`;
      const entry = {
        id: uniqueId,
        slug: uniqueId,
        title: newPrint.title || 'Untitled Print',
        artist: newPrint.artist || 'Studio Artist',
        year: String(newPrint.year || new Date().getFullYear()),
        price: Number(newPrint.price) || 60,
        description:
          newPrint.description ||
          'Archival studio edition printed on warm matte paper.',
        media: newPrint.media || {
          type: 'sheet',
          cropIndex: 0,
          sheetUrl: DEFAULT_CMS_DATA.prints[0].media.sheetUrl,
        },
      };
      return {
        ...prev,
        prints: [...prev.prints, entry],
      };
    });
  }, []);

  const updatePrint = useCallback((printId, patch) => {
    setCms((prev) => ({
      ...prev,
      prints: prev.prints.map((item) =>
        item.id === printId
          ? {
              ...item,
              ...patch,
              price:
                patch.price !== undefined ? Number(patch.price) || 0 : item.price,
            }
          : item,
      ),
    }));
  }, []);

  const deletePrint = useCallback((printId) => {
    setCms((prev) => {
      if (prev.prints.length <= 1) return prev;
      return {
        ...prev,
        prints: prev.prints.filter((item) => item.id !== printId),
      };
    });
  }, []);

  const addPage = useCallback((newPage) => {
    setCms((prev) => {
      const slugBase = (newPage.slug || newPage.navLabel || newPage.title || 'page')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const uniqueSlug = prev.pages.some((p) => p.slug === slugBase)
        ? `${slugBase}-${Date.now().toString(36).slice(-4)}`
        : slugBase || `page-${Date.now().toString(36).slice(-4)}`;

      const created = {
        id: uniqueSlug,
        slug: uniqueSlug,
        navLabel: newPage.navLabel || newPage.title || 'New Page',
        showInNav: newPage.showInNav !== false,
        template: newPage.template || 'info',
        kicker: newPage.kicker || 'CURATED EDITION',
        title: newPage.title || 'NEW EXHIBITION PAGE',
        subtitle: newPage.subtitle || 'Created dynamically in the Zestwell CMS.',
        printIds: Array.isArray(newPage.printIds) ? newPage.printIds : [],
        sections: Array.isArray(newPage.sections)
          ? newPage.sections
          : [
              {
                heading: 'Overview',
                body: 'Edit this section in the CMS Editor drawer to customize copy, featured prints, and layout.',
              },
            ],
        accordions: Array.isArray(newPage.accordions) ? newPage.accordions : [],
        featuredPrintIds: Array.isArray(newPage.featuredPrintIds)
          ? newPage.featuredPrintIds
          : prev.prints.slice(0, 3).map((p) => p.id),
      };

      return {
        ...prev,
        pages: [...prev.pages, created],
      };
    });
  }, []);

  const updatePage = useCallback((pageId, patch) => {
    setCms((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deletePage = useCallback((pageId) => {
    setCms((prev) => {
      if (pageId === 'index' || pageId === 'shop') return prev;
      return {
        ...prev,
        pages: prev.pages.filter((p) => p.id !== pageId),
      };
    });
  }, []);

  const importCmsJson = useCallback((jsonString) => {
    const parsed = JSON.parse(jsonString);
    if (!parsed || !Array.isArray(parsed.prints) || !Array.isArray(parsed.pages)) {
      throw new Error('CMS JSON must contain "prints" and "pages" arrays.');
    }
    setCms({
      ...DEFAULT_CMS_DATA,
      ...parsed,
      site: {
        ...DEFAULT_CMS_DATA.site,
        ...(parsed.site || {}),
        currencies: DEFAULT_CMS_DATA.site.currencies,
      },
      productOptions: {
        ...DEFAULT_CMS_DATA.productOptions,
        ...(parsed.productOptions || {}),
      },
    });
  }, []);

  const exportCmsJson = useCallback(() => JSON.stringify(cms, null, 2), [cms]);

  const resetCms = useCallback(() => {
    setCms(DEFAULT_CMS_DATA);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      cms,
      currencyCode,
      currencyConfig,
      setCurrency,
      formatPrice,
      updateSite,
      addPrint,
      updatePrint,
      deletePrint,
      addPage,
      updatePage,
      deletePage,
      importCmsJson,
      exportCmsJson,
      resetCms,
    }),
    [
      cms,
      currencyCode,
      currencyConfig,
      setCurrency,
      formatPrice,
      updateSite,
      addPrint,
      updatePrint,
      deletePrint,
      addPage,
      updatePage,
      deletePage,
      importCmsJson,
      exportCmsJson,
      resetCms,
    ],
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used within CmsProvider');
  return ctx;
}
