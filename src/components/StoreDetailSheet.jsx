import {
  X,
  ExternalLink,
  Globe,
  Store,
  Coins,
  Award,
  Smartphone,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/defaultCatalog';
import {
  evaluateStore,
  formatShekels,
  isWalletPurchaseExpired,
} from '../utils/catalogEngine';

const BEHATSDAA_WEB_URL = 'https://www.behatsdaa.org.il/';
const BEHATSDAA_IOS_APP_URL = 'https://apps.apple.com/il/app/id6444609458';
const BEHATSDAA_ANDROID_APP_URL =
  'https://play.google.com/store/apps/details?id=com.dts.behatsdaa';

function detectMobilePlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export default function StoreDetailSheet({
  store,
  walletsById,
  userPrefs,
  onClose,
}) {
  if (!store) return null;

  const evalData = evaluateStore(store, walletsById, userPrefs);
  const bestId = evalData.bestWallet?.id;
  const disabledWallets = evalData.allWallets.filter((w) => !w.enabled);

  const platform = detectMobilePlatform();
  const isMobile = platform === 'ios' || platform === 'android';

  const renderWalletCard = (w) => {
    const isBest = w.id === bestId;
    const wc = store.walletChannels?.[w.id];
    const expired = isWalletPurchaseExpired(w);
    return (
      <div
        key={w.id}
        className={`wallet-option-card ${!w.enabled ? 'is-disabled' : ''}`}
        style={{
          backgroundColor: w.bg,
          color: w.text,
          borderColor: w.border,
        }}
      >
        <div className="wallet-option-card__top">
          <span className="wallet-option-card__name">{w.name}</span>
          <span className="wallet-option-card__pct tabular-nums">
            {w.discount}%
          </span>
        </div>

        <div className="wallet-option-card__badges">
          {isBest && (
            <span className="wallet-option-card__pill">
              <Award size={12} style={{ verticalAlign: '-2px', marginLeft: 4 }} />
              הכי משתלם אצלך
            </span>
          )}
          {wc?.inStore && (
            <span className="wallet-option-card__pill">
              <Store size={11} style={{ verticalAlign: '-2px', marginLeft: 4 }} />
              מימוש בסניפים
            </span>
          )}
          {wc?.online && (
            <span className="wallet-option-card__pill">
              <Globe size={11} style={{ verticalAlign: '-2px', marginLeft: 4 }} />
              מימוש אונליין
            </span>
          )}
          {w.balance > 0 && w.enabled && (
            <span className="wallet-option-card__pill tabular-nums">
              <Coins size={12} style={{ verticalAlign: '-2px', marginLeft: 4 }} />
              יש לך יתרה: {formatShekels(w.balance)}
            </span>
          )}
          {!w.enabled && (
            <span className="wallet-option-card__pill">
              כבוי ב״הארנקים שלי״
            </span>
          )}
          {w.isSeasonal && (
            <span className="wallet-option-card__pill">
              {expired ? 'מבצע עבר (יתרה קיימת)' : 'מבצע זמני'}
            </span>
          )}
        </div>

        {w.note && <p className="wallet-option-card__note">{w.note}</p>}
      </div>
    );
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-store-title"
      onClick={onClose}
    >
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />

        <div className="sheet-header">
          <div>
            <h2 id="sheet-store-title" className="sheet-title">
              {store.name}
              {store.englishName && store.englishName !== store.name
                ? ` (${store.englishName})`
                : ''}
            </h2>
            <div className="sheet-sub">
              <span>{CATEGORY_LABELS[store.category] || 'כללי'}</span>
              {store.online && store.inStore && (
                <span className="channel-tag">
                  <Store size={13} /> בסניפים ובאונליין
                </span>
              )}
              {store.online && !store.inStore && store.category !== 'online' && (
                <span className="channel-tag">
                  <Globe size={13} /> רכישה אונליין בלבד
                </span>
              )}
              {store.inStore && !store.online && (
                <span className="channel-tag">
                  <Store size={13} /> מימוש בסניפים
                </span>
              )}
            </div>
          </div>

          <button
            id="close-store-sheet-btn"
            type="button"
            className="sheet-close"
            onClick={onClose}
            aria-label="סגור"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <p className="sheet-section-label">
            איזה ארנק לפתוח בבהצדעה? (מסודר מהכי משתלם למטה)
          </p>

          {evalData.enabledWallets.map(renderWalletCard)}

          {disabledWallets.length > 0 && (
            <>
              <div className="sheet-disabled-divider">ארנקים כבויים אצלך</div>
              {disabledWallets.map(renderWalletCard)}
            </>
          )}

          {store.notes && (
            <div className="store-note-box">
              <strong>טיפ לקופה: </strong>
              {store.notes}
            </div>
          )}

          {isMobile ? (
            <>
              <a
                id="open-behatsdaa-app-link"
                href={platform === 'ios' ? BEHATSDAA_IOS_APP_URL : BEHATSDAA_ANDROID_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--primary btn--full"
                style={{ textDecoration: 'none' }}
              >
                <Smartphone size={16} />
                פתח אפליקציית בהצדעה
              </a>
              <a
                id="open-behatsdaa-link"
                href={BEHATSDAA_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="sheet-secondary-link"
              >
                <ExternalLink size={14} />
                או פתח באתר בהצדעה
              </a>
            </>
          ) : (
            <a
              id="open-behatsdaa-link"
              href={BEHATSDAA_WEB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary btn--full"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={16} />
              פתח את אתר בהצדעה לטעינה ותשלום
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
