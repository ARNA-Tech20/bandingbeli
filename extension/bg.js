/* BandingBeli — carian auto di latar.
 * App (GitHub Pages atau halaman sambungan) minta carian → buka setiap kedai dalam tab latar
 * → tunggu hasil dimuatkan → imbas (scanPage) → tutup tab → hantar hasil ke app. Percuma: guna pelayar anda sendiri. */
/* global scanPage */
importScripts('scan.js');

const SEARCH = {
  shopee: 'https://shopee.com.my/search?keyword=',
  lazada: 'https://www.lazada.com.my/catalog/?q=',
  temu: 'https://www.temu.com/search_result.html?search_key=',
  taobao: 'https://s.taobao.com/search?q=',
  pdd: 'https://mobile.yangkeduo.com/search_result.html?search_key=',
  tiktok: 'https://www.tiktok.com/search?q=',
  aliexpress: 'https://www.aliexpress.com/wholesale?SearchText=',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
let job = 0; // carian baharu membatalkan yang lama

function replier(sender) {
  const toExtPage = sender.url && sender.url.startsWith(chrome.runtime.getURL(''));
  return msg => {
    const m = { from: 'bb-bg', ...msg };
    if (toExtPage) chrome.runtime.sendMessage(m).catch(() => {});
    else if (sender.tab) chrome.tabs.sendMessage(sender.tab.id, m).catch(() => {});
  };
}

function waitComplete(tabId, ms) {
  return new Promise(resolve => {
    const done = () => { chrome.tabs.onUpdated.removeListener(fn); clearTimeout(t); resolve() };
    const fn = (id, info) => { if (id === tabId && info.status === 'complete') done() };
    const t = setTimeout(done, ms);
    chrome.tabs.onUpdated.addListener(fn);
    chrome.tabs.get(tabId).then(tab => { if (tab.status === 'complete') done() }).catch(done);
  });
}

async function scanTab(tabId) {
  // Tatal supaya hasil "lazy load" dimuatkan
  for (const y of [1200, 2600, 4200]) {
    await chrome.scripting.executeScript({ target: { tabId }, func: yy => window.scrollTo(0, yy), args: [y] }).catch(() => {});
    await sleep(700);
  }
  const [{ result } = {}] = await chrome.scripting.executeScript({ target: { tabId }, func: scanPage }).catch(e => [{ result: { offers: [], error: e.message } }]);
  return result || { offers: [], error: 'Imbasan gagal' };
}

async function searchOne(platform, q, max, my, reply) {
  if (platform === 'tiktok') { // Laman web TikTok tidak memaparkan produk TikTok Shop dalam carian
    reply({ type: 'results', platform, offers: [], error: 'Tiada carian produk di web — guna Kongsi dari app TikTok' }); return;
  }
  reply({ type: 'status', platform, state: 'loading' });
  let tab;
  try {
    tab = await chrome.tabs.create({ url: SEARCH[platform] + encodeURIComponent(q), active: false });
    await waitComplete(tab.id, 25000);
    if (my !== job) return;
    await sleep(2500);
    let res = await scanTab(tab.id);
    if (!res.offers?.length && my === job) { await sleep(3500); res = await scanTab(tab.id) }
    const url = (await chrome.tabs.get(tab.id).catch(() => ({})))?.url || '';
    const login = /login|signin|passport|verify|captcha|punish|traffic\/error|_____tmd_____/i.test(url);
    const offers = (res.offers || []).slice(0, max).map(o => ({ ...o, source: 'auto' }));
    reply({ type: 'results', platform, offers,
      error: offers.length ? null : login ? 'Perlu log masuk / sahkan anda bukan robot' : 'Tiada hasil — mungkin perlu log masuk' });
  } catch (e) {
    reply({ type: 'results', platform, offers: [], error: 'Gagal: ' + e.message });
  } finally {
    if (tab) chrome.tabs.remove(tab.id).catch(() => {});
  }
}

async function runSearch({ q, platforms, max }, reply) {
  const my = ++job;
  const list = (platforms || Object.keys(SEARCH)).filter(p => SEARCH[p]);
  const n = Math.max(1, Math.min(20, +max || 8));
  reply({ type: 'start', q, platforms: list });
  const queue = [...list];
  const worker = async () => { while (queue.length && my === job) await searchOne(queue.shift(), q, n, my, reply) };
  await Promise.all([worker(), worker(), worker()]); // 3 kedai serentak
  if (my === job) reply({ type: 'done', q });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'search' && typeof msg.q === 'string' && msg.q.trim().length >= 2) {
    runSearch({ q: msg.q.trim().slice(0, 120), platforms: msg.platforms, max: msg.max }, replier(sender));
    sendResponse({ ok: true });
  } else if (msg?.type === 'cancel') { job++; sendResponse({ ok: true }) }
  else if (msg?.type === 'ping') sendResponse({ ok: true, version: chrome.runtime.getManifest().version });
});
