// The public website's frame for inner pages (explore, company, legal): the light header with the
// Explore / Company / Trade menus and full-screen phone menu, and the footer (see lightChrome.jsx).
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LightHeader, LightFooter, useLightFonts, useLightDocument } from './lightChrome';
import './site.css';

export const LEGAL = [
  { to: '/legal/terms', title: 'Terms of service' },
  { to: '/legal/disclaimer', title: 'Disclaimer' },
  { to: '/legal/privacy', title: 'Privacy policy' },
  { to: '/legal/cookies', title: 'Cookies policy' }
];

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

/** Light header + page + footer, with fonts and scroll-to-top on navigation. */
export default function SiteShell({ children, revealKey, className = '' }) {
  useLightFonts();
  useLightDocument();
  const { pathname } = useLocation();
  useReveal(`${pathname}:${revealKey ?? ''}`);
  return (
    <div className={`sx ${className}`}>
      <div className="nv nv-part"><LightHeader /></div>
      <main className="relative z-[1]">{children}</main>
      <div className="nv nv-part"><LightFooter /></div>
    </div>
  );
}
