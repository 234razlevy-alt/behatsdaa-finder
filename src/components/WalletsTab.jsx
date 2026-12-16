import { useMemo } from 'react';
import { ChevronLeft, Coins, History } from 'lucide-react';
import {
  formatShekels,
  isWalletPurchaseExpired,
  getWalletDefaultEnabled,
} from '../utils/catalogEngine';

export default function WalletsTab({
  catalog,
  userPrefs,
  onUpdateWalletPref,
  onViewWalletStores,
}) {
  const storeCounts = useMemo(() => {
    const counts = {};
    for (const s of catalog.stores) {
      for (const wid of s.wallets) {
        counts[wid] = (counts[wid] || 0) + 1;
      }
    }
    return counts;
  }, [catalog.stores]);

  const totalBalance = useMemo(() => {
    return catalog.wallets.reduce((sum, w) => {
      const pref = userPrefs[w.id];
      const enabled = pref ? pref.enabled : getWalletDefaultEnabled(w);
      const bal = pref ? Number(pref.balance) || 0 : w.defaultBalance || 0;
      return enabled ? sum + bal : sum;
    }, 0);
  }, [catalog.wallets, userPrefs]);

  const activeWallets = catalog.wallets.filter((w) => !isWalletPurchaseExpired(w));
  const expiredPromoWallets = catalog.wallets.filter((w) => isWalletPurchaseExpired(w));

  const renderWalletCard = (w, isExpired) => {
    const pref = userPrefs[w.id] || {
      enabled: getWalletDefaultEnabled(w),
      balance: w.defaultBalance || 0,
    };
    const count = storeCounts[w.id] || 0;

    return (
      <div
        key={w.id}
        className={`wallet-stack-card ${!pref.enabled ? 'is-off' : ''}`}
        style={{
          backgroundColor: w.bg,
          color: w.text,
          borderColor: w.border,
        }}
      >
        <div className="wallet-stack-card__head">
          <div>
            {(isExpired || w.isSeasonal) && (
              <span className="wallet-badge">
                {isExpired ? 'למימוש יתרה קיימת בלבד' : 'מבצע עונתי פעיל'}
              </span>
            )}
            <h3 className="wallet-stack-card__title">{w.name}</h3>
            {w.note && <p className="wallet-stack-card__note">{w.note}</p>}
          </div>
          <span className="wallet-stack-card__discount tabular-nums">{w.discount}%</span>
        </div>

        <div className="wallet-stack-card__controls">
          <label className="balance-input-wrap">
            <span>יתרה ₪</span>
            <input
              id={`wallet-balance-${w.id}`}
              type="number"
              min="0"
              step="0.01"
              className="balance-input tabular-nums"
              value={pref.balance === 0 ? '' : pref.balance}
              placeholder="0"
              onChange={(e) =>
                onUpdateWalletPref(w.id, {
                  balance: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)),
                })
              }
            />
          </label>

          <div className="wallet-card-actions">
            <label className="toggle-switch">
              <input
                id={`wallet-toggle-${w.id}`}
                type="checkbox"
                checked={pref.enabled}
                onChange={(e) => onUpdateWalletPref(w.id, { enabled: e.target.checked })}
              />
              <span>פעיל</span>
            </label>

            {count > 0 && (
              <button
                id={`wallet-browse-${w.id}`}
                type="button"
                className="wallet-mini-btn tabular-nums"
                style={{ color: w.text }}
                onClick={() => onViewWalletStores(w.id)}
              >
                {count} רשתות
                <ChevronLeft size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="page-section" aria-label="ניהול הארנקים שלי בבהצדעה">
      <div className="section-intro">
        <div>
          <h2>הארנקים שלי בבהצדעה</h2>
          <p>
            סמן אילו ארנקים רלוונטיים לך והזן יתרה (נשמר רק בטלפון שלך) כדי לראות איפה כדאי לשלם קודם.
          </p>
        </div>
      </div>

      <div className="balance-summary-bar">
        <span className="balance-summary-bar__label">
          <Coins size={15} style={{ verticalAlign: '-3px', marginLeft: 6 }} />
          סה״כ יתרה שהזנת בארנקים הפעילים
        </span>
        <span className="balance-summary-bar__val tabular-nums">
          {formatShekels(totalBalance)}
        </span>
      </div>

      {activeWallets.map((w) => renderWalletCard(w, false))}

      {expiredPromoWallets.length > 0 && (
        <>
          <div className="wallet-section-divider">
            <h3 className="wallet-section-divider__title">
              <History size={16} />
              מבצעי עבר — למימוש יתרה קיימת
            </h3>
            <p className="wallet-section-divider__sub">
              המכירה הסתיימה — כבוי כברירת מחדל. הפעל רק אם נשארה לך יתרה למימוש.
            </p>
          </div>
          {expiredPromoWallets.map((w) => renderWalletCard(w, true))}
        </>
      )}
    </section>
  );
}
