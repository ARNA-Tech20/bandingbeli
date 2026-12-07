// Disuntik ke halaman aktif (chrome.scripting.executeScript({func: scanPage})).
// Mesti berdiri sendiri: tiada import, tiada pemboleh ubah luar.
function scanPage() {
  const host = location.hostname;
  const platform =
    /(^|\.)shopee\./.test(host) ? 'shopee' :
    /(^|\.)lazada\./.test(host) ? 'lazada' :
    /(^|\.)temu\./.test(host) ? 'temu' :
    /(^|\.)(taobao|tmall)\.com$/.test(host) ? 'taobao' :
    /(^|\.)(yangkeduo|pinduoduo)\.com$/.test(host) ? 'pdd' :
    /(^|\.)tiktok\.com$/.test(host) ? 'tiktok' :
    /(^|\.)aliexpress\.(com|us)$|(^|\.)aliexpress\.com\.my$/.test(host) ? 'aliexpress' : null;
  if (!platform) return { platform: null, offers: [], error: 'Halaman ini bukan Shopee, Lazada, Temu, Taobao, Pinduoduo, TikTok Shop atau AliExpress.' };

  const DEF_CUR = { shopee: 'MYR', lazada: 'MYR', temu: 'MYR', taobao: 'CNY', pdd: 'CNY', tiktok: 'MYR', aliexpress: 'MYR' }[platform];
  const PRICE = /(RM|US\$|\$|¥|￥)\s?(\d[\d,]*(?:\.\d{1,2})?)/i;
  const curOf = s => /rm/i.test(s) ? 'MYR' : /[¥￥]/.test(s) ? 'CNY' : /\$/.test(s) ? (platform === 'temu' && /\.my$|\/my\//.test(location.href) ? 'MYR' : 'USD') : DEF_CUR;
  const count = v => {
    if (v == null) return null;
    const m = String(v).toLowerCase().replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|rb|ribu|m|万|w)?/);
    if (!m) return null;
    return Math.round(parseFloat(m[1]) * ({ k: 1e3, rb: 1e3, ribu: 1e3, m: 1e6, '万': 1e4, w: 1e4 }[m[2]] || 1));
  };
  const abs = h => { try { return new URL(h, location.href).href } catch { return null } };
  const MALL = { shopee: /\bmall\b|official|rasmi/i, lazada: /lazmall|official/i, temu: /brand official|official store/i, taobao: /天猫|旗舰店|tmall/i, pdd: /旗舰店|品牌黑标/, tiktok: /official|mall|rasmi/i, aliexpress: /official store|brand store|choice/i };
  const PREF = { shopee: /preferred|pilihan|star\+?/i, lazada: /preferred/i, temu: /local warehouse|gudang tempatan/i, taobao: /金牌卖家|皇冠/, pdd: /品牌|专卖店|专营店/, tiktok: /star seller|penjual bintang|preferred/i, aliexpress: /top brand|plus|top seller/i };
  // Diuji baris demi baris supaya harga di baris lain tidak tersalah baca sebagai jualan
  const SOLD = /(\d[\d,.]*\s*(?:k|rb|ribu|m|万|w)?\+?)\s*(?:sold|terjual|dijual|人付款|人收货|件|pcs)/i;
  const SOLD2 = /(?:已售|已拼|月销|sold)\s*(\d[\d,.]*\s*(?:k|万|w)?\+?)/i;
  const RATING_LINE = /^(?:★\s*)?([1-4]\.\d|5(?:\.0)?)(?:\s*(?:★|\/\s*5))?$/;
  const RATING = /(?:^|\s|★)([0-4]\.\d|5\.0|5)(?=\s*(?:★|\/\s*5|stars?|bintang|\(|$))/i;
  const REVIEWS = /\((\d[\d,.]*\s*(?:k|rb|万)?\+?)\)|(\d[\d,.]*\s*(?:k|万)?\+?)\s*(?:reviews?|ulasan|penilaian|ratings?|条评价|评价)/i;

  // Laluan pautan produk bagi setiap platform
  const LINK = {
    shopee: a => /-i\.\d+\.\d+/.test(a.href) || /\/product\/\d+\/\d+/.test(a.href),
    lazada: a => /\/products\/.+-i\d+/.test(a.href) || /\/products\//.test(a.href),
    temu: a => /goods_id=\d+/.test(a.href) || /-g-\d+\.html/.test(a.href),
    taobao: a => /item\.taobao\.com\/item\.htm|detail\.tmall\.com\/item\.htm|[?&]id=\d{6,}/.test(a.href) && !/shop|rate\./.test(a.hostname),
    pdd: a => /goods(\d)?\.html|goods_id=|goods_sign=/.test(a.href),
    tiktok: a => /\/view\/product\/\d+|\/shop\/pdp\/[^/]+\/\d+|\/product\/\d{10,}/.test(a.href),
    aliexpress: a => /\/item\/\d{8,}\.html/.test(a.href),
  }[platform];
  const idOf = href => {
    const m = href.match(/-i\.(\d+)\.(\d+)/) || href.match(/\/product\/(\d+)\/(\d+)/);
    if (m) return m[2];
    return (href.match(/\/item\/(\d{8,})\.html/) || href.match(/\/view\/product\/(\d+)/) || href.match(/\/pdp\/[^/]+\/(\d+)/) || href.match(/\/product\/(\d{10,})/) || href.match(/-i(\d+)(?:-s\d+)?\.html/) || href.match(/goods_id=(\d+)/) || href.match(/-g-(\d+)\.html/) || href.match(/[?&]id=(\d+)/) || href.match(/goods_sign=([\w-]+)/) || [])[1] || href.split('?')[0];
  };

  const meta = n => document.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content || null;

  // Ulasan pada halaman produk: JSON-LD dahulu, kemudian elemen yang kelihatan seperti ulasan.
  function harvestReviews(ld) {
    const out = [];
    for (const r of [].concat(ld || [])) {
      const t = String(r?.reviewBody || r?.description || '').trim();
      if (t.length > 3) out.push({ r: parseFloat(r.reviewRating?.ratingValue) || null, t: t.slice(0, 500), a: typeof r.author === 'string' ? r.author : r.author?.name || null });
    }
    if (out.length < 3) {
      const seen = new Set(out.map(x => x.t));
      const els = document.querySelectorAll('[class*="review-content" i],[class*="review__content" i],[class*="review-text" i],[class*="comment-content" i],[class*="rating-content" i],[class*="content--review" i],[data-qa-locator*="review" i] [class*="content" i],[itemprop="reviewBody"],[class*="Comment--content" i],[class*="rate-content" i]');
      for (const el of els) {
        const t = (el.innerText || '').trim().replace(/\s+/g, ' ');
        if (t.length < 8 || t.length > 600 || seen.has(t)) continue;
        seen.add(t);
        const box = el.parentElement?.closest('[class*="review" i],[class*="comment" i],[class*="rating" i],[class*="rate" i]') || el.parentElement;
        const filled = box ? box.querySelectorAll('[class*="star" i][class*="full" i],[class*="star--active" i],[class*="star-on" i],[class*="icon-rating-solid" i]').length : 0;
        const author = box?.querySelector('[class*="author" i],[class*="user" i],[class*="name" i],[class*="nick" i]')?.innerText?.trim();
        out.push({ r: filled >= 1 && filled <= 5 ? filled : null, t: t.slice(0, 500), a: author && author.length < 40 && author !== t ? author : null });
        if (out.length >= 6) break;
      }
    }
    return out.slice(0, 6);
  }

  const out = new Map();
  const add = o => { if (o && o.title && o.price > 0 && !out.has(o.id)) out.set(o.id, o) };

  // 1) Halaman produk tunggal: JSON-LD Product (Lazada, Shopee & lain-lain)
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    let data; try { data = JSON.parse(s.textContent) } catch { continue }
    for (const p of [].concat(data, data?.['@graph'] || [])) {
      if (!p || !/product/i.test(p['@type'])) continue;
      const offer = [].concat(p.offers || [])[0] || {};
      const price = parseFloat(offer.lowPrice ?? offer.price);
      add({
        platform, id: idOf(location.href), title: String(p.name || '').trim(), url: location.href.split('#')[0],
        image: [].concat(p.image || [])[0] || meta('og:image'), price, reviews: harvestReviews(p.review),
        currency: ({ MYR: 'MYR', CNY: 'CNY', USD: 'USD' })[offer.priceCurrency] || DEF_CUR,
        rating: p.aggregateRating ? parseFloat(p.aggregateRating.ratingValue) : null,
        reviewCount: p.aggregateRating ? count(p.aggregateRating.reviewCount ?? p.aggregateRating.ratingCount) : null,
        sold: null, shopName: p.brand?.name || null, shopType: null,
      });
    }
  }

  // 1b) Halaman produk tanpa JSON-LD: ambil dari meta og: & teks halaman
  const isProduct = { shopee: /-i\.\d+\.\d+|\/product\/\d+\/\d+/, lazada: /\/products\//, temu: /-g-\d+\.html|goods\.html/, taobao: /item\.htm/, pdd: /goods\d?\.html/, tiktok: /\/view\/product\/\d+|\/pdp\//, aliexpress: /\/item\/\d+\.html/ }[platform].test(location.href);
  if (isProduct && !out.size) {
    const amt = parseFloat(meta('product:price:amount') || document.querySelector('[itemprop="price"]')?.getAttribute('content'));
    const main = document.querySelector('main') || document.body;
    const pm = (main.innerText || '').match(PRICE);
    const title = (meta('og:title') || document.querySelector('h1')?.innerText || document.title || '').trim();
    const txt = (main.innerText || '').slice(0, 4000);
    const rl = txt.split('\n').map(l => l.trim()).find(l => RATING_LINE.test(l));
    const rv = txt.match(REVIEWS), so = txt.match(SOLD2) || txt.match(SOLD);
    add({
      platform, id: idOf(location.href), title: title.slice(0, 200), url: location.href.split('#')[0], image: meta('og:image'),
      price: Number.isFinite(amt) ? amt : pm ? parseFloat(pm[2].replace(/,/g, '')) : NaN,
      currency: meta('product:price:currency') || (pm ? curOf(pm[1]) : DEF_CUR),
      rating: rl ? parseFloat(rl.match(RATING_LINE)[1]) : null, reviewCount: rv ? count(rv[1] || rv[2]) : null,
      sold: so ? count(so[1]) : null, shopName: null, shopType: MALL[platform].test(txt) ? 'mall' : null, reviews: harvestReviews(),
    });
  }

  // 2) Senarai hasil carian: setiap pautan produk → kad terdekat yang mengandungi harga
  const anchors = [...document.querySelectorAll('a[href]')].filter(a => { try { return LINK(a) } catch { return false } });
  for (const a of anchors) {
    let card = a, depth = 0;
    while (card && depth < 7 && !(PRICE.test(card.innerText || '') || /\d+(\.\d+)?\s*元/.test(card.innerText || ''))) { card = card.parentElement; depth++ }
    if (!card || (card.innerText || '').length > 900) continue;
    const text = card.innerText.replace(/ /g, ' ');
    const pm = text.match(PRICE); if (!pm) continue;
    // Setiap nod teks sebagai baris tersendiri — elak "4.7" + "5,000+ sold" bercantum jadi "4.75,000+ sold"
    const lines = [];
    const tw = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (t) lines.push(t) }
    const img = card.querySelector('img[alt]:not([alt=""])') || card.querySelector('img');
    // Tajuk: utamakan heading & alt gambar; abaikan teks ikon/menu (cth "Report fraud item")
    const JUNK = /report|lapor|similar|preview|add to cart|troli|wishlist|share|kongsi|more|lagi|^ad$|iklan|sponsored/i;
    const heading = card.querySelector('h1,h2,h3,h4,[role="heading"]')?.innerText;
    const titled = [...card.querySelectorAll('[title]')].map(e => e.getAttribute('title')).filter(t => t && t.length > 15 && !JUNK.test(t)).sort((x, y) => y.length - x.length)[0];
    const longest = lines.filter(l => !PRICE.test(l) && !SOLD.test(l) && !SOLD2.test(l) && l.length > 12 && !JUNK.test(l)).sort((x, y) => y.length - x.length)[0];
    const title = [heading, a.getAttribute('title'), img?.alt, titled, longest]
      .find(t => t && t.trim().length > 5 && !JUNK.test(t.trim()));
    const rLine = lines.find(l => RATING_LINE.test(l));
    const joined = lines.join('\n');
    const rm = rLine ? rLine.match(RATING_LINE) : joined.match(RATING), rv = joined.match(REVIEWS);
    let so = null; for (const l of lines) { so = l.match(SOLD2) || (PRICE.test(l) ? null : l.match(SOLD)); if (so) break }
    const shopType = MALL[platform].test(text) ? 'mall' : PREF[platform].test(text) ? 'pref' : null;
    // Harga khas pengguna baharu (cth AliExpress/Temu): catat harga biasa supaya tidak mengelirukan
    const allPrices = [...text.matchAll(new RegExp(PRICE.source, 'gi'))].map(m => parseFloat(m[2].replace(/,/g, '')));
    const promo = /new shopper|new user|pengguna baharu|welcome deal|first order|pesanan pertama/i.test(text);
    const regular = promo && allPrices.length > 1 ? Math.max(...allPrices) : null;
    const href = abs(a.getAttribute('href'));
    add({
      platform, id: idOf(href), title: (title || '').trim().slice(0, 200), url: href,
      image: img ? abs(img.currentSrc || img.src || img.getAttribute('data-src')) : null,
      price: parseFloat(pm[2].replace(/,/g, '')), currency: curOf(pm[1]),
      rating: rm ? parseFloat(rm[1]) : null,
      reviewCount: rv ? count(rv[1] || rv[2]) : null,
      sold: so ? count(so[1]) : null, shopName: null, shopType,
      note: regular && regular > parseFloat(pm[2].replace(/,/g, '')) ? `Harga pengguna baharu sahaja — harga biasa ±${pm[1]}${regular.toFixed(2)}` : null,
    });
  }

  const offers = [...out.values()].map(o => ({ ...o, source: 'imbas', taxed: platform === 'taobao' || platform === 'pdd' }));
  return { platform, offers, url: location.href, error: offers.length ? null : 'Tiada produk dijumpai. Tatal ke bawah supaya hasil dimuatkan, kemudian imbas semula.' };
}
