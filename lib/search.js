import * as shopee from './providers/shopee.js';
import * as taobao from './providers/taobao.js';
import * as pdd from './providers/pdd.js';
import { getRates, toMyr } from './fx.js';
import { withTimeout } from './util.js';
import { PLATFORMS, rank } from '../public/trust.js';

// Hanya API affiliate rasmi yang percuma. Lazada & Temu: guna sambungan Chrome / kongsi pautan.
export const PROVIDERS = { shopee, taobao, pdd };
const cache = new Map();
const TTL = 30 * 60e3;

/** Laluan yang akan digunakan bagi setiap platform, ikut kunci yang ada. */
export function sourcesFor(env) {
  return {
    shopee: env.SHOPEE_APP_ID && env.SHOPEE_APP_SECRET ? 'rasmi' : null,
    lazada: null,
    temu: null,
    taobao: env.TAOBAO_APP_KEY && env.TAOBAO_APP_SECRET && env.TAOBAO_ADZONE_ID ? 'rasmi' : null,
    pdd: env.PDD_CLIENT_ID && env.PDD_CLIENT_SECRET ? 'rasmi' : null,
  };
}

export async function searchAll({ q, platforms, max = 8, env = process.env, fetchImpl = fetch, timeoutMs = 55e3, now = Date.now() }) {
  q = String(q || '').trim().slice(0, 120);
  if (q.length < 2) throw Object.assign(new Error('Kata kunci terlalu pendek'), { status: 400 });
  max = Math.max(1, Math.min(20, +max || 8));
  const wanted = (platforms?.length ? platforms : Object.keys(PROVIDERS)).filter(p => PROVIDERS[p]);
  const sources = sourcesFor(env);
  const key = JSON.stringify([q.toLowerCase(), wanted.sort(), max]);
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL) return { ...hit.data, cached: true };

  const rates = await getRates({ env, fetchImpl });
  const errors = {}, offers = [];
  await Promise.all(wanted.map(async p => {
    if (!sources[p]) { errors[p] = 'Kunci API affiliate (percuma) belum ditetapkan'; return; }
    try {
      const list = await withTimeout(PROVIDERS[p].search(q, { env, max, fetchImpl }), timeoutMs, PLATFORMS[p].name);
      for (const o of list) {
        if (!o.title || o.price == null) continue;
        offers.push({ ...o, priceMyr: toMyr(o.price, o.currency, rates), shippingMyr: o.shippingMyr ?? 0, taxed: !!o.taxed });
      }
    } catch (e) { errors[p] = e.message; }
  }));

  const r = rank(offers);
  const data = {
    query: q, at: new Date(now).toISOString(), rates, sources,
    offers: r.rows.map(x => ({ ...x.o, total: x.total, trust: x.trust })),
    recommendedId: r.recommended && `${r.recommended.o.platform}:${r.recommended.o.id}`,
    errors,
  };
  if (offers.length) cache.set(key, { at: now, data });
  return data;
}

export function _clearCache() { cache.clear(); }
