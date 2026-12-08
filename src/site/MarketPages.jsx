// Public market pages (/explore/...): overview, crypto, crypto coins, CEX pairs, stocks, ETFs,
// indices, commodities and bonds. Live data only; tables refresh on their own.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import SiteShell from './chrome';
import {
  usePoll, useCryptoTickers, loadCexPairs, loadCategory, loadStocks, loadCoins, loadLandingMarkets,
  fmtPrice, fmtPct, fmtCompact, tone, coinIcon
} from './data';
import { PageHero, StatRow, MarketTable, Heatmap, ChangePill, RangeBar, Logo, SectionHead } from './ui';

const CTA = ({ title = 'See these markets on the charts.', text = 'Create a free account to open full charts and follow every market from one screen.' }) => (
  <section className="sx-section !pt-4">
    <div className="sx-wrap">
      <div className="relative overflow-hidden sx-panel-solid p-8 md:p-12 flex flex-col md:flex-row md:items-center gap-6 justify-between sx-reveal">
        <div className="absolute inset-0 sx-gridbg opacity-50" aria-hidden="true" />
        <div className="relative max-w-[560px]"><h2 className="sx-h3 !text-[clamp(22px,2.6vw,32px)]">{title}</h2><p className="sx-muted mt-3 text-[14px] leading-relaxed">{text}</p></div>
        <div className="relative flex gap-3 shrink-0"><Link to="/signup" className="sx-btn sx-btn-primary">Get started<ArrowRight className="w-4 h-4" /></Link><Link to="/auth" className="sx-btn sx-btn-ghost">Log in</Link></div>
      </div>
    </div>
  </section>
);

const Status = ({ open }) => (open == null ? <span className="sx-dim">—</span> : (
  <span className="inline-flex items-center gap-2 text-[12px] sx-muted"><span className={`sx-live ${open ? '' : 'is-off'}`} />{open ? 'Open' : 'Closed'}</span>
));

const nameCell = (title, sub, logo) => (
  <span className="flex items-center gap-3 min-w-0">
    {logo}
    <span className="min-w-0"><span className="block font-medium truncate max-w-[220px]">{title}</span>{sub && <span className="block text-[12px] sx-dim sx-mono truncate max-w-[220px]">{sub}</span>}</span>
  </span>
);

/* ------------------------------ catalog categories ------------------------------ */

const CATEGORY_COPY = {
  etfs: { eyebrow: 'ETFs', title: 'Exchange-traded funds, live.', lead: 'Funds that track indices, sectors, bonds and gold, priced as their markets trade.' },
  indices: { eyebrow: 'Indices', title: 'The world’s benchmarks.', lead: 'The S&P 500, Nasdaq 100, Dow, FTSE 100, DAX, CAC, Euro Stoxx, Nikkei and Hang Seng in one table.' },
  commodities: { eyebrow: 'Commodities', title: 'Metals, energy and crops.', lead: 'Gold, silver and platinum, crude oil and natural gas, copper, corn, wheat and coffee.' },
  bonds: { eyebrow: 'Bonds', title: 'Treasury notes, bonds and bills.', lead: 'US Treasury futures across the curve and the most-traded bond funds.' },
  forex: { eyebrow: 'Forex', title: 'Currency pairs, live.', lead: 'The major and cross pairs, quoted as they trade around the clock on weekdays.' },
  futures: { eyebrow: 'Futures', title: 'Index, currency, commodity and crypto futures.', lead: 'The most-watched futures contracts, priced live.' }
};

function CategoryPage({ category }) {
  const { data, error, loading } = usePoll(() => loadCategory(category), 20000, [category]);
  const rows = data?.rows || [];
  const c = CATEGORY_COPY[category];
  const priced = rows.filter((r) => r.price > 0);
  const best = [...priced].sort((a, b) => (b.change ?? -1e9) - (a.change ?? -1e9))[0];
  const worst = [...priced].sort((a, b) => (a.change ?? 1e9) - (b.change ?? 1e9))[0];
  const openN = rows.filter((r) => r.marketOpen).length;
  return (
    <SiteShell revealKey={rows.length}>
      <PageHero eyebrow={c.eyebrow} title={c.title} lead={c.lead} crumbs={[{ label: 'Markets', to: '/explore/markets' }, { label: c.eyebrow }]} />
      <section className="pb-20">
        <div className="sx-wrap space-y-6">
          <StatRow items={[
            ['Markets', rows.length || '—'],
            ['Open now', rows.length ? `${openN} of ${rows.length}` : '—'],
            ['Best today', best ? `${best.symbol} ${fmtPct(best.change)}` : '—', tone(best?.change)],
            ['Weakest today', worst ? `${worst.symbol} ${fmtPct(worst.change)}` : '—', tone(worst?.change)]
          ]} />
          <MarketTable
            rows={rows} loading={loading} error={error} initialSort={{ key: 'change', dir: 'desc' }}
            columns={[
              { key: 'name', label: 'Market', sort: (r) => r.name, render: (r) => nameCell(r.name, r.symbol) },
              { key: 'price', label: 'Price', align: 'right', sort: (r) => r.price, render: (r) => <span className="sx-num">{fmtPrice(r.price)} <span className="sx-dim text-[11px]">{r.currency}</span></span> },
              { key: 'change', label: '24h', align: 'right', sort: (r) => r.change, render: (r) => <ChangePill v={r.change} /> },
              { key: 'range', label: 'Day range', hideSm: true, render: (r) => <span className="flex items-center gap-3 sx-mono text-[12px] sx-dim"><span>{fmtPrice(r.low)}</span><RangeBar low={r.low} high={r.high} price={r.price} /><span>{fmtPrice(r.high)}</span></span> },
              { key: 'status', label: 'Market', hideSm: true, sort: (r) => (r.marketOpen ? 1 : 0), render: (r) => <Status open={r.marketOpen} /> }
            ]}
          />
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

/* ------------------------------ stocks ------------------------------ */

function StocksPage() {
  const { data, error, loading } = usePoll(loadStocks, 30000);
  const rows = data?.rows || [];
  const [sector, setSector] = useState('');
  const sectors = useMemo(() => [...new Set(rows.map((r) => r.sector).filter(Boolean))].sort(), [rows]);
  const shown = sector ? rows.filter((r) => r.sector === sector) : rows;
  const up = rows.filter((r) => r.change > 0).length;
  const heat = shown.slice(0, 30).map((r, i) => ({ k: r.symbol, label: r.symbol, change: r.change, big: i < 2 && !sector }));
  return (
    <SiteShell revealKey={rows.length}>
      <PageHero eyebrow="Stocks" title="Listed companies, live." lead="The companies on our stock list, with today’s price, move, range and size." crumbs={[{ label: 'Markets', to: '/explore/markets' }, { label: 'Stocks' }]} />
      <section className="pb-20">
        <div className="sx-wrap space-y-6">
          <StatRow items={[['Companies', rows.length || '—'], ['Up today', rows.length ? `${up} of ${rows.length}` : '—', 'sx-up'], ['Sectors', sectors.length || '—'], ['Largest', rows[0] ? rows[0].symbol : '—']]} />
          {heat.length > 0 && <div className="sx-panel p-4 md:p-5 sx-reveal"><Heatmap items={heat} /></div>}
          <MarketTable
            rows={shown} loading={loading} error={error} initialSort={{ key: 'cap', dir: 'desc' }}
            toolbar={sectors.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto sx-noscroll">
                <button type="button" className={`sx-chip ${!sector ? 'sx-chip-on' : ''}`} onClick={() => setSector('')}>All</button>
                {sectors.map((s) => <button key={s} type="button" className={`sx-chip shrink-0 ${sector === s ? 'sx-chip-on' : ''}`} onClick={() => setSector(s)}>{s}</button>)}
              </div>
            )}
            columns={[
              { key: 'name', label: 'Company', sort: (r) => r.name, render: (r) => nameCell(r.name, `${r.symbol} · ${r.exchange}`, <Logo src={r.logo} label={r.symbol} />) },
              { key: 'price', label: 'Price', align: 'right', sort: (r) => r.price, render: (r) => <span className="sx-num">{fmtPrice(r.price)}</span> },
              { key: 'change', label: 'Today', align: 'right', sort: (r) => r.change, render: (r) => <ChangePill v={r.change} /> },
              { key: 'range', label: 'Day range', hideSm: true, render: (r) => <RangeBar low={r.low} high={r.high} price={r.price} /> },
              { key: 'cap', label: 'Market cap', align: 'right', hideSm: true, sort: (r) => r.marketCap, render: (r) => <span className="sx-mono sx-muted">{fmtCompact(r.marketCap, r.currency)}</span> },
              { key: 'sector', label: 'Sector', hideSm: true, render: (r) => <span className="sx-chip">{r.sector}</span> }
            ]}
          />
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

/* ------------------------------ crypto ------------------------------ */

function CryptoPage() {
  const { data, error, loading } = useCryptoTickers(15000);
  const list = data?.list || [];
  const vol = list.reduce((s, r) => s + r.volume, 0);
  const btcShare = vol && data?.bySymbol?.BTC ? (data.bySymbol.BTC.volume / vol) * 100 : null;
  const top = list.slice(0, 100);
  const up = top.filter((r) => r.change > 0).length;
  const heat = list.slice(0, 40).map((r, i) => ({ k: r.base, label: r.base, change: r.change, big: i < 2 }));
  const gainers = [...top].sort((a, b) => b.change - a.change).slice(0, 6);
  const losers = [...top].sort((a, b) => a.change - b.change).slice(0, 6);
  return (
    <SiteShell revealKey={list.length}>
      <PageHero eyebrow="Crypto" title="The crypto market, live." lead="What’s moving, how much is trading and where the volume is, refreshed every few seconds." crumbs={[{ label: 'Markets', to: '/explore/markets' }, { label: 'Crypto' }]} />
      <section className="pb-20">
        <div className="sx-wrap space-y-6">
          <StatRow items={[['24h volume (USDT pairs)', vol ? fmtCompact(vol, 'USD') : '—'], ['Coins tracked', list.length || '—'], ['Up in top 100', top.length ? `${up} of ${top.length}` : '—', up >= top.length / 2 ? 'sx-up' : 'sx-down'], ['BTC share of volume', btcShare ? `${btcShare.toFixed(1)}%` : '—']]} />
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
            <div className="sx-panel p-4 md:p-5 sx-reveal">{heat.length ? <Heatmap items={heat} /> : <div className="sx-skel h-[300px]" />}</div>
            <div className="sx-panel p-5 sx-reveal grid grid-cols-2 lg:grid-cols-1 gap-6">
              {[['Top risers', gainers], ['Top fallers', losers]].map(([t, rows]) => (
                <div key={t}><p className="text-[11px] sx-mono sx-dim uppercase tracking-[.08em] mb-3">{t}</p>
                  <ul className="space-y-2.5">{rows.map((r) => <li key={r.base} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><Logo src={coinIcon(r.base)} label={r.base} size={20} />{r.base}</span><span className={`sx-mono ${tone(r.change)}`}>{fmtPct(r.change)}</span></li>)}</ul>
                </div>
              ))}
            </div>
          </div>
          <MarketTable
            rows={top} loading={loading} error={error} rowKey={(r) => r.base} searchText={(r) => r.base} initialSort={{ key: 'volume', dir: 'desc' }}
            columns={[
              { key: 'base', label: 'Coin', sort: (r) => r.base, render: (r) => nameCell(r.base, `${r.base}/USDT`, <Logo src={coinIcon(r.base)} label={r.base} />) },
              { key: 'price', label: 'Price', align: 'right', sort: (r) => r.price, render: (r) => <span className="sx-num">{fmtPrice(r.price)}</span> },
              { key: 'change', label: '24h', align: 'right', sort: (r) => r.change, render: (r) => <ChangePill v={r.change} /> },
              { key: 'range', label: '24h range', hideSm: true, render: (r) => <RangeBar low={r.low} high={r.high} price={r.price} /> },
              { key: 'volume', label: 'Volume', align: 'right', sort: (r) => r.volume, render: (r) => <span className="sx-mono sx-muted">{fmtCompact(r.volume, 'USD')}</span> },
              { key: 'trades', label: 'Trades', align: 'right', hideSm: true, sort: (r) => r.trades, render: (r) => <span className="sx-mono sx-dim">{fmtCompact(r.trades)}</span> }
            ]}
          />
          <p className="text-[12px] sx-dim">Crypto prices are from a major exchange’s public market data, against USDT.</p>
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

function CoinsPage() {
  const { data, error, loading } = useCryptoTickers(20000);
  const coins = usePoll(loadCoins, 0);
  const supported = useMemo(() => new Set((coins.data?.coins || []).map((c) => c.symbol)), [coins.data]);
  const [onlyHere, setOnlyHere] = useState(false);
  const list = data?.list || [];
  const rows = onlyHere ? list.filter((r) => supported.has(r.base)) : list;
  return (
    <SiteShell revealKey={list.length}>
      <PageHero eyebrow="Crypto coins" title="Every coin, one table." lead="Price, 24-hour move, range and volume for every coin traded against USDT. Coins you can deposit here are marked." crumbs={[{ label: 'Markets', to: '/explore/markets' }, { label: 'Crypto coins' }]} />
      <section className="pb-20">
        <div className="sx-wrap space-y-6">
          <StatRow items={[['Coins', list.length || '—'], ['Supported here', supported.size || '—'], ['Up 24h', list.length ? list.filter((r) => r.change > 0).length : '—', 'sx-up'], ['Down 24h', list.length ? list.filter((r) => r.change < 0).length : '—', 'sx-down']]} />
          <MarketTable
            rows={rows} loading={loading} error={error} rowKey={(r) => r.base} searchText={(r) => r.base} pageSize={60} initialSort={{ key: 'volume', dir: 'desc' }}
            toolbar={supported.size > 0 && (
              <div className="flex gap-1.5">
                <button type="button" className={`sx-chip ${!onlyHere ? 'sx-chip-on' : ''}`} onClick={() => setOnlyHere(false)}>All coins</button>
                <button type="button" className={`sx-chip ${onlyHere ? 'sx-chip-on' : ''}`} onClick={() => setOnlyHere(true)}>Supported here</button>
              </div>
            )}
            columns={[
              { key: 'base', label: 'Coin', sort: (r) => r.base, render: (r) => nameCell(<span className="flex items-center gap-2">{r.base}{supported.has(r.base) && <span className="sx-chip !h-5 !px-2 !text-[10px] sx-chip-on">Supported</span>}</span>, `${r.base}/USDT`, <Logo src={coinIcon(r.base)} label={r.base} />) },
              { key: 'price', label: 'Price', align: 'right', sort: (r) => r.price, render: (r) => <span className="sx-num">{fmtPrice(r.price)}</span> },
              { key: 'change', label: '24h', align: 'right', sort: (r) => r.change, render: (r) => <ChangePill v={r.change} /> },
              { key: 'high', label: '24h high', align: 'right', hideSm: true, sort: (r) => r.high, render: (r) => <span className="sx-mono sx-muted">{fmtPrice(r.high)}</span> },
              { key: 'low', label: '24h low', align: 'right', hideSm: true, sort: (r) => r.low, render: (r) => <span className="sx-mono sx-muted">{fmtPrice(r.low)}</span> },
              { key: 'volume', label: 'Volume', align: 'right', sort: (r) => r.volume, render: (r) => <span className="sx-mono sx-muted">{fmtCompact(r.volume, 'USD')}</span> }
            ]}
          />
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

function CexPairsPage() {
  const { data, error, loading } = usePoll(loadCexPairs, 30000);
  const [quote, setQuote] = useState('USDT');
  const rows = data?.rows || [];
  const quotes = useMemo(() => {
    const vol = {};
    rows.forEach((r) => { vol[r.quote] = (vol[r.quote] || 0) + 1; });
    return Object.entries(vol).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([q]) => q);
  }, [rows]);
  const shown = quote ? rows.filter((r) => r.quote === quote) : rows;
  return (
    <SiteShell revealKey={rows.length}>
      <PageHero eyebrow="CEX pairs" title="Every exchange pair." lead="All spot pairs on a major centralised exchange, across every quote asset: price, move, range, volume, number of trades and spread." crumbs={[{ label: 'Markets', to: '/explore/markets' }, { label: 'CEX pairs' }]} />
      <section className="pb-20">
        <div className="sx-wrap space-y-6">
          <StatRow items={[['Pairs trading', rows.length || '—'], ['Quote assets', data?.quotes?.length || '—'], [`${quote || 'All'} pairs`, shown.length || '—'], ['Most traded', rows[0] ? `${rows[0].base}/${rows[0].quote}` : '—']]} />
          <MarketTable
            rows={shown} loading={loading} error={error} searchText={(r) => `${r.base}${r.quote} ${r.base}/${r.quote}`} pageSize={60} initialSort={{ key: 'trades', dir: 'desc' }}
            toolbar={quotes.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto sx-noscroll">
                <button type="button" className={`sx-chip ${!quote ? 'sx-chip-on' : ''}`} onClick={() => setQuote('')}>All</button>
                {quotes.map((q) => <button key={q} type="button" className={`sx-chip shrink-0 ${quote === q ? 'sx-chip-on' : ''}`} onClick={() => setQuote(q)}>{q}</button>)}
              </div>
            )}
            columns={[
              { key: 'pair', label: 'Pair', sort: (r) => r.symbol, render: (r) => nameCell(<span>{r.base}<span className="sx-dim">/{r.quote}</span></span>, null, <Logo src={coinIcon(r.base)} label={r.base} size={24} />) },
              { key: 'price', label: 'Price', align: 'right', sort: (r) => r.price, render: (r) => <span className="sx-num">{fmtPrice(r.price)}</span> },
              { key: 'change', label: '24h', align: 'right', sort: (r) => r.change, render: (r) => <ChangePill v={r.change} /> },
              { key: 'range', label: '24h range', hideSm: true, render: (r) => <RangeBar low={r.low} high={r.high} price={r.price} /> },
              { key: 'volume', label: 'Volume', align: 'right', sort: (r) => r.volume, render: (r) => <span className="sx-mono sx-muted">{fmtCompact(r.volume)} <span className="sx-dim">{r.quote}</span></span> },
              { key: 'trades', label: 'Trades', align: 'right', hideSm: true, sort: (r) => r.trades, render: (r) => <span className="sx-mono sx-dim">{fmtCompact(r.trades)}</span> },
              { key: 'spread', label: 'Spread', align: 'right', hideSm: true, sort: (r) => r.spread, render: (r) => <span className="sx-mono sx-dim">{r.spread == null ? '—' : `${r.spread.toFixed(3)}%`}</span> }
            ]}
          />
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

/* ------------------------------ overview ------------------------------ */

function OverviewBlock({ title, to, rows, loading, kind }) {
  return (
    <div className="sx-panel-solid overflow-hidden sx-reveal">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
        <p className="font-medium">{title}</p>
        <Link to={to} className="text-[12px] sx-muted hover:text-white inline-flex items-center gap-1">See all<ArrowUpRight className="w-3.5 h-3.5" /></Link>
      </div>
      {loading && !rows.length ? <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="sx-skel h-5" />)}</div> : (
        <ul className="divide-y divide-[var(--line)]">
          {rows.slice(0, 6).map((r) => (
            <li key={r.symbol || r.base} className="flex items-center justify-between gap-3 px-5 py-3 text-[13.5px]">
              <span className="flex items-center gap-2.5 min-w-0">
                {kind === 'crypto' && <Logo src={coinIcon(r.base)} label={r.base} size={20} />}
                {kind === 'stock' && <Logo src={r.logo} label={r.symbol} size={20} />}
                <span className="truncate">{r.name || r.base}</span>
              </span>
              <span className="flex items-center gap-3 shrink-0"><span className="sx-num">{fmtPrice(r.price)}</span><ChangePill v={r.change} /></span>
            </li>
          ))}
          {!rows.length && <li className="px-5 py-8 text-center text-[13px] sx-muted">Unavailable right now</li>}
        </ul>
      )}
    </div>
  );
}

function OverviewPage() {
  const crypto = useCryptoTickers(20000);
  const stocks = usePoll(loadStocks, 30000);
  const cats = {};
  cats.indices = usePoll(() => loadCategory('indices'), 30000);
  cats.forex = usePoll(() => loadCategory('forex'), 30000);
  cats.commodities = usePoll(() => loadCategory('commodities'), 30000);
  cats.etfs = usePoll(() => loadCategory('etfs'), 60000);
  cats.bonds = usePoll(() => loadCategory('bonds'), 60000);
  const mk = usePoll(loadLandingMarkets, 30000);
  const r = (s) => cats[s].data?.rows || [];
  const q = (m) => mk.data?.[m];
  return (
    <SiteShell revealKey={`${crypto.data ? 1 : 0}${stocks.data ? 1 : 0}`}>
      <PageHero eyebrow="Markets overview" title="Every market, at a glance." lead="Crypto, stocks, indices, currencies, commodities, ETFs and bonds, live on one page."
        aside={(
          <div className="grid grid-cols-2 gap-3">
            {[['S&P 500', 'US500'], ['Gold', 'XAU/USD'], ['EUR/USD', 'EUR/USD']].map(([label, m]) => (
              <div key={m} className="sx-panel p-4"><p className="text-[12px] sx-muted">{label}</p><p className="sx-num text-[20px] mt-2">{q(m) ? fmtPrice(q(m).price) : '—'}</p><p className={`sx-mono text-[12px] mt-1 ${tone(q(m)?.change)}`}>{fmtPct(q(m)?.change)}</p></div>
            ))}
            <div className="sx-panel p-4"><p className="text-[12px] sx-muted">Bitcoin</p><p className="sx-num text-[20px] mt-2">{crypto.data?.bySymbol?.BTC ? fmtPrice(crypto.data.bySymbol.BTC.price) : '—'}</p><p className={`sx-mono text-[12px] mt-1 ${tone(crypto.data?.bySymbol?.BTC?.change)}`}>{fmtPct(crypto.data?.bySymbol?.BTC?.change)}</p></div>
          </div>
        )} />
      <section className="pb-20">
        <div className="sx-wrap grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <OverviewBlock title="Crypto" to="/explore/crypto" rows={crypto.data?.list || []} loading={crypto.loading} kind="crypto" />
          <OverviewBlock title="Stocks" to="/explore/stocks" rows={stocks.data?.rows || []} loading={stocks.loading} kind="stock" />
          <OverviewBlock title="Indices" to="/explore/indices" rows={r('indices')} loading={cats.indices.loading} />
          <OverviewBlock title="Currencies" to="/explore/markets" rows={r('forex')} loading={cats.forex.loading} />
          <OverviewBlock title="Commodities" to="/explore/commodities" rows={r('commodities')} loading={cats.commodities.loading} />
          <OverviewBlock title="ETFs" to="/explore/etfs" rows={r('etfs')} loading={cats.etfs.loading} />
          <OverviewBlock title="Bonds" to="/explore/bonds" rows={r('bonds')} loading={cats.bonds.loading} />
          <OverviewBlock title="Exchange pairs" to="/explore/cex-pairs" rows={(crypto.data?.list || []).slice(6)} loading={crypto.loading} kind="crypto" />
        </div>
      </section>
      <CTA />
    </SiteShell>
  );
}

export default function MarketPage({ slug }) {
  switch (slug) {
    case 'markets': return <OverviewPage />;
    case 'crypto': return <CryptoPage />;
    case 'coins': return <CoinsPage />;
    case 'cex-pairs': return <CexPairsPage />;
    case 'stocks': return <StocksPage />;
    case 'etfs': case 'indices': case 'commodities': case 'bonds': return <CategoryPage category={slug} />;
    default: return null;
  }
}
export const MARKET_SLUGS = ['markets', 'crypto', 'coins', 'cex-pairs', 'stocks', 'etfs', 'indices', 'commodities', 'bonds'];
