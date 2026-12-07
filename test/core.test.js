import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { pddSign, topSign, shopeeAuthHeader, joinSorted } from '../lib/sign.js';
import { parseCount, parsePrice, monthsSince } from '../lib/util.js';
import { toMyr } from '../lib/fx.js';
import { trustScore, totalMyr, rank } from '../public/trust.js';
import * as taobao from '../lib/providers/taobao.js';
import * as shopee from '../lib/providers/shopee.js';
import * as pdd from '../lib/providers/pdd.js';
import { searchAll, _clearCache, sourcesFor } from '../lib/search.js';
import { _resetFxCache } from '../lib/fx.js';
import { parseShared, sanitizeOffers, detectPlatform, parseReviewLines, safeImage } from '../public/share.js';

const md5 = s => createHash('md5').update(s).digest('hex').toUpperCase();

test('joinSorted susun ikut ASCII & buang kosong', () => {
  assert.equal(joinSorted({ b: '2', a: '1', c: '', d: null }), 'a1b2');
});

test('pddSign = MD5(secret+kv+secret) huruf besar', () => {
  const p = { type: 'pdd.ddk.goods.search', client_id: 'cid', timestamp: '1700000000', keyword: '耳机' };
  assert.equal(pddSign(p, 'sec'), md5('secclient_idcidkeyword耳机timestamp1700000000typepdd.ddk.goods.searchsec'));
});

test('topSign sama format dengan TOP md5', () => {
  assert.equal(topSign({ v: '2.0', app_key: 'k' }, 's'), md5('sapp_keykv2.0s'));
});

test('Shopee Authorization header', () => {
  const h = shopeeAuthHeader('123', 'sec', '{"q":1}', 1700000000);
  const sig = createHash('sha256').update('1231700000000{"q":1}sec').digest('hex');
  assert.equal(h, `SHA256 Credential=123, Timestamp=1700000000, Signature=${sig}`);
});

test('parseCount & parsePrice', () => {
  assert.equal(parseCount('1.2k sold'), 1200);
  assert.equal(parseCount('10K+ terjual'), 10000);
  assert.equal(parseCount('已拼1.5万件'), 15000);
  assert.equal(parseCount('1,234'), 1234);
  assert.equal(parsePrice('RM 1,299.90'), 1299.9);
  assert.equal(parsePrice('$1.85'), 1.85);
  assert.equal(monthsSince('2024-12-01', Date.parse('2026-12-01')), 23);
});

test('toMyr', () => {
  assert.equal(toMyr(100, 'CNY', { CNY: 0.605, MYR: 1 }), 60.5);
  assert.equal(toMyr(10, 'MYR', { MYR: 1 }), 10);
});

test('trustScore: kedai rasmi kukuh = BOLEH DIPERCAYAI', () => {
  const t = trustScore({ platform: 'shopee', shopType: 'mall', rating: 4.9, reviewCount: 3200, sold: 8000, shopAgeMonths: 40, hasPhotoReviews: true, hasReturns: true, priceMyr: 89 });
  assert.equal(t.score, 100); assert.equal(t.label, 'BOLEH DIPERCAYAI');
});

test('trustScore: kedai baru, rating palsu = BERISIKO', () => {
  const t = trustScore({ platform: 'pdd', shopType: 'norm', rating: 4.9, reviewCount: 12, sold: 3000, shopAgeMonths: 2, priceMyr: 12 }, 60);
  assert.equal(t.level, 'ri');
  assert.ok(t.warn.some(w => w.includes('bawah pasaran')));
});

test('trustScore: data tidak lengkap tidak boleh "BOLEH DIPERCAYAI"', () => {
  const t = trustScore({ platform: 'shopee', shopType: 'mall', rating: null, reviewCount: null, sold: null, shopAgeMonths: null, hasPhotoReviews: true, hasReturns: true, priceMyr: 10 });
  assert.notEqual(t.level, 'ok');
  assert.ok(t.warn.some(w => w.includes('tidak lengkap')));
});

test('totalMyr + cukai 10%', () => {
  assert.equal(totalMyr({ priceMyr: 50, shippingMyr: 10, taxed: true }), 66);
});

test('rank tidak cadangkan tawaran berisiko walaupun paling murah', () => {
  const base = { shopAgeMonths: 30, hasReturns: true, hasPhotoReviews: true };
  const r = rank([
    { ...base, platform: 'shopee', id: 'a', shopType: 'mall', rating: 4.9, reviewCount: 2000, sold: 5000, priceMyr: 90 },
    { ...base, platform: 'lazada', id: 'b', shopType: 'pref', rating: 4.7, reviewCount: 400, sold: 900, priceMyr: 80 },
    { platform: 'pdd', id: 'c', shopType: 'norm', rating: 4.9, reviewCount: 5, sold: 0, shopAgeMonths: 1, priceMyr: 20 },
  ]);
  assert.equal(r.cheapest.o.id, 'c');
  assert.notEqual(r.recommended.o.id, 'c');
});

test('PDD mapper: harga dalam fen tolak kupon', () => {
  const o = pdd.mapOfficial({ goods_sign: 's', goods_name: '耳机', min_group_price: 2990, has_coupon: true, coupon_discount: 500, sales_tip: '10万+', merchant_type: 3, mall_name: 'M' });
  assert.equal(o.price, 24.9); assert.equal(o.sold, 100000); assert.equal(o.shopType, 'mall');
});


test('Shopee mapOfficial', () => {
  const off = shopee.mapOfficial({ itemId: 1, productName: 'Y', priceMin: '9.90', ratingStar: '4.7', sales: 1500, shopType: [2], offerLink: 'l' });
  assert.equal(off.shopType, 'pref'); assert.equal(off.price, 9.9);
});

test('Tiada Apify: tanpa kunci rasmi, tiada platform aktif dan tiada panggilan rangkaian berbayar', async () => {
  _clearCache(); _resetFxCache();
  const called = [];
  const fakeFetch = async url => { called.push(url); return { ok: true, json: async () => ({ result: 'error' }) } };
  assert.deepEqual(Object.values(sourcesFor({ APIFY_TOKEN: 'x' })).filter(Boolean), []);
  const r = await searchAll({ q: 'earbuds', env: { APIFY_TOKEN: 'x' }, fetchImpl: fakeFetch });
  assert.equal(r.offers.length, 0);
  assert.ok(called.every(u => !u.includes('apify')));
});

test('searchAll guna API PDD rasmi (percuma)', async () => {
  _clearCache(); _resetFxCache();
  const fakeFetch = async (url, init) => {
    if (url.includes('er-api')) return { ok: true, json: async () => ({ result: 'success', rates: { CNY: 1.65, USD: 0.238 } }) };
    assert.ok(url.includes('gw-api.pinduoduo.com')); assert.ok(init.body.includes('sign='));
    return { ok: true, json: async () => ({ goods_search_response: { goods_list: [{ goods_sign: 'a', goods_name: '蓝牙耳机', min_group_price: 3990, sales_tip: '1万+', merchant_type: 3, mall_name: 'M' }] } }) };
  };
  const r = await searchAll({ q: '蓝牙耳机', platforms: ['pdd'], env: { PDD_CLIENT_ID: 'c', PDD_CLIENT_SECRET: 's' }, fetchImpl: fakeFetch });
  assert.equal(r.offers.length, 1); assert.ok(Math.abs(r.offers[0].priceMyr - 24.18) < 0.05);
});

test('detectPlatform', () => {
  assert.equal(detectPlatform('https://shp.ee/abc'), 'shopee');
  assert.equal(detectPlatform('https://s.lazada.com.my/s.x'), 'lazada');
  assert.equal(detectPlatform('https://www.temu.com/my/x-g-123.html'), 'temu');
  assert.equal(detectPlatform('https://m.tb.cn/h.abc'), 'taobao');
  assert.equal(detectPlatform('https://detail.tmall.com/item.htm?id=1'), 'taobao');
  assert.equal(detectPlatform('https://mobile.yangkeduo.com/goods.html?goods_id=1'), 'pdd');
  assert.equal(detectPlatform('https://evil-shopee.com.attacker.io/'), null);
});

test('parseShared: Shopee', () => {
  const s = parseShared({ text: 'Check out Earbuds TWS Pro 5 ANC for RM12.90. Get it on Shopee now! https://shp.ee/abc123' });
  assert.equal(s.platform, 'shopee'); assert.equal(s.price, 12.9); assert.equal(s.currency, 'MYR');
  assert.equal(s.url, 'https://shp.ee/abc123'); assert.match(s.title, /Earbuds TWS Pro 5 ANC/);
  assert.doesNotMatch(s.title, /Check out|Shopee|RM|\bfor\b/);
  assert.equal(s.title, 'Earbuds TWS Pro 5 ANC');
});

test('parseShared: Taobao 「」 & Lazada title+url', () => {
  const t = parseShared({ text: '【淘宝】https://m.tb.cn/h.5abc?tk=XyZ 「爱国者蓝牙耳机半入耳式降噪」点击链接直接打开' });
  assert.equal(t.platform, 'taobao'); assert.equal(t.title, '爱国者蓝牙耳机半入耳式降噪');
  const l = parseShared({ title: 'Sony WF-C500 Wireless Earbuds', url: 'https://s.lazada.com.my/s.ZZ1' });
  assert.equal(l.platform, 'lazada'); assert.equal(l.title, 'Sony WF-C500 Wireless Earbuds'); assert.equal(l.price, null);
});

test('sanitizeOffers: buang data rosak & berbahaya', () => {
  const list = sanitizeOffers(JSON.stringify([
    { platform: 'lazada', id: '1', title: 'Ok', price: 79, rating: 4.7, url: 'https://lazada.com.my/p' },
    { platform: 'lazada', id: '2', title: 'Js', price: 5, url: 'javascript:alert(1)', rating: 9 },
    { platform: 'ebay', title: 'x', price: 1 }, { platform: 'temu', title: '', price: 3 }, { platform: 'temu', title: 'Neg', price: -1 }]));
  assert.equal(list.length, 2); assert.equal(list[1].url, null); assert.equal(list[1].rating, null);
  assert.equal(list[0].source, 'imbas');
  assert.deepEqual(sanitizeOffers('bukan json'), []);
});

test('ulasan & gambar: disahkan dan dihadkan', () => {
  const [o] = sanitizeOffers([{ platform: 'shopee', title: 'X', price: 10, image: 'javascript:alert(1)',
    reviews: [{ r: 5, t: 'Bagus', a: 'Ali' }, { r: 9, t: 'Rating salah' }, { t: '' }, 'Teks sahaja'] }]);
  assert.equal(o.image, null);
  assert.deepEqual(o.reviews, [{ r: 5, t: 'Bagus', a: 'Ali' }, { r: null, t: 'Rating salah', a: null }, { r: null, t: 'Teks sahaja', a: null }]);
  assert.equal(safeImage('https://cf.shopee.com.my/a.jpg'), 'https://cf.shopee.com.my/a.jpg');
  assert.equal(safeImage('http://x/a.jpg'), null);
  assert.ok(safeImage('data:image/jpeg;base64,AAAA'));
  assert.equal(safeImage('data:text/html,<script>'), null);
  assert.deepEqual(parseReviewLines('5 Barang original\n★★★ ok je\nTiada bintang'),
    [{ r: 5, t: 'Barang original', a: null }, { r: 3, t: 'ok je', a: null }, { r: null, t: 'Tiada bintang', a: null }]);
});

test('voucher ditolak sebelum cukai', () => {
  assert.equal(totalMyr({ priceMyr: 100, discountMyr: 20, shippingMyr: 10, taxed: true }), 99);
  assert.equal(totalMyr({ priceMyr: 10, discountMyr: 50, shippingMyr: 5 }), 5);
});

test('TikTok Shop & AliExpress dikenal pasti', () => {
  assert.equal(detectPlatform('https://vt.tiktok.com/ZSabc123/'), 'tiktok');
  assert.equal(detectPlatform('https://shop.tiktok.com/view/product/1729384756123456789'), 'tiktok');
  assert.equal(detectPlatform('https://a.aliexpress.com/_mKx1y2z'), 'aliexpress');
  assert.equal(detectPlatform('https://www.aliexpress.com/item/1005006123456789.html'), 'aliexpress');
  const t = parseShared({ text: 'Check out this product on TikTok Shop! Earbuds TWS Pro Bass Kuat RM19.90 https://vt.tiktok.com/ZSabc123/' });
  assert.equal(t.platform, 'tiktok'); assert.equal(t.price, 19.9); assert.equal(t.title, 'Earbuds TWS Pro Bass Kuat');
  const [o] = sanitizeOffers([{ platform: 'aliexpress', title: 'X', price: 24.59, group: 'TWS Pro 5', discountMyr: 3 }]);
  assert.equal(o.currency, 'MYR'); assert.equal(o.group, 'TWS Pro 5'); assert.equal(o.discountMyr, 3); assert.equal(o.taxed, false);
});
