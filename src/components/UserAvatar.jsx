// The signed-in user's photo, or their initials when there is none.
// The picture is loaded through the API (GET /users/me/avatar, signed in), so it shows wherever
// the app can reach the API: no separate image host is involved. It is fetched once and shared
// by every avatar on screen; uploading a new photo changes the key and loads the new one.
import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../api/config';

const cache = new Map();   // key -> Promise<objectURL|''>
const listeners = new Set();

/** Which picture the user has (changes when they upload or remove one). */
const photoKey = (u) => u?.profileImage || u?.verification?.faceImage || '';

function load(key) {
  if (!key) return Promise.resolve('');
  if (!cache.has(key)) {
    const token = (() => { try { return localStorage.getItem('token'); } catch { return null; } })();
    cache.set(key, fetch(`${API_BASE_URL}/users/me/avatar?v=${encodeURIComponent(key)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok && /^image\//.test(r.headers.get('content-type') || '') ? r.blob() : null))
      .then((b) => (b ? URL.createObjectURL(b) : ''))
      .catch(() => { cache.delete(key); return ''; }));
  }
  return cache.get(key);
}

/** Forget the cached picture (after an upload or removal) and redraw every avatar. */
export function refreshAvatar() {
  cache.clear();
  listeners.forEach((fn) => fn());
}

/** Object URL of the user's picture, or '' while loading / when there is none. */
export function useMyPhoto(user) {
  const key = photoKey(user);
  const [src, setSrc] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  useEffect(() => {
    let alive = true;
    setSrc('');
    load(key).then((u) => alive && setSrc(u));
    return () => { alive = false; };
  }, [key, tick]);
  return src;
}

/** Kept for callers that only need to know whether a photo is set. */
export const photoUrl = (u) => photoKey(u);

export default function UserAvatar({ user, className = '', initialsClassName = '' }) {
  const src = useMyPhoto(user);
  const initials = [user?.firstName, user?.lastName].filter(Boolean).map((s) => s[0]).join('').toUpperCase()
    || (user?.email ? user.email[0].toUpperCase() : '·');
  if (src) return <img src={src} alt="" className={`${className} object-cover`} />;
  return <span className={`${className} ${initialsClassName}`}>{initials}</span>;
}
