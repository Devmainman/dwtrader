// Live candlestick chart for the home page. Candles come from Binance's public market data and
// stay current through its public WebSocket stream (with polling as a fallback). Drawn on canvas:
// candles, volume, EMA 20 / 50, RSI(14), last-price line, crosshair readout and a trend-line tool.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, TrendingUp, Eraser, Activity } from 'lucide-react';
import { loadKlines, fmtPrice, fmtPct, BINANCE } from './data';

const SYMBOLS = [['BTC', 'Bitcoin'], ['ETH', 'Ethereum'], ['SOL', 'Solana'], ['XRP', 'XRP']];
const INTERVALS = [['15m', '15m'], ['1h', '1H'], ['4h', '4H'], ['1d', '1D']];
const UP = '#16c784'; const DOWN = '#f04a5a'; const GRID = 'rgba(148,163,184,0.08)'; const AXIS = '#6b7588';

const ema = (vals, n) => { const k = 2 / (n + 1); const out = []; let prev; vals.forEach((v, i) => { prev = i === 0 ? v : v * k + prev * (1 - k); out.push(i < n - 1 ? null : prev); }); return out; };
function rsi(closes, n = 14) {
  const out = Array(closes.length).fill(null); let g = 0; let l = 0;
  for (let i = 1; i < closes.length; i += 1) {
    const d = closes[i] - closes[i - 1]; const up = Math.max(0, d); const dn = Math.max(0, -d);
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return out;
}
const timeLabel = (t, iv) => { const d = new Date(t); return iv === '1d' ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }); };

export default function CandleChart({ height = 460, compact = false }) {
  const wrap = useRef(null); const canvas = useRef(null);
  const [sym, setSym] = useState('BTC');
  const [iv, setIv] = useState('1h');
  const [candles, setCandles] = useState([]);
  const [day, setDay] = useState(null); // 24h ticker
  const [tool, setTool] = useState('cross');
  const [lines, setLines] = useState([]); // trend lines in data space: [{ a:{i,p}, b:{i,p} }]
  const [hover, setHover] = useState(null);
  const [status, setStatus] = useState('loading');
  const drag = useRef(null);
  const geo = useRef(null); // mapping for pointer math

  // Load candles + 24h figures; keep them live via the WebSocket stream.
  useEffect(() => {
    let alive = true; let ws; let poll;
    setStatus('loading'); setLines([]); setHover(null);
    const pair = `${sym}USDT`;
    loadKlines(pair, iv, compact ? 90 : 140).then((k) => { if (alive) { setCandles(k); setStatus('live'); } }).catch(() => alive && setStatus('error'));
    const loadDay = () => fetch(`${BINANCE}/ticker/24hr?symbol=${pair}`).then((r) => r.json()).then((d) => alive && setDay({ change: +d.priceChangePercent, high: +d.highPrice, low: +d.lowPrice, vol: +d.quoteVolume })).catch(() => {});
    loadDay();
    const dayTimer = setInterval(loadDay, 30000);
    const onCandle = (k) => setCandles((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      const c = { t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v };
      if (c.t === last.t) return [...prev.slice(0, -1), c];
      if (c.t > last.t) return [...prev.slice(1), c];
      return prev;
    });
    try {
      ws = new WebSocket(`wss://stream.binance.com:9443/ws/${pair.toLowerCase()}@kline_${iv}`);
      ws.onmessage = (e) => { try { onCandle(JSON.parse(e.data).k); } catch { /* ignore */ } };
      ws.onerror = () => { ws?.close(); };
      ws.onclose = () => {
        if (!alive || poll) return;
        poll = setInterval(() => loadKlines(pair, iv, 2).then((k) => k.forEach((c) => onCandle({ t: c.t, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v }))).catch(() => {}), 10000);
      };
    } catch { /* polling below */ }
    return () => { alive = false; clearInterval(dayTimer); clearInterval(poll); try { ws?.close(); } catch { /* */ } };
  }, [sym, iv, compact]);

  const ind = useMemo(() => {
    const closes = candles.map((c) => c.c);
    return { e20: ema(closes, 20), e50: ema(closes, 50), rsi: rsi(closes) };
  }, [candles]);

  const draw = useCallback(() => {
    const el = canvas.current; const box = wrap.current;
    if (!el || !box || !candles.length) return;
    const W = box.clientWidth; const H = box.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) { el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); }
    const g = el.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const axisW = 64; const timeH = 22; const rsiH = compact ? 0 : Math.round(H * 0.2);
    const plotW = W - axisW; const mainH = H - timeH - rsiH; const volH = mainH * 0.16;
    const n = candles.length; const step = plotW / n; const bodyW = Math.max(1, step * 0.62);
    let hi = -Infinity; let lo = Infinity;
    candles.forEach((c, i) => { hi = Math.max(hi, c.h, ind.e20[i] ?? -Infinity, ind.e50[i] ?? -Infinity); lo = Math.min(lo, c.l, ind.e20[i] ?? Infinity, ind.e50[i] ?? Infinity); });
    const pad = (hi - lo) * 0.08; hi += pad; lo -= pad;
    const y = (p) => 10 + (1 - (p - lo) / (hi - lo)) * (mainH - volH - 20);
    const x = (i) => i * step + step / 2;
    geo.current = { step, plotW, mainH, lo, hi, n, y, yInv: (py) => lo + (1 - (py - 10) / (mainH - volH - 20)) * (hi - lo) };

    // grid + price axis
    g.font = '11px "Geist Mono", ui-monospace, monospace'; g.textBaseline = 'middle';
    const ticks = 6;
    for (let t = 0; t <= ticks; t += 1) {
      const p = lo + ((hi - lo) * t) / ticks; const yy = y(p);
      g.strokeStyle = GRID; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Math.round(yy) + 0.5); g.lineTo(plotW, Math.round(yy) + 0.5); g.stroke();
      g.fillStyle = AXIS; g.textAlign = 'left'; g.fillText(fmtPrice(p), plotW + 8, yy);
    }
    const every = Math.max(1, Math.round(n / (W < 600 ? 4 : 7)));
    g.textAlign = 'center';
    for (let i = 0; i < n; i += every) {
      g.strokeStyle = GRID; g.beginPath(); g.moveTo(Math.round(x(i)) + 0.5, 0); g.lineTo(Math.round(x(i)) + 0.5, mainH); g.stroke();
      g.fillStyle = AXIS; g.fillText(timeLabel(candles[i].t, iv), x(i), H - timeH / 2);
    }

    // volume
    const vmax = Math.max(...candles.map((c) => c.v)) || 1;
    candles.forEach((c, i) => { const h = (c.v / vmax) * volH; g.fillStyle = c.c >= c.o ? 'rgba(22,199,132,.22)' : 'rgba(240,74,90,.22)'; g.fillRect(x(i) - bodyW / 2, mainH - h, bodyW, h); });

    // EMAs
    const line = (vals, color) => { g.strokeStyle = color; g.lineWidth = 1.4; g.beginPath(); let started = false; vals.forEach((v, i) => { if (v == null) return; if (!started) { g.moveTo(x(i), y(v)); started = true; } else g.lineTo(x(i), y(v)); }); g.stroke(); };
    line(ind.e50, 'rgba(245,165,36,.85)'); line(ind.e20, 'rgba(96,165,250,.95)');

    // candles
    candles.forEach((c, i) => {
      const up = c.c >= c.o; g.strokeStyle = up ? UP : DOWN; g.fillStyle = up ? UP : DOWN;
      g.beginPath(); g.moveTo(Math.round(x(i)) + 0.5, y(c.h)); g.lineTo(Math.round(x(i)) + 0.5, y(c.l)); g.stroke();
      const top = y(Math.max(c.o, c.c)); const bh = Math.max(1, Math.abs(y(c.o) - y(c.c)));
      g.fillRect(x(i) - bodyW / 2, top, bodyW, bh);
    });

    // last price line
    const last = candles[n - 1]; const ly = y(last.c); const lup = last.c >= last.o;
    g.setLineDash([3, 3]); g.strokeStyle = lup ? UP : DOWN; g.beginPath(); g.moveTo(0, ly); g.lineTo(plotW, ly); g.stroke(); g.setLineDash([]);
    g.fillStyle = lup ? UP : DOWN; g.fillRect(plotW, ly - 10, axisW, 20);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(fmtPrice(last.c), plotW + 6, ly);

    // trend lines
    const toPx = (pt) => [x(pt.i), y(pt.p)];
    [...lines, ...(drag.current ? [drag.current] : [])].forEach((ln) => {
      const [ax, ay] = toPx(ln.a); const [bx, by] = toPx(ln.b);
      g.strokeStyle = '#22d3ee'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      g.fillStyle = '#22d3ee'; [[ax, ay], [bx, by]].forEach(([px, py]) => { g.beginPath(); g.arc(px, py, 3, 0, Math.PI * 2); g.fill(); });
    });

    // RSI pane
    if (rsiH) {
      const top = mainH; const rh = rsiH;
      const ry = (v) => top + 8 + (1 - v / 100) * (rh - 16);
      g.strokeStyle = 'rgba(148,163,184,.14)'; g.beginPath(); g.moveTo(0, top + 0.5); g.lineTo(W, top + 0.5); g.stroke();
      g.fillStyle = 'rgba(139,92,246,.07)'; g.fillRect(0, ry(70), plotW, ry(30) - ry(70));
      [30, 70].forEach((lv) => { g.setLineDash([2, 4]); g.strokeStyle = 'rgba(148,163,184,.25)'; g.beginPath(); g.moveTo(0, ry(lv)); g.lineTo(plotW, ry(lv)); g.stroke(); g.setLineDash([]); g.fillStyle = AXIS; g.fillText(String(lv), plotW + 8, ry(lv)); });
      g.strokeStyle = '#a78bfa'; g.lineWidth = 1.3; g.beginPath(); let s = false;
      ind.rsi.forEach((v, i) => { if (v == null) return; if (!s) { g.moveTo(x(i), ry(v)); s = true; } else g.lineTo(x(i), ry(v)); });
      g.stroke();
      g.fillStyle = AXIS; g.textAlign = 'left'; g.fillText('RSI 14', 8, top + 12);
    }

    // crosshair
    if (hover && tool === 'cross' && hover.i >= 0 && hover.i < n) {
      const cx = x(hover.i);
      g.setLineDash([4, 4]); g.strokeStyle = 'rgba(203,213,225,.45)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, H - timeH); g.stroke();
      if (hover.y < mainH) { g.beginPath(); g.moveTo(0, hover.y); g.lineTo(plotW, hover.y); g.stroke(); }
      g.setLineDash([]);
      if (hover.y < mainH) { const p = geo.current.yInv(hover.y); g.fillStyle = '#1f2937'; g.fillRect(plotW, hover.y - 10, axisW, 20); g.fillStyle = '#e5e7eb'; g.textAlign = 'left'; g.fillText(fmtPrice(p), plotW + 6, hover.y); }
      const tl = timeLabel(candles[hover.i].t, iv); const tw = g.measureText(tl).width + 14;
      g.fillStyle = '#1f2937'; g.fillRect(cx - tw / 2, H - timeH, tw, timeH); g.fillStyle = '#e5e7eb'; g.textAlign = 'center'; g.fillText(tl, cx, H - timeH / 2);
    }
  }, [candles, ind, hover, tool, lines, iv, compact]);

  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const ro = new ResizeObserver(() => draw());
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [draw]);

  const pointer = (e) => {
    const r = canvas.current.getBoundingClientRect();
    const px = e.clientX - r.left; const py = e.clientY - r.top;
    const gm = geo.current; if (!gm) return null;
    const i = Math.max(0, Math.min(gm.n - 1, Math.floor(px / gm.step)));
    return { i, y: py, p: gm.yInv(py), inPlot: px < gm.plotW && py < gm.mainH };
  };
  const onMove = (e) => {
    const pt = pointer(e); if (!pt) return;
    if (drag.current) { drag.current = { ...drag.current, b: { i: pt.i, p: pt.p } }; draw(); return; }
    setHover(pt.inPlot || e.pointerType === 'mouse' ? pt : null);
  };
  const onDown = (e) => {
    if (tool !== 'line') return;
    const pt = pointer(e); if (!pt?.inPlot) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { a: { i: pt.i, p: pt.p }, b: { i: pt.i, p: pt.p } };
  };
  const onUp = () => {
    if (drag.current) { const d = drag.current; drag.current = null; if (d.a.i !== d.b.i || Math.abs(d.a.p - d.b.p) > 0) setLines((l) => [...l.slice(-5), d]); }
  };

  const shown = hover && candles[hover.i] ? candles[hover.i] : candles[candles.length - 1];
  const chg = shown ? ((shown.c - shown.o) / shown.o) * 100 : null;
  const last = candles[candles.length - 1];

  return (
    <div className="sx-chart" style={{ height }}>
      <div className="sx-chart-bar">
        <div className="flex items-center gap-1 sx-noscroll overflow-x-auto">
          {SYMBOLS.map(([s, name]) => (
            <button key={s} type="button" onClick={() => setSym(s)} className={`sx-tf ${sym === s ? 'is-on' : ''}`} title={name}>{s}<span className="sx-dim">/USDT</span></button>
          ))}
        </div>
        <span className="w-px h-5 bg-[var(--line2)] mx-1 max-sm:hidden" />
        <div className="flex items-center gap-0.5 max-sm:hidden">
          {INTERVALS.map(([v, l]) => <button key={v} type="button" onClick={() => setIv(v)} className={`sx-tf ${iv === v ? 'is-on' : ''}`}>{l}</button>)}
        </div>
        <div className="ml-auto flex items-center gap-3 text-right">
          {last && <span className="sx-num text-[15px]">{fmtPrice(last.c)}</span>}
          {day && <span className={`sx-pill ${day.change >= 0 ? 'sx-pill-up' : 'sx-pill-down'} max-sm:hidden`}>{fmtPct(day.change)} 24h</span>}
          <span className="inline-flex items-center gap-1.5 text-[11px] sx-muted"><span className={`sx-live ${status === 'live' ? '' : 'is-off'}`} />{status === 'live' ? 'Live' : status === 'error' ? 'Offline' : 'Loading'}</span>
        </div>
      </div>
      <div className="flex" style={{ height: `calc(100% - 52px)` }}>
        {!compact && (
          <div className="sx-chart-tools max-sm:hidden" role="toolbar" aria-label="Chart tools">
            <button type="button" className={`sx-tool ${tool === 'cross' ? 'is-on' : ''}`} onClick={() => setTool('cross')} title="Crosshair"><Crosshair className="w-4 h-4" /></button>
            <button type="button" className={`sx-tool ${tool === 'line' ? 'is-on' : ''}`} onClick={() => setTool('line')} title="Trend line: drag on the chart"><TrendingUp className="w-4 h-4" /></button>
            <button type="button" className="sx-tool" onClick={() => setLines([])} title="Clear drawings"><Eraser className="w-4 h-4" /></button>
            <span className="sx-tool !cursor-default" title="EMA 20 / 50 and RSI 14 shown"><Activity className="w-4 h-4" /></span>
          </div>
        )}
        <div className="relative flex-1 min-w-0">
          {shown && (
            <div className="absolute left-3 top-2.5 z-[1] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sx-mono pointer-events-none">
              <span className="sx-muted">O <b className="font-normal text-[var(--text)]">{fmtPrice(shown.o)}</b></span>
              <span className="sx-muted">H <b className="font-normal text-[var(--text)]">{fmtPrice(shown.h)}</b></span>
              <span className="sx-muted">L <b className="font-normal text-[var(--text)]">{fmtPrice(shown.l)}</b></span>
              <span className="sx-muted">C <b className="font-normal text-[var(--text)]">{fmtPrice(shown.c)}</b></span>
              <span className={chg >= 0 ? 'sx-up' : 'sx-down'}>{fmtPct(chg)}</span>
              <span className="max-sm:hidden"><span style={{ color: 'rgb(96,165,250)' }}>EMA 20</span> · <span style={{ color: 'rgb(245,165,36)' }}>EMA 50</span></span>
            </div>
          )}
          <div ref={wrap} className="absolute inset-0" style={{ cursor: tool === 'line' ? 'crosshair' : 'default' }}>
            {status === 'error' && !candles.length ? (
              <div className="h-full grid place-items-center text-[13px] sx-muted">Live chart data is unavailable right now.</div>
            ) : (
              <canvas ref={canvas} onPointerMove={onMove} onPointerLeave={() => !drag.current && setHover(null)} onPointerDown={onDown} onPointerUp={onUp} aria-label={`${sym}/USDT price chart`} role="img" />
            )}
            {!candles.length && status === 'loading' && <div className="absolute inset-4 sx-skel" />}
          </div>
        </div>
      </div>
    </div>
  );
}
