// Public home page (light theme): header with Explore / Company / Trade menus, hero with a live
// dashboard preview (a hexagon coin cluster on phones), six features, "why choose us" with a live
// markets table and a real copy-trading expert, trading tools (live market-speed display and a
// leverage calculator), admin-managed testimonials and the footer.
// Figures are live (Binance and the platform's public endpoints). Claims only describe what the
// platform offers: leverage up to 20x, take-profit / stop-loss, copy trading, currency switching.
// The previous dark landing page is archived in ProjectCart/unusedlanding.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown, SlidersHorizontal, Copy, TrendingUp, ShieldCheck, Zap, MessageCircle, ArrowLeftRight, Globe,
  Home as HomeIcon, PlusCircle, MinusCircle, Wallet, LineChart, BarChart3, Users, Lock, Gift, Settings,
  Crosshair, PenLine, AlignJustify, Spline, Ruler, Type, Apple
} from 'lucide-react';
import useBrand, { BrandLogo } from '../lib/useBrand';
import { LightHeader, LightFooter, Dash, useLightFonts, useLightDocument } from '../site/lightChrome';
import {
  useCryptoTickers, usePoll, loadKlines, loadTraders, loadStocks, loadShowcase, loadTestimonials, coinIcon
} from '../site/data';
import { STATIC_BASE_URL } from '../api/config';

const fileUrl = (p) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : `${STATIC_BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`);
const usd = (n, d = 2) => (Number.isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
const pct = (n) => (Number.isFinite(n) ? `${n.toFixed(2)}%` : '—');

/* ============================== hero: dashboard preview ============================== */

/** Small live candlestick chart (BTC/USDT, 1 minute) for the dashboard preview. */
function MiniCandles({ candles }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current; if (!el) return undefined;
    const draw = () => {
      const w = el.clientWidth; const h = el.clientHeight; if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = w * dpr; el.height = h * dpr;
      const g = el.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const data = candles || []; if (!data.length) return;
      const axis = 62; const cw = w - axis;
      let lo = Infinity; let hi = -Infinity;
      data.forEach((k) => { lo = Math.min(lo, k.l); hi = Math.max(hi, k.h); });
      const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
      const y = (v) => h - ((v - lo) / (hi - lo)) * h;
      g.font = '10px Inter, system-ui, sans-serif'; g.textBaseline = 'middle';
      for (let i = 1; i <= 4; i += 1) {
        const v = lo + ((hi - lo) * i) / 5; const yy = Math.round(y(v)) + 0.5;
        g.strokeStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, yy); g.lineTo(cw, yy); g.stroke();
        g.fillStyle = '#8b8b93'; g.fillText(v.toFixed(2), cw + 8, yy);
      }
      const step = cw / data.length; const bw = Math.max(1, step * 0.62);
      data.forEach((k, i) => {
        const x = i * step + step / 2; const up = k.c >= k.o;
        g.strokeStyle = up ? '#3fc796' : '#f23645'; g.fillStyle = g.strokeStyle;
        g.beginPath(); g.moveTo(Math.round(x) + 0.5, y(k.h)); g.lineTo(Math.round(x) + 0.5, y(k.l)); g.stroke();
        const top = y(Math.max(k.o, k.c)); g.fillRect(x - bw / 2, top, bw, Math.max(1, y(Math.min(k.o, k.c)) - top));
      });
      const last = data[data.length - 1]; const ly = y(last.c);
      g.fillStyle = last.c >= last.o ? '#3fc796' : '#f23645'; g.fillRect(cw + 2, ly - 8, axis - 4, 16);
      g.fillStyle = '#fff'; g.fillText(last.c.toFixed(2), cw + 8, ly);
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(el);
    return () => ro.disconnect();
  }, [candles]);
  return <canvas ref={canvas} aria-hidden="true" />;
}

// A sample portfolio for the preview, valued at live prices.
const SAMPLE = [
  { k: 'BTC', name: 'Bitcoin', qty: 0.1, cat: 'crypto' },
  { k: 'ETH', name: 'Ethereum', qty: 0.6, cat: 'crypto' },
  { k: 'USD', name: 'United States Dollars', qty: 1000, cat: 'fiat' },
  { k: 'AAPL', name: 'Apple', qty: 4, cat: 'stocks' }
];
const SIDE = [[HomeIcon, 'Dashboard'], [PlusCircle, 'Deposit'], [MinusCircle, 'Withdraw'], [Wallet, 'Assets'], [LineChart, 'Trade'], [BarChart3, 'Markets'], [Users, 'Copy trading'], [Lock, 'Staking'], [Gift, 'Referrals'], [Settings, 'Settings']];

function AssetIcon({ k }) {
  if (k === 'USD') return <span className="nv-asset-ic" style={{ background: '#1463ff', color: '#fff', fontWeight: 600 }}>$</span>;
  if (k === 'AAPL') return <span className="nv-asset-ic" style={{ background: '#fff', color: '#000' }}><Apple size={15} fill="#000" /></span>;
  return <span className="nv-asset-ic"><img src={coinIcon(k)} alt="" loading="lazy" /></span>;
}

const loadBtcMinutes = () => loadKlines('BTCUSDT', '1m', 80);

function Dashboard({ by, stocks, top }) {
  const kl = usePoll(loadBtcMinutes, 15000);
  const price = (k) => (k === 'USD' ? 1 : k === 'AAPL' ? stocks.find((s) => s.symbol === 'AAPL')?.price : by[k]?.price);
  const rows = SAMPLE.map((a) => ({ ...a, value: (price(a.k) || 0) * a.qty }));
  const total = rows.reduce((s, r) => s + r.value, 0);
  const share = (c) => (total ? (rows.filter((r) => r.cat === c).reduce((s, r) => s + r.value, 0) / total) * 100 : 0);
  const cats = [['Crypto', share('crypto'), '#3b82f6'], ['Stocks', share('stocks'), '#67e8f9'], ['Fiat', share('fiat'), '#6366f1']];
  const btc = by.BTC;
  const range = btc && btc.high > btc.low ? ((btc.price - btc.low) / (btc.high - btc.low)) * 100 : 0;
  const upShare = top.length ? (top.filter((r) => r.change > 0).length / top.length) * 100 : 0;
  const last = kl.data?.[kl.data.length - 1];

  return (
    <div className="nv-dash-wrap" aria-label="Preview of the trading dashboard">
      <div className="nv-dash">
        <aside className="nv-dash-side">
          <div className="nv-dash-logo"><BrandLogo className="h-[30px]" /></div>
          <ul>{SIDE.map(([Icon, t], i) => <li key={t} className={i === 0 ? 'on' : ''}><Icon />{t}</li>)}</ul>
        </aside>
        <div className="nv-dash-main">
          <div className="nv-dash-top">
            <span><HomeIcon />Dashboard</span>
            <span><span className="nv-dash-bal">{usd(total)} USD <em>PREVIEW</em></span><span className="nv-dash-av">U</span></span>
          </div>
          <div className="nv-dash-row">
            <div className="nv-dash-card">
              <p className="nv-dash-k">Total Balance</p>
              <p className="nv-dash-big">${usd(total)}</p>
              <div className="flex justify-between mt-9 mb-2 text-[12px]"><span className="nv-dash-k">Total Assets</span><span style={{ color: '#31aace' }}>View all assets</span></div>
              {rows.map((r) => (
                <div key={r.k} className="nv-asset">
                  <AssetIcon k={r.k} />
                  <span><b>{r.name}</b><small>{r.k}</small></span>
                  <span className="r"><b>${usd(r.value)}</b><small>{r.k === 'USD' ? usd(r.qty) : r.qty} {r.k}</small></span>
                </div>
              ))}
            </div>
            <div className="grid gap-2 content-start">
              <div className="nv-dash-card">
                <p className="nv-dash-k">Categories</p>
                <div className="nv-cat">{cats.map(([n, v, c]) => <i key={n} style={{ flexGrow: Math.max(1.5, v), background: c }} />)}</div>
                <div className="nv-cat-legend">{cats.map(([n, v, c]) => <span key={n} style={{ '--c': c }}>{n}<b>{Math.round(v)}%</b></span>)}</div>
              </div>
              <div className="nv-dash-card">
                <p className="nv-dash-k flex justify-between">BTC in today’s range<span className="text-white">{Math.round(range)}%</span></p>
                <div className="nv-prog"><i style={{ width: `${range}%` }} /></div>
                <p className="nv-dash-k flex justify-between mt-7">Market strength<span style={{ color: '#f4d55b' }}>{Math.round(upShare)}%</span></p>
                <div className="nv-seg">{Array.from({ length: 16 }).map((_, i) => <i key={i} className={i < Math.round((upShare / 100) * 16) ? 'on' : ''} />)}</div>
              </div>
            </div>
          </div>
          <div className="nv-dash-row">
            <div className="nv-dash-card nv-dash-chart nv-chart">
              <div className="nv-chart-bar">
                <span className="flex items-center gap-1.5"><img src={coinIcon('BTC')} alt="" className="w-3.5 h-3.5" />BTC/USD</span><span className="tag">20x</span><span>1m</span>
              </div>
              <div className="nv-chart-body">
                <div className="nv-chart-tools"><Crosshair /><PenLine /><AlignJustify /><Spline /><Ruler /><Type /></div>
                <div>
                  <p className="nv-chart-ohlc">Bitcoin • BTCUSD {last && <span className={last.c >= last.o ? 'up' : 'dn'}>O {last.o.toFixed(2)} H {last.h.toFixed(2)} L {last.l.toFixed(2)} C {last.c.toFixed(2)}</span>}</p>
                  <MiniCandles candles={kl.data} />
                </div>
              </div>
            </div>
            <div className="nv-dash-card">
              <div className="nv-tabs"><span className="on">Buy</span><span>Sell</span><span>Convert</span></div>
              <p className="nv-field-k">Trade type</p>
              <div className="nv-field">Crypto<ChevronDown size={14} /></div>
              <p className="nv-field-k">Trade amount</p>
              <div className="nv-field"><span style={{ color: '#8b8b93' }}>$1,000</span><span className="flex items-center gap-1.5"><img src={coinIcon('BTC')} alt="" className="w-3.5 h-3.5" />BTC</span></div>
              <p className="nv-kv"><span>Current BTC price</span><span>{btc ? `${usd(btc.price)} USD` : '—'}</span></p>
              <p className="nv-kv"><span>You receive</span><span>{btc ? `${(1000 / btc.price).toFixed(6)} BTC` : '—'}</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The client's own hero media, served from their site (novelut.com). */
const NV_MEDIA = 'https://novelut.com/assets';
const HERO_VIDEO = `${NV_MEDIA}/video/bg-video.mp4`;
const HERO_PHONE_IMG = `${NV_MEDIA}/imgs/mobile.png`;

/* ============================== shared bits ============================== */

/** Deterministic floating dots behind a section heading. */
/* Drifting star field from the client's site (ten layers of dots rising slowly). */
function Stars() {
  return <div className="nv-stars" aria-hidden="true"><div className="nv-stars-in">{Array.from({ length: 10 }, (_, i) => <div key={i} className={i === 0 ? 'ov' : undefined} />)}</div></div>;
}

/* Label pill with the slowly turning dashed outline. */
function Pill({ children, className = '', ...rest }) {
  const id = useId().replace(/:/g, '');
  return (
    <span className={`nv-pill ${className}`} {...rest}>
      <svg className="nv-pill-stroke" aria-hidden="true" focusable="false">
        <defs><linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="rgba(125, 102, 255, 0.192)" /><stop offset="100%" stopColor="rgba(168, 153, 255, 0.28)" /></linearGradient></defs>
        <rect x="0.5" y="0.5" rx="13" stroke={`url(#${id})`} />
      </svg>
      {children}
    </span>
  );
}

const FEATURES = [
  [SlidersHorizontal, 'Portfolio management', 'Effortlessly manage your portfolio with our intuitive and user-friendly platform.'],
  [Copy, 'One-click copy trading', 'Copy the trades of experienced traders with just a single click.'],
  [TrendingUp, 'Up to 20x leverage', 'Maximize your trading potential with up to 20x leverage.'],
  [ShieldCheck, 'Take-profit & stop-loss', 'Set your exit before you enter, on every position you open.'],
  [Zap, 'Real-time trading', 'Experience the thrill of real-time trading with seamless execution and tight spreads.'],
  [MessageCircle, 'Dedicated support', 'Access to a world-class support, ready to assist you with any questions you may have.']
];
const THREE = [
  [ArrowLeftRight, 'Multi-account support', 'Swap between accounts and currencies conveniently.'],
  [Globe, 'Global market access', 'Trade assets across crypto, stocks, and currencies in one unified view.'],
  [Zap, 'Fast Deposits & withdrawals', 'Move funds in and out quickly with supported payment methods.']
];

/* ============================== why choose us ============================== */

const SortIcon = () => <svg className="nv-mc-sort" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="m7 15 5 5 5-5M7 9l5-5 5 5" /></svg>;
const StarIcon = () => <svg className="nv-mc-star" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="#ffb266" d="M13.128 1.71c-.455-.947-1.805-.947-2.26 0L8.361 6.938l-5.773.757c-1.039.136-1.47 1.42-.698 2.15l4.22 3.985-1.059 5.69c-.194 1.047.912 1.824 1.828 1.33l5.119-2.764 5.12 2.764c.915.494 2.021-.283 1.826-1.33l-1.059-5.69 4.22-3.985c.773-.73.341-2.014-.697-2.15l-5.774-.757z" /></svg>;
/* Markets card: the client's design, live prices. */
function MarketsCard({ rows }) {
  return (
    <div className="nv-dark">
      <div className="nv-mc">
        <p className="nv-mc-title">Markets</p>
        <div className="nv-mc-list">
          <div className="nv-mc-head">
            <div className="m"><p>Markets</p><SortIcon /></div>
            <div className="p"><p>Price (USD)</p><SortIcon /></div>
            <div className="p"><p>24h Chg.</p><SortIcon /></div>
          </div>
          {rows.map((r) => {
            const c = Math.abs(r.change) < 0.005 ? 0 : r.change;
            return (
              <div key={r.k} className="nv-mc-row">
                <div className="m"><StarIcon /><img className="nv-mc-ic" src={r.icon} alt="" /><p>{r.k}</p></div>
                <div className="p"><p>{Number(r.price).toLocaleString('en-US', { minimumFractionDigits: r.dp, maximumFractionDigits: r.dp })}</p></div>
                <div className="c"><p className={c > 0 ? 'pos' : c < 0 ? 'neg' : 'neu'}>{c.toFixed(2)}%</p></div>
              </div>
            );
          })}
          {!rows.length && Array.from({ length: 6 }).map((_, i) => <div key={i} className="nv-mc-row" />)}
        </div>
      </div>
    </div>
  );
}

/* Copy trading card: the client's design, filled with the top trader from Admin. */
const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(n || 0));
function GoldTick() {
  return (
    <svg className="nv-ct-tick" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="url(#nvgt-a)" fillRule="evenodd" clipRule="evenodd" d="M14.534 4.197 12 1.745 9.464 4.197l-3.492-.494-.61 3.474L2.246 8.83 3.796 12l-1.55 3.168 3.116 1.654.61 3.473 3.492-.493 2.535 2.452 2.535-2.452 3.492.493.61-3.474 3.116-1.653L20.202 12l1.55-3.17-3.116-1.653-.61-3.474zM6.8 12.461l3.74 3.74 6.199-6.77-1.47-1.36-4.8 5.23-2.26-2.26z" />
      <path fill="url(#nvgt-b)" fillRule="evenodd" clipRule="evenodd" d="M14.29 4.945 12 2.728 9.707 4.945l-3.159-.447-.55 3.142L3.18 9.134 4.58 12l-1.4 2.866 2.818 1.495.55 3.141 3.159-.447 2.292 2.218 2.292-2.218 3.158.447.55-3.141 2.819-1.495L19.417 12l1.4-2.866L18 7.64l-.551-3.142zm-7.492 7.517 3.741 3.74 6.2-6.77-1.47-1.361-4.8 5.23-2.26-2.26z" />
      <path fill="#d18800" fillRule="evenodd" clipRule="evenodd" d="m6.8 12.462 3.74 3.74 6.165-6.731.041-.036-.005 1.525-6.2 6.77-3.74-3.74-.004-1.534.005.004z" />
      <defs>
        <linearGradient id="nvgt-a" x1="4.811" x2="19.726" y1="2.721" y2="23.463" gradientUnits="userSpaceOnUse"><stop stopColor="#f4e72a" /><stop offset="0.539" stopColor="#cd8105" /><stop offset="0.68" stopColor="#cb7b00" /><stop offset="1" stopColor="#f4e72a" /></linearGradient>
        <linearGradient id="nvgt-b" x1="5.84" x2="17.847" y1="3.704" y2="20.873" gradientUnits="userSpaceOnUse"><stop stopColor="#f9e87f" /><stop offset="0.406" stopColor="#e2b719" /><stop offset="0.989" stopColor="#e2b719" /></linearGradient>
      </defs>
    </svg>
  );
}
function TraderCard({ t, currency }) {
  if (!t) return <div className="nv-dark nv-ct" />;
  const name = t.fullName || t.username;
  const money = (v) => (v ?? 0).toLocaleString('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 });
  return (
    <div className="nv-dark nv-ct">
      <div className="nv-ct-top">
        <span className="nv-ct-av">{t.avatar ? <img src={fileUrl(t.avatar)} alt="" /> : name.slice(0, 2).toUpperCase()}</span>
        <div className="nv-ct-titles">
          <div className="nv-ct-user">
            <span className="nv-ct-name-row"><p className="nv-ct-name notranslate" translate="no">{name}</p>{t.badge && t.badge !== 'none' && <GoldTick />}</span>
            <p className="nv-ct-handle notranslate" translate="no">@{t.username}</p>
          </div>
          <div className="nv-ct-info">
            <span className="nv-ct-icons">
              <svg className="nv-ct-eye" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path stroke="#31aace" strokeLinecap="round" strokeLinejoin="round" d="M1.031 6.174a.5.5 0 0 1 0-.348 5.375 5.375 0 0 1 9.938 0 .5.5 0 0 1 0 .348 5.375 5.375 0 0 1-9.938 0" /><path stroke="#31aace" strokeLinecap="round" strokeLinejoin="round" d="M6 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3" /></svg>
              <svg className="nv-ct-copy" viewBox="0 0 10 10" fill="none" aria-hidden="true"><g stroke="#31aace" strokeLinecap="round" strokeLinejoin="round"><path d="M8.332 3.333H4.165a.833.833 0 0 0-.833.833v4.167c0 .46.373.833.833.833h4.167c.46 0 .833-.373.833-.833V4.166a.833.833 0 0 0-.833-.833" /><path d="M1.665 6.666a.836.836 0 0 1-.833-.833V1.666c0-.458.375-.833.833-.833h4.167c.458 0 .833.375.833.833" /></g></svg>
            </span>
            <span>{compact(t.copiers)} <strong>Watchers</strong></span>
            <span>{compact(t.followers)} <strong>Followers</strong></span>
          </div>
        </div>
      </div>
      <div className="nv-ct-bottom">
        <div className="nv-ct-stat"><p>Win rate</p><p className="v pos">{Number(t.winRate || 0).toFixed(2)}%</p></div>
        <div className="nv-ct-stat"><p>Profit share</p><p className="v neg">{t.profitShare}%</p></div>
        <div className="nv-ct-stat"><p>Wins</p><p className="v">{t.wins || 0}</p></div>
        <div className="nv-ct-stat"><p>Losses</p><p className="v">{t.losses || 0}</p></div>
        <div className="nv-ct-stat"><p>Trades</p><p className="v">{t.trades || 0}</p></div>
        <div className="nv-ct-stat"><p>Min. startup</p><p className="v">{money(t.minCopy)}</p></div>
      </div>
    </div>
  );
}

/* ============================== trading tools ============================== */

/* Bar colours by 24h move, same palette as the client's site. */
const BAR = {
  up: ['#46DFA5', '#2EB37A', '#46DFA540'],
  flat: ['#74645D', '#5A5046', '#74645D40'],
  down: ['#B44A4E', '#8F3839', '#B44A4E40'],
  deep: ['#884253', '#5C2E39', '#FC89C430']
};
const barKind = (c) => (c >= 1 ? 'up' : c >= 0 ? 'flat' : c > -1 ? 'down' : 'deep');
const TRADE_STREAM = 'wss://data-stream.binance.vision/ws/btcusdt@aggTrade';

/* Live BTC trade feed: trades in the last second, buys and sells in the last minute, last price. */
function useLiveTrades() {
  const [s, setS] = useState(null);
  useEffect(() => {
    let ws, retry, alive = true;
    const hits = [];
    let price = null;
    const connect = () => {
      ws = new WebSocket(TRADE_STREAM);
      ws.onmessage = (e) => {
        const d = JSON.parse(e.data);
        hits.push([Date.now(), d.m]);
        price = Number(d.p);
      };
      ws.onclose = () => { if (alive) retry = setTimeout(connect, 3000); };
    };
    connect();
    const tick = setInterval(() => {
      const now = Date.now();
      while (hits.length && hits[0][0] < now - 60000) hits.shift();
      if (!hits.length && price == null) return;
      let perSec = 0, buys = 0;
      for (const [t, sell] of hits) { if (t >= now - 1000) perSec++; if (!sell) buys++; }
      setS({ perSec, buys, sells: hits.length - buys, price });
    }, 500);
    return () => { alive = false; clearTimeout(retry); clearInterval(tick); ws && ws.close(); };
  }, []);
  return s;
}

function SpeedLcd({ top, btc }) {
  const live = useLiveTrades();
  const sorted = [...top].sort((a, b) => b.change - a.change);
  const up = top.filter((r) => r.change > 0).length;
  const strength = top.length ? Math.round((up / top.length) * 4) : 0;
  const fallback = btc?.trades ? Math.round(btc.trades / 86400) : null;
  const price = live?.price ?? btc?.price;
  return (
    <div className="nv-dark nv-lcd" aria-label="Live market display">
      <div className="nv-lcd-overlay" />
      <div className="nv-lcd-meter">
        {Array.from({ length: 20 }).map((_, i) => {
          const r = sorted[i];
          const [a, b, sh] = r ? BAR[barKind(r.change)] : ['#2a2a2e', '#222226', 'transparent'];
          return <i key={i} className={i >= 17 ? 'blink' : ''} style={{ background: `linear-gradient(180deg, ${a} 0%, ${b} 100%)`, boxShadow: `0 1px 3px 0 ${sh}` }} title={r ? `${r.base} ${pct(r.change)}` : ''} />;
        })}
      </div>
      <div className="nv-lcd-axis"><span className="nv-lcd-rule" />{[1, 2, 3, 4, 5].map((n) => <span key={n} className="nv-lcd-key">{n}</span>)}</div>
      <div className="nv-lcd-mid">
        <span className="nv-lcd-num">{live ? live.perSec : fallback ?? '--'}<small>T/S</small></span>
        <div className="nv-lcd-pair"><span>BUYS<b>{live ? live.buys : up}</b></span><span>SELLS<b>{live ? live.sells : top.length - up}</b></span></div>
      </div>
      <div className="nv-lcd-rule2" />
      <p className="nv-lcd-line">BTC: {price ? Number(price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '--'}</p>
      <div className="nv-lcd-foot">
        <span className="nv-lcd-act"><i>{top.length}</i>TOP COINS</span>
        <span className="nv-lcd-str">STRENGTH <span>{Array.from({ length: 4 }).map((_, i) => <i key={i} className={i < strength ? 'on' : ''} />)}</span></span>
      </div>
    </div>
  );
}

/* Sliding market logos with the spinning orb, as on the client's site. */
const SYMS = [
  ['apple', '#6c6a82'], ['adobe', '#fa0f00'], ['btc', '#F7931A'], ['eth', '#906ee0'], ['eur', '#0c6cf2'],
  ['nflx', '#e50914'], ['usd', '#0c6cf2'], ['usdt', '#50af95'], ['zar', '#0c6cf2']
];
const symSrc = (n) => `/nv/sym/${n}.svg`;
function ToolsOrb() {
  const [start, setStart] = useState(0);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let done;
    const t = setInterval(() => {
      setMoving(true);
      done = setTimeout(() => { setStart((x) => (x + 1) % SYMS.length); setMoving(false); }, 620);
    }, 3000);
    return () => { clearInterval(t); clearTimeout(done); };
  }, []);
  const items = Array.from({ length: 7 }, (_, i) => SYMS[(start + i) % SYMS.length]);
  const mid = moving ? 4 : 3;
  const [orbName, orbColor] = items[mid];
  return (
    <div className="nv-tools-ill" aria-hidden="true">
      <div className="nv-sym-box">
        <div className={`nv-sym-list${moving ? ' moving' : ''}`}>
          {items.map(([n], i) => <span key={n} className={`nv-sym${i === mid ? ' mid' : ''}`}><img src={symSrc(n)} alt="" /></span>)}
        </div>
      </div>
      <div className="nv-orb-wrap">
        <div className="nv-orb-ov" />
        <img className="nv-orb-img" src="/nv/orb.webp" alt="" />
        <div className="nv-orb-icon"><img key={orbName} src={symSrc(orbName)} alt="" /></div>
        <svg className="nv-orb-shadow" viewBox="0 0 97 95" style={{ color: orbColor }}><path fill="currentColor" d="M94.519 55.273c-4.022 25.837-28.8 43.086-54.426 37.888l-1.879-.38C12.89 87.642-3.736 63.27.724 37.816l.796-4.544.76-3.258C7.52 7.59 31.16-5.342 52.948 2.117a37.5 37.5 0 0 0 9.37 1.917C85.39 5.727 101.37 27.804 95.77 50.253z" /></svg>
      </div>
    </div>
  );
}

const MAX_LEV = 20;
const LEV_MARKS = [2, 5, 10, 15, 20];
const LEV_TICKS = 61;
function LeverageCard() {
  const [amount, setAmount] = useState('1000');
  const [lev, setLev] = useState(8);
  const amt = Math.max(0, Number(amount) || 0);
  const value = amt * lev;
  const at = (v) => ((v - 2) / (MAX_LEV - 2)) * 100;
  return (
    <div className="nv-dark nv-lev">
      <div className="nv-lev-k">Trade amount<span className="nv-lev-toggle"><span className="on">$</span><span>%</span></span></div>
      <label className="nv-lev-in"><input inputMode="decimal" value={amount ? `$${amount.replace(/^\d+/, (d) => Number(d).toLocaleString('en-US'))}` : ''} placeholder="$0" onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 9))} aria-label="Trade amount in US dollars" /></label>
      <p className="nv-lev-kv"><span>Trade Value</span><b>{usd(value)} USD</b></p>
      <p className="nv-lev-kv"><span>Closes automatically after a move of</span><b>{(100 / lev).toFixed(2)}%</b></p>
      <p className="nv-lev-k" style={{ marginTop: 24 }}>Leverage</p>
      <div className="nv-lev-row">
        <div className="nv-lev-track">
          <div className="nv-lev-ticks">{Array.from({ length: LEV_TICKS }).map((_, i) => <i key={i} className={(i / (LEV_TICKS - 1)) * 100 <= at(lev) ? 'on' : ''} />)}</div>
          <span className="nv-lev-thumb" style={{ left: `${at(lev)}%` }} />
          {LEV_MARKS.map((m) => <span key={m} className={`nv-lev-lbl ${m === lev ? 'on' : ''}`} style={{ left: `${Math.min(96, Math.max(4, at(m)))}%` }}>{m}x</span>)}
          <input type="range" min="2" max={MAX_LEV} step="1" value={lev} onChange={(e) => setLev(Number(e.target.value))} aria-label="Leverage" />
        </div>
        <span className="nv-lev-val">{lev}x</span>
      </div>
      <div className="nv-lev-tp">
        <label><input type="checkbox" defaultChecked />TP/SL Triggers</label>
      </div>
    </div>
  );
}

/* ============================== page ============================== */

export default function Landing() {
  useLightFonts();
  useLightDocument();
  const name = useBrand();
  const crypto = useCryptoTickers(15000);
  const stocks = usePoll(loadStocks, 60000);
  const showcase = usePoll(loadShowcase, 60000);
  const traders = usePoll(loadTraders, 120000);
  const reviews = usePoll(loadTestimonials, 0);

  const by = useMemo(() => crypto.data?.bySymbol || {}, [crypto.data]);
  const top = useMemo(() => (crypto.data?.list || []).slice(0, 20), [crypto.data]);
  const stockRows = useMemo(() => stocks.data?.rows || [], [stocks.data]);
  // Same rows as the client's Markets card, with live prices.
  const marketRows = useMemo(() => {
    const sc = (k) => (showcase.data || []).find((x) => x.k === k);
    const row = (k, q, dp = 2) => q && { k, icon: `/nv/mk/${k.toLowerCase()}.svg`, price: q.price, change: q.change, dp };
    return [
      row('BTC', by.BTC), row('ETH', by.ETH), row('USDT', { price: 1, change: 0 }),
      row('AAPL', sc('AAPL')), row('NFLX', sc('NFLX')), row('ADBE', sc('ADBE')),
      row('USD', { price: 1, change: 0 }), row('GBP', sc('GBP'), 4), row('ZAR', sc('ZAR'), 4)
    ].filter(Boolean);
  }, [by, showcase.data]);
  const tradersList = useMemo(() => traders.data?.traders || [], [traders.data]);
  const expert = useMemo(() => [...tradersList].filter((t) => t.trades >= 5).sort((a, b) => b.winRate - a.winRate)[0] || tradersList[0], [tradersList]);
  const quotes = reviews.data || [];

  return (
    <div className="nv">
      <LightHeader />

      <video className="nv-bgvideo" autoPlay muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1}>
        <source src={HERO_VIDEO} type="video/mp4" />
      </video>

      <main>
        {/* ---------------- hero ---------------- */}
        <section className="nv-hero nv-wrap">
          {name && <Pill className="notranslate" translate="no">{name}</Pill>}
          <h1 className="nv-h1">Your assets.<br /> Your rules.<br /> Your future.</h1>
          <p className="nv-sub">Make informed decisions.<br />Track the market and your portfolio at a glance</p>
          <Link to="/signup" className="nv-btn nv-btn-green">Get started</Link>
          <Dashboard by={by} stocks={stockRows} top={top} />
          <img className="nv-hero-phone" src={HERO_PHONE_IMG} alt="" width="1242" height="782" />
          <h2 className="nv-h2 nv-hex-title">Revolutionizing your digital trading experience</h2>
        </section>

        {/* ---------------- six features ---------------- */}
        <section className="nv-wrap">
          <div className="nv-feats">
            <Dash side="l" />
            {FEATURES.map(([Icon, title, text]) => (
              <article key={title} className="nv-feat"><Dash side="r" /><Dash side="b" /><h3><Icon strokeWidth={1.8} />{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>

        {/* ---------------- why choose us (dark blue) ---------------- */}
        <section className="nv-sec nv-navy">
          <div className="nv-sec-glow">
            <Dash side="t" className="nv-topline" />
            <Stars />
            <div className="nv-center nv-inner">
              <Pill>Why choose us?</Pill>
              <h2 className="nv-h2">Everything you need to trade, in one place</h2>
              <p className="nv-lead">Manage assets, place trades, track progress, and move funds seamlessly across markets, accounts, and devices.</p>
            </div>
          </div>
          <div className="nv-inner">
            <div className="nv-cols">
              <Dash side="t" /><Dash side="b" /><Dash side="l" className="nv-cols-mid" />
              <div className="nv-col">
                <div className="nv-col-t"><h3>Unified asset management</h3><p>Manage multiple assets and accounts from a single interface.</p></div>
                <MarketsCard rows={marketRows} />
              </div>
              <div className="nv-col">
                <Dash side="b" className="nv-col-end" />
                <div className="nv-col-t"><h3>Copy trading</h3><p>Experience the thrill of real-time trading with seamless execution and tight spreads.</p></div>
                <TraderCard t={expert} currency={traders.data?.currency} />
              </div>
            </div>
            <div className="nv-three">
              {THREE.map(([Icon, title, text]) => <div key={title}><h3><Icon strokeWidth={1.8} />{title}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>

        {/* ---------------- trading tools ---------------- */}
        <section className="nv-sec" style={{ paddingTop: 0 }}>
          <div className="nv-sec-glow">
            <Dash side="t" className="nv-topline" />
            <Stars />
            <div className="nv-center nv-inner">
              <ToolsOrb />
              <Pill>Trading tools</Pill>
              <h2 className="nv-h2">Tools that move at market speed</h2>
              <p className="nv-lead">Trade in real time, manage multiple assets, and scale exposure confidently with tools built for fast-moving markets.</p>
            </div>
          </div>
          <div className="nv-inner">
            <div className="nv-cols">
              <Dash side="t" /><Dash side="b" /><Dash side="l" className="nv-cols-mid" />
              <div className="nv-col">
                <div className="nv-col-t"><h3>Built for speed</h3><p>Built to keep up with live markets, seamless execution and fast moving signals.</p></div>
                <SpeedLcd top={top} btc={by.BTC} />
              </div>
              <div className="nv-col">
                <Dash side="b" className="nv-col-end" />
                <div className="nv-col-t"><h3>Up to 20x leverage</h3><p>Fine-tune exposure with responsive controls and clear risk boundaries.</p></div>
                <LeverageCard />
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- testimonials (only ones the admin added) ---------------- */}
        {quotes.length > 0 && (
          <section className="nv-sec nv-sec-quotes">
            <div className="nv-sec-glow">
            <Dash side="t" className="nv-topline" />
              <Stars />
              <div className="nv-center nv-inner">
                <Pill>Testimonials</Pill>
                <h2 className="nv-h2">Traders and investors love {name ? <span className="notranslate" translate="no">{name}</span> : 'us'}</h2>
                <p className="nv-lead">Discover what people are saying about us.</p>
              </div>
            </div>
            <div className="nv-quotes">
              {quotes.slice(0, 6).map((r, i) => (
                <figure key={`${r.name}-${i}`} className="nv-quote">
                  <svg className="nv-quote-line" aria-hidden="true" focusable="false"><rect x="0.5" y="0.5" rx="12" /></svg>
                  <blockquote>{r.quote}</blockquote>
                  <figcaption>
                    <span className="nv-quote-av">{r.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
                    <span><b>{r.name}</b>{r.role && <small>{r.role}</small>}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>

      <LightFooter />
    </div>
  );
}
