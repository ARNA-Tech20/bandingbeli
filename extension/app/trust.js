// Skor kebolehpercayaan & kos sebenar — dikongsi oleh backend (api/) dan app (public/).
export const PLATFORMS = {
  shopee: { name: 'Shopee', base: 10, currency: 'MYR', search: 'https://shopee.com.my/search?keyword=' },
  lazada: { name: 'Lazada', base: 10, currency: 'MYR', search: 'https://www.lazada.com.my/catalog/?q=' },
  temu: { name: 'Temu', base: 8, currency: 'MYR', search: 'https://www.temu.com/search_result.html?search_key=' },
  taobao: { name: 'Taobao', base: 8, currency: 'CNY', search: 'https://s.taobao.com/search?q=' },
  pdd: { name: 'Pinduoduo', base: 6, currency: 'CNY', search: 'https://mobile.yangkeduo.com/search_result.html?search_key=' },
  tiktok: { name: 'TikTok Shop', base: 8, currency: 'MYR', search: 'https://www.tiktok.com/search?q=' },
  aliexpress: { name: 'AliExpress', base: 8, currency: 'MYR', search: 'https://www.aliexpress.com/wholesale?SearchText=' },
};

/** Jumlah kos dalam RM: harga (RM) − voucher + pos, kemudian cukai jualan 10% (jika ditanda). */
export function totalMyr(o) {
  if (o.priceMyr == null) return null;
  const sub = Math.max(0, o.priceMyr - (Number(o.discountMyr) || 0)) + (Number(o.shippingMyr) || 0);
  return +(o.taxed ? sub * 1.1 : sub).toFixed(2);
}

export function median(nums) {
  const a = nums.filter(n => Number.isFinite(n)).sort((x, y) => x - y);
  if (a.length < 3) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/**
 * Skor 0–100. Medan yang tiada (null) tidak diberi markah dan dikira sebagai "data tidak lengkap".
 * Jika ≥3 isyarat utama tiada, keputusan paling tinggi ialah BERHATI-HATI.
 */
export function trustScore(o, med = null) {
  const why = [], warn = [];
  let s = PLATFORMS[o.platform]?.base ?? 5, gaps = 0;

  if (o.shopType == null) { gaps++; s += 5; } // tidak diketahui → anggap kedai biasa
  else { s += { mall: 25, pref: 15, norm: 5 }[o.shopType] ?? 5; if (o.shopType === 'mall') why.push('kedai rasmi/flagship'); if (o.shopType === 'pref') why.push('penjual pilihan'); }

  if (o.rating == null) gaps++;
  else s += o.rating >= 4.8 ? 20 : o.rating >= 4.5 ? 15 : o.rating >= 4 ? 8 : 0;

  if (o.reviewCount == null) gaps++;
  else s += o.reviewCount >= 1000 ? 15 : o.reviewCount >= 100 ? 10 : o.reviewCount >= 20 ? 5 : 0;

  if (o.sold == null) gaps++;
  else s += o.sold >= 1000 ? 10 : o.sold >= 100 ? 6 : 0;

  if (o.shopAgeMonths == null) { gaps++; s += 3; } // tidak diketahui → markah neutral rendah
  else s += o.shopAgeMonths >= 24 ? 10 : o.shopAgeMonths >= 12 ? 7 : o.shopAgeMonths >= 3 ? 3 : 0;

  if (o.hasPhotoReviews) s += 5;
  if (o.hasReturns) s += 5;
  if (o.reviewCount >= 1000 && o.rating >= 4.5) why.push('banyak penilaian baik');

  const t = totalMyr(o);
  if (med && t != null && t < med * 0.5) { s -= 10; warn.push('harga jauh bawah pasaran — pastikan barang sama & tulen'); }
  if (o.rating >= 4.9 && o.reviewCount != null && o.reviewCount < 20) { s -= 10; warn.push('rating tinggi tapi sedikit ulasan'); }
  if (o.shopAgeMonths != null && o.shopAgeMonths < 3 && o.sold >= 1000) { s -= 5; warn.push('kedai baru, jualan tinggi'); }
  if (o.shopAgeMonths != null && o.shopAgeMonths < 3) why.push('kedai baru');
  if (o.hasReturns === false) why.push('tiada pemulangan');

  s = Math.max(0, Math.min(100, Math.round(s)));
  let level = s >= 70 ? 'ok' : s >= 45 ? 'wa' : 'ri';
  if (gaps >= 3) { warn.push(`data tidak lengkap (${gaps} isyarat tiada)`); if (level === 'ok') level = 'wa'; }
  const label = { ok: 'BOLEH DIPERCAYAI', wa: 'BERHATI-HATI', ri: 'BERISIKO' }[level];
  return { score: s, level, label, why, warn, gaps };
}

/** Kira jumlah, skor dan pilihan utama untuk senarai tawaran. */
export function rank(offers) {
  const med = median(offers.map(totalMyr));
  const rows = offers.map(o => {
    const total = totalMyr(o), trust = trustScore(o, med);
    return { o, total, trust, value: total == null ? Infinity : total * (1 + (100 - trust.score) / 200) };
  }).filter(r => r.total != null);
  const byPrice = [...rows].sort((a, b) => a.total - b.total);
  const safe = [...rows].sort((a, b) => b.trust.score - a.trust.score || a.total - b.total)[0] || null;
  const ok = rows.filter(r => r.trust.level !== 'ri');
  const rec = ok.length ? [...ok].sort((a, b) => a.value - b.value)[0] : null;
  return { rows: byPrice, cheapest: byPrice[0] || null, safest: safe, recommended: rec, median: med };
}
