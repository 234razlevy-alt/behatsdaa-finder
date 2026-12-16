import { useState, useMemo } from 'react';
import { Plus, ChevronLeft, Coins, X, History } from 'lucide-react';
import { WALLET_COLOR_PRESETS } from '../data/defaultCatalog';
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
  onAddWallet,
  onImportToWallet,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDiscount, setNewDiscount] = useState('25');
  const [newNote, setNewNote] = useState('');
  const [newSeasonal, setNewSeasonal] = useState(true);
  const [selectedColorId, setSelectedColorId] = useState(WALLET_COLOR_PRESETS[0].id);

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

  const handleCreateWallet = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const preset =
      WALLET_COLOR_PRESETS.find((c) => c.id === selectedColorId) || WALLET_COLOR_PRESETS[0];
    const discountNum = Math.max(0, Math.min(90, Number(newDiscount) || 0));

    onAddWallet({
      id: `wallet-${Date.now().toString(36)}`,
      name: trimmed,
      shortName: trimmed.length > 22 ? `${trimmed.slice(0, 20)}…` : trimmed,
      discount: discountNum,
      bg: preset.bg,
      text: preset.text,
      border: preset.border,
      isSeasonal: newSeasonal,
      note: newNote.trim(),
      defaultEnabled: true,
      defaultBalance: 0,
    });

    setNewName('');
    setNewNote('');
    setShowAddForm(false);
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
        <button
          id="open-add-wallet-btn"
          type="button"
          className="btn btn--primary"
          style={{ padding: '9px 13px', fontSize: '0.82rem', flexShrink: 0 }}
          onClick={() => setShowAddForm((v) => !v)}
        >
          {showAddForm ? <X size={15} /> : <Plus size={15} />}
          {showAddForm ? 'ביטול' : 'ארנק חדש'}
        </button>
      </div>

      {showAddForm && (
        <form className="panel-card" onSubmit={handleCreateWallet}>
          <h3>הוספת ארנק / מבצע חג חדש</h3>
          <div className="field-group">
            <label htmlFor="new-wallet-name" className="field-label">
              שם הארנק (כמו שמופיע בבהצדעה)
            </label>
            <input
              id="new-wallet-name"
              type="text"
              className="field-input"
              placeholder="למשל: מבצע פסח 30% הנחה"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="new-wallet-discount" className="field-label">
                אחוז הנחה (%)
              </label>
              <input
                id="new-wallet-discount"
                type="number"
                min="0"
                max="90"
                className="field-input tabular-nums"
                value={newDiscount}
                onChange={(e) => setNewDiscount(e.target.value)}
              />
            </div>

            <div className="field-group">
              <span className="field-label">סוג ארנק</span>
              <label className="inline-edit-row" style={{ margin: 0, height: 42 }}>
                <span>מבצע עונתי</span>
                <input
                  type="checkbox"
                  checked={newSeasonal}
                  onChange={(e) => setNewSeasonal(e.target.checked)}
                />
              </label>
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">צבע כרטיס (לזיהוי מהיר באפליקציה)</span>
            <div className="color-swatches">
              {WALLET_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`color-swatch ${selectedColorId === preset.id ? 'is-selected' : ''}`}
                  style={{ backgroundColor: preset.bg }}
                  onClick={() => setSelectedColorId(preset.id)}
                  aria-label={preset.label}
                  title={preset.label}
                />
              ))}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="new-wallet-note" className="field-label">
              הערה קצרה (אופציונלי)
            </label>
            <input
              id="new-wallet-note"
              type="text"
              className="field-input"
              placeholder="למשל: בתוקף עד סוף החודש"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
          </div>

          <button id="save-new-wallet-btn" type="submit" className="btn btn--primary btn--full">
            שמור ארנק חדש
          </button>
        </form>
      )}

      <div className="balance-summary-bar">
        <span className="balance-summary-bar__label">
          <Coins size={15} style={{ verticalAlign: '-3px', marginLeft: 6 }} />
          סה״כ יתרה שהזנת בארנקים הפעילים
        </span>
        <span className="balance-summary-bar__val tabular-nums">
          {formatShekels(totalBalance)}
        </span>
      </div>

      {(() => {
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

                  <button
                    id={`wallet-browse-${w.id}`}
                    type="button"
                    className="wallet-mini-btn tabular-nums"
                    style={{
                      color: w.text,
                    }}
                    onClick={() =>
                      count > 0 ? onViewWalletStores(w.id) : onImportToWallet?.(w.id)
                    }
                  >
                    {count > 0 ? (
                      <>
                        {count} רשתות
                        <ChevronLeft size={14} />
                      </>
                    ) : (
                      <>
                        <Plus size={13} />
                        הוסף רשימה
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        };

        return (
          <>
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
          </>
        );
      })()}
    </section>
  );
}
