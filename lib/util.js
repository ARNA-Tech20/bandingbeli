/** Tukar "1.2k", "10K+ terjual", "1,234 sold", "1.5万" → nombor. */
export function parseCount(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).toLowerCase().replace(/,/g, '');
  const m = s.match(/(\d+(?:\.\d+)?)\s*(k|rb|ribu|m|万|w)?/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  const u = m[2];
  if (u === 'k' || u === 'rb' || u === 'ribu') n *= 1e3;
  else if (u === 'm') n *= 1e6;
  else if (u === '万' || u === 'w') n *= 1e4;
  return Math.round(n);
}

/** Tukar "RM 12.90", "$1.85", 12.9 → nombor. */
export function parsePrice(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = String(v).replace(/,/g, '').match(/\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

/** Ambil nilai pertama yang wujud daripada beberapa kemungkinan nama medan (sokong "a.b"). */
export function pick(obj, ...paths) {
  for (const p of paths) {
    const v = p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
}

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function withTimeout(promise, ms, label) {
  let t;
  const timer = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`${label}: tamat masa ${ms / 1000}s`)), ms); });
  return Promise.race([promise, timer]).finally(() => clearTimeout(t));
}

/** Bulan sejak tarikh (ISO / "2019-05-01" / epoch). */
export function monthsSince(d, now = Date.now()) {
  if (!d) return null;
  const t = typeof d === 'number' ? (d < 1e12 ? d * 1000 : d) : Date.parse(d);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((now - t) / (30.44 * 864e5)));
}
