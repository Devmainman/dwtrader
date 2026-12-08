// Public home page — "mission control".
// 1. Hero: a vertical bullish candlestick path filmed by a scroll-driven camera, with four short chapters.
// 2. Atlas: the trading day following the sun around a 3D Earth, with live regional prices.
// 3+. Features, live markets board, a real copy-trading expert, chart + leverage calculator,
//     live panels, every market, products, testimonials (admin-managed), help and a closing call.
// All figures are live; claims only describe what the platform actually offers.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Globe2, Bitcoin, LineChart, Layers, BarChart3, Gem, Landmark, Repeat, Users, Bot, Lock, Building2, Clock, Flame, Activity, Gauge, PieChart, Copy, TrendingUp, Target, Coins, LifeBuoy, Wallet, ArrowLeftRight, Globe, CheckCircle2, Star } from 'lucide-react';
import SiteShell from '../site/chrome';
import CandleChart from '../site/CandleChart';
import { createTrendPath } from '../site/trendPath';
import { sessionStatus, CITIES } from '../site/sessions';
import {
  useCryptoTickers, usePoll, loadLandingMarkets, loadDepth, loadKlines, loadFaq, loadTraders, loadStocks, loadTestimonials, coinIcon,
  fmtPrice, fmtPct, fmtCompact, fmtMoney, tone
} from '../site/data';
import { Heatmap, ChangePill, SectionHead, Logo } from '../site/ui';
import { HelpCategoryCard } from './Help';
import { STATIC_BASE_URL } from '../api/config';

const fileUrl = (p) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : `${STATIC_BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`);

/* ============================== hero: the climbing candle path, filmed ============================== */

const HERO = [
  { tag: 'Every market', title: <>Every market,<br /><span className="sx-grad">one screen.</span></>, text: 'Crypto, stocks, ETFs, currencies, indices and commodities, priced live in one account.', cta: true },
  { tag: 'Charts', title: <>Read every <span className="sx-grad">move.</span></>, text: 'Candles, indicators and order-book depth on every market, updated as trades happen.' },
  { tag: 'Copy trading', title: <>Follow the <span className="sx-grad">experts.</span></>, text: 'Pick a trader by their record, set an amount, and every position they open is mirrored in your account. Stop whenever you like.' },
  { tag: 'Execution', title: <>Decide your <span className="sx-grad">exit first.</span></>, text: 'Go long or short with up to 20× leverage, and set take-profit and stop-loss before you enter.' }
];

function HeroStory() {
  const section = useRef(null); const stage = useRef(null); const canvas = useRef(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    const mobile = window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The camera moves the page too: copy drifts against the pan, scales with the push-in, fades on the dive.
    const onCamera = ({ zoom, roll, fade, dx, p }) => {
      const s = stage.current?.style; if (!s) return;
      s.setProperty('--cam-x', `${(-dx * 0.12).toFixed(1)}px`);
      s.setProperty('--cam-y', `${(-p * 26).toFixed(1)}px`);
      s.setProperty('--cam-scale', (1 + (zoom - 1) * 0.05).toFixed(4));
      s.setProperty('--cam-roll', `${(roll * 0.15 * 57.3).toFixed(2)}deg`);
      s.setProperty('--cam-fade', fade.toFixed(3));
    };
    let path = null;
    try { if (canvas.current) path = createTrendPath(canvas.current, { mobile, reduced, onCamera }); } catch { path = null; }
    let pending = false;
    const update = () => {
      pending = false;
      const el = section.current; if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, el.offsetHeight - window.innerHeight)));
      path?.setProgress(p);
      const s = Math.min(HERO.length - 1, Math.floor(p * HERO.length * 0.999));
      setStep((c) => (c === s ? c : s));
    };
    const onScroll = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
    const onResize = () => { path?.resize(); onScroll(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    update();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); path?.dispose(); };
  }, []);

  return (
    <section ref={section} className="sx-story" style={{ height: `${HERO.length * 95}vh` }} aria-label="Introduction">
      <div ref={stage} className="sx-story-stage sx-cam">
        <canvas ref={canvas} className="sx-story-canvas" aria-hidden="true" />
        <div className="sx-hero-shade" aria-hidden="true" />
        <div className="sx-hero-copy sx-cam-copy">
          {HERO.map((c, i) => (
            <div key={i} className={`sx-hero-chapter ${i === step ? '' : 'is-hidden'} bottom-[8vh] lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`} aria-hidden={i !== step}>
              <div className="sx-wrap">
                <div className={i === 0 ? 'max-w-[640px]' : 'max-w-[480px]'}>
                  <p className="sx-eyebrow">{c.tag}</p>
                  {i === 0
                    ? <h1 className="sx-h1 mt-6 !text-[clamp(46px,6.6vw,100px)]">{c.title}</h1>
                    : <h2 className="sx-h2 mt-5 !text-[clamp(40px,4.8vw,72px)]">{c.title}</h2>}
                  <p className="sx-lead mt-5 max-w-[480px]">{c.text}</p>
                  {c.cta && (
                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <Link to="/signup" className="sx-btn sx-btn-primary">Start trading<ArrowRight className="w-4 h-4" /></Link>
                      <Link to="/explore/markets" className="sx-btn sx-btn-ghost">Explore markets</Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================== Atlas: the trading day around the Earth ============================== */

const STORY = [
  { eyebrow: 'Atlas · Around the clock', title: 'The market follows the sun.', text: 'Every day, trading moves around the world one city at a time. Scroll to follow it, with prices updating live as you go.' },
  { eyebrow: 'Atlas · Asia-Pacific', title: 'Sydney and Tokyo open the day.', text: 'Asian sessions set the first prices of the day for indices and currencies.', markets: ['JP225', 'HK50', 'USD/JPY', 'AUD/USD'] },
  { eyebrow: 'Atlas · Europe', title: 'London sets the pace.', text: 'When Europe opens, currency volume peaks and the region’s indices start moving.', markets: ['UK100', 'GER40', 'EU50', 'EUR/USD', 'GBP/USD'] },
  { eyebrow: 'Atlas · Americas', title: 'New York brings the volume.', text: 'Wall Street’s open is the busiest hour of the day for indices, commodities and the dollar.', markets: ['US500', 'US100', 'US30', 'XAU/USD', 'WTI/USD'] },
  { eyebrow: 'Atlas · Always on', title: 'Crypto never closes.', text: 'Weekends, holidays, 3 a.m.: crypto trades every hour of every day, and so do the charts.', crypto: ['BTC', 'ETH', 'SOL', 'XRP', 'BNB'] }
];
const NAMES = { JP225: 'Nikkei 225', HK50: 'Hang Seng', 'USD/JPY': 'USD / JPY', 'AUD/USD': 'AUD / USD', UK100: 'FTSE 100', GER40: 'DAX 40', EU50: 'Euro Stoxx 50', 'EUR/USD': 'EUR / USD', 'GBP/USD': 'GBP / USD', US500: 'S&P 500', US100: 'Nasdaq 100', US30: 'Dow Jones 30', 'XAU/USD': 'Gold', 'WTI/USD': 'Crude oil (WTI)' };

function EarthStory({ quotes, crypto }) {
  const section = useRef(null); const canvas = useRef(null); const globe = useRef(null);
  const labelEls = useRef(new Map());
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const status = useMemo(() => sessionStatus(quotes || {}, now), [quotes, now]);

  useEffect(() => {
    let disposed = false; let loading = false; let visible = false;
    const mobile = window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
    // The globe (three.js + land map) is only fetched and built once the section is about a screen away.
    const load = () => {
      if (loading) return; loading = true;
      import('../site/globe').then(({ createGlobe, loadLandDots }) => loadLandDots().then((dots) => {
        if (disposed || !canvas.current) return;
        try { globe.current = createGlobe(canvas.current, { dots, mobile, labels: labelEls.current }); globe.current.setRunning(visible); setReady(true); } catch { setFailed(true); }
      })).catch(() => setFailed(true));
    };
    const onResize = () => globe.current?.resize();
    window.addEventListener('resize', onResize);
    // Build it while the page is idle after loading (so the one-off WebGL setup doesn't land mid-scroll),
    // or as soon as the section is about a screen away, whichever comes first.
    const idle = window.requestIdleCallback ? requestIdleCallback(load, { timeout: 4000 }) : setTimeout(load, 2500);
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '120% 0px' });
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; globe.current?.setRunning(visible); }, { rootMargin: '200px' });
    if (section.current) { near.observe(section.current); io.observe(section.current); }
    return () => { disposed = true; (window.cancelIdleCallback || clearTimeout)(idle); window.removeEventListener('resize', onResize); near.disconnect(); io.disconnect(); globe.current?.dispose(); globe.current = null; };
  }, []);
  useEffect(() => { globe.current?.setOpen(Object.fromEntries(Object.entries(status).map(([k, v]) => [k, v.open]))); }, [status, failed, ready]);
  useEffect(() => {
    // Scroll-driven, not a permanent animation loop: measure once per frame only while scrolling.
    let pending = false;
    const update = () => {
      pending = false;
      const el = section.current; if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      const p = Math.max(0, Math.min(1, -r.top / Math.max(1, el.offsetHeight - window.innerHeight))) * (STORY.length - 1);
      globe.current?.setProgress(p);
      const s = Math.round(p); setStep((c) => (c === s ? c : s));
    };
    const onScroll = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [ready]);

  const openCount = Object.values(status).filter((s) => s.open).length;
  return (
    <section ref={section} className="sx-story" style={{ height: `${STORY.length * 100 + 40}vh` }} aria-label="Markets around the world">
      <div className="sx-story-stage">
        {!failed && <canvas ref={canvas} className="sx-story-canvas" aria-hidden="true" />}
        <div className="sx-story-vignette" />
        {CITIES.map((c) => (
          <span key={c.id} ref={(el) => { if (el) labelEls.current.set(c.id, el); else labelEls.current.delete(c.id); }} className={`sx-city ${status[c.id]?.open ? 'is-open' : ''}`} style={{ opacity: 0 }}>
            {c.name} <span className="sx-dim">{status[c.id]?.local}</span>
          </span>
        ))}
        <div className="sx-story-copy">
          <div className="sx-wrap relative">
            {STORY.map((s, i) => (
              <div key={s.title} className={`sx-story-card ${i === step ? '' : 'is-hidden'}`} aria-hidden={i !== step}>
                <div className="sx-panel-solid sx-hud !bg-[rgba(8,9,15,.9)] p-5 md:p-7">
                  <p className="sx-eyebrow">{s.eyebrow}</p>
                  <h2 className="sx-serif text-[clamp(30px,3.4vw,46px)] leading-[1.02] mt-4">{s.title}</h2>
                  <p className="text-[14px] sx-muted mt-3 leading-relaxed">{s.text}</p>
                  {i === 0 && <p className="mt-5 flex items-center gap-2 text-[12px] sx-mono sx-muted"><Clock className="w-3.5 h-3.5" />{now.toISOString().slice(11, 16)} UTC · {openCount} of {CITIES.length} centres open now</p>}
                  {(s.markets || s.crypto) && (
                    <ul className="mt-5 divide-y divide-[var(--line)]">
                      {(s.markets || s.crypto).map((m) => {
                        const q = s.crypto ? crypto?.bySymbol?.[m] : quotes?.[m];
                        return (
                          <li key={m} className="flex items-center justify-between py-2.5 text-[13px]">
                            <span className="flex items-center gap-2">
                              {s.crypto && <Logo src={coinIcon(m)} label={m} size={20} />}
                              {s.crypto ? <>{m}<span className="sx-dim">/USDT</span></> : NAMES[m] || m}
                              {!s.crypto && q && typeof q.marketOpen === 'boolean' && <span className={`text-[10px] sx-mono px-1.5 py-0.5 rounded ${q.marketOpen ? 'sx-pill-up' : 'sx-pill-flat'}`}>{q.marketOpen ? 'OPEN' : 'CLOSED'}</span>}
                            </span>
                            <span className="flex items-center gap-3"><span className="sx-num">{q ? fmtPrice(q.price) : '—'}</span><ChangePill v={q?.change ?? null} /></span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================== live panels ============================== */

function DepthChart() {
  const { data } = usePoll(() => loadDepth('BTCUSDT', 100), 5000);
  if (!data) return <div className="sx-skel h-[180px]" />;
  const { bids, asks } = data;
  const minP = bids[bids.length - 1][0]; const maxP = asks[asks.length - 1][0];
  const maxQ = Math.max(bids[bids.length - 1][1], asks[asks.length - 1][1]);
  const W = 400; const H = 170;
  const X = (p) => ((p - minP) / (maxP - minP)) * W; const Y = (q) => H - (q / maxQ) * (H - 10);
  const path = (side) => side.map(([p, q], i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)},${Y(q).toFixed(1)}`).join(' ');
  const mid = (bids[0][0] + asks[0][0]) / 2;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[170px]" preserveAspectRatio="none" aria-label="Bitcoin order book depth">
        <path d={`${path([...bids].reverse())} L${X(bids[0][0])},${H} L${X(minP)},${H} Z`} fill="rgba(53,208,140,.14)" stroke="#35d08c" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <path d={`${path(asks)} L${X(maxP)},${H} L${X(asks[0][0])},${H} Z`} fill="rgba(255,84,104,.14)" stroke="#ff5468" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <line x1={X(mid)} x2={X(mid)} y1="0" y2={H} stroke="rgba(236,231,220,.35)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between text-[11px] sx-mono sx-muted mt-2"><span className="sx-up">Bids {fmtCompact(bids[bids.length - 1][1])} BTC</span><span>Mid {fmtPrice(mid)}</span><span className="sx-down">Asks {fmtCompact(asks[asks.length - 1][1])} BTC</span></div>
    </div>
  );
}

function rsi14(closes) {
  let g = 0; let l = 0; const n = 14; if (closes.length < n + 2) return null;
  for (let i = 1; i <= n; i += 1) { const d = closes[i] - closes[i - 1]; g += Math.max(0, d); l += Math.max(0, -d); }
  g /= n; l /= n;
  for (let i = n + 1; i < closes.length; i += 1) { const d = closes[i] - closes[i - 1]; g = (g * (n - 1) + Math.max(0, d)) / n; l = (l * (n - 1) + Math.max(0, -d)) / n; }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l);
}
function Momentum() {
  const { data } = usePoll(async () => {
    const out = {};
    await Promise.all(['BTC', 'ETH', 'SOL', 'XRP'].map(async (c) => { const k = await loadKlines(`${c}USDT`, '1h', 120); out[c] = rsi14(k.map((x) => x.c)); }));
    return out;
  }, 60000);
  return (
    <ul className="space-y-4">
      {['BTC', 'ETH', 'SOL', 'XRP'].map((c) => {
        const v = data?.[c];
        const label = v == null ? '' : v >= 70 ? 'Overbought' : v <= 30 ? 'Oversold' : v >= 55 ? 'Strong' : v <= 45 ? 'Weak' : 'Neutral';
        return (
          <li key={c}>
            <div className="flex justify-between text-[12px] sx-mono"><span>{c} <span className="sx-dim">RSI 14 · 1H</span></span><span className="sx-muted">{v == null ? '—' : `${v.toFixed(1)} · ${label}`}</span></div>
            <div className="relative h-[3px] rounded-full mt-2.5 bg-[linear-gradient(90deg,#ff5468_0%,#ff5468_30%,rgba(236,231,220,.22)_30%,rgba(236,231,220,.22)_70%,#35d08c_70%)]">
              {v != null && <span className="absolute top-1/2 w-2.5 h-2.5 rounded-full bg-[var(--text)] -translate-y-1/2 -translate-x-1/2 transition-[left] duration-700" style={{ left: `${v}%` }} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SessionClock({ status }) {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[12.5px]">
      {CITIES.map((c) => (
        <li key={c.id} className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 min-w-0"><span className={`sx-live ${status[c.id]?.open ? '' : 'is-off'}`} /><span className="truncate">{c.name}</span></span>
          <span className="sx-mono sx-dim">{status[c.id]?.local || '—'}</span>
        </li>
      ))}
    </ul>
  );
}

/* ============================== leverage calculator (the platform's real rule) ============================== */

function LeverageCalc({ btc }) {
  const [amount, setAmount] = useState(100);
  const [lev, setLev] = useState(10);
  const [side, setSide] = useState('long');
  const price = btc?.price;
  const size = amount * lev;
  const liq = price ? (side === 'long' ? price * (1 - 1 / lev) : price * (1 + 1 / lev)) : null;
  const move = 100 / lev;
  return (
    <div className="sx-panel-solid sx-hud p-6 md:p-7 h-full flex flex-col">
      <div className="flex items-center justify-between"><p className="sx-eyebrow">Leverage · BTC/USDT</p><span className="sx-hudline">Live {price ? fmtPrice(price) : '—'}</span></div>
      <div className="grid grid-cols-2 gap-2 mt-6 p-1 rounded-xl border border-[var(--line)]">
        {['long', 'short'].map((s) => <button key={s} type="button" onClick={() => setSide(s)} className={`h-10 rounded-lg text-[13px] font-medium capitalize transition ${side === s ? (s === 'long' ? 'bg-[rgba(53,208,140,.14)] text-[var(--up)]' : 'bg-[rgba(255,84,104,.14)] text-[var(--down)]') : 'sx-muted hover:text-white'}`}>{s}</button>)}
      </div>
      <label className="block mt-6">
        <span className="sx-hudline">Amount (USD)</span>
        <input type="number" min="1" value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))} className="mt-2 w-full h-12 rounded-xl border border-[var(--line2)] bg-transparent px-4 sx-num text-[18px] outline-none focus:border-[rgba(255,107,44,.7)]" />
      </label>
      <div className="mt-6">
        <div className="flex justify-between items-end"><span className="sx-hudline">Leverage</span><span className="sx-serif text-[36px] leading-none text-[var(--accent)]">{lev}×</span></div>
        <input type="range" min="1" max="20" value={lev} onChange={(e) => setLev(Number(e.target.value))} className="w-full mt-3 accent-[#ff6b2c]" aria-label="Leverage" />
        <div className="flex justify-between text-[11px] sx-mono sx-dim mt-1"><span>1×</span><span>20×</span></div>
      </div>
      <dl className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-[var(--line)]">
        <div><dt className="sx-hudline">Position size</dt><dd className="sx-num text-[20px] mt-2">{fmtMoney(size, 'USD')}</dd></div>
        <div><dt className="sx-hudline">Units</dt><dd className="sx-num text-[20px] mt-2">{price ? (size / price).toFixed(5) : '—'}</dd></div>
        <div><dt className="sx-hudline">Closes out at</dt><dd className="sx-num text-[20px] mt-2 sx-down">{lev > 1 && liq ? fmtPrice(liq) : '—'}</dd></div>
        <div><dt className="sx-hudline">Move against you</dt><dd className="sx-num text-[20px] mt-2">{lev > 1 ? `${move.toFixed(move < 10 ? 1 : 0)}%` : 'No close-out'}</dd></div>
      </dl>
      <p className="text-[12px] sx-dim mt-auto pt-5 leading-relaxed">A leveraged position is closed if the price moves 1 ÷ leverage against it, losing the amount you put in. Leverage makes both gains and losses larger.</p>
    </div>
  );
}

/* ============================== content ============================== */

const FEATURES = [
  { icon: PieChart, title: 'Everything you hold, one screen', text: 'Cash, coins, stocks and open trades, valued together in your own currency.' },
  { icon: Copy, title: 'One-tap copy trading', text: 'Mirror an expert’s positions automatically. Pause, add funds or stop whenever you like.' },
  { icon: TrendingUp, title: 'Up to 20× leverage', text: 'Size up on live trades, with the level that would close you out shown before you open.' },
  { icon: Target, title: 'Take-profit and stop-loss', text: 'Set both as you enter. They run on their own while you get on with your day.' },
  { icon: Coins, title: 'Any currency you like', text: 'Switch your account currency and every balance is converted at live rates.' },
  { icon: LifeBuoy, title: 'Help when you need it', text: 'Answers in the Help Center, and support tickets straight from your account.' }
];
const ONE_PLACE = [
  { icon: Wallet, title: 'Unified asset view', text: 'Every coin, share and open position in one list, valued live.' },
  { icon: ArrowLeftRight, title: 'Multi-currency accounts', text: 'Hold your balance in the currency you think in, and switch any time.' },
  { icon: Globe, title: 'Global market access', text: 'Crypto, stocks, ETFs, indices, currencies, commodities and bonds side by side.' },
  { icon: Repeat, title: 'Deposits and withdrawals', text: 'Fund with crypto or the payment methods available to you; withdraw to your wallet or bank.' }
];
const MARKETS = [
  { to: '/explore/crypto', icon: Bitcoin, title: 'Crypto', text: 'Hundreds of coins, every hour of every day.', live: { crypto: 'BTC', label: 'BTC' } },
  { to: '/explore/stocks', icon: LineChart, title: 'Stocks', text: 'Listed companies and how their day is going.' },
  { to: '/explore/indices', icon: BarChart3, title: 'Indices', text: 'S&P 500, Nasdaq, FTSE, DAX, Nikkei and more.', live: { m: 'US500', label: 'S&P 500' } },
  { to: '/explore/commodities', icon: Gem, title: 'Commodities', text: 'Gold, silver, oil, gas and crops.', live: { m: 'XAU/USD', label: 'Gold' } },
  { to: '/explore/etfs', icon: Layers, title: 'ETFs', text: 'Funds that track markets and sectors.' },
  { to: '/explore/bonds', icon: Landmark, title: 'Bonds', text: 'Treasury notes, bonds and bills.' },
  { to: '/explore/cex-pairs', icon: Repeat, title: 'CEX pairs', text: 'Every exchange pair, across quote assets.', live: { crypto: 'ETH', label: 'ETH' } },
  { to: '/explore/markets', icon: Globe2, title: 'All markets', text: 'Everything above on one live page.', live: { m: 'EUR/USD', label: 'EUR/USD' } }
];
const PRODUCTS = [
  { to: '/explore/copy-trading', icon: Users, title: 'Copy trading', text: 'Mirror an expert’s positions automatically, in proportion to the amount you set.' },
  { to: '/explore/bots', icon: Bot, title: 'Bots', text: 'Automated strategies that trade on a set schedule, within limits you choose.' },
  { to: '/explore/staking', icon: Lock, title: 'Staking', text: 'Lock supported coins for a term and receive rewards on a regular cycle.' },
  { to: '/explore/real-estate', icon: Building2, title: 'Real estate', text: 'Property projects with their terms laid out in full.' }
];

const SectionNo = ({ n, label }) => <p className="flex items-center gap-3 mb-6 sx-reveal"><span className="sx-index">{n}</span><span className="h-px w-10 bg-[var(--line2)]" /><span className="sx-hudline">{label}</span></p>;

/* ============================== page ============================== */

export default function Landing() {
  const crypto = useCryptoTickers(15000);
  const mk = usePoll(loadLandingMarkets, 20000);
  const stocks = usePoll(loadStocks, 60000);
  const traders = usePoll(loadTraders, 120000);
  const faq = usePoll(loadFaq, 0);
  const reviews = usePoll(loadTestimonials, 0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const status = useMemo(() => sessionStatus(mk.data || {}, now), [mk.data, now]);

  const list = crypto.data?.list || [];
  const by = crypto.data?.bySymbol || {};
  const q = (m) => mk.data?.[m];
  const heat = useMemo(() => list.slice(0, 24).map((r, i) => ({ k: r.base, label: r.base, change: r.change, big: i < 2 })), [list]);
  const movers = useMemo(() => { const top = list.slice(0, 120); return { up: [...top].sort((a, b) => b.change - a.change).slice(0, 5), down: [...top].sort((a, b) => a.change - b.change).slice(0, 5) }; }, [list]);
  const stockRows = useMemo(() => stocks.data?.rows || [], [stocks.data]);
  const board = useMemo(() => {
    const s = (sym) => stockRows.find((x) => x.symbol === sym);
    const quote = (m) => mk.data?.[m];
    return [
      by.BTC && { k: 'BTC', kind: 'Crypto', icon: coinIcon('BTC'), price: by.BTC.price, change: by.BTC.change },
      by.ETH && { k: 'ETH', kind: 'Crypto', icon: coinIcon('ETH'), price: by.ETH.price, change: by.ETH.change },
      by.SOL && { k: 'SOL', kind: 'Crypto', icon: coinIcon('SOL'), price: by.SOL.price, change: by.SOL.change },
      ...['AAPL', 'NVDA', 'MSFT', 'TSLA', 'AMZN'].map((x) => s(x)).filter(Boolean).slice(0, 3).map((x) => ({ k: x.symbol, kind: 'Stock', icon: x.logo, price: x.price, change: x.change })),
      quote('EUR/USD') && { k: 'EUR/USD', kind: 'Currency', price: quote('EUR/USD').price, change: quote('EUR/USD').change },
      quote('GBP/USD') && { k: 'GBP/USD', kind: 'Currency', price: quote('GBP/USD').price, change: quote('GBP/USD').change },
      quote('XAU/USD') && { k: 'GOLD', kind: 'Commodity', price: quote('XAU/USD').price, change: quote('XAU/USD').change }
    ].filter(Boolean);
  }, [by, stockRows, mk.data]);
  const tradersList = useMemo(() => traders.data?.traders || [], [traders.data]);
  const expert = useMemo(() => [...tradersList].filter((t) => t.trades >= 5).sort((a, b) => b.winRate - a.winRate)[0] || tradersList[0], [tradersList]);
  const strip = useMemo(() => {
    const quote = (m) => mk.data?.[m];
    return [
      ...list.slice(0, 10).map((r) => ({ k: r.base, label: r.base, price: r.price, change: r.change })),
      ...['US500', 'US100', 'UK100', 'GER40', 'JP225', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD', 'WTI/USD'].map((m) => quote(m) && { k: m, label: NAMES[m] || m, price: quote(m).price, change: quote(m).change }).filter(Boolean)
    ];
  }, [list, mk.data]);

  return (
    <SiteShell revealKey={`${!!crypto.data}-${faq.data?.length || 0}-${reviews.data?.length || 0}-${!!expert}`}>
      <HeroStory />

      <EarthStory quotes={mk.data} crypto={crypto.data} />

      {/* ---------------- 01 features ---------------- */}
      <section className="sx-section">
        <div className="sx-wrap">
          <SectionNo n="01" label="Why traders stay" />
          <div className="grid lg:grid-cols-[1fr_1.15fr] gap-8 lg:gap-20 items-end mb-14">
            <h2 className="sx-h2 sx-reveal">Built for the way <span className="sx-grad">you trade.</span></h2>
            <p className="sx-lead sx-reveal max-w-[520px]">No clutter and no guesswork: the tools you reach for every day, each doing one job well.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--line)]">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <article key={title} className="p-7 md:p-9 border-r border-b border-[var(--line)] bg-[var(--bg)] sx-reveal hover:bg-[#0a0b10] transition-colors" style={{ transitionDelay: `${(i % 3) * 70}ms` }}>
                <div className="flex items-center justify-between"><span className="sx-index">{String(i + 1).padStart(2, '0')}</span><Icon className="w-5 h-5 text-[var(--accent-2)]" strokeWidth={1.6} /></div>
                <h3 className="text-[19px] font-medium mt-10 tracking-[-0.01em]">{title}</h3>
                <p className="text-[14px] sx-muted mt-2.5 leading-relaxed">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- 02 one place + live board ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <div>
            <SectionNo n="02" label="One account" />
            <h2 className="sx-h2 sx-reveal">Everything you need to trade, <span className="sx-grad">in one place.</span></h2>
            <p className="sx-lead mt-6 max-w-[520px] sx-reveal">Manage assets, place trades and move funds from one account, on any device.</p>
            <ul className="mt-10 grid sm:grid-cols-2 gap-x-8 gap-y-8">
              {ONE_PLACE.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="sx-reveal" style={{ transitionDelay: `${i * 60}ms` }}>
                  <span className="sx-icon-box"><Icon className="w-[18px] h-[18px]" strokeWidth={1.7} /></span>
                  <p className="font-medium mt-4">{title}</p>
                  <p className="text-[13.5px] sx-muted mt-1.5 leading-relaxed">{text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="sx-panel-solid sx-hud overflow-hidden sx-reveal lg:mt-24">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]"><p className="font-medium">Markets</p><span className="flex items-center gap-2 sx-hudline"><span className="sx-live" />Live</span></div>
            <table className="sx-table">
              <thead><tr><th>Asset</th><th className="r">Price</th><th className="r">24h</th></tr></thead>
              <tbody>
                {board.map((r) => (
                  <tr key={r.k}>
                    <td><span className="flex items-center gap-3"><Logo src={r.icon} label={r.k} size={26} /><span><span className="block font-medium">{r.k}</span><span className="block text-[11.5px] sx-dim">{r.kind}</span></span></span></td>
                    <td className="r sx-num">{fmtPrice(r.price)}</td>
                    <td className="r"><ChangePill v={r.change} /></td>
                  </tr>
                ))}
                {!board.length && Array.from({ length: 6 }).map((_, i) => <tr key={i}><td colSpan={3}><div className="sx-skel h-5" /></td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------------- 03 copy trading spotlight ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap grid lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-center">
          <div className="order-2 lg:order-1 sx-reveal">
            {expert ? (
              <article className="sx-panel-solid sx-hud p-6 md:p-8">
                <div className="flex items-center gap-4">
                  <Logo src={fileUrl(expert.avatar)} label={expert.username} size={56} />
                  <div className="min-w-0">
                    <p className="text-[18px] font-medium flex items-center gap-2 truncate">{expert.username}{expert.badge && expert.badge !== 'none' && <CheckCircle2 className={`w-4 h-4 shrink-0 ${expert.badge === 'gold' ? 'text-[#f5c04a]' : 'text-[var(--cool)]'}`} />}</p>
                    <p className="text-[12.5px] sx-dim truncate capitalize">{[...(expert.markets || []), ...(expert.styles || [])].slice(0, 4).join(' · ')}</p>
                  </div>
                  <span className={`ml-auto sx-chip shrink-0 ${expert.accepting ? 'sx-chip-on' : ''}`}>{expert.accepting ? 'Open to copy' : 'Paused'}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 mt-8 border-t border-l border-[var(--line)]">
                  {[['Win rate', `${Number(expert.winRate || 0).toFixed(2)}%`, 'text-[var(--accent)]'], ['Profit share', `${expert.profitShare}%`], ['Trades', expert.trades], ['Wins', expert.wins, 'sx-up'], ['Losses', expert.losses, 'sx-down'], ['Min. to copy', fmtMoney(expert.minCopy, traders.data?.currency || 'USD')]].map(([k, v, cls]) => (
                    <div key={k} className="p-4 border-r border-b border-[var(--line)]"><p className="sx-hudline">{k}</p><p className={`sx-num text-[22px] mt-2.5 ${cls || ''}`}>{v}</p></div>
                  ))}
                </div>
                <p className="text-[11.5px] sx-dim mt-4">From this trader’s recorded closed trades. Past results don’t predict future ones.</p>
              </article>
            ) : <div className="sx-skel h-[360px]" />}
          </div>
          <div className="order-1 lg:order-2">
            <SectionNo n="03" label="Copy trading" />
            <h2 className="sx-h2 sx-reveal">Let an expert <span className="sx-grad">take the wheel.</span></h2>
            <p className="sx-lead mt-6 max-w-[520px] sx-reveal">Choose a trader by their record and terms. When they open or close a position, the same happens in your account, sized to the amount you set.</p>
            <ol className="mt-9 space-y-5">
              {[['Pick an expert', 'Compare win rate, trades and profit share.'], ['Set an amount', 'Start from the trader’s minimum.'], ['Stop any time', 'Open copied positions close at the current price.']].map(([t, d], i) => (
                <li key={t} className="flex gap-4 sx-reveal" style={{ transitionDelay: `${i * 70}ms` }}><span className="sx-index mt-1">{String(i + 1).padStart(2, '0')}</span><span><span className="block font-medium">{t}</span><span className="block text-[13.5px] sx-muted mt-1">{d}</span></span></li>
              ))}
            </ol>
            <div className="mt-9 flex flex-wrap gap-3 sx-reveal"><Link to="/explore/copy-trading" className="sx-btn sx-btn-light">See all experts<ArrowRight className="w-4 h-4" /></Link><Link to="/signup" className="sx-btn sx-btn-ghost">Start copying</Link></div>
          </div>
        </div>
      </section>

      {/* ---------------- 04 tools ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <SectionNo n="04" label="Trading tools" />
          <div className="grid lg:grid-cols-[1fr_1.15fr] gap-8 lg:gap-20 items-end mb-12">
            <h2 className="sx-h2 sx-reveal">Tools that move at <span className="sx-grad">market speed.</span></h2>
            <p className="sx-lead sx-reveal max-w-[520px]">Live candles with moving averages and RSI, and a calculator that shows exactly what leverage does before you use it.</p>
          </div>
          <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4 items-stretch">
            <div className="sx-reveal"><div className="hidden md:block"><CandleChart height={560} /></div><div className="md:hidden"><CandleChart height={420} compact /></div></div>
            <div className="sx-reveal"><LeverageCalc btc={by.BTC} /></div>
          </div>
        </div>
      </section>

      {/* ---------------- 05 right now ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <SectionNo n="05" label="Right now" />
          <h2 className="sx-h2 mb-12 sx-reveal">What the market is <span className="sx-grad">doing right now.</span></h2>
          <div className="grid gap-4 lg:grid-cols-3">
            <article className="sx-panel p-5 md:p-6 lg:col-span-2 sx-reveal">
              <div className="flex items-center justify-between mb-4"><p className="text-[14px] font-medium flex items-center gap-2"><Flame className="w-4 h-4 text-[var(--accent)]" />Crypto heatmap · 24h</p><Link to="/explore/crypto" className="text-[12px] sx-muted hover:text-white inline-flex items-center gap-1">Open<ArrowUpRight className="w-3.5 h-3.5" /></Link></div>
              {heat.length ? <Heatmap items={heat} /> : <div className="sx-skel h-[260px]" />}
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal"><p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Activity className="w-4 h-4 text-[var(--accent)]" />Order book depth · BTC/USDT</p><DepthChart /></article>
            <article className="sx-panel p-5 md:p-6 sx-reveal">
              <p className="text-[14px] font-medium mb-4">Top movers · 24h</p>
              <div className="grid grid-cols-2 gap-5">
                {[['Rising', movers.up], ['Falling', movers.down]].map(([label, rows]) => (
                  <div key={label}><p className="sx-hudline mb-3">{label}</p>
                    <ul className="space-y-2">{rows.map((r) => <li key={r.base} className="flex justify-between text-[13px]"><span className="sx-mono">{r.base}</span><span className={`sx-mono ${tone(r.change)}`}>{fmtPct(r.change)}</span></li>)}{!rows.length && Array.from({ length: 5 }).map((_, i) => <li key={i} className="sx-skel h-4" />)}</ul>
                  </div>
                ))}
              </div>
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal"><p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Gauge className="w-4 h-4 text-[var(--accent)]" />Momentum</p><Momentum /></article>
            <article className="sx-panel p-5 md:p-6 sx-reveal"><p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-[var(--up)]" />Sessions · local time</p><SessionClock status={status} /></article>
          </div>
        </div>
      </section>

      {/* ---------------- live strip ---------------- */}
      {strip.length > 0 && (
        <div className="border-y border-[var(--line)] py-5 sx-marquee" aria-label="Live prices">
          <div className="sx-marquee-track">
            {[...strip, ...strip].map((r, i) => (
              <span key={`${r.k}-${i}`} className="inline-flex items-baseline gap-3 px-6 border-r border-[var(--line)]">
                <span className="sx-serif text-[26px] leading-none">{r.label}</span>
                <span className="sx-num text-[14px]">{fmtPrice(r.price)}</span>
                <span className={`sx-num text-[13px] ${tone(r.change)}`}>{fmtPct(r.change)}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- 06 every market ---------------- */}
      <section className="sx-section">
        <div className="sx-wrap">
          <SectionNo n="06" label="Markets" />
          <SectionHead title={<>Every market, <span className="sx-grad">one screen.</span></>} action={<Link to="/explore/markets" className="sx-btn sx-btn-ghost">See all markets<ArrowRight className="w-4 h-4" /></Link>} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[var(--line)]">
            {MARKETS.map(({ to, icon: Icon, title, text, live }, i) => {
              const lq = live?.crypto ? by[live.crypto] : live?.m ? q(live.m) : null;
              return (
                <Link key={to} to={to} className="p-6 border-r border-b border-[var(--line)] hover:bg-[rgba(236,231,220,.025)] transition-colors sx-reveal group" style={{ transitionDelay: `${(i % 4) * 50}ms` }}>
                  <div className="flex items-center justify-between"><Icon className="w-5 h-5 text-[var(--accent-2)]" strokeWidth={1.6} /><ArrowUpRight className="w-4 h-4 sx-dim group-hover:text-[var(--accent)] transition" /></div>
                  <p className="sx-serif text-[30px] leading-none mt-8">{title}</p>
                  <p className="text-[13px] sx-muted mt-2.5 leading-relaxed">{text}</p>
                  {live && <p className="mt-5 text-[12px] sx-mono sx-muted">{live.label} <span className="text-[var(--text)]">{lq ? fmtPrice(lq.price) : '—'}</span> <span className={tone(lq?.change)}>{fmtPct(lq?.change)}</span></p>}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- 07 products ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <SectionNo n="07" label="Products" />
          <SectionHead title={<>More ways to <span className="sx-grad">take part.</span></>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTS.map(({ to, icon: Icon, title, text }, i) => (
              <Link key={to} to={to} className="sx-panel sx-card-hover p-6 sx-reveal group" style={{ transitionDelay: `${i * 60}ms` }}>
                <span className="sx-icon-box"><Icon className="w-[18px] h-[18px]" strokeWidth={1.7} /></span>
                <p className="text-[17px] font-medium mt-6">{title}</p>
                <p className="text-[13px] sx-muted mt-2 leading-relaxed">{text}</p>
                <p className="mt-6 text-[13px] inline-flex items-center gap-1.5 text-[var(--accent)] group-hover:gap-2.5 transition-all">Learn more<ArrowRight className="w-3.5 h-3.5" /></p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- 08 testimonials (only real ones the admin added) ---------------- */}
      {reviews.data?.length > 0 && (
        <section className="sx-section !pt-0">
          <div className="sx-wrap">
            <SectionNo n="08" label="Testimonials" />
            <h2 className="sx-h2 mb-12 sx-reveal">In our customers’ <span className="sx-grad">words.</span></h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviews.data.slice(0, 6).map((r, i) => (
                <figure key={`${r.name}-${i}`} className="sx-panel-solid p-7 flex flex-col sx-reveal" style={{ transitionDelay: `${(i % 3) * 70}ms` }}>
                  <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, k) => <Star key={k} className={`w-3.5 h-3.5 ${k < (r.rating || 5) ? 'fill-[var(--accent)] text-[var(--accent)]' : 'sx-dim'}`} />)}</div>
                  <blockquote className="sx-quote mt-6 flex-1">“{r.quote}”</blockquote>
                  <figcaption className="mt-7 pt-5 border-t border-[var(--line)]"><p className="font-medium">{r.name}</p>{r.role && <p className="text-[12.5px] sx-dim mt-0.5">{r.role}</p>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------- help ---------------- */}
      {faq.data?.length > 0 && (
        <section className="sx-section !pt-0">
          <div className="sx-wrap">
            <SectionNo n={reviews.data?.length ? '09' : '08'} label="Help Center" />
            <SectionHead title="Good to know." action={<Link to="/help" className="sx-btn sx-btn-ghost">Visit the Help Center<ArrowUpRight className="w-4 h-4" /></Link>} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{faq.data.slice(0, 6).map((c, i) => <HelpCategoryCard key={c.id} c={c} i={i} />)}</div>
          </div>
        </section>
      )}

      {/* ---------------- closing ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <div className="relative overflow-hidden rounded-[22px] border border-[var(--line)] px-6 py-20 md:py-28 text-center sx-stars sx-reveal">
            <div className="absolute inset-x-0 bottom-0 h-[60%] pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 100% at 50% 125%, rgba(255,107,44,.26), rgba(255,107,44,0) 70%)' }} aria-hidden="true" />
            <div className="relative">
              <p className="sx-eyebrow justify-center">Ready for launch</p>
              <h2 className="sx-h1 !text-[clamp(48px,7vw,104px)] mt-6 max-w-[14ch] mx-auto">Your markets are <span className="sx-grad">waiting.</span></h2>
              <p className="sx-lead mt-6 max-w-[480px] mx-auto">Open a free account in a couple of minutes, then take your first look at the charts.</p>
              <div className="mt-10 flex flex-wrap justify-center gap-3"><Link to="/signup" className="sx-btn sx-btn-primary">Start trading<ArrowRight className="w-4 h-4" /></Link><Link to="/auth" className="sx-btn sx-btn-ghost">Log in</Link></div>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
