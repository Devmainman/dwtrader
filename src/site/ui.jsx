// Building blocks shared by the public pages: sparklines, day-range bars, change pills, a live
// sortable/searchable table, a heatmap, page heroes and empty / loading states.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronsUpDown, ArrowUp, ArrowDown, ChevronRight, WifiOff } from 'lucide-react';
import { fmtPct } from './data';

export function Spark({ data, width = 110, height = 32, up, className = '', fill = true }) {
  if (!data || data.length < 2) return <div style={{ width, height }} className={className} />;
  const min = Math.min(...data); const max = Math.max(...data); const span = max - min || 1;
  const isUp = up ?? data[data.length - 1] >= data[0];
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - 2 - ((v - min) / span) * (height - 4)}`);
  const color = isUp ? 'var(--up)' : 'var(--down)';
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true">
      {fill && <polygon points={`0,${height} ${pts.join(' ')} ${width},${height}`} fill={color} opacity="0.1" />}
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function RangeBar({ low, high, price }) {
  if (!(low > 0) || !(high > 0) || !(price > 0) || high <= low) return <span className="sx-dim">—</span>;
  const p = Math.min(100, Math.max(0, ((price - low) / (high - low)) * 100));
  return <span className="sx-range inline-block align-middle" title={`Day range ${low} – ${high}`}><i style={{ left: `${p}%` }} /></span>;
}

export const ChangePill = ({ v, digits = 2 }) => (
  <span className={`sx-pill ${v == null ? 'sx-pill-flat' : v > 0 ? 'sx-pill-up' : v < 0 ? 'sx-pill-down' : 'sx-pill-flat'}`}>{fmtPct(v, digits)}</span>
);

export function LiveDot({ on = true, label }) {
  return <span className="inline-flex items-center gap-2 text-[12px] sx-muted"><span className={`sx-live ${on ? '' : 'is-off'}`} />{label}</span>;
}

export function SectionHead({ eyebrow, title, lead, action, center = false, className = '' }) {
  return (
    <div className={`flex flex-col ${center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'} gap-6 mb-10 md:mb-14 ${className}`}>
      <div className={center ? 'max-w-[760px]' : 'max-w-[720px]'}>
        {eyebrow && <p className="sx-eyebrow sx-reveal">{eyebrow}</p>}
        <h2 className="sx-h2 mt-4 sx-reveal">{title}</h2>
        {lead && <p className="sx-lead mt-4 sx-reveal">{lead}</p>}
      </div>
      {action && <div className="shrink-0 sx-reveal">{action}</div>}
    </div>
  );
}

export function PageHero({ eyebrow, title, lead, crumbs = [], children, aside }) {
  return (
    <section className="sx-pagehero">
      <div className="absolute inset-0 sx-gridbg opacity-70" aria-hidden="true" />
      <div className="sx-glow w-[560px] h-[560px] -top-60 left-1/2 -translate-x-1/2" aria-hidden="true" />
      <div className="sx-wrap relative">
        {crumbs.length > 0 && (
          <nav className="sx-crumbs mb-6" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            {crumbs.map((c) => <span key={c.label} className="inline-flex items-center gap-2"><ChevronRight className="w-3 h-3" />{c.to ? <Link to={c.to}>{c.label}</Link> : <span className="sx-muted">{c.label}</span>}</span>)}
          </nav>
        )}
        <div className={`grid gap-10 ${aside ? 'lg:grid-cols-[1.25fr_1fr] items-end' : ''}`}>
          <div>
            {eyebrow && <p className="sx-eyebrow">{eyebrow}</p>}
            <h1 className="sx-h1 mt-5 !text-[clamp(40px,6vw,76px)] max-w-[15ch]">{title}</h1>
            {lead && <p className="sx-lead mt-6 max-w-[620px]">{lead}</p>}
            {children}
          </div>
          {aside}
        </div>
      </div>
    </section>
  );
}

export function StatRow({ items }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 sx-panel overflow-hidden">
      {items.map(([k, v, cls], i) => (
        <div key={k} className={`sx-stat ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''} border-[var(--line)]`}>
          <p>{k}</p><p className={cls || ''}>{v}</p>
        </div>
      ))}
    </div>
  );
}

export function Empty({ title = 'Nothing to show yet', text, offline = false }) {
  return (
    <div className="py-16 px-6 text-center">
      {offline && <WifiOff className="w-6 h-6 sx-dim mx-auto mb-3" />}
      <p className="text-[15px]">{title}</p>
      {text && <p className="text-[13px] sx-muted mt-2 max-w-[420px] mx-auto">{text}</p>}
    </div>
  );
}

export function SkeletonRows({ rows = 8, cols = 5 }) {
  return (
    <div className="p-4 space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
          {Array.from({ length: cols }).map((__, j) => <div key={j} className="sx-skel h-5" />)}
        </div>
      ))}
    </div>
  );
}

/** Remembers each row's last value so a changed price flashes green or red. */
function useFlashes(rows, rowKey, valueKey) {
  const prev = useRef(new Map());
  return useMemo(() => {
    const out = new Map();
    for (const r of rows) {
      const k = rowKey(r); const v = r[valueKey]; const before = prev.current.get(k);
      if (before != null && v != null && v !== before) out.set(k, v > before ? 'sx-flash-up' : 'sx-flash-down');
      prev.current.set(k, v);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);
}

/**
 * Live market table. columns: [{ key, label, align, sort: (row) => value, render: (row) => node, hideSm }]
 */
export function MarketTable({ rows, columns, rowKey = (r) => r.symbol, search = true, searchText = (r) => `${r.symbol} ${r.name || ''}`, initialSort, pageSize = 50, loading, error, emptyText, toolbar, onRowClick }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(initialSort || null); // { key, dir }
  const [limit, setLimit] = useState(pageSize);
  useEffect(() => { setLimit(pageSize); }, [q, pageSize]);
  const flashes = useFlashes(rows || [], rowKey, 'price');
  const shown = useMemo(() => {
    let list = rows || [];
    const s = q.trim().toLowerCase();
    if (s) list = list.filter((r) => searchText(r).toLowerCase().includes(s));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort) list = [...list].sort((a, b) => { const x = col.sort(a); const y = col.sort(b); if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * (sort.dir === 'asc' ? 1 : -1); });
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, sort]);
  const toggle = (key) => setSort((s) => (s?.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));

  return (
    <div className="sx-panel-solid overflow-hidden">
      {(search || toolbar) && (
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between p-4 border-b border-[var(--line)]">
          {search && (
            <div className="relative w-full md:w-auto">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 sx-dim" />
              <input className="sx-search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
            </div>
          )}
          {toolbar}
        </div>
      )}
      {loading && !rows?.length ? <SkeletonRows cols={Math.min(columns.length, 6)} /> : !shown.length ? (
        <Empty offline={!!error && !rows?.length} title={error && !rows?.length ? 'Live data is unavailable right now' : q ? `Nothing matches “${q}”` : 'Nothing to show yet'} text={error && !rows?.length ? 'Please check back in a moment.' : emptyText} />
      ) : (
        <>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className={`${c.align === 'right' ? 'r' : ''} ${c.hideSm ? 'max-md:hidden' : ''}`}>
                      {c.sort ? (
                        <button type="button" onClick={() => toggle(c.key)}>
                          {c.label}{sort?.key === c.key ? (sort.dir === 'desc' ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />) : <ChevronsUpDown className="w-3 h-3 opacity-40" />}
                        </button>
                      ) : c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map((r) => {
                  const k = rowKey(r);
                  return (
                    <tr key={k} className={`${flashes.get(k) || ''} ${onRowClick ? 'cursor-pointer' : ''}`} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                      {columns.map((c) => <td key={c.key} className={`${c.align === 'right' ? 'r' : ''} ${c.hideSm ? 'max-md:hidden' : ''}`}>{c.render ? c.render(r) : r[c.key]}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {shown.length > limit && (
            <div className="p-4 border-t border-[var(--line)] text-center">
              <button type="button" className="sx-btn sx-btn-ghost sx-btn-sm" onClick={() => setLimit((l) => l + pageSize)}>Show more ({shown.length - limit} left)</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Tiles coloured by change; size follows `weight` (e.g. volume) on wide screens. */
export function Heatmap({ items, cols = 6, onClick }) {
  if (!items?.length) return null;
  const max = Math.max(...items.map((i) => Math.abs(i.change || 0)), 1);
  const color = (c) => {
    const a = Math.min(1, Math.abs(c || 0) / Math.max(4, max * 0.7));
    return c >= 0 ? `rgba(22,199,132,${0.16 + a * 0.6})` : `rgba(240,74,90,${0.16 + a * 0.6})`;
  };
  return (
    <div className="sx-heat" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cols > 6 ? 92 : 110}px, 1fr))` }}>
      {items.map((i) => (
        <button key={i.k} type="button" onClick={onClick ? () => onClick(i) : undefined} className="sx-heat-tile text-left" style={{ background: color(i.change), gridColumn: i.big ? 'span 2' : undefined, gridRow: i.big ? 'span 2' : undefined }} title={`${i.label} ${fmtPct(i.change)}`}>
          <b>{i.label}</b>
          <span>{fmtPct(i.change)}</span>
        </button>
      ))}
    </div>
  );
}

/** Coin / company logo with a lettered fallback. */
export function Logo({ src, label, size = 28 }) {
  const [bad, setBad] = useState(!src);
  useEffect(() => setBad(!src), [src]);
  if (bad) {
    return <span style={{ width: size, height: size, fontSize: size * 0.34 }} className="rounded-full shrink-0 grid place-items-center font-semibold bg-[rgba(255,107,44,.1)] text-[var(--accent-2)] border border-[rgba(255,107,44,.25)]">{String(label || '?').replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase()}</span>;
  }
  return <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} className="rounded-full shrink-0 bg-white/[.04] object-contain" style={{ width: size, height: size }} />;
}
