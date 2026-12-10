// Live data for the public website. Crypto comes straight from Binance's public market feed;
// everything else (forex, indices, commodities, bonds, ETFs, stocks, the platform's products and
// the text pages) comes from the platform's public endpoints. Nothing here is made up: when a
// source is unreachable the UI shows an empty state instead of placeholder numbers.
import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../api/config';

export const BINANCE = 'https://data-api.binance.vision/api/v3';

const getJSON = async (url) => {
  const r = await fetch(url);
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error((j && j.message) || 'Unavailable');
  return j;
};
const api = async (path) => {
  const j = await getJSON(`${API_BASE_URL}${path}`);
  if (j.success === false) throw new Error(j.message || 'Unavailable');
  return j.data ?? j;
};

/** Polls `load` every `ms` while the tab is visible. Returns { data, error, loading }. */
export function usePoll(load, ms = 15000, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    let timer;
    const run = async () => {
      try { const data = await load(); if (alive.current) setState({ data, error: '', loading: false }); }
      catch (e) { if (alive.current) setState((s) => ({ data: s.data, error: e.message || 'Unavailable', loading: false })); }
    };
    run();
    if (ms) timer = setInterval(() => { if (document.visibilityState === 'visible') run(); }, ms);
    return () => { alive.current = false; clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

/* ------------------------------ crypto (Binance) ------------------------------ */

// Not coins in their own right: stablecoins, wrapped coins and gold tokens.
const STABLES = new Set(['USDC', 'FDUSD', 'TUSD', 'USDP', 'DAI', 'BUSD', 'EUR', 'EURI', 'AEUR', 'USDE', 'XUSD', 'USD1', 'BFUSD', 'RLUSD', 'PYUSD', 'USDS', 'USDQ', 'U', 'PAXG', 'XAUT', 'WBTC', 'WBETH', 'BNSOL']);
// Leveraged tokens (BTCUP…) and tokenized stocks (NVDAB, COINB, SOXLB…).
const LEVERAGED = /(UP|DOWN|BULL|BEAR)$/;
const TOKENIZED_STOCK = /^[A-Z]{4,5}B$/;

/**
 * Shared, short-lived cache: the home page, ticker tape and crypto pages all use the same
 * exchange-wide price list, so it is downloaded once and reused while fresh (in-flight calls share).
 */
const memo = new Map();
function cached(key, ttl, fn) {
  const hit = memo.get(key);
  if (hit && (hit.pending || Date.now() - hit.at < ttl)) return hit.pending || Promise.resolve(hit.data);
  const pending = fn()
    .then((data) => { memo.set(key, { at: Date.now(), data }); return data; })
    .catch((e) => { if (hit?.data) { memo.set(key, hit); return hit.data; } memo.delete(key); throw e; });
  memo.set(key, { ...(hit || {}), pending });
  return pending;
}

/** Every pair's 24h figures ("mini" list: about 40% smaller than the full one). */
const loadAllTickers = () => cached('tickers', 10000, async () => (await getJSON(`${BINANCE}/ticker/24hr?type=MINI`)).map((t) => {
  const open = Number(t.openPrice); const last = Number(t.lastPrice);
  return { symbol: t.symbol, price: last, change: open > 0 ? ((last - open) / open) * 100 : null, high: Number(t.highPrice), low: Number(t.lowPrice), volume: Number(t.quoteVolume), trades: Number(t.count) };
}));

/** Every USDT pair's 24h ticker, as { BTC: {...}, ... } plus a list sorted by volume. */
export async function loadCryptoTickers() {
  const rows = await loadAllTickers();
  const list = rows
    .filter((r) => r.symbol.endsWith('USDT') && r.volume > 0)
    .map((r) => ({ ...r, base: r.symbol.slice(0, -4) }))
    .filter((r) => !STABLES.has(r.base) && !LEVERAGED.test(r.base) && !TOKENIZED_STOCK.test(r.base) && r.price > 0)
    .sort((a, b) => b.volume - a.volume);
  return { list, bySymbol: Object.fromEntries(list.map((r) => [r.base, r])) };
}
export const useCryptoTickers = (ms = 15000) => usePoll(loadCryptoTickers, ms);

// Quote assets, longest first, to split a symbol such as "ETHFDUSD" into ETH / FDUSD.
const QUOTES = ['FDUSD', 'USDT', 'USDC', 'TUSD', 'BUSD', 'USDP', 'AEUR', 'EURI', 'BIDR', 'IDRT', 'BVND', 'DOGE', 'BTC', 'ETH', 'BNB', 'EUR', 'TRY', 'BRL', 'JPY', 'GBP', 'AUD', 'ARS', 'COP', 'MXN', 'PLN', 'RON', 'UAH', 'ZAR', 'IDR', 'CZK', 'RUB', 'NGN', 'DAI', 'XRP', 'SOL', 'TRX', 'PAX', 'VAI', 'UST'];
const splitPair = (s) => { for (const q of QUOTES) if (s.endsWith(q) && s.length - q.length >= 2) return [s.slice(0, -q.length), q]; return [s, '']; };

/** Every trading pair on the exchange (any quote asset) with its 24h figures and spread. */
export async function loadCexPairs() {
  const [tickers, books] = await Promise.all([
    loadAllTickers(),
    cached('books', 10000, () => getJSON(`${BINANCE}/ticker/bookTicker`)).catch(() => [])
  ]);
  const book = new Map(books.map((x) => [x.symbol, x]));
  const rows = tickers
    .filter((t) => t.volume > 0 && t.price > 0)
    .map((t) => {
      const [base, quote] = splitPair(t.symbol);
      const bk = book.get(t.symbol); const ask = Number(bk?.askPrice); const bid = Number(bk?.bidPrice);
      return { ...t, base, quote, spread: ask > 0 && bid > 0 ? ((ask - bid) / ask) * 100 : null };
    })
    .filter((r) => r.quote)
    .sort((a, b) => b.trades - a.trades);
  return { rows, quotes: [...new Set(rows.map((r) => r.quote))] };
}

/** OHLCV candles: [{ t, o, h, l, c, v }] */
export async function loadKlines(symbol = 'BTCUSDT', interval = '1h', limit = 160) {
  const k = await getJSON(`${BINANCE}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  return k.map((r) => ({ t: r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] }));
}

/** Closing prices for small sparklines, cached per symbol for the session. */
const sparkCache = new Map();
export async function loadSpark(symbol, interval = '1h', limit = 48) {
  const key = `${symbol}:${interval}:${limit}`;
  const hit = sparkCache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60e3) return hit.data;
  const data = (await loadKlines(symbol, interval, limit)).map((k) => k.c);
  sparkCache.set(key, { at: Date.now(), data });
  return data;
}
export function useSparks(symbols, interval = '1h', limit = 48) {
  const [lines, setLines] = useState({});
  const key = symbols.join(',');
  useEffect(() => {
    let alive = true;
    Promise.all(symbols.map((s) => loadSpark(s, interval, limit).then((d) => [s, d]).catch(() => [s, null])))
      .then((pairs) => { if (alive) setLines(Object.fromEntries(pairs.filter(([, d]) => d))); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, interval, limit]);
  return lines;
}

/** Order book for a depth chart: cumulative bid / ask volume. */
export async function loadDepth(symbol = 'BTCUSDT', limit = 100) {
  const d = await getJSON(`${BINANCE}/depth?symbol=${symbol}&limit=${limit}`);
  const acc = (side) => { let s = 0; return side.map(([p, q]) => { s += +q; return [+p, s]; }); };
  return { bids: acc(d.bids), asks: acc(d.asks) };
}

/* ------------------------------ platform (public endpoints) ------------------------------ */

export const loadLandingMarkets = () => api('/public/markets').then((d) => d.quotes || {});
export const loadCategory = (category) => api(`/public/site/markets?category=${category}`);
export const loadStocks = () => api('/public/site/stocks');
export const loadShowcase = () => api('/public/site/showcase').then((x) => x.rows || []);
export const loadTraders = () => api('/public/site/traders');
export const loadBots = () => api('/public/site/bots');
export const loadStaking = () => api('/public/site/staking');
export const loadRealEstate = () => api('/public/site/real-estate');
export const loadPage = (slug) => api(`/public/site/pages/${slug}`);
export const loadTestimonials = () => api('/public/site/testimonials').then((x) => x.testimonials || []);
export const loadCoins = () => api('/public/crypto');
export const loadFaq = () => getJSON(`${API_BASE_URL}/public/faq/categories`).then((j) => (Array.isArray(j.data) ? j.data : []));

let settingsPromise = null;
export const loadSettings = () => {
  settingsPromise = settingsPromise || getJSON(`${API_BASE_URL}/public/settings`).then((j) => j.settings || {}).catch(() => { settingsPromise = null; return {}; });
  return settingsPromise;
};
export function useSettings() {
  const [s, setS] = useState({});
  useEffect(() => { let alive = true; loadSettings().then((v) => alive && setS(v)); return () => { alive = false; }; }, []);
  return s;
}

/* ------------------------------ formatting ------------------------------ */

export const fmtPrice = (p) => {
  if (p == null || !Number.isFinite(p)) return '—';
  const a = Math.abs(p);
  if (a >= 10000) return p.toLocaleString('en-US', { maximumFractionDigits: 0 });
  if (a >= 100) return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (a >= 1) return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  if (a >= 0.01) return p.toFixed(4);
  return p.toPrecision(3);
};
export const fmtPct = (v, digits = 2) => (v == null || !Number.isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`);
export const fmtCompact = (n, cur) => {
  if (n == null || !Number.isFinite(n)) return '—';
  const s = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
  return cur ? `${cur === 'USD' ? '$' : `${cur} `}${s}` : s;
};
export const fmtMoney = (n, cur = 'USD', digits = 0) => {
  if (n == null || !Number.isFinite(Number(n))) return '—';
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: digits }).format(n); }
  catch { return `${cur} ${Number(n).toLocaleString('en-US', { maximumFractionDigits: digits })}`; }
};
export const tone = (v) => (v == null ? 'sx-muted' : v > 0 ? 'sx-up' : v < 0 ? 'sx-down' : 'sx-muted');
export const coinIcon = (base) => `https://assets.coincap.io/assets/icons/${String(base).toLowerCase()}@2x.png`;
