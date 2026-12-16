import { useState, useMemo } from 'react';
import {
  Upload,
  Download,
  RefreshCw,
  FileSpreadsheet,
  Copy,
  Check,
  RotateCcw,
  ClipboardPaste,
  MessageSquarePlus,
  ChevronDown,
} from 'lucide-react';
import { CATEGORIES } from '../data/defaultCatalog';
import { buildBulkImportPreview, parseGoogleSheetCsv } from '../utils/catalogEngine';

const HELPER_SNIPPET = `// הדבק בקונסול (F12) כשאתה בדף "רשתות מכבדות" של ארנק באתר behatsdaa.org.il:
copy([...new Set([...document.querySelectorAll('img[alt], [class*="store"], [class*="brand"], h3, h4, p')]
  .map(el => (el.getAttribute('alt') || el.innerText || '').trim())
  .filter(t => t.length >= 2 && t.length <= 40))].join('\\n'));
console.log('הועתק ללוח! עכשיו הדבק בכלי הייבוא.');`;

export default function ImportTab({
  catalog,
  preselectedWalletId,
  onBulkImport,
  onReplaceCatalog,
  onResetDemo,
  onShowToast,
}) {
  const [selectedWalletId, setSelectedWalletId] = useState('');
  const [rawText, setRawText] = useState('');
  const [category, setCategory] = useState('fashion');
  const [inStore, setInStore] = useState(true);
  const [online, setOnline] = useState(true);
  const [replaceWallet, setReplaceWallet] = useState(false);

  const [sheetUrl, setSheetUrl] = useState(() => localStorage.getItem('behatsdaa_sheet_url') || '');
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const defaultWalletId =
    catalog.wallets.find((w) => !(catalog.loadedWallets || []).includes(w.id))?.id ||
    catalog.wallets[1]?.id ||
    catalog.wallets[0]?.id ||
    '';

  const targetWalletId =
    (selectedWalletId &&
      catalog.wallets.some((w) => w.id === selectedWalletId) &&
      selectedWalletId) ||
    (preselectedWalletId &&
      catalog.wallets.some((w) => w.id === preselectedWalletId) &&
      preselectedWalletId) ||
    defaultWalletId;

  const preview = useMemo(() => {
    if (!rawText.trim() || !targetWalletId) return null;
    return buildBulkImportPreview(rawText, targetWalletId, catalog.stores);
  }, [rawText, targetWalletId, catalog.stores]);

  const handleImportSubmit = (e) => {
    e.preventDefault();
    if (!rawText.trim() || !targetWalletId) return;
    onBulkImport({
      rawText,
      targetWalletId,
      category,
      online,
      inStore,
      replaceWallet,
    });
    setRawText('');
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `behatsdaa-catalog-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('קובץ catalog.json הורד למכשיר');
  };

  const handleUploadJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.wallets) || !Array.isArray(parsed.stores)) {
          throw new Error('מבנה קובץ לא תקין');
        }
        onReplaceCatalog({ ...parsed, isDemo: false });
        onShowToast(`נטענו ${parsed.stores.length} רשתות מהקובץ!`);
      } catch (err) {
        onShowToast(`שגיאה בקובץ JSON: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSyncSheet = async (e) => {
    e.preventDefault();
    const url = sheetUrl.trim();
    if (!url) return;
    setSyncingSheet(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const csv = await res.text();
      const stores = parseGoogleSheetCsv(csv, catalog.wallets);
      localStorage.setItem('behatsdaa_sheet_url', url);
      onReplaceCatalog({
        ...catalog,
        isDemo: false,
        updatedAt: new Date().toISOString().slice(0, 10),
        stores,
      });
      onShowToast(`סונכרנו ${stores.length} רשתות מ-Google Sheets!`);
    } catch (err) {
      onShowToast(`שגיאה בסנכרון: ${err.message}`);
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(HELPER_SNIPPET);
      setCopiedSnippet(true);
      onShowToast('סקריפט העזר הועתק ללוח');
      setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      onShowToast('לא ניתן להעתיק אוטומטית — סמן והעתק ידנית');
    }
  };

  return (
    <section className="page-section" aria-label="כלים ועדכון אישי">
      <div className="section-intro">
        <div>
          <h2>כלים ועדכון</h2>
          <p>עדכונים והוספות נשמרים אצלך במכשיר בלבד.</p>
        </div>
      </div>

      {/* Primary Card: Fast Bulk Import */}
      <form className="panel-card" onSubmit={handleImportSubmit}>
        <h3>
          <ClipboardPaste size={18} />
          הוספת רשימת חנויות לארנק
        </h3>

        <div className="field-group">
          <label htmlFor="import-wallet-select" className="field-label">
            לאיזה ארנק לשייך?
          </label>
          <select
            id="import-wallet-select"
            className="field-select"
            value={targetWalletId}
            onChange={(e) => setSelectedWalletId(e.target.value)}
          >
            {catalog.wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.discount}%)
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="import-raw-textarea" className="field-label">
            רשימת החנויות
          </label>
          <textarea
            id="import-raw-textarea"
            className="field-textarea field-textarea--compact"
            placeholder={
              'הדבק שמות חנויות (שורה לכל חנות או מופרדות בפסיק)\nלדוגמה: פוקס, קסטרו, ללין'
            }
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
        </div>

        {preview && preview.totalParsed > 0 && (
          <div className="preview-box">
            <strong>תצוגה מקדימה לפני שמירה:</strong>
            <div className="preview-stats tabular-nums">
              <span className="stat-chip stat-chip--green">
                +{preview.toCreate.length} חנויות חדשות
              </span>
              <span className="stat-chip stat-chip--blue">
                {preview.toMerge.length} יאוחדו עם חנויות קיימות
              </span>
              {preview.alreadyLinked.length > 0 && (
                <span className="stat-chip stat-chip--neutral">
                  {preview.alreadyLinked.length} כבר משויכות
                </span>
              )}
            </div>
          </div>
        )}

        <details className="compact-details">
          <summary className="compact-details__summary">
            <span>אפשרויות נוספות (קטגוריה, אונליין/סניפים, החלפת רשימה)</span>
            <ChevronDown size={15} className="details-chevron" />
          </summary>
          <div className="compact-details__body">
            <div className="field-group">
              <label htmlFor="import-category-select" className="field-label">
                קטגוריה לחנויות חדשות
              </label>
              <select
                id="import-category-select"
                className="field-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="checkbox-row">
              <label>
                <input
                  type="checkbox"
                  checked={inStore}
                  onChange={(e) => setInStore(e.target.checked)}
                />
                סניפים פיזיים
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={online}
                  onChange={(e) => setOnline(e.target.checked)}
                />
                רכישה אונליין
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={replaceWallet}
                  onChange={(e) => setReplaceWallet(e.target.checked)}
                />
                החלף את הרשימה הקודמת בארנק זה
              </label>
            </div>
          </div>
        </details>

        <button
          id="run-bulk-import-btn"
          type="submit"
          className="btn btn--primary btn--full"
          disabled={!rawText.trim()}
        >
          <Upload size={16} />
          שמור חנויות בארנק
        </button>
      </form>

      {/* Compact Report Card */}
      <div className="panel-card">
        <h3>
          <MessageSquarePlus size={18} />
          דיווח על טעות או מבצע חדש
        </h3>
        <p className="panel-card__desc">
          מצאת חנות חסרה, שינוי או מבצע חדש שצריך להוסיף לכולם?
        </p>
        <button
          id="copy-report-template-btn"
          type="button"
          className="btn btn--secondary btn--full"
          onClick={async () => {
            const template = 'דיווח לבהצדעה חכם — שם הרשת: | ארנק: | הערה:';
            try {
              await navigator.clipboard.writeText(template);
              onShowToast('תבנית הדיווח הועתקה — אפשר לשלוח למנהל המאגר');
            } catch {
              onShowToast('תבנית: שם הרשת | ארנק | הערה');
            }
          }}
        >
          <Copy size={15} />
          העתק תבנית דיווח
        </button>
      </div>

      {/* Collapsible Advanced Tools */}
      <details className="panel-card panel-accordion">
        <summary className="panel-accordion__summary">
          <span>כלים מתקדמים (גיבוי JSON, Google Sheets, סקריפט מחשב ואיפוס)</span>
          <ChevronDown size={16} className="details-chevron" />
        </summary>

        <div className="panel-accordion__body">
          <div className="advanced-block">
            <h4>העתקת רשימה מבהצדעה במחשב (F12)</h4>
            <p className="panel-card__desc">
              בדף ״רשתות מכבדות״ באתר בהצדעה, הדבק בקונסול (F12) להעתקת כל השמות ללוח:
            </p>
            <pre className="code-snippet" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {HELPER_SNIPPET}
            </pre>
            <button
              id="copy-helper-snippet-btn"
              type="button"
              className="btn btn--secondary btn--full"
              onClick={handleCopySnippet}
            >
              {copiedSnippet ? <Check size={15} /> : <Copy size={15} />}
              {copiedSnippet ? 'הועתק!' : 'העתק פקודת עזר'}
            </button>
          </div>

          <form className="advanced-block" onSubmit={handleSyncSheet}>
            <h4>
              <FileSpreadsheet size={16} />
              סנכרון מ-Google Sheets (CSV)
            </h4>
            <p className="panel-card__desc">
              עמודות: <code>name, englishName, aliases, category, online, inStore, wallets, notes</code>
            </p>
            <input
              id="google-sheet-url-input"
              type="url"
              className="field-input"
              dir="ltr"
              style={{ textAlign: 'left', unicodeBidi: 'plaintext' }}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
            />
            <button
              id="sync-sheet-btn"
              type="submit"
              className="btn btn--secondary btn--full"
              disabled={!sheetUrl.trim() || syncingSheet}
            >
              <RefreshCw size={15} />
              {syncingSheet ? 'מסנכרן...' : 'סנכרן מהגיליון'}
            </button>
          </form>

          <div className="advanced-block">
            <h4>גיבוי ואיפוס</h4>
            <div className="field-row">
              <button
                id="download-json-btn"
                type="button"
                className="btn btn--primary"
                onClick={handleDownloadJson}
              >
                <Download size={15} />
                הורד JSON
              </button>

              <label className="btn btn--secondary" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                טען JSON
                <input
                  id="upload-json-input"
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  onChange={handleUploadJson}
                />
              </label>
            </div>

            <button
              id="reset-demo-btn"
              type="button"
              className="btn btn--danger btn--full"
              onClick={onResetDemo}
            >
              <RotateCcw size={15} />
              אפס לגרסת הבסיס השמורה
            </button>
          </div>
        </div>
      </details>
    </section>
  );
}
