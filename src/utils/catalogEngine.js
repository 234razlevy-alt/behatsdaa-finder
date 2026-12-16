/**
 * Core search, ranking, normalization, bulk import, and Google Sheets CSV sync utilities.
 */

const NOISE_LINES = new Set([
  'הכל',
  'רכישה אונליין',
  'רשתות מכבדות',
  'אופנה ולייף סטייל',
  'הכל לבית',
  'מסעדות ובתי קפה',
  'רשתות שיווק מזון ופארמה',
  'מזון',
  'מזון וסופר',
  'רשתות מזון',
  'סופרים',
  'בריאות וכושר',
  'בילוי ופנאי',
  'אירוח ונופש',
  'ספא וטיפולים משלימים',
  'יקבים וקולינריה',
  'תרבות',
  'צרכנות',
  'אחר',
  'לאתר',
  'לרשימת הסניפים',
  'טעינת כרטיס',
  'תשלום בקופה',
  'ביטול טעינה',
  'חיפוש רשתות בארנק',
  'אזור אישי',
  'ארנק',
  'סל קניות',
  'קטגוריות',
  'בית',
  'swish',
]);

const TRAILING_ONLINE_RE = /(?:\s+(?:אונליין|און\s*ליין|online))+$/i;

/**
 * Normalizes a brand name for reliable deduplication across wallets
 * (strips punctuation, extra spaces, geresh, and lowercases Latin chars).
 */
export function normalizeBrandKey(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/['"`״׳\-–—_&.,/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getBulkMatchKey(raw) {
  const withoutOnline = String(raw || '').replace(TRAILING_ONLINE_RE, '').trim();
  const withoutChainPrefix = withoutOnline.replace(/^רשת\s+/, '').trim();
  return normalizeBrandKey(withoutChainPrefix);
}

/**
 * Checks whether a seasonal wallet's purchase window has passed (YYYY-MM-DD comparison).
 */
export function isWalletPurchaseExpired(wallet, todayStr = new Date().toISOString().slice(0, 10)) {
  if (!wallet?.purchaseUntil) return false;
  return String(todayStr) > String(wallet.purchaseUntil);
}

/**
 * Returns whether a wallet should be enabled by default (expired promos start OFF).
 */
export function getWalletDefaultEnabled(wallet, todayStr) {
  if (!wallet) return true;
  if (isWalletPurchaseExpired(wallet, todayStr)) return false;
  return wallet.defaultEnabled !== false;
}

/**
 * Evaluates a store against the user's wallets, returning:
 * - allWallets: every wallet accepting the store, sorted highest discount first
 * - enabledWallets: only wallets the user marked as active/owned, sorted highest discount first
 * - bestWallet: the single highest-discount enabled wallet (or null)
 * - bestBalanceWallet: highest-discount enabled wallet where user has balance > 0 (or null)
 */
export function evaluateStore(store, walletsById, userPrefs) {
  const walletIds = Array.isArray(store.wallets) ? store.wallets : [];
  const allWallets = walletIds
    .map((id) => walletsById[id])
    .filter(Boolean)
    .map((w) => {
      const pref = userPrefs[w.id] || {
        enabled: getWalletDefaultEnabled(w),
        balance: w.defaultBalance || 0,
      };
      return {
        ...w,
        enabled: pref.enabled,
        balance: Number(pref.balance) || 0,
      };
    })
    .sort((a, b) => {
      if (b.discount !== a.discount) return b.discount - a.discount;
      return b.balance - a.balance;
    });

  const enabledWallets = allWallets.filter((w) => w.enabled);
  const bestWallet = enabledWallets[0] || null;
  const balanceWallets = enabledWallets.filter((w) => w.balance > 0);
  const bestBalanceWallet = balanceWallets[0] || null;

  return {
    allWallets,
    enabledWallets,
    bestWallet,
    bestBalanceWallet,
    hasBalance: balanceWallets.length > 0,
    maxDiscount: bestWallet ? bestWallet.discount : 0,
  };
}

/**
 * Parses a pasted list of store names (newline, comma, semicolon, or bullet separated),
 * ignoring markdown links, bare URLs, and Behazdaa UI/category lines,
 * and builds a merge preview against the existing store list.
 */
export function buildBulkImportPreview(rawText, targetWalletId, existingStores) {
  const lines = String(rawText || '')
    .split(/[\n\r,;•|]+/)
    .map((s) => s.replace(/^[\s\-*•0-9.)]+/, '').trim())
    .filter((s) => {
      if (s.length < 2) return false;
      if (/^\[.*?\]\(https?:\/\/.*?\)$/.test(s)) return false;
      if (/^https?:\/\//i.test(s)) return false;
      if (s.includes('רשתות מכבדות')) return false;
      return !NOISE_LINES.has(s.toLowerCase());
    });

  const uniqueInputs = [];
  const seenKeys = new Set();
  for (const rawLine of lines) {
    const cleanName = rawLine.replace(TRAILING_ONLINE_RE, '').trim();
    const key = getBulkMatchKey(rawLine);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    uniqueInputs.push({
      rawName: cleanName || rawLine,
      key,
      hadOnlineSuffix: TRAILING_ONLINE_RE.test(rawLine),
    });
  }

  // Index existing stores by Hebrew name, English name, and aliases
  const index = new Map();
  for (const store of existingStores) {
    const candidates = [store.name, store.englishName, ...(store.aliases || [])];
    for (const c of candidates) {
      const k = getBulkMatchKey(c);
      if (k && !index.has(k)) {
        index.set(k, store);
      }
    }
  }

  const toMerge = [];
  const alreadyLinked = [];
  const toCreate = [];

  for (const item of uniqueInputs) {
    const existing = index.get(item.key);
    if (existing) {
      if (existing.wallets.includes(targetWalletId)) {
        alreadyLinked.push({ input: item.rawName, store: existing });
      } else {
        toMerge.push({ input: item.rawName, store: existing, hadOnlineSuffix: item.hadOnlineSuffix });
      }
    } else {
      toCreate.push({ input: item.rawName, key: item.key, hadOnlineSuffix: item.hadOnlineSuffix });
    }
  }

  return { totalParsed: uniqueInputs.length, toMerge, alreadyLinked, toCreate };
}

/**
 * Applies a bulk import to the catalog immutably.
 */
export function applyBulkImport({
  catalog,
  rawText,
  targetWalletId,
  category = 'fashion',
  online = true,
  inStore = true,
  replaceWallet = false,
}) {
  const baseStores = replaceWallet
    ? catalog.stores.map((s) => ({
        ...s,
        wallets: s.wallets.filter((w) => w !== targetWalletId),
      }))
    : catalog.stores.map((s) => ({ ...s, wallets: [...s.wallets] }));

  const preview = buildBulkImportPreview(rawText, targetWalletId, baseStores);
  const storeMap = new Map(baseStores.map((s) => [s.id, s]));

  for (const { store, hadOnlineSuffix } of preview.toMerge) {
    const target = storeMap.get(store.id);
    if (target && !target.wallets.includes(targetWalletId)) {
      target.wallets.push(targetWalletId);
      if (online || hadOnlineSuffix) target.online = true;
      if (inStore && !hadOnlineSuffix) target.inStore = true;
    }
  }

  for (const { input, key, hadOnlineSuffix } of preview.toCreate) {
    const isLatin = /^[a-z0-9\s&+.'-]+$/i.test(input);
    const id = `custom-${key.replace(/\s+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
    storeMap.set(id, {
      id,
      name: input,
      englishName: isLatin ? input : '',
      aliases: [],
      category,
      online: online || hadOnlineSuffix,
      inStore: hadOnlineSuffix ? false : inStore,
      wallets: [targetWalletId],
      notes: '',
    });
  }

  // Drop orphaned stores if replaceWallet removed their only wallet
  const nextStores = Array.from(storeMap.values()).filter((s) => s.wallets.length > 0);
  const loadedSet = new Set(Array.isArray(catalog.loadedWallets) ? catalog.loadedWallets : []);
  if (preview.toCreate.length > 0 || preview.toMerge.length > 0) {
    loadedSet.add(targetWalletId);
  }

  return {
    nextCatalog: {
      ...catalog,
      isDemo: false,
      loadedWallets: Array.from(loadedSet),
      updatedAt: new Date().toISOString().slice(0, 10),
      stores: nextStores,
    },
    summary: {
      merged: preview.toMerge.length,
      created: preview.toCreate.length,
      unchanged: preview.alreadyLinked.length,
    },
  };
}

/**
 * Simple RFC-4180 CSV parser for published Google Sheets.
 * Expected columns (header row):
 * name, englishName, aliases, category, online, inStore, wallets, notes
 */
export function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseGoogleSheetCsv(csvText, existingWallets) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('הגיליון ריק או שחסרות שורות נתונים');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const col = (name) => headers.indexOf(name.toLowerCase());

  const nameIdx = col('name') !== -1 ? col('name') : 0;
  const engIdx = col('englishname');
  const aliasIdx = col('aliases');
  const catIdx = col('category');
  const onlineIdx = col('online');
  const inStoreIdx = col('instore');
  const walletsIdx = col('wallets');
  const notesIdx = col('notes');

  if (walletsIdx === -1) {
    throw new Error('חסרה עמודת wallets בגיליון (מזהי ארנקים מופרדים ב-;)');
  }

  const validWalletIds = new Set(existingWallets.map((w) => w.id));
  const stores = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const name = cells[nameIdx];
    if (!name) continue;

    const rawWallets = (cells[walletsIdx] || '')
      .split(/[;|]+/)
      .map((w) => w.trim())
      .filter((w) => validWalletIds.has(w));

    if (rawWallets.length === 0) continue;

    stores.push({
      id: `sheet-${normalizeBrandKey(name).replace(/\s+/g, '-')}-${i}`,
      name,
      englishName: engIdx !== -1 ? cells[engIdx] || '' : '',
      aliases:
        aliasIdx !== -1 && cells[aliasIdx]
          ? cells[aliasIdx]
              .split(/[;|]+/)
              .map((a) => a.trim())
              .filter(Boolean)
          : [],
      category: catIdx !== -1 && cells[catIdx] ? cells[catIdx] : 'fashion',
      online: onlineIdx !== -1 ? /^(true|1|yes|כן)$/i.test(cells[onlineIdx]) : true,
      inStore: inStoreIdx !== -1 ? !/^(false|0|no|לא)$/i.test(cells[inStoreIdx]) : true,
      wallets: rawWallets,
      notes: notesIdx !== -1 ? cells[notesIdx] || '' : '',
    });
  }

  if (stores.length === 0) {
    throw new Error('לא נמצאו חנויות תואמות עם מזהי ארנקים תקינים');
  }

  return stores;
}

export function formatShekels(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return '0 ₪';
  return `${num.toLocaleString('he-IL', { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₪`;
}

/**
 * Merges an updated official catalog with any custom wallets/stores the user saved locally,
 * so catalog updates never wipe personal custom cards or store additions.
 */
export function mergeCatalogUpgrade(savedCatalog, nextDefaultCatalog) {
  if (!savedCatalog || !Array.isArray(savedCatalog.wallets) || !Array.isArray(savedCatalog.stores)) {
    return nextDefaultCatalog;
  }

  const officialWalletIds = new Set(nextDefaultCatalog.wallets.map((w) => w.id));
  const customWallets = savedCatalog.wallets.filter((w) => w?.id && !officialWalletIds.has(w.id));
  const customWalletIds = new Set(customWallets.map((w) => w.id));

  const savedById = new Map();
  const savedByKey = new Map();
  for (const s of savedCatalog.stores) {
    if (!s?.name) continue;
    if (s.id) savedById.set(s.id, s);
    savedByKey.set(normalizeBrandKey(s.name), s);
  }

  const officialStoreIds = new Set();
  const officialStoreKeys = new Set();

  const mergedStores = nextDefaultCatalog.stores.map((store) => {
    officialStoreIds.add(store.id);
    const storeKey = normalizeBrandKey(store.name);
    officialStoreKeys.add(storeKey);

    const prev = savedById.get(store.id) || savedByKey.get(storeKey);
    if (!prev || customWalletIds.size === 0) return store;

    const extraWallets = (prev.wallets || []).filter(
      (wid) => customWalletIds.has(wid) && !store.wallets.includes(wid)
    );
    if (extraWallets.length === 0) return store;

    const nextChannels = { ...(store.walletChannels || {}) };
    let nextOnline = store.online;
    let nextInStore = store.inStore;
    for (const wid of extraWallets) {
      const prevWc = prev.walletChannels?.[wid] || {
        online: prev.online,
        inStore: prev.inStore,
      };
      nextChannels[wid] = prevWc;
      if (prevWc.online) nextOnline = true;
      if (prevWc.inStore) nextInStore = true;
    }

    return {
      ...store,
      online: nextOnline,
      inStore: nextInStore,
      wallets: [...store.wallets, ...extraWallets],
      walletChannels: nextChannels,
    };
  });

  for (const prevStore of savedCatalog.stores) {
    if (!prevStore?.id || !prevStore?.name) continue;
    if (officialStoreIds.has(prevStore.id)) continue;
    if (officialStoreKeys.has(normalizeBrandKey(prevStore.name))) continue;
    mergedStores.push(prevStore);
  }

  return {
    ...nextDefaultCatalog,
    wallets: [...customWallets, ...nextDefaultCatalog.wallets],
    stores: mergedStores,
  };
}
