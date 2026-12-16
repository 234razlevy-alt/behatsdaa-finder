/**
 * Core wallet lifecycle, store discount ranking, and currency formatting utilities.
 */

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

export function formatShekels(amount) {
  const num = Number(amount) || 0;
  if (num === 0) return '0 ₪';
  return `${num.toLocaleString('he-IL', { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₪`;
}
