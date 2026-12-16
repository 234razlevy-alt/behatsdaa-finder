import { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Wallet, Smartphone, Share2 } from 'lucide-react';
import { DEFAULT_CATALOG } from './data/defaultCatalog';
import { getWalletDefaultEnabled } from './utils/catalogEngine';
import SearchTab from './components/SearchTab';
import WalletsTab from './components/WalletsTab';
import StoreDetailSheet from './components/StoreDetailSheet';

const STORAGE_PREFS_KEY = 'behatsdaa_finder_prefs_v1';
const STORAGE_FIRST_OPEN_KEY = 'behatsdaa_finder_first_open_v1';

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
  const catalog = DEFAULT_CATALOG;
  const [userPrefs, setUserPrefs] = useState(() => loadInitialPrefs(catalog.wallets));

  const [activeTab, setActiveTab] = useState('search');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [onlyBalance, setOnlyBalance] = useState(false);
  const [onlyOnline, setOnlyOnline] = useState(false);
  const [walletFilterId, setWalletFilterId] = useState(null);
  const [activeStoreId, setActiveStoreId] = useState(null);

  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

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

  useEffect(() => {
    let alreadyCounted = false;
    try {
      alreadyCounted = localStorage.getItem(STORAGE_FIRST_OPEN_KEY) === '1';
    } catch {
      return;
    }
    if (alreadyCounted) return;

    let attempts = 0;
    const tryCount = () => {
      const gc = window.goatcounter;
      if (!gc || typeof gc.count !== 'function') return false;
      if (typeof gc.filter === 'function' && gc.filter()) return true;
      try {
        if (localStorage.getItem(STORAGE_FIRST_OPEN_KEY) === '1') return true;
        localStorage.setItem(STORAGE_FIRST_OPEN_KEY, '1');
      } catch {
        return true;
      }
      gc.count({
        path: 'new-device',
        title: 'מכשיר חדש (כניסה ראשונה)',
        event: true,
        no_session: true,
      });
      return true;
    };

    if (tryCount()) return;

    const timer = window.setInterval(() => {
      attempts += 1;
      if (tryCount() || attempts >= 50) {
        window.clearInterval(timer);
      }
    }, 200);

    return () => window.clearInterval(timer);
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
          />
        )}

        {activeTab === 'wallets' && (
          <WalletsTab
            catalog={catalog}
            userPrefs={userPrefs}
            onUpdateWalletPref={handleUpdateWalletPref}
            onViewWalletStores={handleViewWalletStores}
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
            נשמרות רק במכשיר שלך · נספרות כניסות אנונימיות בלבד (ללא מידע אישי או
            עוגיות). ייתכנו אי־דיוקים, כדאי לוודא באפליקציה הרשמית לפני רכישה.
          </div>
        </footer>
      </main>

      <StoreDetailSheet
        store={activeStore}
        walletsById={walletsById}
        userPrefs={userPrefs}
        onClose={() => setActiveStoreId(null)}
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
      </nav>
    </div>
  );
}
