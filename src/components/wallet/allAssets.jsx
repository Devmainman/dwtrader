// Every asset on the platform in one list: cash, every coin, every stock and every market
// (forex, commodities, indices, bonds, ETFs, futures). What the user has money in comes first
// (largest value first), then everything else A–Z. Each item knows where tapping it should go.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWallets } from './shared';
import { stocksApi, marketApi } from '../../api/products';
import { PAIRS } from '../trade/MarketSection/marketData';

const KIND_LABEL = {
  crypto: 'Crypto', stock: 'Stock', forex: 'Forex', commodities: 'Commodity', indices: 'Index',
  bonds: 'Bond', etfs: 'ETF', futures: 'Futures'
};
export const KIND_FILTERS = [
  ['all', 'All'], ['held', 'Holding'], ['crypto', 'Crypto'], ['stock', 'Stocks'], ['forex', 'Forex'],
  ['commodities', 'Commodities'], ['indices', 'Indices'], ['bonds', 'Bonds'], ['etfs', 'ETFs'], ['futures', 'Futures']
];
export const kindLabel = (k) => KIND_LABEL[k] || 'Market';

// Small caches so pages paint instantly when revisited.
let cache = { stocks: null, portfolio: null, groups: null, positions: null, quotes: {} };

/** Live quotes for catalog markets (the server takes 60 symbols per call). */
async function loadQuotes(symbols) {
  const out = {};
  for (let i = 0; i < symbols.length; i += 60) {
    try { Object.assign(out, (await marketApi.quotes(symbols.slice(i, i + 60))).quotes || {}); } catch { /* keep the rest */ }
  }
  return out;
}

export function useAllAssets({ refreshMs = 30000 } = {}) {
  const wallets = useWallets();
  const [state, setState] = useState(cache);
  const alive = useRef(true);

  const load = useCallback(async () => {
    const [stocks, portfolio, groups, positions] = await Promise.all([
      stocksApi.list().catch(() => null),
      stocksApi.portfolio().catch(() => null),
      marketApi.instruments().then((d) => d?.groups || []).catch(() => null),
      marketApi.positions().catch(() => null)
    ]);
    let marketGroups = groups || cache.groups || [];
    // Forex comes from the catalog; when the admin has none, the built-in pairs are listed (as on Live Trade).
    if (!marketGroups.some((g) => g.key === 'forex')) {
      const fx = [...new Map(Object.values(PAIRS).flat().filter((p) => p.type === 'forex').map((p) => [p.symbol, p])).values()];
      if (fx.length) marketGroups = [...marketGroups, { key: 'forex', label: 'Forex', items: fx.map((p) => ({ symbol: p.symbol, name: p.symbol, category: 'forex', currency: p.quote, image: p.image })) }];
    }
    // Show the list straight away; market prices (slower to fetch) fill in when they arrive.
    cache = {
      ...cache,
      stocks: stocks || cache.stocks,
      portfolio: portfolio || cache.portfolio,
      groups: marketGroups,
      positions: positions || cache.positions
    };
    if (alive.current) setState(cache);
    const quotes = await loadQuotes(marketGroups.flatMap((g) => g.items.map((i) => i.symbol)));
    cache = { ...cache, quotes: { ...cache.quotes, ...quotes } };
    if (alive.current) setState(cache);
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), refreshMs);
    return () => { alive.current = false; clearInterval(t); };
  }, [load, refreshMs]);

  const items = useMemo(() => {
    const w = wallets.data;
    if (!w) return null;
    // Money in open Live Trade positions, per symbol (margin + profit/loss, in the user's currency).
    const inPositions = {};
    for (const p of state.positions?.positions || []) inPositions[p.symbol] = (inPositions[p.symbol] || 0) + (Number(p.margin) || 0) + (Number(p.unrealizedPnl) || 0);
    const shares = Object.fromEntries((state.portfolio?.positions || []).map((p) => [p.symbol, p]));

    const list = [];
    for (const a of w.assets || []) {
      const traded = inPositions[`${a.symbol}/USDT`] || 0;
      list.push({
        key: `c:${a.symbol}`, kind: 'crypto', name: a.name, symbol: a.symbol, icon: a.icon,
        price: a.price, priceCurrency: w.currency, change: a.change24h,
        value: (a.value || 0) + traded, amount: a.balance > 0 ? `${a.balance} ${a.symbol}` : '',
        held: a.balance > 0 || traded !== 0, wallet: a,
        to: `/trademain?symbol=${encodeURIComponent(`${a.symbol}/USDT`)}${a.icon ? `&icon=${encodeURIComponent(a.icon)}` : ''}`
      });
    }
    const stockCurrency = state.stocks?.currency || state.portfolio?.currency || w.currency;
    for (const s of state.stocks?.stocks || []) {
      const h = shares[s.symbol];
      list.push({
        key: `s:${s.symbol}`, kind: 'stock', name: s.name || s.symbol, symbol: s.symbol, icon: s.logo,
        price: s.localPrice, priceCurrency: stockCurrency, change: s.changePercent,
        value: h?.marketValue || 0, amount: h?.shares > 0 ? `${Number(h.shares).toFixed(4).replace(/\.?0+$/, '')} shares` : '',
        held: h?.shares > 0, to: `/invest?stock=${encodeURIComponent(s.symbol)}`
      });
    }
    for (const g of state.groups || []) {
      for (const i of g.items) {
        const q = state.quotes[i.symbol];
        const v = inPositions[i.symbol] || 0;
        list.push({
          key: `m:${i.symbol}`, kind: g.key, name: i.name || i.symbol, symbol: i.symbol, icon: i.image,
          price: q?.price, priceCurrency: i.currency, native: true, change: q?.change,
          value: v, amount: v ? 'Open position' : '', held: v !== 0,
          to: `/markets/${g.key}?symbol=${encodeURIComponent(i.symbol)}`
        });
      }
    }
    const held = list.filter((x) => x.held).sort((a, b) => b.value - a.value);
    const rest = list.filter((x) => !x.held).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    return [...held, ...rest];
  }, [wallets.data, state]);

  return {
    items, wallets: wallets.data, currency: wallets.data?.currency || 'USD',
    error: wallets.error, reload: () => { wallets.reload(); load(); }
  };
}

/** Price text: wallet/stock prices are in the user's currency; market prices are quoted in their own unit. */
export function priceText(x, money) {
  if (!(x.price > 0)) return '—';
  if (!x.native) return money(x.price, x.priceCurrency);
  const p = x.price;
  const n = p >= 1000 ? p.toLocaleString(undefined, { maximumFractionDigits: 2 }) : p >= 1 ? p.toFixed(4) : p.toPrecision(4);
  return `${n} ${x.priceCurrency || ''}`.trim();
}
