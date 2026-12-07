// Kenal pasti platform & butiran daripada pautan/teks yang dikongsi, dan sahkan data import.
import { PLATFORMS } from './trust.js';

const HOSTS = [
  ['shopee', /(^|\.)(shopee\.[a-z.]+|shp\.ee)$/i],
  ['lazada', /(^|\.)(lazada\.[a-z.]+|lzd\.co)$/i],
  ['temu', /(^|\.)(temu\.(com|to))$/i],
  ['taobao', /(^|\.)(taobao\.com|tmall\.com|tb\.cn)$/i],
  ['pdd', /(^|\.)(yangkeduo\.com|pinduoduo\.com|pdd\.cn)$/i],
  ['tiktok', /(^|\.)(tiktok\.com)$/i],
  ['aliexpress', /(^|\.)(aliexpress\.(com|us|ru)|aliexpress\.com\.my)$/i],
];

export function detectPlatform(url) {
  try { const h = new URL(url).hostname; return HOSTS.find(([, re]) => re.test(h))?.[0] || null } catch { return null }
}

const CUR = [[/^(RM|MYR)$/i, 'MYR'], [/^(¥|￥|RMB|CNY|元)$/i, 'CNY'], [/^(US\$|\$|USD)$/i, 'USD']];
export function currencyOf(sym, platform) {
  const hit = CUR.find(([re]) => re.test(String(sym || '').trim()));
  return hit ? hit[1] : (PLATFORMS[platform]?.currency || 'MYR');
}

export function parseCount(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = String(v).toLowerCase().replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|rb|ribu|m|万|w)?/);
  if (!m) return null;
  const mult = { k: 1e3, rb: 1e3, ribu: 1e3, m: 1e6, '万': 1e4, w: 1e4 }[m[2]] || 1;
  return Math.round(parseFloat(m[1]) * mult);
}

/**
 * Teks kongsi biasa:
 *  Shopee: "Check out Earbuds X for RM12.90. Get it on Shopee now! https://shp.ee/abc"
 *  Taobao: "【淘宝】https://m.tb.cn/h.x?tk=… 「蓝牙耳机降噪…」" atau "【蓝牙耳机】"
 */
export function parseShared({ title = '', text = '', url = '' } = {}) {
  const all = [title, text, url].filter(Boolean).join(' ');
  const link = (all.match(/https?:\/\/[^\s"'<>「」【】]+/) || [])[0]?.replace(/[.,!?)]+$/, '') || null;
  const platform = link ? detectPlatform(link) : null;
  const pm = all.match(/(RM|US\$|\$|¥|￥)\s?([\d,]+(?:\.\d{1,2})?)/i) || all.match(/([\d,]+(?:\.\d{1,2})?)\s?(元)/);
  let price = null, currency = null;
  if (pm) {
    const [sym, num] = /\d/.test(pm[1]) ? [pm[2], pm[1]] : [pm[1], pm[2]];
    price = parseFloat(num.replace(/,/g, '')); currency = currencyOf(sym, platform);
  }
  let name = (all.match(/「([^」]{3,})」/) || all.match(/【(?!淘宝|天猫|拼多多)([^】]{3,})】/) || [])[1];
  if (!name) {
    name = (title && !/^https?:/.test(title) ? title : text)
      .replace(/https?:\/\/\S+/g, '')
      .replace(/(RM|US\$|\$|¥|￥)\s?[\d,]+(\.\d+)?/gi, '')
      .replace(/\s+(for|untuk|dengan harga)\s*(?=[.!]|$)/gi, ' ')
      .replace(/check out this (product|item)( on tiktok shop)?[:!]?|check (this|it) out[:!]?|check out|lihat|get it on \w+( now)?!?|beli di \w+|only on \w+|at (shopee|lazada|temu|aliexpress|tiktok shop)!?|\b(shopee|lazada|temu|aliexpress|tiktok shop|tiktok)\b[:!]?/gi, ' ')
      .replace(/【[^】]*】|「|」/g, ' ')
      .replace(/\s+/g, ' ').replace(/^[\s,.:!-]+|[\s,.:!-]+$/g, '').trim();
  }
  return { platform, url: link, title: (name || '').slice(0, 140) || null, price, currency };
}

const num = v => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : null };
const str = (v, n = 300) => typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null;

/** Gambar: hanya https atau data:image (≤ 250 KB). */
export function safeImage(v) {
  if (typeof v !== 'string') return null;
  if (/^https:\/\//i.test(v) && v.length <= 800) return v;
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,]/i.test(v) && v.length <= 250000) return v;
  return null;
}

/** Ulasan: [{r: 1–5|null, t: teks, a: nama}] maksimum 8. */
export function cleanReviews(list) {
  if (!Array.isArray(list)) return [];
  return list.map(x => {
    const t = str(typeof x === 'string' ? x : x?.t ?? x?.text, 500);
    if (!t) return null;
    const r = num(x?.r ?? x?.rating);
    return { r: r != null && r >= 1 && r <= 5 ? r : null, t, a: str(x?.a ?? x?.author, 60) };
  }).filter(Boolean).slice(0, 8);
}

/** Baris teks → ulasan. "5 Barang bagus" / "★★★★ ok" / "teks sahaja". */
export function parseReviewLines(text) {
  return cleanReviews(String(text || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const stars = (l.match(/^★+/) || [''])[0].length;
    const m = l.match(/^([1-5])(?:\s*\/\s*5)?[\s:.-]+(.+)/);
    if (stars) return { r: stars, t: l.slice(stars).trim() };
    if (m) return { r: +m[1], t: m[2] };
    return { t: l };
  }));
}

/** Sahkan senarai tawaran daripada sambungan (JSON ditampal / chrome.storage). */
export function sanitizeOffers(input) {
  let arr = input;
  if (typeof input === 'string') { try { arr = JSON.parse(input) } catch { return [] } }
  if (arr && !Array.isArray(arr) && Array.isArray(arr.offers)) arr = arr.offers;
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 200).map(o => {
    if (!o || !PLATFORMS[o.platform]) return null;
    const price = num(o.price), title = str(o.title, 200);
    if (price == null || price <= 0 || !title) return null;
    const url = str(o.url, 600);
    return {
      platform: o.platform, id: String(str(o.id, 120) || url || title), title, price,
      currency: ['MYR', 'CNY', 'USD'].includes(o.currency) ? o.currency : PLATFORMS[o.platform].currency,
      url: url && /^https?:\/\//i.test(url) ? url : null,
      image: safeImage(o.image),
      reviews: cleanReviews(o.reviews),
      rating: (r => r != null && r >= 0 && r <= 5 ? r : null)(num(o.rating)),
      reviewCount: num(o.reviewCount), sold: num(o.sold), shopName: str(o.shopName, 100),
      shopType: ['mall', 'pref', 'norm'].includes(o.shopType) ? o.shopType : null,
      shopAgeMonths: num(o.shopAgeMonths), hasPhotoReviews: o.hasPhotoReviews ?? null, hasReturns: o.hasReturns ?? null,
      shippingMyr: num(o.shippingMyr) || 0, discountMyr: num(o.discountMyr) || 0, group: str(o.group, 60), taxed: o.taxed ?? (o.platform === 'taobao' || o.platform === 'pdd'),
      source: 'imbas', note: str(o.note, 200),
    };
  }).filter(Boolean);
}
