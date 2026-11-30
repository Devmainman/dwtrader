// Branding the admin set in Site Settings (website name and logo), fetched once and shared.
import { createElement, useEffect, useState } from 'react';
import { API_BASE_URL, STATIC_BASE_URL } from '../api/config';
import bundledLogo from '../assets/Group.svg';

let cached = null;   // { name, logo }
let pending = null;
const load = () => {
  pending = pending || fetch(`${API_BASE_URL}/public/settings`)
    .then((r) => r.json())
    .then((d) => {
      const s = d?.settings || {};
      const logo = s.logo ? (/^https?:/.test(s.logo) ? s.logo : `${STATIC_BASE_URL}${s.logo}`) : '';
      cached = { name: s.websiteName || '', logo };
      return cached;
    })
    .catch(() => { cached = { name: '', logo: '' }; return cached; });
  return pending;
};

function useBranding() {
  const [b, setB] = useState(cached || { name: '', logo: '' });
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
 * The site logo: the one uploaded in Site Settings, otherwise the bundled mark.
 * `className` should set the height; an uploaded logo keeps its own width.
 */
export function BrandLogo({ className = '' }) {
  const { logo } = useBranding();
  const [broken, setBroken] = useState(false);
  if (logo && !broken) {
    return createElement('img', {
      src: logo, alt: '', onError: () => setBroken(true),
      className: `${className.replace(/\bw-\S+/g, '')} w-auto max-w-[160px] object-contain shrink-0`
    });
  }
  return createElement('img', { src: bundledLogo, alt: '', className: `${className} brand-logo` });
}
