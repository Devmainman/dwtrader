// Public product pages (/explore/copy-trading, /bots, /staking, /real-estate). Each shows how the
// product works and the offers as the admin set them up: terms only, no performance claims.
import { Link } from 'react-router-dom';
import { ArrowRight, Users, Bot, Lock, Building2, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import SiteShell from './chrome';
import { usePoll, loadTraders, loadBots, loadStaking, loadRealEstate, fmtMoney, coinIcon } from './data';
import { PageHero, Logo, Empty, SkeletonRows } from './ui';
import { STATIC_BASE_URL } from '../api/config';

const fileUrl = (p) => (!p ? '' : /^(https?:|data:)/.test(p) ? p : `${STATIC_BASE_URL}${p.startsWith('/') ? '' : '/'}${p}`);

function Steps({ items }) {
  return (
    <ol className="grid gap-3 md:grid-cols-4">
      {items.map(([t, d], i) => (
        <li key={t} className="sx-panel p-5 sx-reveal" style={{ transitionDelay: `${i * 70}ms` }}>
          <span className="sx-mono text-[12px] text-[var(--accent)]">{String(i + 1).padStart(2, '0')}</span>
          <p className="font-medium mt-3">{t}</p>
          <p className="text-[13px] sx-muted mt-1.5 leading-relaxed">{d}</p>
        </li>
      ))}
    </ol>
  );
}

const Term = ({ k, v }) => (<div><p className="text-[11px] sx-mono uppercase tracking-[.08em] sx-dim">{k}</p><p className="mt-1.5 text-[14px] sx-mono">{v}</p></div>);

function ProductLayout({ eyebrow, title, lead, steps, children, icon: Icon, revealKey }) {
  return (
    <SiteShell revealKey={revealKey}>
      <PageHero eyebrow={eyebrow} title={title} lead={lead} crumbs={[{ label: 'Products' }, { label: eyebrow }]}
        aside={<div className="hidden lg:flex justify-end"><span className="w-28 h-28 rounded-[28px] grid place-items-center bg-[rgba(255,107,44,.08)] border border-[rgba(255,107,44,.25)] text-[var(--accent-2)]"><Icon className="w-12 h-12" strokeWidth={1.4} /></span></div>}>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/signup" className="sx-btn sx-btn-primary">Get started<ArrowRight className="w-4 h-4" /></Link><Link to="/auth" className="sx-btn sx-btn-ghost">Log in</Link></div>
      </PageHero>
      <section className="pb-14"><div className="sx-wrap"><p className="sx-eyebrow mb-5">How it works</p><Steps items={steps} /></div></section>
      <section className="pb-24"><div className="sx-wrap">{children}</div></section>
    </SiteShell>
  );
}

const Loading = () => <div className="sx-panel-solid"><SkeletonRows rows={4} cols={3} /></div>;

/* ------------------------------ copy trading ------------------------------ */

function CopyTradingPage() {
  const { data, loading, error } = usePoll(loadTraders, 60000);
  const list = data?.traders || [];
  return (
    <ProductLayout icon={Users} eyebrow="Copy trading" revealKey={list.length}
      title="Follow an expert’s positions." lead="Choose an expert trader, set an amount, and each position they open is mirrored in your account automatically, in proportion."
      steps={[['Pick an expert', 'Compare traders by the markets they trade, their style and their terms.'], ['Set an amount', 'Decide how much of your balance follows them, from their minimum.'], ['Positions are mirrored', 'Each trade they open or close is copied into your account.'], ['Stop any time', 'Pause, add funds or stop; stopping closes open copied positions at the current price.']]}>
      <div className="flex items-end justify-between gap-4 mb-6"><h2 className="sx-h3">Experts you can copy</h2>{list.length > 0 && <p className="text-[13px] sx-muted">{list.length} experts</p>}</div>
      {loading && !list.length ? <Loading /> : !list.length ? <div className="sx-panel-solid"><Empty offline={!!error} title={error ? 'Unavailable right now' : 'No experts listed yet'} text="Check back soon." /></div> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t, i) => (
            <article key={t.id} className="sx-panel sx-card-hover p-5 sx-reveal" style={{ transitionDelay: `${(i % 3) * 60}ms` }}>
              <div className="flex items-center gap-3">
                <Logo src={fileUrl(t.avatar)} label={t.username} size={44} />
                <div className="min-w-0">
                  <p className="font-medium truncate flex items-center gap-1.5">{t.username}{t.badge && t.badge !== 'none' && <CheckCircle2 className={`w-4 h-4 ${t.badge === 'gold' ? 'text-[#f5a524]' : 'text-[var(--accent)]'}`} />}</p>
                  <p className="text-[12px] sx-dim truncate">{[t.fullName, t.country].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4">{[...t.markets, ...t.styles].slice(0, 5).map((m) => <span key={m} className="sx-chip capitalize">{m}</span>)}</div>
              <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[var(--line)]">
                <Term k="Profit share" v={`${t.profitShare}%`} />
                <Term k="Minimum" v={fmtMoney(t.minCopy, data.currency)} />
              </div>
              <p className={`mt-4 text-[12px] ${t.accepting ? 'sx-up' : 'sx-dim'}`}>{t.accepting ? 'Accepting new copiers' : 'Not accepting copiers right now'}</p>
            </article>
          ))}
        </div>
      )}
      <p className="text-[12px] sx-dim mt-6">Each expert’s full trading record is shown inside your account after you sign up. Copying carries risk: positions can lose money.</p>
    </ProductLayout>
  );
}

/* ------------------------------ bots ------------------------------ */

const every = (m) => (m % 1440 === 0 ? `${m / 1440} day${m / 1440 > 1 ? 's' : ''}` : m % 60 === 0 ? `${m / 60} hour${m / 60 > 1 ? 's' : ''}` : `${m} min`);

function BotsPage() {
  const { data, loading, error } = usePoll(loadBots, 60000);
  const list = data?.bots || [];
  return (
    <ProductLayout icon={Bot} eyebrow="Bots" revealKey={list.length}
      title="Strategies that run on a schedule." lead="A bot trades on its own at a set interval, using the strategy and markets it was built for, until it reaches its trade limit."
      steps={[['Choose a bot', 'Each bot lists its strategy, markets, schedule and trade limit.'], ['Allocate funds', 'Give it at least its minimum allocation from your balance.'], ['It trades for you', 'The bot places trades at its interval and reports each one to you.'], ['See every trade', 'Every trade and result appears in your account as it happens.']]}>
      <h2 className="sx-h3 mb-6">Available bots</h2>
      {loading && !list.length ? <Loading /> : !list.length ? <div className="sx-panel-solid"><Empty offline={!!error} title={error ? 'Unavailable right now' : 'No bots available right now'} text="New bots appear here as soon as they are available." /></div> : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {list.map((b, i) => (
            <article key={b.name} className="sx-panel sx-card-hover p-6 sx-reveal flex flex-col" style={{ transitionDelay: `${(i % 3) * 60}ms` }}>
              <div className="flex items-center justify-between"><span className="sx-icon-box"><Bot className="w-[18px] h-[18px]" /></span><span className="sx-chip">{b.strategy}</span></div>
              <p className="text-[18px] font-medium mt-5">{b.name}</p>
              {b.description && <p className="text-[13px] sx-muted mt-2 leading-relaxed">{b.description}</p>}
              <div className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-[var(--line)]">
                <Term k="Price" v={fmtMoney(b.price, data.currency, 2)} />
                <Term k="Minimum allocation" v={fmtMoney(b.minAllocation, data.currency)} />
                <Term k="Trades" v={`${b.tradeLimit} in total`} />
                <Term k="Trades every" v={every(b.tradeIntervalMinutes)} />
              </div>
              {b.markets?.length > 0 && <div className="flex flex-wrap gap-1.5 mt-5">{b.markets.map((m) => <span key={m} className="sx-chip">{m}</span>)}</div>}
            </article>
          ))}
        </div>
      )}
      <p className="text-[12px] sx-dim mt-6">Automated trading carries risk; a bot can lose money.</p>
    </ProductLayout>
  );
}

/* ------------------------------ staking ------------------------------ */

const CYCLE = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

function StakingPage() {
  const { data, loading, error } = usePoll(loadStaking, 60000);
  const list = data?.plans || [];
  return (
    <ProductLayout icon={Lock} eyebrow="Staking" revealKey={list.length}
      title="Lock coins, receive rewards." lead="Stake a supported coin for its term and rewards are paid to you on a regular cycle at the stated yearly rate."
      steps={[['Pick a coin', 'Each plan shows its rate, reward cycle, lock period and limits.'], ['Stake an amount', 'Stake between the plan’s minimum and maximum.'], ['Rewards on a cycle', 'Rewards are added daily, weekly or monthly, depending on the plan.'], ['Unstake', 'Flexible plans can be ended any time; locked plans at the end of the term.']]}>
      <h2 className="sx-h3 mb-6">Staking plans</h2>
      {loading && !list.length ? <Loading /> : !list.length ? <div className="sx-panel-solid"><Empty offline={!!error} title={error ? 'Unavailable right now' : 'No staking plans right now'} /></div> : (
        <div className="sx-panel-solid overflow-hidden">
          <div className="sx-table-wrap">
            <table className="sx-table">
              <thead><tr><th>Coin</th><th className="r">Rate (yearly)</th><th>Rewards</th><th>Lock</th><th className="r max-md:hidden">Minimum</th><th className="r max-md:hidden">Maximum</th><th className="max-md:hidden">Early exit</th></tr></thead>
              <tbody>
                {list.map((p) => {
                  const cap = p.capacity > 0 ? Math.min(100, (p.totalStaked / p.capacity) * 100) : null;
                  return (
                    <tr key={`${p.asset}-${p.lockDays}`}>
                      <td><span className="flex items-center gap-3"><Logo src={p.icon ? fileUrl(p.icon) : coinIcon(p.asset)} label={p.asset} /><span><span className="block font-medium">{p.name}</span><span className="block text-[12px] sx-dim sx-mono">{p.asset}{cap != null ? ` · ${cap.toFixed(0)}% filled` : ''}</span></span></span></td>
                      <td className="r sx-num sx-up">{p.apy}%</td>
                      <td>{CYCLE[p.cycle] || p.cycle}</td>
                      <td>{p.lockDays > 0 ? `${p.lockDays} days` : <span className="sx-chip sx-chip-on">Flexible</span>}</td>
                      <td className="r sx-mono sx-muted max-md:hidden">{p.minAmount} {p.asset}</td>
                      <td className="r sx-mono sx-muted max-md:hidden">{p.maxAmount} {p.asset}</td>
                      <td className="max-md:hidden sx-muted text-[13px]">{p.lockDays > 0 ? (p.allowEarlyUnstake ? `Allowed, ${p.earlyUnstakePenaltyPercent}% fee` : 'Not allowed') : 'Any time'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <p className="text-[12px] sx-dim mt-6">Rates are set per plan and can change for new stakes. Coin prices move, so the value of staked coins can go down as well as up.</p>
    </ProductLayout>
  );
}

/* ------------------------------ real estate ------------------------------ */

function RealEstatePage() {
  const { data, loading, error } = usePoll(loadRealEstate, 120000);
  const list = data?.projects || [];
  return (
    <ProductLayout icon={Building2} eyebrow="Real estate" revealKey={list.length}
      title="Property projects, in full detail." lead="Browse property projects with their location, type, minimum, term and funding progress laid out before you decide anything."
      steps={[['Browse projects', 'See each project’s location, type, sponsor and terms.'], ['Check the terms', 'Minimum amount, target and term are shown up front.'], ['Take part', 'Join an open project from your balance, from its minimum.'], ['Follow it', 'Track the project’s progress inside your account.']]}>
      <h2 className="sx-h3 mb-6">Projects</h2>
      {loading && !list.length ? <Loading /> : !list.length ? <div className="sx-panel-solid"><Empty offline={!!error} title={error ? 'Unavailable right now' : 'No projects listed right now'} /></div> : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => {
            const funded = p.fundingTarget > 0 ? Math.min(100, (p.amountRaised / p.fundingTarget) * 100) : 0;
            return (
              <article key={p.slug || p.title} className="sx-panel sx-card-hover overflow-hidden sx-reveal flex flex-col" style={{ transitionDelay: `${(i % 3) * 60}ms` }}>
                <div className="relative aspect-[16/10] bg-[var(--panel2)]">
                  {p.image ? <img src={fileUrl(p.image)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center"><Building2 className="w-10 h-10 sx-dim" /></div>}
                  <span className={`absolute top-3 left-3 sx-chip !bg-[rgba(6,8,12,.75)] backdrop-blur ${p.status === 'open' ? 'sx-up' : ''}`}>{p.status === 'open' ? 'Open' : 'Closed'}</span>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <p className="text-[17px] font-medium">{p.title}</p>
                  <p className="text-[12px] sx-dim mt-1 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{[p.location?.city, p.location?.country].filter(Boolean).join(', ') || '—'}{p.propertyType ? ` · ${p.propertyType}` : ''}</p>
                  {p.summary && <p className="text-[13px] sx-muted mt-3 leading-relaxed">{p.summary}</p>}
                  <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-[var(--line)]">
                    <Term k="Minimum" v={fmtMoney(p.minimumInvestment, data.currency)} />
                    <Term k="Target" v={`${p.roi}%`} />
                    <Term k="Term" v={<span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{p.durationMonths} mo</span>} />
                  </div>
                  <div className="mt-auto pt-5">
                    <div className="flex justify-between text-[12px] sx-mono sx-muted"><span>{fmtMoney(p.amountRaised, data.currency)} of {fmtMoney(p.fundingTarget, data.currency)}</span><span>{funded.toFixed(0)}%</span></div>
                    <div className="h-1.5 rounded-full bg-[rgba(148,163,184,.15)] mt-2 overflow-hidden"><div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${funded}%` }} /></div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="text-[12px] sx-dim mt-6">The target is the project’s stated total over its term, not a guarantee. Property projects carry risk and money is committed for the term.</p>
    </ProductLayout>
  );
}

export default function ProductPage({ slug }) {
  switch (slug) {
    case 'copy-trading': return <CopyTradingPage />;
    case 'bots': return <BotsPage />;
    case 'staking': return <StakingPage />;
    case 'real-estate': return <RealEstatePage />;
    default: return null;
  }
}
export const PRODUCT_SLUGS = ['copy-trading', 'bots', 'staking', 'real-estate'];
