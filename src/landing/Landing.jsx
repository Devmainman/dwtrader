// Public home page (light theme): header with Explore / Company / Trade menus, hero with a live
// dashboard preview (a hexagon coin cluster on phones), six features, "why choose us" with a live
// markets table and a real copy-trading expert, trading tools (live market-speed display and a
// leverage calculator), admin-managed testimonials and the footer.
// Figures are live (Binance and the platform's public endpoints). Claims only describe what the
// platform offers: leverage up to 20x, take-profit / stop-loss, copy trading, currency switching.
// The previous dark landing page is archived in ProjectCart/unusedlanding.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown, SlidersHorizontal, Copy, TrendingUp, ShieldCheck, Zap, MessageCircle, ArrowLeftRight, Globe, Star,
  BadgeCheck, Home as HomeIcon, PlusCircle, MinusCircle, Wallet, LineChart, BarChart3, Users, Lock, Gift, Settings,
  Crosshair, PenLine, AlignJustify, Spline, Ruler, Type, Apple
} from 'lucide-react';
import useBrand, { BrandLogo } from '../lib/useBrand';
import { LightHeader, LightFooter, useLightFonts, useLightDocument } from '../site/lightChrome';
import {
  useCryptoTickers, usePoll, loadLandingMarkets, loadKlines, loadTraders, loadStocks, loadTestimonials, coinIcon, fmtPrice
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

/** Phone hero art: a honeycomb of hexagons with live-market coins in the middle. */
const HEX_COINS = { '0,-1': 'ETH', '1,-1': 'BTC', '-1,0': 'BNB', '0,0': 'SOL', '1,0': 'XRP', '0,1': 'ADA' };
const HEX_TINT = { BTC: '#f7931a', ETH: '#627eea', BNB: '#f3ba2f', SOL: '#14f195', XRP: '#23292f', ADA: '#0033ad' };
const HEX_R = 30;
const HEX_W = Math.sqrt(3) * HEX_R;
const hexPoints = (rr) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i - Math.PI / 2; return `${(rr * Math.cos(a)).toFixed(1)},${(rr * Math.sin(a)).toFixed(1)}`; }).join(' ');
const HEX_CELLS = (() => {
  const cells = [];
  for (let r = -2; r <= 2; r += 1) for (let q = -2; q <= 2; q += 1) if (Math.abs(q + r) <= 2) cells.push({ q, r, coin: HEX_COINS[`${q},${r}`], x: HEX_W * (q + r / 2), y: 1.5 * HEX_R * r });
  return cells.sort((a, b) => a.y - b.y || a.x - b.x);
})();
function HexCluster() {
  const face = hexPoints(HEX_R - 2);
  return (
    <svg className="nv-hex" viewBox="-170 -140 340 290" aria-hidden="true">
      <defs>
        <linearGradient id="nvHexGrey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f4f5" /><stop offset="1" stopColor="#c4c4c8" /></linearGradient>
        <linearGradient id="nvHexSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a1a1aa" /><stop offset="1" stopColor="#71717a" /></linearGradient>
        {Object.entries(HEX_TINT).map(([k, c]) => (
          <linearGradient key={k} id={`nvHex${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".25" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor={c} /></linearGradient>
        ))}
      </defs>
      {HEX_CELLS.map(({ q, r, x, y, coin }) => (
        <g key={`${q},${r}`} transform={`translate(${x.toFixed(1)} ${(y + (coin ? -16 : 0)).toFixed(1)})`}>
          <g transform={`translate(0 ${coin ? 22 : 9})`}><polygon points={face} fill={coin ? HEX_TINT[coin] : 'url(#nvHexSide)'} opacity={coin ? 0.55 : 1} /></g>
          {coin && <rect x={-HEX_W / 2 + 2} y={0} width={HEX_W - 4} height={22} fill={HEX_TINT[coin]} opacity=".35" />}
          <polygon points={face} fill={coin ? `url(#nvHex${coin})` : 'url(#nvHexGrey)'} stroke="rgba(255,255,255,.8)" strokeWidth="1" />
          {coin && <image href={coinIcon(coin)} x="-12" y="-12" width="24" height="24" />}
        </g>
      ))}
    </svg>
  );
}

/* ============================== shared bits ============================== */

/** Deterministic floating dots behind a section heading. */
function Dots({ n = 46, seed = 7 }) {
  const dots = useMemo(() => {
    let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    return Array.from({ length: n }, () => ({ left: `${8 + rnd() * 84}%`, top: `${rnd() * 92}%`, delay: `${(-rnd() * 7).toFixed(2)}s`, dur: `${(5 + rnd() * 5).toFixed(2)}s` }));
  }, [n, seed]);
  return <div className="nv-dots" aria-hidden="true">{dots.map((d, i) => <i key={i} style={{ left: d.left, top: d.top, animationDelay: d.delay, animationDuration: d.dur }} />)}</div>;
}

const FEATURES = [
  [SlidersHorizontal, 'Portfolio management', 'Effortlessly manage your portfolio with our intuitive and user-friendly platform.'],
  [Copy, 'One-click copy trading', 'Copy the trades of experienced traders with just a single click.'],
  [TrendingUp, 'Up to 20x leverage', 'Maximize your trading potential with up to 20x leverage.'],
  [ShieldCheck, 'Take-profit & stop-loss', 'Set your exit before you enter, on every position you open.'],
  [Zap, 'Real-time trading', 'Trade on live prices with instant execution across every market.'],
  [MessageCircle, 'Dedicated support', 'Reach our support team with any question you may have.']
];
const THREE = [
  [ArrowLeftRight, 'Multi-currency accounts', 'Switch your account currency whenever it suits you.'],
  [Globe, 'Global market access', 'Trade assets across crypto, stocks, and currencies in one unified view.'],
  [Zap, 'Fast Deposits & withdrawals', 'Move funds in and out quickly with supported payment methods.']
];

/* ============================== why choose us ============================== */

function MarketsCard({ rows }) {
  return (
    <div className="nv-dark">
      <p className="nv-mk-title">Markets</p>
      <div className="nv-mk-fade">
        <table className="nv-mk">
          <thead><tr><th>Markets</th><th>Price (USD)</th><th>24h Chg.</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k}>
                <td><span className="sym"><Star className="star" /><span className="ic">{r.icon ? <img src={r.icon} alt="" loading="lazy" /> : r.k.slice(0, 1)}</span>{r.k}</span></td>
                <td>{fmtPrice(r.price)}</td>
                <td className={r.change > 0 ? 'up' : r.change < 0 ? 'dn' : ''}>{pct(r.change)}</td>
              </tr>
            ))}
            {!rows.length && Array.from({ length: 8 }).map((_, i) => <tr key={i}><td colSpan={3}>&nbsp;</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TraderCard({ t, currency }) {
  if (!t) return <div className="nv-dark" style={{ minHeight: 380 }} />;
  const name = t.fullName || t.username;
  const total = (t.wins || 0) + (t.losses || 0);
  return (
    <div className="nv-dark">
      <div className="nv-trader-h">
        <span className="nv-trader-av">{t.avatar ? <img src={fileUrl(t.avatar)} alt="" /> : name.slice(0, 2).toUpperCase()}</span>
        <div className="min-w-0">
          <b>{name}{t.badge && t.badge !== 'none' && <BadgeCheck />}</b>
          <small>@{t.username}</small>
          <div className="nv-trader-meta">{t.country && <span>{t.country}</span>}<span className="capitalize"><strong>{[...(t.markets || []), ...(t.styles || [])].slice(0, 3).join(' · ')}</strong></span></div>
        </div>
      </div>
      <div className="nv-ratio">
        <div className="nv-ratio-bar">{total > 0 && <><i style={{ width: `${(t.wins / total) * 100}%`, background: '#10b981' }} /><i style={{ width: `${(t.losses / total) * 100}%`, background: '#ff3344' }} /></>}</div>
        <div className="nv-ratio-k"><span>Wins {t.wins || 0}</span><span>{t.accepting ? 'Open to copy' : 'Not accepting copiers'}</span><span>Losses {t.losses || 0}</span></div>
      </div>
      <div className="nv-stats">
        <div><span>Win rate</span><b style={{ color: '#10b981' }}>{Number(t.winRate || 0).toFixed(2)}%</b></div>
        <div><span>Profit share</span><b>{t.profitShare}%</b></div>
        <div><span>Wins</span><b>{t.wins || 0}</b></div>
        <div><span>Losses</span><b>{t.losses || 0}</b></div>
        <div><span>Trades</span><b>{t.trades || 0}</b></div>
        <div><span>Min. to copy</span><b>{(t.minCopy ?? 0).toLocaleString('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 })}</b></div>
      </div>
      <p className="nv-note">From this trader’s recorded closed trades. Past results don’t predict future ones.</p>
    </div>
  );
}

/* ============================== trading tools ============================== */

const cellColor = (c) => (c >= 1 ? '#3fd18f' : c > 0 ? '#6b5d4b' : c > -1 ? '#a8343f' : '#5a2735');

function SpeedLcd({ top, btc }) {
  const sorted = [...top].sort((a, b) => b.change - a.change);
  const up = top.filter((r) => r.change > 0).length;
  const tps = btc?.trades ? Math.round(btc.trades / 86400) : null;
  const strength = top.length ? Math.round((up / top.length) * 4) : 0;
  return (
    <div className="nv-dark nv-lcd" aria-label="Live market display">
      <div className="nv-lcd-meter">{Array.from({ length: 20 }).map((_, i) => <i key={i} style={{ background: sorted[i] ? cellColor(sorted[i].change) : '#2a2a2e' }} title={sorted[i] ? `${sorted[i].base} ${pct(sorted[i].change)}` : ''} />)}</div>
      <div className="nv-lcd-axis">{[1, 2, 3, 4, 5].map((n) => <span key={n}>{n}</span>)}</div>
      <div className="nv-lcd-mid">
        <span className="nv-lcd-num">{tps ?? '--'}<small>T/S</small></span>
        <div className="nv-lcd-pair"><span>UP<b>{up}</b></span><span>DOWN<b>{top.length - up}</b></span></div>
      </div>
      <p className="nv-lcd-line">BTC {btc ? `${btc.change >= 0 ? '+' : '-'}${Math.abs(btc.change).toFixed(2)}` : '--'}</p>
      <div className="nv-lcd-foot">
        <span>{top.length} TOP COINS</span>
        <span className="nv-lcd-str">STRENGTH {Array.from({ length: 4 }).map((_, i) => <i key={i} className={i < strength ? 'on' : ''} />)}</span>
      </div>
    </div>
  );
}

const MAX_LEV = 20;
const LEV_MARKS = [2, 5, 10, 15, 20];
const LEV_TICKS = 61;
function LeverageCard({ btc }) {
  const [amount, setAmount] = useState('1000');
  const [lev, setLev] = useState(8);
  const amt = Math.max(0, Number(amount) || 0);
  const value = amt * lev;
  const at = (v) => ((v - 2) / (MAX_LEV - 2)) * 100;
  return (
    <div className="nv-dark nv-lev">
      <div className="nv-lev-k">Trade amount<span className="nv-lev-toggle"><span className="on">$</span><span>%</span></span></div>
      <label className="nv-lev-in"><span>$</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} aria-label="Trade amount in US dollars" /></label>
      <p className="nv-lev-kv"><span>Trade value</span><b>{usd(value)} USD</b></p>
      <p className="nv-lev-kv"><span>Position size</span><b>{btc?.price ? `${(value / btc.price).toFixed(5)} BTC` : '—'}</b></p>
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
        <label><input type="checkbox" defaultChecked />TP/SL triggers</label>
        <em>Take-profit &amp; stop-loss</em>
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
  const mk = usePoll(loadLandingMarkets, 30000);
  const stocks = usePoll(loadStocks, 60000);
  const traders = usePoll(loadTraders, 120000);
  const reviews = usePoll(loadTestimonials, 0);

  const by = useMemo(() => crypto.data?.bySymbol || {}, [crypto.data]);
  const top = useMemo(() => (crypto.data?.list || []).slice(0, 20), [crypto.data]);
  const stockRows = useMemo(() => stocks.data?.rows || [], [stocks.data]);
  const marketRows = useMemo(() => {
    const st = (s) => stockRows.find((x) => x.symbol === s);
    const q = (m) => mk.data?.[m];
    return [
      ...['BTC', 'ETH', 'SOL', 'XRP'].map((k) => by[k] && { k, icon: coinIcon(k), price: by[k].price, change: by[k].change }),
      ...['AAPL', 'NVDA', 'MSFT', 'TSLA', 'AMZN'].map((k) => st(k)).filter(Boolean).slice(0, 4).map((x) => ({ k: x.symbol, icon: x.logo || '', price: x.price, change: x.change })),
      q('EUR/USD') && { k: 'EUR/USD', price: q('EUR/USD').price, change: q('EUR/USD').change },
      q('XAU/USD') && { k: 'GOLD', price: q('XAU/USD').price, change: q('XAU/USD').change }
    ].filter(Boolean);
  }, [by, stockRows, mk.data]);
  const tradersList = useMemo(() => traders.data?.traders || [], [traders.data]);
  const expert = useMemo(() => [...tradersList].filter((t) => t.trades >= 5).sort((a, b) => b.winRate - a.winRate)[0] || tradersList[0], [tradersList]);
  const quotes = reviews.data || [];

  return (
    <div className="nv">
      <LightHeader />

      <main>
        {/* ---------------- hero ---------------- */}
        <section className="nv-hero nv-wrap">
          {name && <span className="nv-pill">{name}</span>}
          <h1 className="nv-h1">Your assets.<br /> Your rules.<br /> Your future.</h1>
          <p className="nv-sub">Make informed decisions.<br />Track the market and your portfolio at a glance</p>
          <Link to="/signup" className="nv-btn nv-btn-green">Get started</Link>
          <Dashboard by={by} stocks={stockRows} top={top} />
          <HexCluster />
          <h2 className="nv-h2 nv-hex-title">Revolutionizing your digital trading experience</h2>
        </section>

        {/* ---------------- six features ---------------- */}
        <section className="nv-wrap">
          <div className="nv-feats">
            {FEATURES.map(([Icon, title, text]) => (
              <article key={title} className="nv-feat"><h3><Icon strokeWidth={1.8} />{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>

        {/* ---------------- why choose us ---------------- */}
        <section className="nv-sec">
          <div className="nv-sec-glow">
            <Dots seed={11} />
            <div className="nv-center nv-inner">
              <span className="nv-pill">Why choose us?</span>
              <h2 className="nv-h2">Everything you need to trade, in one place</h2>
              <p className="nv-lead">Manage assets, place trades, track progress, and move funds seamlessly across markets, accounts, and devices.</p>
            </div>
          </div>
          <div className="nv-inner">
            <div className="nv-cols">
              <div className="nv-col">
                <h3>Unified asset management</h3>
                <p>Manage multiple assets and accounts from a single interface.</p>
                <MarketsCard rows={marketRows} />
              </div>
              <div className="nv-col">
                <h3>Copy trading</h3>
                <p>Follow an experienced trader and mirror their positions automatically.</p>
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
            <Dots seed={23} />
            <div className="nv-center nv-inner">
              <div className="nv-orbit" aria-hidden="true">
                <span className="nv-orb sm"><img src={coinIcon('XRP')} alt="" /></span>
                <span className="nv-orb"><img src={coinIcon('SOL')} alt="" /></span>
                <span className="nv-orb main"><img src={coinIcon('BTC')} alt="" /></span>
                <span className="nv-orb"><img src={coinIcon('ETH')} alt="" /></span>
                <span className="nv-orb sm"><img src={coinIcon('BNB')} alt="" /></span>
              </div>
              <span className="nv-pill">Trading tools</span>
              <h2 className="nv-h2">Tools that move at market speed</h2>
              <p className="nv-lead">Trade in real time, manage multiple assets, and scale exposure confidently with tools built for fast-moving markets.</p>
            </div>
          </div>
          <div className="nv-inner">
            <div className="nv-cols">
              <div className="nv-col">
                <h3>Built for speed</h3>
                <p>Built to keep up with live markets, seamless execution and fast-moving prices.</p>
                <SpeedLcd top={top} btc={by.BTC} />
              </div>
              <div className="nv-col">
                <h3>Up to 20x leverage</h3>
                <p>Fine-tune exposure with responsive controls and clear risk boundaries.</p>
                <LeverageCard btc={by.BTC} />
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- testimonials (only ones the admin added) ---------------- */}
        {quotes.length > 0 && (
          <section className="nv-sec">
            <div className="nv-sec-glow">
              <Dots seed={37} />
              <div className="nv-center nv-inner">
                <span className="nv-pill">Testimonials</span>
                <h2 className="nv-h2">Traders and investors love {name || 'us'}</h2>
                <p className="nv-lead">Discover what people are saying about us.</p>
              </div>
            </div>
            <div className="nv-quotes">
              {quotes.slice(0, 6).map((r, i) => (
                <figure key={`${r.name}-${i}`} className="nv-quote">
                  <div className="nv-quote-stars" aria-label={`${r.rating || 5} out of 5`}>{Array.from({ length: 5 }).map((_, k) => <Star key={k} className={k < (r.rating || 5) ? '' : 'off'} />)}</div>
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
