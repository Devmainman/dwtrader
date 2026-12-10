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

/** The client's own fonts (public/fonts/nv, declared in light.css): preload the ones every page shows first. */
/* Dashed edge line that slowly runs along itself, as on the client's site. side: t | b | l | r */
export function Dash({ side, className = '' }) {
  const v = side === 'l' || side === 'r';
  return (
    <svg className={`nv-dl ${v ? 'v' : 'h'} ${side} ${className}`} aria-hidden="true" focusable="false">
      {v ? <line x1="0.5" y1="0" x2="0.5" y2="100%" /> : <line x1="0" y1="0.5" x2="100%" y2="0.5" />}
    </svg>
  );
}

export function useLightFonts() {
  useEffect(() => {
    ['mori-600', 'inter-400', 'inter-500'].forEach((f) => {
      const id = `nv-pre-${f}`;
      if (document.getElementById(id)) return;
      const l = document.createElement('link');
      Object.assign(l, { id, rel: 'preload', as: 'font', type: 'font/woff2', href: `/fonts/nv/${f}.woff2`, crossOrigin: 'anonymous' });
      document.head.appendChild(l);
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

// Google Translate (behind the language picker) swaps the page's text nodes for its own. When React later
// removes or moves one of the originals it throws and the page goes blank; this keeps that harmless
// (the usual fix, see facebook/react#11538).
if (typeof Node === 'function' && !Node.prototype.__nvTranslateSafe) {
  const removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) { return child.parentNode === this ? removeChild.call(this, child) : child; };
  const insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (node, ref) { return ref && ref.parentNode !== this ? node : insertBefore.call(this, node, ref); };
  Node.prototype.__nvTranslateSafe = true;
}

/** Floating language picker (bottom-left), the same free GTranslate widget the client's site uses. */
function LanguageSwitcher() {
  useEffect(() => {
    window.gtranslateSettings = { default_language: 'en', wrapper_selector: '.gtranslate_wrapper' };
    const s = document.createElement('script');
    s.src = 'https://cdn.gtranslate.net/widgets/latest/float.js';
    s.defer = true;
    document.body.appendChild(s);
    return () => s.remove();
  }, []);
  return <div className="gtranslate_wrapper" />;
}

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
      <LanguageSwitcher />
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
      <div className="nv-foot-in">
        <div className="nv-foot-top">
          <div>
            <Link to="/" className="nv-foot-logo" aria-label="Home"><BrandLogo className="h-[32px]" /></Link>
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
        <div className="nv-foot-copy">
          <Dash side="t" /><Dash side="b" />
          <span>© {new Date().getFullYear()}{name && <> <span className="notranslate" translate="no">{name}</span></>}. All rights reserved</span>
          <Link to="/legal/terms">Terms &amp; Conditions</Link>
          <Link to="/legal/privacy">Privacy Policy</Link>
        </div>
        <div className="nv-foot-risk">
          <p>The risk of loss in online trading of stocks, options, futures, currencies, foreign equities, and fixed Income can be substantial.</p>
          <p>Before trading, clients must read the relevant risk disclosure statements on our Warnings and Disclosures page. Trading on margin is only for experienced investors with high risk tolerance. You may lose more than your initial investment.</p>
          <p>For additional information about rates on margin loans, please see Margin Loan Rates. Security futures involve a high degree of risk and are not suitable for all investors. The amount you may lose may be greater than your initial investment.For trading security futures, read the Security Futures Risk Disclosure Statement. Structured products and fixed income products such as bonds are complex products that are more risky and are not suitable for all investors. Before trading, please read the Risk Warning and Disclosure Statement.</p>
        </div>
      </div>
    </footer>
  );
}
