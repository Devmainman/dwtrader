// The public website's frame: header (with Markets / Products / Company menus and a phone menu),
// optional live ticker tape, footer (all pages, legal, contact details and social links from
// Site Settings). Every public page — home, explore, company, legal, blog and help — uses it.
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown, ArrowUpRight, Menu, X, Globe2, Bitcoin, Coins, Repeat, LineChart, Layers, BarChart3, Gem, Landmark,
  Users, Bot, Lock, Building2, Info, Mail, Gift, LifeBuoy, BookOpen, Send, Instagram, Facebook, Linkedin, Youtube,
  Twitter, Phone, MapPin, MessageCircle
} from 'lucide-react';
import { BrandLogo } from '../lib/useBrand';
import { useSettings, useCryptoTickers, fmtPrice, fmtPct, usePoll, loadLandingMarkets } from './data';
import './site.css';

export const NAV = {
  Markets: [
    { to: '/explore/markets', icon: Globe2, title: 'Markets overview', text: 'Every market we cover, live, on one page' },
    { to: '/explore/crypto', icon: Bitcoin, title: 'Crypto', text: 'The crypto market at a glance: movers and heatmap' },
    { to: '/explore/coins', icon: Coins, title: 'Crypto coins', text: 'Every coin with price, range and volume' },
    { to: '/explore/cex-pairs', icon: Repeat, title: 'CEX pairs', text: 'Exchange trading pairs across all quote assets' },
    { to: '/explore/stocks', icon: LineChart, title: 'Stocks', text: 'Listed companies and their day in numbers' },
    { to: '/explore/etfs', icon: Layers, title: 'ETFs', text: 'Exchange-traded funds, priced live' },
    { to: '/explore/indices', icon: BarChart3, title: 'Indices', text: 'The world’s benchmark indices' },
    { to: '/explore/commodities', icon: Gem, title: 'Commodities', text: 'Metals, energy and crops' },
    { to: '/explore/bonds', icon: Landmark, title: 'Bonds', text: 'Treasury notes, bonds and bills' }
  ],
  Products: [
    { to: '/explore/copy-trading', icon: Users, title: 'Copy trading', text: 'Follow an expert’s positions automatically' },
    { to: '/explore/bots', icon: Bot, title: 'Bots', text: 'Automated strategies that trade on a schedule' },
    { to: '/explore/staking', icon: Lock, title: 'Staking', text: 'Lock coins for a term and receive rewards' },
    { to: '/explore/real-estate', icon: Building2, title: 'Real estate', text: 'Property projects and their terms' }
  ],
  Company: [
    { to: '/about', icon: Info, title: 'About us', text: 'Who we are and what we build' },
    { to: '/contact', icon: Mail, title: 'Contact', text: 'Talk to us' },
    { to: '/refer', icon: Gift, title: 'Refer a friend', text: 'Invite people you know' },
    { to: '/help', icon: LifeBuoy, title: 'Help Center', text: 'Answers to common questions' },
    { to: '/blog', icon: BookOpen, title: 'Blog', text: 'News, guides and market notes' }
  ]
};
export const LEGAL = [
  { to: '/legal/terms', title: 'Terms of service' },
  { to: '/legal/disclaimer', title: 'Disclaimer' },
  { to: '/legal/privacy', title: 'Privacy policy' },
  { to: '/legal/cookies', title: 'Cookies policy' }
];

/** Geist for the public site only (the signed-in app keeps its own font). */
export function useFonts() {
  useEffect(() => {
    const id = 'sx-fonts';
    if (document.getElementById(id)) return;
    const l = document.createElement('link');
    l.id = id; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap';
    document.head.appendChild(l);
  }, []);
}

/** Fades .sx-reveal elements in as they scroll into view (re-scans when `key` changes). */
export function useReveal(key) {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    const t = setTimeout(() => document.querySelectorAll('.sx-reveal:not(.is-in)').forEach((el) => io.observe(el)), 30);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [key]);
}

/* ------------------------------ ticker tape ------------------------------ */

const TAPE_CRYPTO = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'TON'];
const TAPE_MARKETS = ['US500', 'US100', 'UK100', 'GER40', 'JP225', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD', 'WTI/USD'];
const TAPE_NAMES = { US500: 'S&P 500', US100: 'NASDAQ 100', UK100: 'FTSE 100', GER40: 'DAX 40', JP225: 'NIKKEI 225', 'XAU/USD': 'GOLD', 'WTI/USD': 'CRUDE OIL' };

export function TickerTape() {
  const crypto = useCryptoTickers(20000);
  const mk = usePoll(loadLandingMarkets, 30000);
  const items = useMemo(() => {
    const out = [];
    for (const s of TAPE_MARKETS) { const q = mk.data?.[s]; if (q?.price) out.push({ k: s, label: TAPE_NAMES[s] || s, price: q.price, change: q.change }); }
    for (const c of TAPE_CRYPTO) { const q = crypto.data?.bySymbol?.[c]; if (q) out.push({ k: c, label: `${c}USD`, price: q.price, change: q.change }); }
    return out;
  }, [crypto.data, mk.data]);
  if (!items.length) return <div className="sx-tape" aria-hidden="true" />;
  return (
    <div className="sx-tape" aria-label="Live prices">
      <div className="sx-tape-track">
        {[...items, ...items].map((r, i) => (
          <span key={`${r.k}-${i}`} className="sx-tape-item">
            <b>{r.label}</b>{fmtPrice(r.price)}
            <span className={r.change > 0 ? 'sx-up' : r.change < 0 ? 'sx-down' : 'sx-muted'}>{fmtPct(r.change)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ header ------------------------------ */

function MegaMenu({ label, items, open, onOpen, onClose, cols = 2 }) {
  const { pathname } = useLocation();
  const on = items.some((i) => pathname.startsWith(i.to));
  return (
    <div className="relative" onMouseEnter={onOpen} onMouseLeave={onClose}>
      <button type="button" className={`sx-navlink ${open || on ? 'is-on' : ''}`} onClick={() => (open ? onClose() : onOpen())} aria-expanded={open}>
        {label}<ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`sx-mega ${open ? 'is-open' : ''}`} style={cols === 1 ? { width: 'min(360px, 92vw)' } : undefined}>
        <div className={`grid gap-1 ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {items.map(({ to, icon: Icon, title, text }) => (
            <Link key={to} to={to} className="sx-mega-item" onClick={onClose}>
              <span className="sx-icon-box !w-9 !h-9 shrink-0"><Icon className="w-4 h-4" strokeWidth={1.8} /></span>
              <span><b>{title}</b><small>{text}</small></span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SiteHeader({ tape = true, transparent = true }) {
  const [solid, setSolid] = useState(!transparent);
  const [open, setOpen] = useState('');
  const [sheet, setSheet] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => { setSolid(!transparent || window.scrollY > 24); setOpen(''); };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [transparent]);
  useEffect(() => { setSheet(false); setOpen(''); }, [pathname]);
  useEffect(() => { document.body.style.overflow = sheet ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [sheet]);

  return (
    <>
      <header className={`sx-nav ${solid || sheet ? 'is-solid' : ''}`}>
        {tape && <TickerTape />}
        <div className="sx-wrap sx-nav-row">
          <Link to="/" className="flex items-center shrink-0 mr-2" aria-label="Home"><BrandLogo className="w-8 h-8" /></Link>
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
            {Object.entries(NAV).map(([label, items]) => (
              <MegaMenu key={label} label={label} items={items} cols={items.length > 5 ? 2 : 1}
                open={open === label} onOpen={() => setOpen(label)} onClose={() => setOpen((o) => (o === label ? '' : o))} />
            ))}
            <Link to="/help" className="sx-navlink">Help Center</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/auth" className="sx-btn sx-btn-ghost sx-btn-sm max-sm:!hidden">Log in</Link>
            <Link to="/signup" className="sx-btn sx-btn-primary sx-btn-sm">Get started</Link>
            <button type="button" className="sx-burger lg:hidden" onClick={() => setSheet((v) => !v)} aria-label={sheet ? 'Close menu' : 'Open menu'} aria-expanded={sheet}>
              {sheet ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>
      <div className={`sx-sheet ${sheet ? 'is-open' : ''}`} aria-hidden={!sheet}>
        <div className="sx-wrap pt-28 pb-10">
          {Object.entries(NAV).map(([label, items]) => (
            <div key={label}>
              <p className="sx-sheet-group">{label}</p>
              {items.map((i) => <Link key={i.to} to={i.to} className="sx-sheet-link">{i.title}<ArrowUpRight className="w-4 h-4 sx-dim" /></Link>)}
            </div>
          ))}
          <p className="sx-sheet-group">Legal</p>
          {LEGAL.map((i) => <Link key={i.to} to={i.to} className="sx-sheet-link">{i.title}<ArrowUpRight className="w-4 h-4 sx-dim" /></Link>)}
          <div className="grid grid-cols-2 gap-3 mt-10">
            <Link to="/auth" className="sx-btn sx-btn-ghost">Log in</Link>
            <Link to="/signup" className="sx-btn sx-btn-primary">Get started</Link>
          </div>
        </div>
      </div>
    </>
  );
}

/* ------------------------------ footer ------------------------------ */

const SOCIAL_ICONS = { telegram: Send, x: Twitter, instagram: Instagram, facebook: Facebook, linkedin: Linkedin, youtube: Youtube };
const SOCIAL_LABELS = { telegram: 'Telegram', x: 'X', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube' };

export function SiteFooter() {
  const s = useSettings();
  const year = new Date().getFullYear();
  const socials = Object.entries(s.socials || {}).filter(([, url]) => url);
  return (
    <footer className="sx-footer relative z-[2]">
      <div className="sx-wrap pt-16 pb-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div className="max-w-[320px]">
            <Link to="/" aria-label="Home"><BrandLogo className="w-8 h-8" /></Link>
            <p className="sx-muted text-[14px] leading-relaxed mt-5">Live prices, charts and market data for crypto, stocks, ETFs, indices, commodities, bonds and currencies.</p>
            {(s.supportEmail || s.supportPhone || s.supportWhatsapp || s.companyAddress) && (
              <ul className="mt-6 space-y-2.5 text-[13px] sx-muted">
                {s.supportEmail && <li className="flex gap-2.5"><Mail className="w-4 h-4 shrink-0 mt-0.5" /><a href={`mailto:${s.supportEmail}`} className="hover:text-white">{s.supportEmail}</a></li>}
                {s.supportPhone && <li className="flex gap-2.5"><Phone className="w-4 h-4 shrink-0 mt-0.5" /><a href={`tel:${s.supportPhone.replace(/[^\d+]/g, '')}`} className="hover:text-white">{s.supportPhone}</a></li>}
                {s.supportWhatsapp && <li className="flex gap-2.5"><MessageCircle className="w-4 h-4 shrink-0 mt-0.5" /><a href={`https://wa.me/${s.supportWhatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noreferrer" className="hover:text-white">WhatsApp</a></li>}
                {s.companyAddress && <li className="flex gap-2.5"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /><span className="whitespace-pre-line">{s.companyAddress}</span></li>}
              </ul>
            )}
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6">
                {socials.map(([k, url]) => { const Icon = SOCIAL_ICONS[k] || ArrowUpRight; return <a key={k} href={url} target="_blank" rel="noreferrer" className="sx-social" aria-label={SOCIAL_LABELS[k] || k}><Icon className="w-4 h-4" /></a>; })}
              </div>
            )}
          </div>
          {[['Markets', NAV.Markets], ['Products', NAV.Products], ['Company', NAV.Company], ['Legal', LEGAL]].map(([label, items]) => (
            <div key={label}>
              <h4>{label}</h4>
              <ul>{items.map((i) => <li key={i.to}><Link to={i.to}>{i.title}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mt-14 pt-8 border-t border-[var(--line)] grid gap-6 lg:grid-cols-[1fr_2fr] text-[12px] sx-dim leading-relaxed">
          <div>
            <p>© {year}{s.websiteName ? ` ${s.websiteName}` : ''}. All rights reserved.</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{LEGAL.map((l) => <Link key={l.to} to={l.to} className="hover:text-white">{l.title}</Link>)}</p>
          </div>
          <div className="space-y-3">
            <p><span className="text-[var(--muted)]">Risk warning.</span> Trading crypto, stocks, ETFs, indices, currencies, commodities and bonds carries a high level of risk, and prices can move quickly against you. You can lose some or all of the money you use, and leverage makes both gains and losses larger: a leveraged position can be closed automatically when the price moves against it.</p>
            <p>Copy trading and automated bots repeat someone else’s decisions or a fixed strategy; they can lose money, and an expert’s past results do not predict future ones. Staking rewards and property project targets are stated terms, not guarantees.</p>
            <p>Nothing on this site is financial, legal or tax advice. Only use money you can afford to lose, and make sure you understand the risks before you trade. <Link to="/legal/disclaimer" className="underline underline-offset-2 hover:text-white">Read the full disclaimer</Link>.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Header + page + footer, with fonts and scroll-to-top on navigation. */
export default function SiteShell({ children, tape = true, transparent = true, revealKey }) {
  useFonts();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useReveal(`${pathname}:${revealKey ?? ''}`);
  return (
    <div className="sx">
      <SiteHeader tape={tape} transparent={transparent} />
      <main className="relative z-[1]">{children}</main>
      <SiteFooter />
    </div>
  );
}
