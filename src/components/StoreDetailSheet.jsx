import { useState } from 'react';
import {
  X,
  ExternalLink,
  Globe,
  Store,
  Coins,
  Award,
  SlidersHorizontal,
  Check,
  Trash2,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/defaultCatalog';
import {
  evaluateStore,
  formatShekels,
  isWalletPurchaseExpired,
} from '../utils/catalogEngine';

export default function StoreDetailSheet({
  store,
  catalog,
  walletsById,
  userPrefs,
  onClose,
  onToggleStoreWallet,
  onDeleteStore,
}) {
  const [editMode, setEditMode] = useState(false);

  if (!store) return null;

  const evalData = evaluateStore(store, walletsById, userPrefs);
  const bestId = evalData.bestWallet?.id;
  const disabledWallets = evalData.allWallets.filter((w) => !w.enabled);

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
              סניפים
            </span>
          )}
          {wc?.online && (
            <span className="wallet-option-card__pill">
              <Globe size={11} style={{ verticalAlign: '-2px', marginLeft: 4 }} />
              אונליין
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
              {store.inStore && (
                <span className="channel-tag">
                  <Store size={13} /> סניפים פיזיים
                </span>
              )}
              {store.online && (
                <span className="channel-tag">
                  <Globe size={13} /> רכישה אונליין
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
          {!editMode ? (
            <>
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

              <a
                id="open-behatsdaa-link"
                href="https://www.behatsdaa.org.il/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--primary btn--full"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={16} />
                פתח את אתר בהצדעה לטעינה ותשלום
              </a>

              <button
                id="edit-store-wallets-btn"
                type="button"
                className="btn btn--secondary btn--full"
                onClick={() => setEditMode(true)}
              >
                <SlidersHorizontal size={15} />
                עדכן אילו ארנקים מכבדים את {store.name}
              </button>
            </>
          ) : (
            <>
              <p className="sheet-section-label">
                סמן באילו ארנקים הרשת ״{store.name}״ מופיעה בבהצדעה:
              </p>

              <div className="inline-edit-list">
                {catalog.wallets.map((w) => {
                  const checked = store.wallets.includes(w.id);
                  return (
                    <label key={w.id} className="inline-edit-row">
                      <span>
                        <span
                          style={{
                            display: 'inline-block',
                            width: 12,
                            height: 12,
                            borderRadius: 4,
                            backgroundColor: w.bg,
                            border: `1px solid ${w.border}`,
                            marginLeft: 8,
                            verticalAlign: '-1px',
                          }}
                        />
                        {w.name}
                      </span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleStoreWallet(store.id, w.id)}
                      />
                    </label>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  id="done-edit-store-btn"
                  type="button"
                  className="btn btn--primary"
                  style={{ flex: 1 }}
                  onClick={() => setEditMode(false)}
                >
                  <Check size={16} />
                  סיום עריכה
                </button>
                <button
                  id="delete-store-btn"
                  type="button"
                  className="btn btn--danger"
                  onClick={() => {
                    onDeleteStore(store.id);
                    onClose();
                  }}
                  aria-label="מחק רשת"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
