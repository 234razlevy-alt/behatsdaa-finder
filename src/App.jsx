import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Wallet,
  Upload,
  Smartphone,
  Info,
  Share2,
} from 'lucide-react';
import { DEFAULT_CATALOG } from './data/defaultCatalog';
import {
  applyBulkImport,
  normalizeBrandKey,
  getWalletDefaultEnabled,
  mergeCatalogUpgrade,
} from './utils/catalogEngine';
import SearchTab from './components/SearchTab';
import WalletsTab from './components/WalletsTab';
import ImportTab from './components/ImportTab';
import StoreDetailSheet from './components/StoreDetailSheet';

const STORAGE_CATALOG_KEY = 'behatsdaa_finder_catalog_v2';
const STORAGE_PREFS_KEY = 'behatsdaa_finder_prefs_v1';

function loadInitialCatalog() {
  try {
    const raw = localStorage.getItem(STORAGE_CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.wallets) && Array.isArray(parsed.stores)) {
        if ((parsed.version || 1) >= (DEFAULT_CATALOG.version || 1)) {
          return parsed;
        }
        return mergeCatalogUpgrade(parsed, DEFAULT_CATALOG);
      }
    }
  } catch {
    // Fall back to starter catalog
  }
  return DEFAULT_CATALOG;
}

function loadInitialPrefs(wallets) {
  const defaults = {};
  for (const w of wallets) {
    defaults[w.id] = {
      enabled: getWalletDefaultEnabled(w),
      balance: w.defaultBalance || 0,
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return defaults;
}

export default function App() {
  const [catalog, setCatalog] = useState(loadInitialCatalog);
  const [userPrefs, setUserPrefs] = useState(() => loadInitialPrefs(catalog.wallets));

  const [activeTab, setActiveTab] = useState('search');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [onlyBalance, setOnlyBalance] = useState(false);
  const [onlyOnline, setOnlyOnline] = useState(false);
  const [walletFilterId, setWalletFilterId] = useState(null);
  const [importWalletId, setImportWalletId] = useState('');
  const [activeStoreId, setActiveStoreId] = useState(null);

  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(catalog));
    } catch {
      // Ignore storage quota errors
    }
  }, [catalog]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(userPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [userPrefs]);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2800);
  };

  const walletsById = useMemo(
    () => Object.fromEntries(catalog.wallets.map((w) => [w.id, w])),
    [catalog.wallets]
  );

  const activeStore = useMemo(
    () => catalog.stores.find((s) => s.id === activeStoreId) || null,
    [catalog.stores, activeStoreId]
  );

  const handleUpdateWalletPref = (walletId, patch) => {
    setUserPrefs((prev) => ({
      ...prev,
      [walletId]: {
        enabled: getWalletDefaultEnabled(walletsById[walletId]),
        balance: 0,
        ...(prev[walletId] || {}),
        ...patch,
      },
    }));
  };

  const handleViewWalletStores = (walletId) => {
    setWalletFilterId(walletId);
    setSelectedCategory('all');
    setOnlyBalance(false);
    setOnlyOnline(false);
    setQuery('');
    setActiveTab('search');
  };

  const handleImportToWallet = (walletId) => {
    setImportWalletId(walletId);
    setActiveTab('import');
  };

  const handleAddWallet = (wallet) => {
    setCatalog((prev) => ({
      ...prev,
      isDemo: false,
      updatedAt: new Date().toISOString().slice(0, 10),
      wallets: [wallet, ...prev.wallets],
    }));
    setUserPrefs((prev) => ({
      ...prev,
      [wallet.id]: { enabled: true, balance: 0 },
    }));
    setImportWalletId(wallet.id);
    showToast(`נוסף הארנק "${wallet.name}"`);
  };

  const handleToggleStoreWallet = (storeId, walletId) => {
    setCatalog((prev) => ({
      ...prev,
      isDemo: false,
      updatedAt: new Date().toISOString().slice(0, 10),
      stores: prev.stores.map((s) => {
        if (s.id !== storeId) return s;
        const exists = s.wallets.includes(walletId);
        const nextWallets = exists
          ? s.wallets.filter((id) => id !== walletId)
          : [...s.wallets, walletId];
        return { ...s, wallets: nextWallets };
      }),
    }));
  };

  const handleDeleteStore = (storeId) => {
    setCatalog((prev) => ({
      ...prev,
      stores: prev.stores.filter((s) => s.id !== storeId),
    }));
    showToast('הרשת הוסרה מהרשימה');
  };

  const handleQuickAddStore = (storeName) => {
    const firstWalletId = catalog.wallets[0]?.id;
    if (!firstWalletId) return;
    const key = normalizeBrandKey(storeName);
    const id = `quick-${key.replace(/\s+/g, '-')}-${Date.now().toString(36)}`;
    const newStore = {
      id,
      name: storeName,
      englishName: /^[a-z0-9\s&+.'-]+$/i.test(storeName) ? storeName : '',
      aliases: [],
      category: 'fashion',
      online: true,
      inStore: true,
      wallets: [firstWalletId],
      notes: '',
    };
    setCatalog((prev) => ({
      ...prev,
      isDemo: false,
      updatedAt: new Date().toISOString().slice(0, 10),
      stores: [newStore, ...prev.stores],
    }));
    setActiveStoreId(id);
    showToast(`נוספה "${storeName}" — סמן אילו ארנקים מכבדים אותה`);
  };

  const handleBulkImport = (options) => {
    const { nextCatalog, summary } = applyBulkImport({ catalog, ...options });
    setCatalog(nextCatalog);
    showToast(
      `יובאו בהצלחה: ${summary.created} חדשות, ${summary.merged} אוחדו עם קיימות`
    );
    setActiveTab('search');
  };

  const handleReplaceCatalog = (nextCatalog) => {
    setCatalog(nextCatalog);
    setUserPrefs((prev) => ({ ...loadInitialPrefs(nextCatalog.wallets), ...prev }));
  };

  const handleResetDemo = () => {
    setCatalog(DEFAULT_CATALOG);
    setUserPrefs(loadInitialPrefs(DEFAULT_CATALOG.wallets));
    showToast('המאגר אופס לגרסת הבסיס המעודכנת');
  };

  const handleInstallPwa = async () => {
    if (installPromptEvent) {
      installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPromptEvent(null);
        showToast('האפליקציה נוספה למסך הבית!');
      }
      return;
    }
    showToast('להתקנה: באייפון לחץ שתף ← הוסף למסך הבית');
  };

  const handleShareApp = async () => {
    const shareData = {
      title: 'בהצדעה חכם — חיפוש בכל ארנקי בהצדעה',
      text: 'כלי חינמי לחיפוש מהיר בכל ארנקי בהצדעה במקום אחד — מוצא ישר איזה ארנק נותן הכי הרבה הנחה בקופה:',
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User canceled share dialog
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      showToast('הקישור הועתק — אפשר לשלוח בוואטסאפ!');
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <Wallet size={20} />
          </div>
          <div>
            <h1 className="brand-title">בהצדעה חכם</h1>
            <p className="brand-subtitle">
              {catalog.wallets.length} ארנקים · {catalog.stores.length} רשתות
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="share-app-btn"
            type="button"
            className="header-btn header-btn--ghost"
            onClick={handleShareApp}
            aria-label="שתף עם חברים למילואים"
          >
            <Share2 size={15} />
            שתף
          </button>
          <button
            id="install-pwa-btn"
            type="button"
            className="header-btn"
            onClick={handleInstallPwa}
          >
            <Smartphone size={14} />
            התקן
          </button>
        </div>
      </header>

      {(catalog.isDemo ||
        (Array.isArray(catalog.loadedWallets) &&
          catalog.loadedWallets.length < catalog.wallets.length)) && (
        <div className="demo-banner" role="status">
          <span className="demo-banner__text">
            <Info size={16} style={{ flexShrink: 0 }} />
            <span>
              <strong>
                מעודכן כרגע: {catalog.loadedWallets?.length || 0} מתוך{' '}
                {catalog.wallets.length} ארנקים
              </strong>{' '}
              (
              {(catalog.loadedWallets || [])
                .map((id) => walletsById[id]?.shortName || id)
                .join(', ')}
              )
            </span>
          </span>
          <button
            id="demo-banner-import-btn"
            type="button"
            className="demo-banner__cta"
            onClick={() => setActiveTab('import')}
          >
            ייבוא ארנקים נוספים
          </button>
        </div>
      )}

      <main className="app-main">
        {activeTab === 'search' && (
          <SearchTab
            catalog={catalog}
            walletsById={walletsById}
            userPrefs={userPrefs}
            query={query}
            setQuery={setQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            onlyBalance={onlyBalance}
            setOnlyBalance={setOnlyBalance}
            onlyOnline={onlyOnline}
            setOnlyOnline={setOnlyOnline}
            walletFilterId={walletFilterId}
            setWalletFilterId={setWalletFilterId}
            onSelectStore={(id) => setActiveStoreId(id)}
            onQuickAddStore={handleQuickAddStore}
          />
        )}

        {activeTab === 'wallets' && (
          <WalletsTab
            catalog={catalog}
            userPrefs={userPrefs}
            onUpdateWalletPref={handleUpdateWalletPref}
            onViewWalletStores={handleViewWalletStores}
            onAddWallet={handleAddWallet}
            onImportToWallet={handleImportToWallet}
          />
        )}

        {activeTab === 'import' && (
          <ImportTab
            catalog={catalog}
            preselectedWalletId={importWalletId}
            onBulkImport={handleBulkImport}
            onReplaceCatalog={handleReplaceCatalog}
            onResetDemo={handleResetDemo}
            onShowToast={showToast}
          />
        )}

        <footer className="app-footer">
          <div>
            <strong>
              עודכן לאחרונה:{' '}
              {catalog.updatedAt
                ? catalog.updatedAt.split('-').reverse().join('/')
                : 'לא ידוע'}{' '}
              · {catalog.stores.length} רשתות
            </strong>
          </div>
          <div>
            כלי עזר קהילתי עצמאי (לא רשמי מטעם בהצדעה / Swish) · ההעדפות והיתרות
            נשמרות רק במכשיר שלך
          </div>
        </footer>
      </main>

      <StoreDetailSheet
        store={activeStore}
        catalog={catalog}
        walletsById={walletsById}
        userPrefs={userPrefs}
        onClose={() => setActiveStoreId(null)}
        onToggleStoreWallet={handleToggleStoreWallet}
        onDeleteStore={handleDeleteStore}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <nav className="bottom-nav" aria-label="ניווט ראשי">
        <button
          id="nav-search-btn"
          type="button"
          className={`nav-item ${activeTab === 'search' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          <Search size={21} />
          <span>חיפוש</span>
        </button>

        <button
          id="nav-wallets-btn"
          type="button"
          className={`nav-item ${activeTab === 'wallets' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('wallets')}
        >
          <Wallet size={21} />
          <span>הארנקים שלי</span>
        </button>

        <button
          id="nav-import-btn"
          type="button"
          className={`nav-item ${activeTab === 'import' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('import')}
        >
          <Upload size={21} />
          <span>כלים ועדכון</span>
        </button>
      </nav>
    </div>
  );
}
