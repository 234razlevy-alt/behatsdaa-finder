import { useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import {
  Search,
  X,
  Globe,
  Coins,
  Plus,
  Sparkles,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_LABELS } from '../data/defaultCatalog';
import { evaluateStore, formatShekels } from '../utils/catalogEngine';

const PAGE_SIZE = 60;

export default function SearchTab({
  catalog,
  walletsById,
  userPrefs,
  query,
  setQuery,
  selectedCategory,
  setSelectedCategory,
  onlyBalance,
  setOnlyBalance,
  onlyOnline,
  setOnlyOnline,
  walletFilterId,
  setWalletFilterId,
  onSelectStore,
  onQuickAddStore,
}) {
  const filterKey = `${query}|${selectedCategory}|${onlyBalance}|${onlyOnline}|${walletFilterId || ''}`;
  const [paging, setPaging] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE;

  const fuse = useMemo(() => {
    return new Fuse(catalog.stores, {
      keys: [
        { name: 'name', weight: 0.5 },
        { name: 'englishName', weight: 0.25 },
        { name: 'aliases', weight: 0.25 },
      ],
      threshold: 0.36,
      ignoreLocation: true,
      minMatchCharLength: 1,
    });
  }, [catalog.stores]);

  const activeCategoryIds = useMemo(() => {
    const ids = new Set();
    for (const s of catalog.stores) {
      if (s.category) ids.add(s.category);
    }
    return ids;
  }, [catalog.stores]);

  const evaluatedResults = useMemo(() => {
    const trimmed = query.trim();
    const candidates = trimmed
      ? fuse.search(trimmed).map((r) => r.item)
      : catalog.stores;

    const list = candidates
      .map((store) => ({
        store,
        evalData: evaluateStore(store, walletsById, userPrefs),
      }))
      .filter(({ store, evalData }) => {
        // Keep only stores that match at least one wallet (if searching by wallet, check that wallet specifically)
        if (walletFilterId) {
          if (!store.wallets.includes(walletFilterId)) return false;
        } else if (evalData.enabledWallets.length === 0) {
          return false;
        }

        if (selectedCategory !== 'all' && store.category !== selectedCategory) {
          return false;
        }

        if (onlyBalance && !evalData.hasBalance) {
          return false;
        }

        if (onlyOnline && !store.online) {
          return false;
        }

        return true;
      });

    // If user didn't type a search query, sort by best discount (or balance first if balance filter is on)
    if (!trimmed) {
      list.sort((a, b) => {
        if (onlyBalance) {
          const balDiff =
            (b.evalData.bestBalanceWallet?.discount || 0) -
            (a.evalData.bestBalanceWallet?.discount || 0);
          if (balDiff !== 0) return balDiff;
        }
        if (b.evalData.maxDiscount !== a.evalData.maxDiscount) {
          return b.evalData.maxDiscount - a.evalData.maxDiscount;
        }
        return a.store.name.localeCompare(b.store.name, 'he');
      });
    }

    return list;
  }, [
    query,
    fuse,
    catalog.stores,
    walletsById,
    userPrefs,
    walletFilterId,
    selectedCategory,
    onlyBalance,
    onlyOnline,
  ]);

  const visibleResults = evaluatedResults.slice(0, visibleCount);
  const remainingCount = Math.max(0, evaluatedResults.length - visibleCount);

  const activeWalletFilter = walletFilterId ? walletsById[walletFilterId] : null;
  const hasAnyBalance = useMemo(
    () =>
      Object.values(userPrefs).some(
        (p) => p.enabled !== false && Number(p.balance) > 0
      ),
    [userPrefs]
  );

  return (
    <section aria-label="חיפוש חנויות בכל ארנקי בהצדעה">
      <div className="search-sticky">
        <div className="search-box">
          <Search size={20} className="search-box__icon" aria-hidden="true" />
          <input
            id="store-search-input"
            type="text"
            inputMode="search"
            className="search-box__input"
            placeholder="חפש חנות או רשת... (פוקס, נייק, ללין, פלאפון)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          {query && (
            <button
              id="clear-search-btn"
              type="button"
              className="search-box__clear"
              onClick={() => setQuery('')}
              aria-label="נקה חיפוש"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="filter-strip" role="tablist" aria-label="סינון מהיר">
          <button
            id="filter-cat-all"
            type="button"
            className={`filter-pill ${selectedCategory === 'all' && !onlyBalance && !onlyOnline ? 'is-active' : ''}`}
            onClick={() => {
              setSelectedCategory('all');
              setOnlyBalance(false);
              setOnlyOnline(false);
            }}
          >
            הכל
          </button>

          {hasAnyBalance && (
            <button
              id="filter-balance-btn"
              type="button"
              className={`filter-pill filter-pill--balance ${onlyBalance ? 'is-active' : ''}`}
              onClick={() => setOnlyBalance((v) => !v)}
            >
              <Coins size={14} />
              יש לי יתרה
            </button>
          )}

          <button
            id="filter-online-btn"
            type="button"
            className={`filter-pill ${onlyOnline ? 'is-active' : ''}`}
            onClick={() => setOnlyOnline((v) => !v)}
          >
            <Globe size={14} />
            אונליין
          </button>

          {CATEGORIES.filter((c) => c.id !== 'all' && activeCategoryIds.has(c.id)).map((cat) => (
            <button
              key={cat.id}
              id={`filter-cat-${cat.id}`}
              type="button"
              className={`filter-pill ${selectedCategory === cat.id ? 'is-active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {activeWalletFilter && (
        <div
          className="active-wallet-bar"
          style={{
            backgroundColor: activeWalletFilter.bg,
            color: activeWalletFilter.text,
            borderColor: activeWalletFilter.border,
          }}
        >
          <span>מציג חנויות בארנק: {activeWalletFilter.name}</span>
          <button
            id="clear-wallet-filter-btn"
            type="button"
            className="active-wallet-bar__clear"
            style={{ color: activeWalletFilter.text }}
            onClick={() => setWalletFilterId(null)}
          >
            <X size={13} />
            הכל
          </button>
        </div>
      )}

      <div className="results-meta">
        <span>
          נמצאו <strong className="tabular-nums">{evaluatedResults.length}</strong> רשתות
        </span>
        <span className="results-meta__sort">
          {query.trim() ? 'לפי רלוונטיות' : 'ממוין מההנחה הגבוהה ביותר'}
        </span>
      </div>

      {evaluatedResults.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">
            <Search size={22} />
          </div>
          <h3>
            {query.trim()
              ? `לא מצאנו את "${query.trim()}" ברשימה`
              : 'אין רשתות שתואמות לסינון שבחרת'}
          </h3>
          <p>
            {query.trim()
              ? 'יכול להיות שהרשת עדיין לא הוכנסה למאגר או שהיא בארנק שכיבית בלשונית הארנקים.'
              : 'נסה לנקות חלק מהפילטרים או להפעיל עוד ארנקים.'}
          </p>
          {query.trim() ? (
            <button
              id="quick-add-missing-store-btn"
              type="button"
              className="btn btn--primary"
              onClick={() => onQuickAddStore(query.trim())}
            >
              <Plus size={16} />
              הוסף את "{query.trim()}" לארנק עכשיו
            </button>
          ) : (
            <button
              id="reset-filters-btn"
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setSelectedCategory('all');
                setOnlyBalance(false);
                setOnlyOnline(false);
                setWalletFilterId(null);
              }}
            >
              אפס סינונים
            </button>
          )}
        </div>
      ) : (
        <div className="store-list">
          {visibleResults.map(({ store, evalData }) => {
            const topWallet =
              (walletFilterId && walletsById[walletFilterId]) ||
              evalData.bestWallet ||
              evalData.allWallets[0];
            const extraCount = Math.max(0, evalData.enabledWallets.length - 1);

            return (
              <button
                key={store.id}
                id={`store-card-${store.id}`}
                type="button"
                className="store-card"
                onClick={() => onSelectStore(store.id)}
              >
                <div className="store-card__top">
                  <div className="store-card__names">
                    <h2 className="store-card__title">
                      {store.name}
                      {store.englishName && store.englishName !== store.name
                        ? ` · ${store.englishName}`
                        : ''}
                    </h2>
                    <div className="store-card__sub">
                      <span>{CATEGORY_LABELS[store.category] || 'כללי'}</span>
                      {store.online && !store.inStore && store.category !== 'online' && (
                        <span className="channel-tag">
                          <Globe size={12} /> אונליין בלבד
                        </span>
                      )}
                      {store.online && store.inStore && (
                        <span className="channel-tag">
                          <Globe size={12} /> גם אונליין
                        </span>
                      )}
                    </div>
                  </div>

                  {topWallet && (
                    <div
                      className="store-card__discount-badge tabular-nums"
                      style={{
                        backgroundColor: topWallet.bg,
                        color: topWallet.text,
                        borderColor: topWallet.border,
                      }}
                    >
                      {topWallet.discount}%
                      <small>הנחה</small>
                    </div>
                  )}
                </div>

                <div className="store-card__wallets">
                  {topWallet && (
                    <span
                      className="wallet-chip"
                      style={{
                        backgroundColor: topWallet.bg,
                        color: topWallet.text,
                        borderColor: topWallet.border,
                      }}
                    >
                      <Sparkles size={12} />
                      {topWallet.shortName || topWallet.name}
                    </span>
                  )}

                  {extraCount > 0 && (
                    <span className="wallet-chip wallet-chip--muted tabular-nums">
                      + עוד {extraCount} {extraCount === 1 ? 'ארנק' : 'ארנקים'}
                    </span>
                  )}

                  {evalData.bestBalanceWallet && (
                    <span className="balance-tag tabular-nums">
                      <Coins size={12} />
                      יתרה: {formatShekels(evalData.bestBalanceWallet.balance)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {remainingCount > 0 && (
            <button
              id="load-more-stores-btn"
              type="button"
              className="btn btn--secondary btn--full tabular-nums"
              onClick={() =>
                setPaging((prev) => ({
                  key: filterKey,
                  count: (prev.key === filterKey ? prev.count : PAGE_SIZE) + PAGE_SIZE,
                }))
              }
            >
              הצג עוד ({Math.min(PAGE_SIZE, remainingCount)} מתוך {remainingCount} שנותרו)
            </button>
          )}
        </div>
      )}
    </section>
  );
}
