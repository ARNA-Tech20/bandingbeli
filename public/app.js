import { PLATFORMS as P, rank } from './trust.js';
import { parseShared, sanitizeOffers, safeImage, cleanReviews, parseReviewLines } from './share.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const rm = n => 'RM ' + n.toFixed(2);
const fmtN = n => n >= 10000 ? (n / 1000).toFixed(0) + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n);
const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('bb3-' + k)); return v ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('bb3-' + k, JSON.stringify(v)) } catch {} } };
const COL = { shopee: '#ee4d2d', lazada: '#3a3fe0', temu: '#fb7701', taobao: '#f5a300', pdd: '#c8102e', tiktok: '#0fb5ae', aliexpress: '#e43225' };
const INI = { shopee: 'S', lazada: 'L', temu: 'T', taobao: '淘', pdd: '拼', tiktok: 'TT', aliexpress: 'AE' };
const dot = p => `<i class="dot" style="background:${COL[p]}"></i>`;
const stars = r => `<span class="stars" style="--p:${Math.max(0, Math.min(100, r / 5 * 100))}%" aria-hidden="true">★★★★★</span>`;
const ext = typeof chrome !== 'undefined' && chrome?.storage?.local && location.protocol === 'chrome-extension:';

/** Ilustrasi contoh (SVG) — supaya data contoh ada gambar. */
function illo(bg, bud, kase) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><ellipse cx="200" cy="250" rx="120" ry="14" fill="#000" opacity=".12"/><rect x="120" y="150" width="160" height="96" rx="44" fill="${kase}"/><rect x="120" y="150" width="160" height="40" rx="20" fill="#fff" opacity=".18"/><circle cx="200" cy="196" r="5" fill="#7cf29c"/><g transform="rotate(-18 150 110)"><circle cx="150" cy="96" r="34" fill="${bud}"/><rect x="138" y="110" width="24" height="70" rx="12" fill="${bud}"/><circle cx="142" cy="88" r="10" fill="#fff" opacity=".35"/></g><g transform="rotate(18 250 110)"><circle cx="250" cy="96" r="34" fill="${bud}"/><rect x="238" y="110" width="24" height="70" rx="12" fill="${bud}"/><circle cx="242" cy="88" r="10" fill="#fff" opacity=".35"/></g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const S = (platform, id, title, shopName, price, extra) => ({ platform, id, title, shopName, price, currency: P[platform].currency, shippingMyr: 0, source: 'manual', ...extra });
const IMG = {
  a: illo(['#ffe1d6', '#ffb59c'], '#1d1424', '#2a1638'), b: illo(['#e3e4ff', '#b6b9ff'], '#f6f6f6', '#3a3fe0'), c: illo(['#fff0d9', '#ffc98a'], '#fb7701', '#ffffff'),
  d: illo(['#fff6cc', '#ffd966'], '#2a1638', '#f5a300'), e: illo(['#ffe0e3', '#ff9ea8'], '#ffffff', '#c8102e'), f: illo(['#dff7ea', '#9fe3c0'], '#ffffff', '#1d1424'),
  g: illo(['#ece6f5', '#c9b8e6'], '#2a1638', '#ffffff'), h: illo(['#e0f0ff', '#9ccaff'], '#1d1424', '#3a3fe0') };
const SAMPLE = [
  S('shopee', 's1', 'TWS Pro 5 ANC Earbuds Bluetooth 5.3', 'AudioMY Official', 89, { group: 'TWS Pro 5', discountMyr: 5, shopType: 'mall', rating: 4.9, reviewCount: 3200, sold: 8000, shopAgeMonths: 40, hasPhotoReviews: true, hasReturns: true, image: IMG.a,
    reviews: [{ r: 5, t: 'Bunyi jelas, ANC berfungsi dalam LRT. Sampai 2 hari.', a: 'a***n' }, { r: 5, t: 'Original, ada sticker SIRIM & warranty 1 tahun.', a: 'fiq_88' }, { r: 4, t: 'Bateri ~5 jam, case agak besar.', a: 'n***a' }] }),
  S('shopee', 's2', 'TWS Pro 5 ANC (Ready Stock KL)', 'GadgetKita', 69, { group: 'TWS Pro 5', shopType: 'pref', rating: 4.8, reviewCount: 640, sold: 2100, shopAgeMonths: 26, hasPhotoReviews: true, hasReturns: true, shippingMyr: 4.9, image: IMG.g,
    reviews: [{ r: 5, t: 'Sama macam official, harga lagi murah.', a: 'Zul' }, { r: 4, t: 'Packaging biasa tapi barang ok.', a: 'h***i' }] }),
  S('shopee', 's3', 'Earbuds TWS Pro 5 murah COD', 'Kedai Murah2u', 29.9, { shopType: 'norm', rating: 4.9, reviewCount: 14, sold: 1500, shopAgeMonths: 2, hasPhotoReviews: false, hasReturns: false, image: IMG.e,
    reviews: [{ r: 2, t: 'Bukan original, bunyi pecah.', a: 'r***' }] }),
  S('lazada', 'l1', 'TWS Pro 5 Wireless Bluetooth 5.3', 'GadgetHub', 79, { group: 'TWS Pro 5', shopType: 'pref', rating: 4.7, reviewCount: 420, sold: 900, shopAgeMonths: 20, hasPhotoReviews: true, hasReturns: true, shippingMyr: 4.9, image: IMG.b,
    reviews: [{ r: 5, t: 'Sama seperti dalam gambar, sambung laju.', a: 'Hafiz' }, { r: 3, t: 'Kotak sedikit kemek tapi berfungsi.', a: 'Mei L.' }] }),
  S('lazada', 'l2', 'TWS Pro 5 ANC Original — LazMall', 'AudioMY LazMall', 92, { group: 'TWS Pro 5', shopType: 'mall', rating: 4.9, reviewCount: 1100, sold: 3400, shopAgeMonths: 48, hasPhotoReviews: true, hasReturns: true, image: IMG.h,
    reviews: [{ r: 5, t: 'Pulangan 15 hari, rasa selamat beli di sini.', a: 'Aina' }] }),
  S('temu', 't1', 'Fon telinga TWS sentuh, bass kuat', 'Temu Audio Store', 32.5, { shopType: 'norm', rating: 4.5, reviewCount: 850, sold: 5000, shopAgeMonths: 14, hasPhotoReviews: true, hasReturns: true, image: IMG.c,
    reviews: [{ r: 4, t: 'Ok untuk harga ini, mikrofon kurang jelas.', a: 'Siti' }, { r: 2, t: 'Sebelah kanan kadang terputus.', a: 'K***' }] }),
  S('temu', 't2', 'TWS Earbuds HiFi ANC dengan skrin sentuh', 'SoundWave Official', 45.9, { shopType: 'mall', rating: 4.6, reviewCount: 2300, sold: 12000, shopAgeMonths: 30, hasPhotoReviews: true, hasReturns: true, image: IMG.f,
    reviews: [{ r: 5, t: 'Skrin pada case memang berguna.', a: 'Daniel' }] }),
  S('taobao', 'b1', 'TWS 降噪耳机 蓝牙5.3', '音频旗舰店', 99, { shopType: 'mall', rating: 4.8, reviewCount: 5000, sold: 10000, shopAgeMonths: 60, hasPhotoReviews: true, hasReturns: true, taxed: true, image: IMG.d,
    reviews: [{ r: 5, t: '音质很好，降噪效果不错。', a: 't**1' }] }),
  S('taobao', 'b2', '蓝牙耳机 入耳式 长续航', '数码小铺', 59, { shopType: 'norm', rating: 4.7, reviewCount: 380, sold: 2000, shopAgeMonths: 18, hasPhotoReviews: true, hasReturns: true, taxed: true, image: IMG.g, reviews: [] }),
  S('pdd', 'p1', '蓝牙耳机 超低价 无线运动', '好物小店', 19.9, { shopType: 'norm', rating: 4.9, reviewCount: 12, sold: 3000, shopAgeMonths: 2, hasPhotoReviews: false, hasReturns: false, taxed: true, image: IMG.e, reviews: [] }),
  S('pdd', 'p2', '品牌蓝牙耳机 降噪 官方正品', '品牌官方旗舰店', 69, { shopType: 'mall', rating: 4.8, reviewCount: 2600, sold: 50000, shopAgeMonths: 36, hasPhotoReviews: true, hasReturns: true, taxed: true, image: IMG.a,
    reviews: [{ r: 5, t: '百亿补贴，正品，物流快。', a: '小*' }] }),
  S('tiktok', 'k1', 'Earbuds TWS Pro Bass Kuat Bluetooth 5.3', 'GadgetLive MY', 19.9, { shopType: 'pref', rating: 4.8, reviewCount: 960, sold: 12300, shopAgeMonths: 10, hasPhotoReviews: true, hasReturns: true, image: IMG.f,
    reviews: [{ r: 5, t: 'Beli masa live, dapat harga flash sale. Bass memang kuat.', a: 'Aiman' }, { r: 4, t: 'Ok, tapi mic biasa je.', a: 's***h' }] }),
  S('tiktok', 'k2', 'TWS Pro 5 ANC Original Warranty MY', 'AudioMY Official', 85, { group: 'TWS Pro 5', shopType: 'mall', rating: 4.9, reviewCount: 410, sold: 1800, shopAgeMonths: 22, hasPhotoReviews: true, hasReturns: true, image: IMG.a,
    reviews: [{ r: 5, t: 'Sama dengan kedai Shopee mereka, harga live lagi murah.', a: 'Farah' }] }),
  S('aliexpress', 'x1', 'TWS Bluetooth 5.3 Earbuds ANC Wireless', 'AudioTech Official Store', 24.59, { shopType: 'mall', rating: 4.7, reviewCount: 3100, sold: 5000, shopAgeMonths: 50, hasPhotoReviews: true, hasReturns: true, image: IMG.h,
    reviews: [{ r: 5, t: 'Sampai ke Seremban dalam 9 hari, kualiti bagus untuk harga.', a: 'M***r' }, { r: 3, t: 'Penghantaran lambat sikit.', a: 'Lee' }] })];

// Pindah dari versi lama (bb2-) kecuali jika hanya data contoh lama.
{ const oldRows = (() => { try { return JSON.parse(localStorage.getItem('bb2-rows')) } catch { return null } })();
  if (ls.get('rows', null) == null && Array.isArray(oldRows) && oldRows.some(o => !/^s[1-5]$/.test(o.id))) { ls.set('rows', oldRows); try { ls.set('cfg', JSON.parse(localStorage.getItem('bb2-cfg')) || {}) } catch {} } }
let rows = ls.get('rows', null), isSample = false, edit = null, filter = 'all', live = null, lastRec = null;
const expanded = new Set(), picked = new Set();
// Mula kosong. Jika storan hanya mengandungi data contoh lama, buang.
const SAMPLE_IDS = new Set(SAMPLE.map(o => o.id).concat(['s1', 's2', 's3', 's4', 's5']));
if (!Array.isArray(rows) || (rows.length && rows.every(o => SAMPLE_IDS.has(o.id)))) rows = [];
else rows = rows.filter(o => !SAMPLE_IDS.has(o.id) || o.source !== 'manual' || !String(o.image || '').startsWith('data:image/svg'));
const cfg = Object.assign({ CNY: 0.605, USD: 4.2, fwd: 12, max: '8', code: '', sort: 'harga', view: 'platform', group: 'all', on: Object.keys(P) }, ls.get('cfg', {}));
const saveAll = () => { ls.set('rows', isSample ? [] : rows); ls.set('cfg', cfg) };

// Harga RM dikira di sini supaya perubahan kadar & forwarder terus memberi kesan.
const prep = o => {
  const r = o.currency === 'MYR' ? 1 : cfg[o.currency];
  const fwd = o.source !== 'manual' && (o.platform === 'taobao' || o.platform === 'pdd') ? +cfg.fwd || 0 : 0;
  return { ...o, priceMyr: r ? +(o.price * r).toFixed(2) : null, shippingMyr: (+o.shippingMyr || 0) + fwd };
};

/** Masukkan tawaran (dari sambungan/import); jika sama platform+id, gabung (kekalkan ulasan/gambar sedia ada). */
function mergeOffers(list) {
  if (!list.length) return 0;
  if (isSample) { rows = []; isSample = false }
  for (const o of list) {
    o.id = String(o.id).startsWith(o.platform + ':') ? o.id : o.platform + ':' + o.id;
    const i = rows.findIndex(r => r.id === o.id);
    if (i >= 0) {
      const old = rows[i];
      rows[i] = { ...old, ...Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length))) };
    } else rows.push(o);
  }
  saveAll(); render(); return list.length;
}

// ── Carian & pautan platform ──
const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M7 17 17 7M9 7h8v8"/></svg>';
$('chips').innerHTML = Object.entries(P).map(([k, v]) => `<span class="chipw"><input type="checkbox" value="${k}" aria-label="Cari ${v.name} melalui API" ${cfg.on.includes(k) ? 'checked' : ''}><a class="chip" id="lnk-${k}" href="${v.search}" target="_blank" rel="noopener" title="Buka carian ${v.name}">${dot(k)}${v.name}<small id="src-${k}"></small>${ARROW}</a></span>`).join('');
const upLinks = () => { const q = encodeURIComponent($('q').value.trim()); for (const k in P) $('lnk-' + k).href = P[k].search + q };
$('q').addEventListener('input', upLinks);
$('howLink').addEventListener('click', () => { $('cara').open = true });
$('chips').addEventListener('change', () => { cfg.on = [...document.querySelectorAll('#chips input:checked')].map(i => i.value); saveAll() });

const howTo = ext
  ? 'Taip barang, buka kedai, kemudian klik ikon BandingBeli di Chrome untuk imbas.'
  : 'Taip barang, kemudian ketik kedai untuk buka carian.';
let backend = null;
(async () => {
  if (ext) { $('stat').textContent = 'Tekan Cari — sambungan akan cari di semua kedai dan masukkan harga secara automatik.'; document.body.classList.add('nobackend'); return }
  try {
    const r = await fetch('api/status'); if (!r.ok) throw 0;
    const s = await r.json(); if (!s?.sources) throw 0;
    const on = Object.entries(s.sources).filter(([, v]) => v).map(([k]) => k);
    if (!on.length) throw 0;
    backend = s; for (const k of on) $('src-' + k).textContent = 'API';
    $('codeBox').hidden = !s.needsCode;
    $('stat').textContent = `${on.map(k => P[k].name).join(', ')} dicari terus melalui API. ${howTo}`;
  } catch { $('stat').textContent = bridge ? 'Sambungan BandingBeli dikesan — tekan Cari, harga masuk automatik.' : howTo; document.body.classList.add('nobackend') }
})();

// Panel hasil carian. Dengan sambungan Chrome: carian AUTO (status setiap kedai).
// Tanpa sambungan: butang besar untuk buka carian di setiap kedai.
const opened = new Set();
let auto = null; // { q, st: {platform: {state, n, err}}, done }
let bridge = document.documentElement.dataset.bbExt || null;
const canAuto = () => !!(ext || bridge);
function tileState(k) {
  const a = auto?.st?.[k];
  if (!a) return opened.has(k) ? ['done', '✓ Sudah dibuka'] : ['', 'Buka hasil ↗'];
  if (a.state === 'wait') return ['wait', 'Menunggu…'];
  if (a.state === 'loading') return ['load', 'Sedang mencari…'];
  if (a.n) return ['done', `✓ ${a.n} tawaran masuk`];
  return ['fail', `${a.err || 'Tiada hasil'} — buka ↗`];
}
function showPanel(q) {
  if (!q) { $('spanel').innerHTML = ''; return }
  const enc = encodeURIComponent(q), isAuto = auto && auto.q === q;
  const total = isAuto ? Object.values(auto.st).reduce((t, a) => t + (a.n || 0), 0) : 0;
  const head = isAuto
    ? `<b>${auto.done ? `Selesai: ${total} tawaran untuk "${esc(q)}"` : `Mencari "${esc(q)}" di ${Object.keys(auto.st).length} kedai…`}</b><span>${auto.done ? 'Hasil sudah masuk ke senarai di bawah. Kedai yang gagal boleh dibuka secara manual.' : 'Sambungan BandingBeli sedang membuka kedai di tab latar. Hasil masuk sendiri — tak perlu buat apa-apa.'}</span>`
    : `<b>Cari "${esc(q)}" di setiap kedai</b><span>Ketik kedai untuk buka hasil carian dalam tab baharu.</span>`;
  const note = isAuto ? '' : `<div class="spn">${canAuto() ? '' : '<b>Mahu harga masuk sendiri?</b> Pasang sambungan Chrome BandingBeli di PC — selepas itu tekan Cari dan semua harga masuk automatik. '}<b>Atau:</b> di telefon, buka produk → <b>Kongsi → BandingBeli</b>, atau tampal pautan di <a href="#tambah">Tambah tawaran</a>.</div>`;
  $('spanel').innerHTML = `<div class="sp${isAuto && !auto.done ? ' busy' : ''}"><div class="sph"><div>${head}</div><button type="button" class="ghost light" id="spX" aria-label="Tutup">✕</button></div>
    ${isAuto && !auto.done ? '<div class="spbar"><i></i></div>' : ''}
    <div class="spg">${Object.entries(P).map(([k, v]) => { const [cls, txt] = tileState(k); return `<a class="spt ${cls}" data-k="${k}" href="${esc(v.search + enc)}" target="_blank" rel="noopener" style="--pc:${COL[k]}"><i class="spi">${INI[k]}</i><span><b>${v.name}</b><small>${esc(txt)}</small></span></a>` }).join('')}</div>${note}</div>`;
  if (isAuto && !auto.done) { const done = Object.values(auto.st).filter(a => a.state === 'done').length; $('spanel').querySelector('.spbar i').style.width = Math.max(6, done / Object.keys(auto.st).length * 100) + '%' }
  $('spX').onclick = () => { if (auto && !auto.done) sendBg({ type: 'cancel' }); auto = null; $('spanel').innerHTML = ''; cfg.lastQ = ''; saveAll() };
  cfg.lastQ = q; saveAll();
}

// ── Hubungan dengan sambungan (carian auto) ──
function sendBg(m) {
  if (ext) chrome.runtime.sendMessage(m).catch(() => {});
  else window.postMessage({ source: 'bb-app', ...m }, location.origin);
}
function onBg(m) {
  if (m.type === 'hello') { bridge = m.version || '1'; if (!backend) $('stat').textContent = 'Sambungan BandingBeli dikesan — tekan Cari, harga masuk automatik.'; return }
  if (!auto) return;
  if (m.type === 'status') auto.st[m.platform] = { state: 'loading' };
  if (m.type === 'results') {
    const list = sanitizeOffers(m.offers || []).map(o => ({ ...o, source: 'auto' }));
    auto.st[m.platform] = { state: 'done', n: list.length, err: m.error };
    if (list.length) mergeOffers(list);
  }
  if (m.type === 'done') { auto.done = true; $('msg').textContent = `Carian auto selesai.`; }
  showPanel(auto.q);
}
if (ext) chrome.runtime.onMessage.addListener(m => { if (m?.from === 'bb-bg') onBg(m) });
window.addEventListener('message', e => { if (e.source === window && e.data?.source === 'bb-ext') onBg(e.data) });
if (!ext) window.postMessage({ source: 'bb-app', type: 'ping' }, location.origin);

function autoSearch(q) {
  const plats = cfg.on.length ? cfg.on : Object.keys(P);
  rows = rows.filter(o => o.source !== 'auto'); isSample = false;
  auto = { q, st: Object.fromEntries(plats.map(p => [p, { state: 'wait' }])), done: false };
  saveAll(); render(); showPanel(q);
  sendBg({ type: 'search', q, platforms: plats, max: +cfg.max || 8 });
}
document.addEventListener('click', e => {
  const t = e.target.closest('.spt'); if (!t) return;
  opened.add(t.dataset.k); t.classList.add('done'); t.querySelector('small').textContent = '✓ Sudah dibuka';
});

$('sf').addEventListener('submit', async e => {
  e.preventDefault(); upLinks();
  const q = $('q').value.trim(); if (q.length < 2) { $('stat').textContent = 'Taip sekurang-kurangnya 2 huruf.'; return }
  if (canAuto()) autoSearch(q); else showPanel(q);
  $('q').blur();
  setTimeout(() => $('spanel').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  if (!backend || canAuto()) return;
  const plats = cfg.on.filter(p => backend.sources[p]);
  $('go').disabled = true; $('stat').textContent = `Mencari "${q}"…`;
  try {
    const r = await fetch(`api/search?q=${encodeURIComponent(q)}&max=${cfg.max}&platforms=${plats.join(',')}`, { headers: cfg.code ? { 'x-access-code': cfg.code } : {} });
    const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Ralat ' + r.status);
    if (d.rates?.CNY) { cfg.CNY = d.rates.CNY; cfg.USD = d.rates.USD; $('fxc').value = cfg.CNY; $('fxu').value = cfg.USD }
    live = { q, errors: d.errors };
    mergeOffers(d.offers.map(o => ({ ...o, shippingMyr: 0 })));
    $('stat').textContent = `${d.offers.length} tawaran ditemui melalui API. ${howTo}`;
  } catch (err) { $('stat').textContent = 'Carian gagal: ' + err.message }
  finally { $('go').disabled = false }
});

// ── Senarai tawaran ──
function ring(t, light) {
  const c = { ok: 'var(--ok)', wa: 'var(--wa)', ri: 'var(--ri)' }[t.level];
  const bg = light ? 'background:conic-gradient(#fff calc(var(--v)*1%),rgba(255,255,255,.3) 0)' : '';
  return `<div class="ring" style="--v:${t.score};--c:${c};${bg}" role="img" aria-label="Skor kepercayaan ${t.score} daripada 100"><span${light ? ' style="background:#e8521a;color:#fff"' : ''}>${t.score}</span></div>`;
}
function media(o, big) {
  const img = safeImage(o.image);
  return img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-i="${INI[o.platform]}">` : `<span class="ini${big ? ' big' : ''}">${INI[o.platform]}</span>`;
}

function render() {
  $('sample').hidden = !isSample;
  if (isSample) $('sampleX').onclick = () => { rows = []; isSample = false; cfg.group = 'all'; saveAll(); render() };
  $('errs').innerHTML = live ? Object.entries(live.errors || {}).map(([k, v]) => `<li><b>${esc(P[k]?.name || k)}:</b> ${esc(v)}</li>`).join('') : '';
  const groups = [...new Set(rows.map(o => o.group).filter(Boolean))].sort();
  if (cfg.group !== 'all' && cfg.group !== '-' && !groups.includes(cfg.group)) cfg.group = 'all';
  $('grp').hidden = !groups.length;
  $('grp').innerHTML = groups.length ? '<span class="note">Produk:</span>' + [['all', 'Semua produk'], ...groups.map(g => [g, g]), ['-', 'Belum ditanda']].map(([k, l]) =>
    `<button type="button" data-g="${esc(k)}" aria-pressed="${cfg.group === k}">${esc(l)}${k !== 'all' ? ` <small>${rows.filter(o => k === '-' ? !o.group : o.group === k).length}</small>` : ''}</button>`).join('') : '';
  $('grpList').innerHTML = groups.map(g => `<option value="${esc(g)}">`).join('');
  // Banding hanya dalam produk yang dipilih supaya cadangan & median adil
  const inGroup = rows.filter(o => cfg.group === 'all' || (cfg.group === '-' ? !o.group : o.group === cfg.group));
  const r = rank(inGroup.map(prep));
  lastRec = r.recommended;
  const present = [...new Set(r.rows.map(x => x.o.platform))];
  if (filter !== 'all' && filter !== 'ok' && !present.includes(filter)) filter = 'all';
  $('flt').innerHTML = [['all', 'Semua'], ['ok', 'Dipercayai'], ...present.map(p => [p, P[p].name])].map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${filter === k}">${P[k] ? dot(k) : ''}${l}</button>`).join('');
  $('sort').value = cfg.sort;
  for (const b of document.querySelectorAll('#view button')) b.setAttribute('aria-pressed', b.dataset.v === cfg.view);

  document.body.classList.toggle('kosong', !rows.length);
  if (!r.rows.length) {
    $('picks').innerHTML = rows.length
      ? `<div class="tag hero"><div class="hbody"><b>Tiada tawaran untuk produk ini</b><span class="ti">Pilih "Semua produk" atau tanda tawaran lain.</span></div></div>`
      : `<div class="tag hero start"><div class="hbody"><b>Mula membanding</b>
        <ol class="steps"><li><span>1</span><div>Taip nama barang dan tekan <strong>Cari</strong>, kemudian ketik kedai untuk buka hasil carian.</div></li>
        <li><span>2</span><div>${ext ? 'Klik ikon BandingBeli di Chrome untuk imbas kedai-kedai di halaman itu.' : 'Di PC: imbas dengan sambungan Chrome. Di telefon: tekan <strong>Kongsi → BandingBeli</strong> pada produk, atau tampal pautan di bawah.'}</div></li>
        <li><span>3</span><div>BandingBeli susun harga sebenar (RM) dan skor kepercayaan setiap kedai.</div></li></ol>
        <div class="row" style="margin-top:4px"><button type="button" class="ghost light" id="demoBtn">Lihat contoh demo</button><a class="ghost light btnlink" href="#tambah">Tambah tawaran</a></div></div></div>`;
    $('cnt').textContent = ''; $('verdict').textContent = rows.length ? '' : '';
    $('tb').innerHTML = rows.length ? '<div class="empty">Tiada tawaran untuk tapisan ini.</div>' : '';
    const d = $('demoBtn'); if (d) d.onclick = () => { rows = SAMPLE.map(o => ({ ...o })); isSample = true; render(); document.querySelector('.res').scrollIntoView({ behavior: 'smooth' }) };
    return;
  }
  $('verdict').textContent = r.recommended ? `Kami bandingkan ${r.rows.length} tawaran dari ${present.length} platform` : 'Tiada tawaran yang cukup selamat — semak amaran setiap kad';
  const small = (lbl, x) => `<div class="tag mini">${x ? `<div class="mthumb" style="background:${COL[x.o.platform]}">${media(x.o)}</div><div><b>${lbl}</b><span class="pr">${rm(x.total)}</span><span class="sc">${dot(x.o.platform)}${esc(P[x.o.platform].name)} · skor ${x.trust.score}</span></div>` : `<div><b>${lbl}</b><span class="pr">—</span></div>`}</div>`;
  const h = r.recommended;
  $('picks').innerHTML = (h
    ? `<div class="tag hero"><div class="hthumb" style="background:${COL[h.o.platform]}">${media(h.o, true)}</div><div class="hbody"><b>Cadangan terbaik (harga × kepercayaan)</b><span class="ti">${dot(h.o.platform)} ${esc(P[h.o.platform].name)} · ${esc(h.o.title)}</span>
        <div class="big"><div><span class="pr">${rm(h.total)}</span>${h.o.rating != null ? `<span class="hst">${stars(h.o.rating)} ${(+h.o.rating).toFixed(1)}${h.o.reviewCount != null ? ` · ${fmtN(h.o.reviewCount)} ulasan` : ''}</span>` : ''}<span class="pill">${h.trust.label}</span></div>${ring(h.trust, true)}</div></div></div>`
    : `<div class="tag hero"><div class="hbody"><b>Tiada cadangan</b><span class="ti">Semua tawaran dinilai berisiko. Semak amaran atau tambah tawaran lain.</span></div></div>`)
    + `<div class="stack2">${small('Paling murah', r.cheapest)}${small('Paling dipercayai', r.safest)}</div>`;

  const SORT = { harga: (a, b) => a.total - b.total, cadangan: (a, b) => a.value - b.value, skor: (a, b) => b.trust.score - a.trust.score || a.total - b.total, ulasan: (a, b) => (b.o.reviewCount ?? -1) - (a.o.reviewCount ?? -1) };
  const shown = r.rows.filter(x => filter === 'all' || (filter === 'ok' ? x.trust.level === 'ok' : x.o.platform === filter)).sort(SORT[cfg.sort] || SORT.harga);
  $('cnt').textContent = `${shown.length} daripada ${r.rows.length}`;
  const SRC = { manual: 'manual', imbas: 'imbas', kongsi: 'kongsi', rasmi: 'API rasmi', auto: 'auto' };
  const card = (x, best) => {
    const o = x.o, sym = o.currency === 'CNY' ? '¥' : o.currency === 'USD' ? 'US$' : 'RM ', u = safeUrl(o.url), isRec = lastRec && lastRec.o === o;
    const extra = [o.discountMyr ? `− voucher ${rm(+o.discountMyr)}` : '', o.shippingMyr ? `+ pos ${rm(o.shippingMyr)}` : '', o.taxed ? '+ cukai 10%' : ''].filter(Boolean).join(' ');
    const revs = cleanReviews(o.reviews);
    const facts = [o.reviewCount != null && `${fmtN(o.reviewCount)} ulasan`, o.sold != null && `${fmtN(o.sold)} terjual`].filter(Boolean).join(' · ');
    const sel = picked.has(o.id);
    return `<article class="card${isRec ? ' rec' : ''}${sel ? ' picked' : ''}">
      <div class="media" style="--pc:${COL[o.platform]}">${media(o, true)}
        <span class="badge">${dot(o.platform)}${esc(P[o.platform].name)}</span>${isRec ? '<span class="ribbon">★ Cadangan</span>' : best ? '<span class="ribbon alt">Terbaik di platform</span>' : ''}
        <span class="srcb">${SRC[o.source] || 'manual'}</span>${ring(x.trust)}</div>
      <div class="body">
        ${o.group ? `<span class="gchip">≡ ${esc(o.group)}</span>` : ''}<h3 class="ttl">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(o.title)}</a>` : esc(o.title)}</h3>
        ${o.shopName ? `<div class="shop">${o.shopType === 'mall' ? '<span class="mall">Rasmi</span>' : o.shopType === 'pref' ? '<span class="mall pref">Pilihan</span>' : ''}${esc(o.shopName)}</div>` : o.shopType === 'mall' ? '<div class="shop"><span class="mall">Kedai rasmi</span></div>' : ''}
        <div class="rate">${o.rating != null ? `${stars(o.rating)}<b>${(+o.rating).toFixed(1)}</b>` : '<span class="norate">Tiada rating</span>'}${facts ? `<span>${facts}</span>` : ''}</div>
        <div class="price"><span class="t">${rm(x.total)}</span><span class="o">${sym}${(+o.price).toFixed(2)}${extra ? ' ' + extra : ''}</span></div>
        <div class="trust"><span class="pill ${x.trust.level}">${x.trust.label}</span>${x.trust.why.length ? `<span class="why">${esc(x.trust.why.join(' · '))}</span>` : ''}${x.trust.warn.length ? `<div class="warn">⚠ ${esc(x.trust.warn.join(' · '))}</div>` : ''}</div>
        ${revs.length ? `<details class="rev"><summary>Ulasan pembeli <span>${revs.length}</span></summary><ul>${revs.map(v => `<li>${v.r ? `${stars(v.r)} ` : ''}<p>${esc(v.t)}</p>${v.a ? `<small>— ${esc(v.a)}</small>` : ''}</li>`).join('')}</ul></details>`
          : `<p class="norev">Tiada ulasan disimpan. ${ext ? 'Buka halaman produk dan imbas untuk ambil ulasan.' : 'Tekan Sunting untuk tambah.'}</p>`}
        ${o.note ? `<p class="why">${esc(o.note)}</p>` : ''}
        <div class="acts">${u ? `<a class="go" href="${esc(u)}" target="_blank" rel="noopener">Lihat di ${esc(P[o.platform].name)} ↗</a>` : '<span></span>'}<span><button type="button" class="ghost tick" data-s="${esc(o.id)}" aria-pressed="${sel}" title="Pilih untuk tanda produk sama">${sel ? '✓ Dipilih' : 'Tanda'}</button><button type="button" class="ghost" data-e="${esc(o.id)}">Sunting</button><button type="button" class="ghost" data-d="${esc(o.id)}" aria-label="Buang">✕</button></span></div>
      </div></article>`;
  };
  const empty = '<div class="empty">Tiada tawaran untuk tapisan ini.</div>';
  $('tb').className = cfg.view === 'platform' ? 'groups' : 'cards';
  if (cfg.view !== 'platform') { $('tb').innerHTML = shown.map(x => card(x)).join('') || empty; }
  else {
    // Platform dengan pilihan terbaik (harga × kepercayaan) di atas
    const bestVal = p => Math.min(...shown.filter(x => x.o.platform === p).map(x => x.trust.level === 'ri' ? x.value * 2 : x.value));
    const order = [...new Set(shown.map(x => x.o.platform))].sort((a, b) => bestVal(a) - bestVal(b));
    $('tb').innerHTML = order.map(p => {
      const list = shown.filter(x => x.o.platform === p), ok = list.filter(x => x.trust.level !== 'ri');
      const best = (ok.length ? ok : list).slice().sort((a, b) => a.value - b.value)[0];
      const lo = Math.min(...list.map(x => x.total)), hi = Math.max(...list.map(x => x.total));
      const open = expanded.has(p), vis = open ? list : list.slice(0, 3);
      return `<section class="grp" style="--pc:${COL[p]}"><header class="gh"><div class="gt">${dot(p)}<h3>${esc(P[p].name)}</h3><span class="note">${list.length} kedai · ${lo === hi ? rm(lo) : `${rm(lo)} – ${rm(hi)}`}</span></div>
        ${best ? `<div class="gb">Terbaik: <b>${esc(best.o.shopName || best.o.title.slice(0, 28))}</b> · ${rm(best.total)} · skor ${best.trust.score}</div>` : ''}</header>
        ${list.length > 1 ? '<p class="swipe">Leret ke kiri untuk kedai lain →</p>' : ''}<div class="grow">${vis.map(x => card(x, x === best && list.length > 1)).join('')}</div>
        ${list.length > 3 ? `<button type="button" class="ghost more" data-x="${p}">${open ? 'Tunjuk 3 sahaja' : `Tunjuk semua ${list.length} kedai`}</button>` : ''}</section>`;
    }).join('') || empty;
  }
  selBar();
  for (const img of document.querySelectorAll('#tb img, #picks img')) img.addEventListener('error', () => { const box = img.parentElement; img.remove(); if (!box.querySelector('.ini')) box.insertAdjacentHTML('afterbegin', `<span class="ini big">${esc(img.dataset.i || '')}</span>`) }, { once: true });
}
$('flt').addEventListener('click', e => { const f = e.target.closest('[data-f]')?.dataset.f; if (f) { filter = f; render() } });
$('view').addEventListener('click', e => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) { cfg.view = v; saveAll(); render() } });
$('grp').addEventListener('click', e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g) { cfg.group = g; saveAll(); render() } });

// ── Tanda produk sama ──
function selBar() {
  for (const id of [...picked]) if (!rows.some(r => r.id === id)) picked.delete(id);
  const n = picked.size; $('selbar').hidden = !n; if (!n) return;
  $('selN').textContent = `${n} tawaran dipilih`;
  const names = [...new Set(rows.filter(r => picked.has(r.id)).map(r => r.group).filter(Boolean))];
  if (!$('selName').value && names.length === 1) $('selName').value = names[0];
  $('selUn').hidden = !rows.some(r => picked.has(r.id) && r.group);
}
$('selForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('selName').value.trim().slice(0, 60); if (!name) { $('selName').focus(); return }
  for (const r of rows) if (picked.has(r.id)) r.group = name;
  const n = picked.size; picked.clear(); $('selName').value = ''; isSample = false;
  cfg.group = name; saveAll(); render();
  $('msg').textContent = `${n} tawaran ditanda sebagai "${name}". Cadangan kini dibanding dalam produk ini sahaja.`;
});
$('selUn').addEventListener('click', () => { for (const r of rows) if (picked.has(r.id)) delete r.group; picked.clear(); saveAll(); render(); $('msg').textContent = 'Tanda produk dibuang.' });
$('selX').addEventListener('click', () => { picked.clear(); $('selName').value = ''; render() });

$('sort').addEventListener('change', () => { cfg.sort = $('sort').value; saveAll(); render() });

// ── Borang ──
$('pf').innerHTML = Object.entries(P).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
const curLabel = c => c === 'CNY' ? 'Harga (¥ CNY)' : c === 'USD' ? 'Harga (US$)' : 'Harga (RM)';
const syncCur = () => { const c = P[$('pf').value].currency; $('prl').textContent = curLabel(c); if (!edit) $('txf').checked = c === 'CNY' };
$('pf').addEventListener('change', syncCur); syncCur();
const F = { platform: 'pf', title: 'tf', url: 'lf', price: 'prf', shippingMyr: 'shf', discountMyr: 'dsf', group: 'gpf', shopType: 'stf', rating: 'rf', reviewCount: 'rcf', sold: 'sof', shopAgeMonths: 'agf', shopName: 'snf' };
const NUM = ['price', 'shippingMyr', 'discountMyr', 'rating', 'reviewCount', 'sold', 'shopAgeMonths'];
let pending = null, formImg = null;
const showImg = () => { $('imgPrev').innerHTML = formImg ? `<img src="${esc(formImg)}" alt="Gambar produk"><button type="button" class="ghost" id="imgDel">Buang gambar</button>` : ''; if (formImg) $('imgDel').onclick = () => { formImg = null; $('imgf').value = ''; showImg() } };
function resetForm() { $('of').reset(); edit = null; pending = null; formImg = null; showImg(); $('sb').textContent = 'Tambah ke senarai'; $('cb').hidden = true; $('ftitle').textContent = 'Tambah sebut harga secara manual'; syncCur() }

// Kecilkan gambar dari telefon/PC → JPEG ≤ 480px supaya muat dalam storan pelayar.
$('imgf').addEventListener('change', async () => {
  const f = $('imgf').files[0]; if (!f) return;
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    formImg = c.toDataURL('image/jpeg', 0.8); showImg();
  } catch { $('msg').textContent = 'Gambar tidak dapat dibaca.' }
});

$('of').addEventListener('submit', e => {
  e.preventDefault();
  const old = edit ? rows.find(r => r.id === edit) : null;
  const o = { ...(old || {}), id: edit ?? 'm' + Date.now(), source: old?.source || pending?.source || 'manual' };
  for (const [k, id] of Object.entries(F)) { const v = $(id).value; o[k] = NUM.includes(k) ? (v === '' ? null : parseFloat(v)) : v.trim() || null }
  o.shippingMyr = o.shippingMyr || 0; o.discountMyr = o.discountMyr || 0; o.price = o.price || 0; if (!o.group) delete o.group;
  o.currency = old?.currency || pending?.currency || P[o.platform].currency;
  o.hasPhotoReviews = $('phf').checked; o.hasReturns = $('ref').checked; o.taxed = $('txf').checked;
  o.image = formImg; o.reviews = parseReviewLines($('rvf').value);
  if (isSample) { rows = []; isSample = false }
  const i = rows.findIndex(r => r.id === o.id); if (i >= 0) rows[i] = o; else rows.push(o);
  saveAll(); render(); $('msg').textContent = edit ? 'Dikemas kini.' : 'Ditambah ke senarai.'; resetForm();
});
$('cb').addEventListener('click', resetForm);

function openForm(o, title) {
  $('mform').open = true;
  for (const [k, id] of Object.entries(F)) if (o[k] != null) $(id).value = o[k];
  $('prl').textContent = curLabel(o.currency || P[o.platform].currency);
  $('ftitle').textContent = title; $('cb').hidden = false;
  $('of').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => (o.price == null ? $('prf') : $('rf')).focus({ preventScroll: true }), 300);
}

$('tb').addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset || {};
  if (d.x) { expanded.has(d.x) ? expanded.delete(d.x) : expanded.add(d.x); render(); return }
  if (d.s) { picked.has(d.s) ? picked.delete(d.s) : picked.add(d.s); render(); return }
  if (d.d) {
    const idx = rows.findIndex(r => String(r.id) === d.d); if (idx < 0) return; const gone = rows[idx]; rows.splice(idx, 1); isSample = false; saveAll(); render();
    $('msg').innerHTML = 'Dibuang. <button type="button" class="ghost" id="undo" style="min-height:36px">Buat asal</button>';
    $('undo').onclick = () => { rows.splice(idx, 0, gone); saveAll(); render(); $('msg').textContent = 'Dipulihkan.' };
  }
  if (d.e) {
    const o = rows.find(r => String(r.id) === d.e); if (!o) return;
    resetForm(); edit = o.id;
    $('phf').checked = !!o.hasPhotoReviews; $('ref').checked = !!o.hasReturns; $('txf').checked = !!o.taxed;
    for (const k of NUM) $(F[k]).value = '';
    formImg = safeImage(o.image); showImg();
    $('rvf').value = cleanReviews(o.reviews).map(v => (v.r ? v.r + ' ' : '') + v.t).join('\n');
    $('sb').textContent = 'Simpan perubahan';
    openForm(o, 'Sunting tawaran');
  }
});

// ── Kongsi pautan (telefon) & tampal ──
function fillFromShared(data, from) {
  const s = parseShared(data);
  if (!s.platform && !s.url) return 'Tiada pautan Shopee/Lazada/Temu/Taobao/PDD dikenal pasti.';
  resetForm();
  pending = { source: 'kongsi', currency: s.currency || (s.platform && P[s.platform].currency) };
  if (s.platform) $('pf').value = s.platform; syncCur();
  $('txf').checked = s.platform === 'taobao' || s.platform === 'pdd';
  $('lf').value = s.url || ''; $('tf').value = s.title || '';
  for (const k of ['rf', 'rcf', 'sof', 'agf']) $(k).value = '';
  $('prf').value = s.price ?? '';
  openForm({ platform: s.platform || 'shopee', currency: pending.currency, price: s.price }, `Tawaran dari ${from}: ${s.platform ? P[s.platform].name : 'pautan'}`);
  return `${s.platform ? P[s.platform].name : 'Pautan'} dikenal pasti${s.price == null ? ' — sila isi harga' : ''}. Tambah rating, ulasan & gambar jika ada.`;
}
$('fillBtn').addEventListener('click', () => { $('fillMsg').textContent = fillFromShared({ text: $('pasteLink').value }, 'tampalan'); });

// PWA Web Share Target: ./?title=…&text=…&url=…
{
  const p = new URLSearchParams(location.search);
  if (p.has('url') || p.has('text')) {
    $('fillMsg').textContent = fillFromShared({ title: p.get('title') || '', text: p.get('text') || '', url: p.get('url') || '' }, 'kongsi');
    try { history.replaceState(null, '', location.pathname) } catch {}
  }
}

$('impBtn').addEventListener('click', () => {
  const list = sanitizeOffers($('pasteJson').value);
  if (!list.length) { $('impMsg').textContent = 'Data tidak sah. Salin semula daripada sambungan BandingBeli.'; return }
  mergeOffers(list); $('pasteJson').value = '';
  $('impMsg').textContent = `${list.length} tawaran diimport.`;
  document.querySelector('.res').scrollIntoView({ behavior: 'smooth' });
});

// ── Sambungan Chrome: ambil tawaran dari peti masuk ──
async function pullInbox() {
  const { inbox } = await chrome.storage.local.get('inbox');
  if (!inbox?.length) return;
  await chrome.storage.local.remove('inbox');
  const n = mergeOffers(sanitizeOffers(inbox));
  if (n) { $('msg').textContent = `${n} tawaran baharu dari imbasan.`; $('stat').textContent = howTo }
}
if (ext) { pullInbox(); chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.inbox?.newValue?.length) pullInbox() }) }

// ── Tetapan & alat ──
$('fxc').value = cfg.CNY; $('fxu').value = cfg.USD; $('fwd').value = cfg.fwd; $('mx').value = cfg.max; $('code').value = cfg.code;
for (const [id, k] of [['fxc', 'CNY'], ['fxu', 'USD'], ['fwd', 'fwd']]) $(id).addEventListener('input', () => { const v = parseFloat($(id).value); if (v >= 0) { cfg[k] = v; saveAll(); render() } });
$('mx').addEventListener('change', () => { cfg.max = $('mx').value; saveAll() });
$('code').addEventListener('change', () => { cfg.code = $('code').value; saveAll() });
$('clr').addEventListener('click', () => {
  $('dlg').innerHTML = '<div class="dlg"><span>Buang semua tawaran dalam senarai?</span><button type="button" id="yes">Ya, kosongkan</button><button type="button" class="ghost" id="no">Batal</button></div>';
  $('yes').onclick = () => { rows = []; isSample = false; live = null; saveAll(); render(); $('dlg').innerHTML = ''; $('msg').textContent = 'Senarai dikosongkan.' };
  $('no').onclick = () => $('dlg').innerHTML = '';
});
$('cp').addEventListener('click', async () => {
  const r = rank(rows.map(prep));
  const txt = `BandingBeli — ${$('q').value || 'perbandingan'}\n` + r.rows.slice(0, 15).map((x, i) => `${i + 1}. ${P[x.o.platform].name} | ${x.o.title} | ${rm(x.total)} | ${x.trust.label} (${x.trust.score}/100)${x.o.url ? ' | ' + x.o.url : ''}`).join('\n');
  try { await navigator.clipboard.writeText(txt); $('msg').textContent = 'Ringkasan disalin.' } catch { $('msg').textContent = 'Tidak dapat menyalin di sini.' }
});
render();
setTimeout(() => document.body.classList.remove('first'), 600);
if (cfg.lastQ) { $('q').value = cfg.lastQ; upLinks(); showPanel(cfg.lastQ) }
