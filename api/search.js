import { searchAll } from '../lib/search.js';

// Had ringkas setiap IP (per instance) — elak kuota API affiliate habis.
const hits = new Map();
const LIMIT = 20, WINDOW = 60 * 60e3;

function limited(ip, now = Date.now()) {
  const h = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  h.push(now); hits.set(ip, h);
  return h.length > (+process.env.RATE_LIMIT_PER_HOUR || LIMIT);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Guna GET' });

  const code = process.env.ACCESS_CODE;
  if (code && req.headers['x-access-code'] !== code) return res.status(401).json({ error: 'Kod akses diperlukan' });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'tempatan';
  if (limited(ip)) return res.status(429).json({ error: 'Terlalu banyak carian. Cuba lagi sejam lagi.' });

  try {
    const { q, platforms, max } = req.query;
    const data = await searchAll({ q, max, platforms: platforms ? String(platforms).split(',') : undefined });
    return res.status(200).json(data);
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message });
  }
}
