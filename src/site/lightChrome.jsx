// Header, menus and footer for every public page (home, explore, company, legal, blog, help), in
// the light style the client asked for. Menu items follow the client's earlier site: three groups
// of three links. Logo and name come from Admin → Site Settings.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown, Menu, X, Database, PieChart, Building2, Info, Mail, HelpCircle, CandlestickChart, Bitcoin, Copy,
  Send, Instagram, Facebook, Linkedin, Youtube, Twitter, ArrowUpRight
} from 'lucide-react';
import useBrand, { BrandLogo } from '../lib/useBrand';
import { useSettings } from './data';
import './light.css';

/** Inter (text), General Sans (headings) and DSEG (the home page's LCD display). */
export function useLightFonts() {
  useEffect(() => {
    [
      ['nv-f-inter', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap'],
      ['nv-f-head', 'https://api.fontshare.com/v2/css?f[]=general-sans@500,600&display=swap'],
      ['nv-f-lcd', 'https://cdn.jsdelivr.net/npm/dseg@0.46.0/css/dseg.css']
    ].forEach(([id, href]) => {
      if (document.getElementById(id)) return;
      const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l);
    });
  }, []);
}

/** Light document background (overscroll) and browser bar while a public page is shown; scroll to top on navigation. */
export function useLightDocument() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const html = document.documentElement; const body = document.body;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prev = [html.style.backgroundColor, body.style.backgroundColor, meta?.getAttribute('content')];
    html.style.backgroundColor = '#fafafa'; body.style.backgroundColor = '#fafafa'; meta?.setAttribute('content', '#fafafa');
    return () => { html.style.backgroundColor = prev[0]; body.style.backgroundColor = prev[1]; if (meta && prev[2]) meta.setAttribute('content', prev[2]); };
  }, []);
}

const menus = (name) => [
  ['Explore', [
    ['/explore/staking', Database, 'Staking', 'Stake your tokens and earn'],
    ['/explore/markets', PieChart, 'Markets', 'Explore the markets'],
    ['/explore/real-estate', Building2, 'Real Estate', 'Invest in real estate']
  ]],
  ['Company', [
    ['/about', Info, 'About us', name ? `About ${name}` : 'Who we are'],
    ['/contact', Mail, 'Contact', 'Send us a message'],
    ['/help', HelpCircle, 'Help center', 'Frequently asked questions']
  ]],
  ['Trade', [
    ['/explore/stocks', CandlestickChart, 'Stocks & ETFs', 'Invest and trade shares'],
    ['/explore/crypto', Bitcoin, 'Crypto', 'Trade cryptocurrencies'],
    ['/explore/copy-trading', Copy, 'Copy Trading', 'Copy expert trades']
  ]]
];

export function LightHeader() {
  const name = useBrand();
  const [open, setOpen] = useState('');
  const [sheet, setSheet] = useState(false);
  const { pathname } = useLocation();
  const timer = useRef(null);
  const groups = menus(name);
  useEffect(() => { setOpen(''); setSheet(false); }, [pathname]);
  useEffect(() => { document.body.style.overflow = sheet ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [sheet]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') { setOpen(''); setSheet(false); } };
    const out = (e) => { if (!e.target.closest?.('.nv-nav')) setOpen(''); };
    window.addEventListener('keydown', esc); document.addEventListener('pointerdown', out);
    return () => { window.removeEventListener('keydown', esc); document.removeEventListener('pointerdown', out); clearTimeout(timer.current); };
  }, []);
  const enter = (k) => { clearTimeout(timer.current); setOpen(k); };
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(''), 140); };

  return (
    <header className="nv-head">
      <div className="nv-wrap nv-head-row">
        <Link to="/" className="nv-logo" aria-label="Home"><BrandLogo className="h-9" /></Link>
        <nav className="nv-nav" aria-label="Main">
          {groups.map(([label, items]) => (
            <div key={label} className="relative" onMouseEnter={() => enter(label)} onMouseLeave={leave}>
              <button type="button" className="nv-nav-btn" aria-expanded={open === label} onClick={() => setOpen((o) => (o === label ? '' : label))}>
                {label}<ChevronDown />
              </button>
              <div className={`nv-drop ${open === label ? 'is-open' : ''}`}>
                <p className="nv-drop-k">{label}</p>
                {items.map(([to, Icon, title, text]) => (
                  <Link key={to} to={to}><span className="nv-drop-ic"><Icon strokeWidth={1.7} /></span><span><b>{title}</b><small>{text}</small></span></Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="nv-head-cta">
          <Link to="/signup" className="nv-btn nv-btn-green">Get started</Link>
          <Link to="/auth" className="nv-btn nv-btn-grey">Log in</Link>
          <button type="button" className="nv-burger" onClick={() => setSheet(true)} aria-label="Open menu" aria-expanded={sheet}><Menu /></button>
        </div>
      </div>

      <div className={`nv-sheet ${sheet ? 'is-open' : ''}`} aria-hidden={!sheet} role="dialog" aria-label="Menu">
        <div className="nv-wrap">
          <div className="nv-sheet-row">
            <Link to="/" className="nv-logo" aria-label="Home"><BrandLogo className="h-9" /></Link>
            <div className="nv-head-cta">
              <Link to="/auth" className="nv-btn nv-btn-grey">Log in</Link>
              <button type="button" className="nv-burger" onClick={() => setSheet(false)} aria-label="Close menu"><X /></button>
            </div>
          </div>
          <div className="nv-sheet-body">
            {groups.map(([label, items]) => (
              <div key={label} className="nv-sheet-group">
                <h3>{label}</h3>
                <div className="nv-sheet-links">
                  {items.map(([to, Icon, title, text]) => (
                    <Link key={to} to={to}><Icon strokeWidth={1.7} /><span><b>{title}</b><small>{text}</small></span></Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}

const FOOT = [
  ['Explore', [['Staking', '/explore/staking'], ['Markets', '/explore/markets'], ['Real Estate', '/explore/real-estate']]],
  ['Company', [['About us', '/about'], ['Contact', '/contact'], ['Help Center', '/help']]],
  ['Trade', [['Crypto', '/explore/crypto'], ['Stocks and ETFs', '/explore/stocks'], ['Copy Trading', '/explore/copy-trading']]]
];
const SOCIAL_ICONS = { telegram: Send, x: Twitter, instagram: Instagram, facebook: Facebook, linkedin: Linkedin, youtube: Youtube };

export function LightFooter() {
  const name = useBrand();
  const s = useSettings();
  const socials = Object.entries(s.socials || {}).filter(([, u]) => u);
  return (
    <footer className="nv-foot">
      <div className="nv-wrap nv-foot-top">
        <div>
          <Link to="/" className="nv-foot-logo" aria-label="Home"><BrandLogo className="h-[34px]" /></Link>
          {socials.length > 0 && (
            <div className="nv-foot-socials">{socials.map(([k, url]) => { const Icon = SOCIAL_ICONS[k] || ArrowUpRight; return <a key={k} href={url} target="_blank" rel="noreferrer" aria-label={k}><Icon /></a>; })}</div>
          )}
        </div>
        <div className="nv-foot-cols">
          {FOOT.map(([h, links]) => (
            <div key={h}><h4>{h}</h4><ul>{links.map(([t, to]) => <li key={to}><Link to={to}>{t}</Link></li>)}</ul></div>
          ))}
        </div>
      </div>
      <div className="nv-wrap" style={{ maxWidth: 1240 }}>
        <div className="nv-foot-copy">
          <span>© {new Date().getFullYear()}{name ? ` ${name}` : ''}. All rights reserved</span>
          <Link to="/legal/terms">Terms &amp; Conditions</Link>
          <Link to="/legal/privacy">Privacy Policy</Link>
        </div>
        <div className="nv-foot-risk">
          <p>Trading crypto, stocks, ETFs, indices, currencies, commodities and bonds carries a high level of risk, and prices can move quickly against you.</p>
          <p>You can lose some or all of the money you use. Leverage makes both gains and losses larger, and a leveraged position is closed automatically when the price moves against it by the amount the leverage allows.</p>
          <p>Copy trading repeats someone else’s decisions and can lose money; an expert’s past results do not predict future ones. Nothing on this site is financial, legal or tax advice. Only use money you can afford to lose. <Link to="/legal/disclaimer">Read the full disclaimer</Link>.</p>
        </div>
      </div>
    </footer>
  );
}
