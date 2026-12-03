// Branding the admin set in Site Settings (website name and logo), fetched once and shared.
import { createElement, useEffect, useState } from 'react';
import { API_BASE_URL, STATIC_BASE_URL } from '../api/config';
import bundledLogo from '../assets/Group.svg';

let cached = null;   // { name, logo, icon }
let pending = null;
const EMPTY = { name: '', logo: '', icon: '' };
const abs = (u) => (u ? (/^https?:/.test(u) ? u : `${STATIC_BASE_URL}${u}`) : '');
const load = () => {
  pending = pending || fetch(`${API_BASE_URL}/public/settings`)
    .then((r) => r.json())
    .then((d) => {
      const s = d?.settings || {};
      cached = { name: s.websiteName || '', logo: abs(s.logo), icon: abs(s.icon) };
      return cached;
    })
    .catch(() => { cached = EMPTY; return cached; });
  return pending;
};

function useBranding() {
  const [b, setB] = useState(cached || EMPTY);
  useEffect(() => {
    if (cached) return undefined;
    let alive = true;
    load().then((v) => alive && setB(v));
    return () => { alive = false; };
  }, []);
  return b;
}

/** The website name (Settings → Website name). */
export default function useBrand() {
  return useBranding().name;
}

/**
 * The site logo set by the admin in Site Settings, otherwise the bundled mark. It is shown on
 * its own (no site name beside it). `className` sets the height; an uploaded logo keeps its own
 * width. `square` is for small square spots (tab bar button, loader): the admin's icon is used
 * there when set, else the logo fitted inside the square.
 */
export function BrandLogo({ className = '', square = false }) {
  const { logo, icon, name } = useBranding();
  const [broken, setBroken] = useState('');
  const src = square ? (icon && broken !== icon ? icon : logo) : logo;
  if (src && broken !== src) {
    return createElement('img', {
      src, alt: name || '', onError: () => setBroken(src),
      className: square
        ? `${className} object-contain shrink-0`
        : `${className.replace(/\bw-\S+/g, '')} w-auto max-w-[180px] object-contain shrink-0`
    });
  }
  return createElement('img', { src: bundledLogo, alt: '', className: `${className} brand-logo` });
}
