// Public home page. A live charting look: a real-time candlestick chart up top, then a scroll
// story on a 3D Earth (the trading day following the sun, centre by centre, with live prices),
// then live market panels, every market, the products and help. All figures are live.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Globe2, Bitcoin, LineChart, Layers, BarChart3, Gem, Landmark, Repeat, Users, Bot, Lock, Building2, Clock, Flame, Activity, Gauge } from 'lucide-react';
import SiteShell from '../site/chrome';
import CandleChart from '../site/CandleChart';
import { sessionStatus, CITIES } from '../site/sessions';
import { useCryptoTickers, usePoll, loadLandingMarkets, loadDepth, loadKlines, loadFaq, fmtPrice, fmtPct, fmtCompact, tone, coinIcon } from '../site/data';
import { Heatmap, ChangePill, SectionHead, Logo } from '../site/ui';
import { HelpCategoryCard } from './Help';

const STORY = [
  { eyebrow: 'Around the clock', title: 'The market follows the sun.', text: 'Every day, trading moves around the world one city at a time. Scroll to follow it, with prices updating live as you go.' },
  { eyebrow: 'Asia-Pacific', title: 'Sydney and Tokyo open the day.', text: 'Asian sessions set the first prices of the day for indices and currencies.', markets: ['JP225', 'HK50', 'USD/JPY', 'AUD/USD'] },
  { eyebrow: 'Europe', title: 'London sets the pace.', text: 'When Europe opens, currency volume peaks and the region’s indices start moving.', markets: ['UK100', 'GER40', 'EU50', 'EUR/USD', 'GBP/USD'] },
  { eyebrow: 'Americas', title: 'New York brings the volume.', text: 'Wall Street’s open is the busiest hour of the day for indices, commodities and the dollar.', markets: ['US500', 'US100', 'US30', 'XAU/USD', 'WTI/USD'] },
  { eyebrow: 'Always on', title: 'Crypto never closes.', text: 'Weekends, holidays, 3 a.m.: crypto trades every hour of every day, and so do the charts.', crypto: ['BTC', 'ETH', 'SOL', 'XRP', 'BNB'] }
];
const NAMES = { JP225: 'Nikkei 225', HK50: 'Hang Seng', 'USD/JPY': 'USD / JPY', 'AUD/USD': 'AUD / USD', UK100: 'FTSE 100', GER40: 'DAX 40', EU50: 'Euro Stoxx 50', 'EUR/USD': 'EUR / USD', 'GBP/USD': 'GBP / USD', US500: 'S&P 500', US100: 'Nasdaq 100', US30: 'Dow Jones 30', 'XAU/USD': 'Gold', 'WTI/USD': 'Crude oil (WTI)' };

const MARKETS = [
  { to: '/explore/crypto', icon: Bitcoin, title: 'Crypto', text: 'Hundreds of coins, every hour of every day.', live: { crypto: 'BTC', label: 'BTC' } },
  { to: '/explore/stocks', icon: LineChart, title: 'Stocks', text: 'Listed companies and how their day is going.' },
  { to: '/explore/indices', icon: BarChart3, title: 'Indices', text: 'The benchmarks: S&P 500, Nasdaq, FTSE, DAX, Nikkei.', live: { m: 'US500', label: 'S&P 500' } },
  { to: '/explore/commodities', icon: Gem, title: 'Commodities', text: 'Gold, silver, oil, gas and crops.', live: { m: 'XAU/USD', label: 'Gold' } },
  { to: '/explore/etfs', icon: Layers, title: 'ETFs', text: 'Funds that track markets and sectors.' },
  { to: '/explore/bonds', icon: Landmark, title: 'Bonds', text: 'Treasury notes, bonds and bills.' },
  { to: '/explore/cex-pairs', icon: Repeat, title: 'CEX pairs', text: 'Every exchange pair, across quote assets.', live: { crypto: 'ETH', label: 'ETH' } },
  { to: '/explore/markets', icon: Globe2, title: 'All markets', text: 'Everything above on one live page.', live: { m: 'EUR/USD', label: 'EUR/USD' } }
];
const PRODUCTS = [
  { to: '/explore/copy-trading', icon: Users, title: 'Copy trading', text: 'Pick an expert and their positions are mirrored in your account automatically.' },
  { to: '/explore/bots', icon: Bot, title: 'Bots', text: 'Automated strategies that trade on a set schedule, within limits you choose.' },
  { to: '/explore/staking', icon: Lock, title: 'Staking', text: 'Lock supported coins for a term and receive rewards on a regular cycle.' },
  { to: '/explore/real-estate', icon: Building2, title: 'Real estate', text: 'Browse property projects with their terms laid out in full.' }
];

/* ------------------------------ live panels ------------------------------ */

function DepthChart() {
  const { data } = usePoll(() => loadDepth('BTCUSDT', 100), 5000);
  if (!data) return <div className="sx-skel h-[180px]" />;
  const { bids, asks } = data;
  const minP = bids[bids.length - 1][0]; const maxP = asks[asks.length - 1][0];
  const maxQ = Math.max(bids[bids.length - 1][1], asks[asks.length - 1][1]);
  const W = 400; const H = 170;
  const X = (p) => ((p - minP) / (maxP - minP)) * W; const Y = (q) => H - (q / maxQ) * (H - 10);
  const path = (side) => side.map(([p, q], i) => `${i ? 'L' : 'M'}${X(p).toFixed(1)},${Y(q).toFixed(1)}`).join(' ');
  const bidPath = `${path([...bids].reverse())} L${X(bids[0][0])},${H} L${X(minP)},${H} Z`;
  const askPath = `${path(asks)} L${X(maxP)},${H} L${X(asks[0][0])},${H} Z`;
  const mid = (bids[0][0] + asks[0][0]) / 2;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[170px]" preserveAspectRatio="none" aria-label="Bitcoin order book depth">
        <path d={bidPath} fill="rgba(22,199,132,.16)" stroke="#16c784" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <path d={askPath} fill="rgba(240,74,90,.16)" stroke="#f04a5a" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        <line x1={X(mid)} x2={X(mid)} y1="0" y2={H} stroke="rgba(203,213,225,.35)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between text-[11px] sx-mono sx-muted mt-2">
        <span className="sx-up">Bids {fmtCompact(bids[bids.length - 1][1])} BTC</span>
        <span>Mid {fmtPrice(mid)}</span>
        <span className="sx-down">Asks {fmtCompact(asks[asks.length - 1][1])} BTC</span>
      </div>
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
    <ul className="space-y-3.5">
      {['BTC', 'ETH', 'SOL', 'XRP'].map((c) => {
        const v = data?.[c];
        const label = v == null ? '' : v >= 70 ? 'Overbought' : v <= 30 ? 'Oversold' : v >= 55 ? 'Strong' : v <= 45 ? 'Weak' : 'Neutral';
        return (
          <li key={c}>
            <div className="flex justify-between text-[12px] sx-mono"><span>{c} <span className="sx-dim">RSI 14 · 1H</span></span><span className="sx-muted">{v == null ? '—' : `${v.toFixed(1)} · ${label}`}</span></div>
            <div className="relative h-1.5 rounded-full mt-2 bg-[linear-gradient(90deg,#f04a5a_0%,#f04a5a_30%,rgba(148,163,184,.3)_30%,rgba(148,163,184,.3)_70%,#16c784_70%)] opacity-80">
              {v != null && <span className="absolute top-1/2 w-2.5 h-2.5 rounded-full bg-white -translate-y-1/2 -translate-x-1/2 shadow-[0_0_0_3px_rgba(255,255,255,.15)] transition-[left] duration-700" style={{ left: `${v}%` }} />}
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
      {CITIES.map((c) => {
        const s = status[c.id];
        return (
          <li key={c.id} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 min-w-0"><span className={`sx-live ${s?.open ? '' : 'is-off'}`} /><span className="truncate">{c.name}</span></span>
            <span className="sx-mono sx-dim">{s?.local || '—'}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------ Earth story ------------------------------ */

function EarthStory({ quotes, crypto }) {
  const section = useRef(null); const canvas = useRef(null); const globe = useRef(null);
  const labelEls = useRef(new Map());
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const status = useMemo(() => sessionStatus(quotes || {}, now), [quotes, now]);

  useEffect(() => {
    let disposed = false;
    const mobile = window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches;
    // The 3D library loads on its own, after the hero, so the top of the page appears first.
    import('../site/globe').then(({ createGlobe, loadLandDots }) => loadLandDots().then((dots) => {
      if (disposed || !canvas.current) return;
      try { globe.current = createGlobe(canvas.current, { dots, mobile, labels: labelEls.current }); } catch { setFailed(true); }
    })).catch(() => setFailed(true));
    const onResize = () => globe.current?.resize();
    window.addEventListener('resize', onResize);
    const io = new IntersectionObserver(([e]) => globe.current?.setRunning(e.isIntersecting), { rootMargin: '200px' });
    if (section.current) io.observe(section.current);
    return () => { disposed = true; window.removeEventListener('resize', onResize); io.disconnect(); globe.current?.dispose(); globe.current = null; };
  }, []);

  useEffect(() => { globe.current?.setOpen(Object.fromEntries(Object.entries(status).map(([k, v]) => [k, v.open]))); }, [status, failed]);

  useEffect(() => {
    let raf;
    const tick = () => {
      const el = section.current;
      if (el) {
        const r = el.getBoundingClientRect();
        const total = el.offsetHeight - window.innerHeight;
        const p = Math.max(0, Math.min(1, -r.top / Math.max(1, total))) * (STORY.length - 1);
        globe.current?.setProgress(p);
        const s = Math.round(p);
        setStep((cur) => (cur === s ? cur : s));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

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
        <div className="sx-story-steps" aria-hidden="true">{STORY.map((_, i) => <span key={i} className={i === step ? 'is-on' : ''} />)}</div>
        <div className="sx-story-copy">
          <div className="sx-wrap relative">
            {STORY.map((s, i) => (
              <div key={s.title} className={`sx-story-card ${i === step ? '' : 'is-hidden'}`} aria-hidden={i !== step}>
                <div className="sx-panel-solid !bg-[rgba(10,14,20,.72)] backdrop-blur-xl p-5 md:p-7">
                  <p className="sx-eyebrow">{s.eyebrow}</p>
                  <h2 className="sx-h3 !text-[clamp(24px,3vw,36px)] mt-3">{s.title}</h2>
                  <p className="text-[14px] sx-muted mt-3 leading-relaxed">{s.text}</p>
                  {i === 0 && (
                    <p className="mt-5 flex items-center gap-2 text-[12px] sx-mono sx-muted"><Clock className="w-3.5 h-3.5" />{now.toISOString().slice(11, 16)} UTC · {openCount} of {CITIES.length} centres open now</p>
                  )}
                  {s.markets && (
                    <ul className="mt-5 divide-y divide-[var(--line)]">
                      {s.markets.map((m) => {
                        const q = quotes?.[m];
                        return (
                          <li key={m} className="flex items-center justify-between py-2.5 text-[13px]">
                            <span className="flex items-center gap-2">{NAMES[m] || m}{q && typeof q.marketOpen === 'boolean' && <span className={`text-[10px] sx-mono px-1.5 py-0.5 rounded ${q.marketOpen ? 'sx-pill-up' : 'sx-pill-flat'}`}>{q.marketOpen ? 'OPEN' : 'CLOSED'}</span>}</span>
                            <span className="flex items-center gap-3"><span className="sx-num">{q ? fmtPrice(q.price) : '—'}</span><ChangePill v={q?.change ?? null} /></span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {s.crypto && (
                    <ul className="mt-5 divide-y divide-[var(--line)]">
                      {s.crypto.map((c) => {
                        const q = crypto?.bySymbol?.[c];
                        return (
                          <li key={c} className="flex items-center justify-between py-2.5 text-[13px]">
                            <span className="flex items-center gap-2"><Logo src={coinIcon(c)} label={c} size={20} />{c}<span className="sx-dim">/USDT</span></span>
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

/* ------------------------------ page ------------------------------ */

export default function Landing() {
  const crypto = useCryptoTickers(15000);
  const mk = usePoll(loadLandingMarkets, 20000);
  const faq = usePoll(loadFaq, 0);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const status = useMemo(() => sessionStatus(mk.data || {}, now), [mk.data, now]);

  const list = crypto.data?.list || [];
  const heat = useMemo(() => list.slice(0, 24).map((r, i) => ({ k: r.base, label: r.base, change: r.change, big: i < 2 })), [list]);
  const movers = useMemo(() => {
    const top = list.slice(0, 120);
    const up = [...top].sort((a, b) => b.change - a.change).slice(0, 5);
    const down = [...top].sort((a, b) => a.change - b.change).slice(0, 5);
    return { up, down };
  }, [list]);
  const q = (m) => mk.data?.[m];
  const btc = crypto.data?.bySymbol?.BTC;

  return (
    <SiteShell revealKey={`${!!crypto.data}-${faq.data?.length || 0}`}>
      {/* ---------------- hero ---------------- */}
      <section className="relative pt-[150px] md:pt-[176px] pb-16 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 sx-gridbg" aria-hidden="true" />
        <div className="sx-glow w-[760px] h-[760px] -top-[380px] left-1/2 -translate-x-1/2" aria-hidden="true" />
        <div className="sx-wrap relative">
          <div className="max-w-[980px] mx-auto text-center">
            <p className="sx-eyebrow justify-center">Live market data</p>
            <h1 className="sx-h1 mt-6">Read the market <span className="sx-grad">as it moves.</span></h1>
            <p className="sx-lead mt-6 max-w-[640px] mx-auto">Live charts and prices for crypto, stocks, indices, currencies and commodities, side by side, on any screen.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link to="/signup" className="sx-btn sx-btn-primary">Open the charts<ArrowRight className="w-4 h-4" /></Link>
              <Link to="/explore/markets" className="sx-btn sx-btn-ghost">Explore markets</Link>
            </div>
            <div className="mt-10 flex flex-wrap justify-center gap-2">
              {[['BTC', btc?.price, btc?.change], ['S&P 500', q('US500')?.price, q('US500')?.change], ['Gold', q('XAU/USD')?.price, q('XAU/USD')?.change], ['EUR/USD', q('EUR/USD')?.price, q('EUR/USD')?.change], ['Nikkei', q('JP225')?.price, q('JP225')?.change]].map(([k, p, c]) => (
                <span key={k} className="sx-chip !h-8 !px-3"><b className="font-medium text-[var(--text)]">{k}</b>{p ? fmtPrice(p) : '—'}<span className={tone(c)}>{fmtPct(c)}</span></span>
              ))}
            </div>
          </div>
          <div className="mt-14 md:mt-16 max-w-[1180px] mx-auto">
            <div className="hidden md:block"><CandleChart height={520} /></div>
            <div className="md:hidden"><CandleChart height={400} compact /></div>
          </div>
        </div>
      </section>

      {/* ---------------- Earth story ---------------- */}
      <EarthStory quotes={mk.data} crypto={crypto.data} />

      {/* ---------------- right now ---------------- */}
      <section className="sx-section">
        <div className="sx-wrap">
          <SectionHead eyebrow="Right now" title={<>What the market is <span className="sx-grad">doing right now.</span></>} lead="Live readings that refresh on their own. No sign-in needed to look." />
          <div className="grid gap-4 lg:grid-cols-3">
            <article className="sx-panel p-5 md:p-6 lg:col-span-2 sx-reveal">
              <div className="flex items-center justify-between mb-4"><p className="text-[14px] font-medium flex items-center gap-2"><Flame className="w-4 h-4 text-[#f5a524]" />Crypto heatmap · 24h</p><Link to="/explore/crypto" className="text-[12px] sx-muted hover:text-white inline-flex items-center gap-1">Open<ArrowUpRight className="w-3.5 h-3.5" /></Link></div>
              {heat.length ? <Heatmap items={heat} /> : <div className="sx-skel h-[260px]" />}
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal">
              <p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Activity className="w-4 h-4 text-[#22d3ee]" />Order book depth · BTC/USDT</p>
              <DepthChart />
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal">
              <p className="text-[14px] font-medium mb-4">Top movers · 24h</p>
              <div className="grid grid-cols-2 gap-5">
                {[['Rising', movers.up], ['Falling', movers.down]].map(([label, rows]) => (
                  <div key={label}>
                    <p className="text-[11px] sx-mono sx-dim uppercase tracking-[.08em] mb-2">{label}</p>
                    <ul className="space-y-2">
                      {rows.map((r) => <li key={r.base} className="flex justify-between text-[13px]"><span className="sx-mono">{r.base}</span><span className={`sx-mono ${tone(r.change)}`}>{fmtPct(r.change)}</span></li>)}
                      {!rows.length && Array.from({ length: 5 }).map((_, i) => <li key={i} className="sx-skel h-4" />)}
                    </ul>
                  </div>
                ))}
              </div>
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal">
              <p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Gauge className="w-4 h-4 text-[#a78bfa]" />Momentum</p>
              <Momentum />
            </article>
            <article className="sx-panel p-5 md:p-6 sx-reveal">
              <p className="text-[14px] font-medium flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-[#16c784]" />Sessions · local time</p>
              <SessionClock status={status} />
            </article>
          </div>
        </div>
      </section>

      {/* ---------------- every market ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <SectionHead eyebrow="Markets" title={<>Every market, <span className="sx-grad">one screen.</span></>} action={<Link to="/explore/markets" className="sx-btn sx-btn-ghost">See all markets<ArrowRight className="w-4 h-4" /></Link>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MARKETS.map(({ to, icon: Icon, title, text, live }, i) => {
              const lq = live?.crypto ? crypto.data?.bySymbol?.[live.crypto] : live?.m ? q(live.m) : null;
              return (
                <Link key={to} to={to} className="sx-panel sx-card-hover p-5 sx-reveal group" style={{ transitionDelay: `${(i % 4) * 60}ms` }}>
                  <div className="flex items-center justify-between"><span className="sx-icon-box"><Icon className="w-[18px] h-[18px]" strokeWidth={1.8} /></span><ArrowUpRight className="w-4 h-4 sx-dim group-hover:text-white transition" /></div>
                  <p className="text-[16px] font-medium mt-5">{title}</p>
                  <p className="text-[13px] sx-muted mt-1.5 leading-relaxed">{text}</p>
                  {live && <p className="mt-4 text-[12px] sx-mono sx-muted">{live.label} <span className="text-[var(--text)]">{lq ? fmtPrice(lq.price) : '—'}</span> <span className={tone(lq?.change)}>{fmtPct(lq?.change)}</span></p>}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- products ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <SectionHead eyebrow="Products" title={<>More ways to <span className="sx-grad">take part.</span></>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTS.map(({ to, icon: Icon, title, text }, i) => (
              <Link key={to} to={to} className="sx-panel sx-card-hover p-6 sx-reveal group" style={{ transitionDelay: `${i * 60}ms` }}>
                <span className="sx-icon-box"><Icon className="w-[18px] h-[18px]" strokeWidth={1.8} /></span>
                <p className="text-[17px] font-medium mt-6">{title}</p>
                <p className="text-[13px] sx-muted mt-2 leading-relaxed">{text}</p>
                <p className="mt-6 text-[13px] inline-flex items-center gap-1.5 text-[#8fb6ff] group-hover:gap-2.5 transition-all">Learn more<ArrowRight className="w-3.5 h-3.5" /></p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- help ---------------- */}
      {faq.data?.length > 0 && (
        <section className="sx-section !pt-0">
          <div className="sx-wrap">
            <SectionHead eyebrow="Help Center" title="Good to know." action={<Link to="/help" className="sx-btn sx-btn-ghost">Visit the Help Center<ArrowUpRight className="w-4 h-4" /></Link>} />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{faq.data.slice(0, 6).map((c, i) => <HelpCategoryCard key={c.id} c={c} i={i} />)}</div>
          </div>
        </section>
      )}

      {/* ---------------- closing ---------------- */}
      <section className="sx-section !pt-0">
        <div className="sx-wrap">
          <div className="relative overflow-hidden sx-panel-solid px-6 py-16 md:py-24 text-center sx-reveal">
            <div className="absolute inset-0 sx-gridbg opacity-60" aria-hidden="true" />
            <div className="sx-glow w-[520px] h-[520px] -bottom-72 left-1/2 -translate-x-1/2" aria-hidden="true" />
            <div className="relative">
              <h2 className="sx-h2 max-w-[16ch] mx-auto">Your screen for <span className="sx-grad">every market.</span></h2>
              <p className="sx-lead mt-5 max-w-[520px] mx-auto">Create a free account in a couple of minutes and open the charts.</p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link to="/signup" className="sx-btn sx-btn-primary">Get started<ArrowRight className="w-4 h-4" /></Link>
                <Link to="/auth" className="sx-btn sx-btn-ghost">Log in</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
