// Which financial centres are open right now: each exchange's regular hours in its own time
// zone (weekdays). Where live data says whether the market is open (it knows about holidays),
// that wins. Times are the main cash-market session.
export const EXCHANGES = {
  sydney: { tz: 'Australia/Sydney', open: [10, 0], close: [16, 0], market: 'ASX' },
  tokyo: { tz: 'Asia/Tokyo', open: [9, 0], close: [15, 30], market: 'TSE', live: 'JP225' },
  hongkong: { tz: 'Asia/Hong_Kong', open: [9, 30], close: [16, 0], market: 'HKEX', live: 'HK50' },
  singapore: { tz: 'Asia/Singapore', open: [9, 0], close: [17, 0], market: 'SGX' },
  dubai: { tz: 'Asia/Dubai', open: [10, 0], close: [15, 0], market: 'DFM' },
  johannesburg: { tz: 'Africa/Johannesburg', open: [9, 0], close: [17, 0], market: 'JSE' },
  frankfurt: { tz: 'Europe/Berlin', open: [9, 0], close: [17, 30], market: 'Xetra', live: 'GER40' },
  london: { tz: 'Europe/London', open: [8, 0], close: [16, 30], market: 'LSE', live: 'UK100' },
  newyork: { tz: 'America/New_York', open: [9, 30], close: [16, 0], market: 'NYSE', live: 'US500' },
  chicago: { tz: 'America/Chicago', open: [8, 30], close: [15, 0], market: 'CME' },
  toronto: { tz: 'America/Toronto', open: [9, 30], close: [16, 0], market: 'TSX' },
  saopaulo: { tz: 'America/Sao_Paulo', open: [10, 0], close: [17, 0], market: 'B3' }
};

const DAYS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

export function localClock(tz, date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false }).formatToParts(date).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24; const minute = Number(parts.minute);
  return { hour, minute, day: DAYS[parts.weekday], label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

/** { id: { open, local, market } } for every centre, using live flags where we have them. */
export function sessionStatus(liveQuotes = {}, date = new Date()) {
  const out = {};
  for (const [id, x] of Object.entries(EXCHANGES)) {
    const c = localClock(x.tz, date);
    const mins = c.hour * 60 + c.minute;
    let open = c.day >= 1 && c.day <= 5 && mins >= x.open[0] * 60 + x.open[1] && mins < x.close[0] * 60 + x.close[1];
    const live = x.live && liveQuotes[x.live];
    if (live && typeof live.marketOpen === 'boolean') open = live.marketOpen;
    out[id] = { open, local: c.label, market: x.market };
  }
  return out;
}

/** Financial centres shown on the globe (region: 1 Asia-Pacific, 2 Europe and Africa, 3 Americas). */
export const CITIES = [
  { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, region: 1 },
  { id: 'tokyo', name: 'Tokyo', lat: 35.68, lon: 139.69, region: 1 },
  { id: 'hongkong', name: 'Hong Kong', lat: 22.32, lon: 114.17, region: 1 },
  { id: 'singapore', name: 'Singapore', lat: 1.35, lon: 103.82, region: 1 },
  { id: 'dubai', name: 'Dubai', lat: 25.2, lon: 55.27, region: 2 },
  { id: 'johannesburg', name: 'Johannesburg', lat: -26.2, lon: 28.05, region: 2 },
  { id: 'frankfurt', name: 'Frankfurt', lat: 50.11, lon: 8.68, region: 2 },
  { id: 'london', name: 'London', lat: 51.51, lon: -0.13, region: 2 },
  { id: 'newyork', name: 'New York', lat: 40.71, lon: -74.0, region: 3 },
  { id: 'chicago', name: 'Chicago', lat: 41.88, lon: -87.63, region: 3 },
  { id: 'toronto', name: 'Toronto', lat: 43.65, lon: -79.38, region: 3 },
  { id: 'saopaulo', name: 'São Paulo', lat: -23.55, lon: -46.63, region: 3 }
];
