/* global scanPage, chrome */
const $ = id => document.getElementById(id);
const NAMES = { shopee: 'Shopee', lazada: 'Lazada', temu: 'Temu', taobao: 'Taobao', pdd: 'Pinduoduo', tiktok: 'TikTok Shop', aliexpress: 'AliExpress' };
const SYM = { MYR: 'RM ', CNY: '¥', USD: 'US$' };
const APP = chrome.runtime.getURL('app/index.html');
let found = [];

function el(tag, attrs = {}, text) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

function show(res) {
  found = res.offers || [];
  const list = $('list'); list.replaceChildren();
  $('list').hidden = $('selRow').hidden = !found.length;
  $('add').disabled = $('copy').disabled = !found.length;
  if (!found.length) { $('st').textContent = res.error || 'Tiada produk dijumpai.'; return }
  $('st').textContent = `${NAMES[res.platform]}: ${found.length} produk dijumpai. Pilih yang hendak dibandingkan.`;
  found.forEach((o, i) => {
    const li = el('li');
    const cb = el('input', { type: 'checkbox', 'data-i': i, 'aria-label': o.title }); cb.checked = true;
    const mid = el('div');
    mid.append(el('div', { class: 't' }, o.title));
    const facts = [o.rating != null && `★ ${o.rating}`, o.reviewCount != null && `${o.reviewCount} ulasan`, o.sold != null && `${o.sold} terjual`, o.shopType === 'mall' && 'kedai rasmi', o.shopType === 'pref' && 'penjual pilihan', o.reviews?.length && `${o.reviews.length} ulasan disimpan`].filter(Boolean).join(' · ');
    mid.append(el('div', { class: 'm' }, facts || 'Tiada data rating/jualan pada senarai'));
    const right = el('div', { class: 'p' });
    if (o.image && /^https:/.test(o.image)) right.append(el('img', { src: o.image, alt: '', referrerpolicy: 'no-referrer' }));
    right.append(el('div', {}, (SYM[o.currency] || '') + o.price.toFixed(2)));
    li.append(cb, mid, right);
    list.append(li);
  });
  count();
}
const chosen = () => [...document.querySelectorAll('#list input:checked')].map(c => found[+c.dataset.i]);
function count() { const n = chosen().length; $('n').textContent = `${n} dipilih`; $('add').disabled = $('copy').disabled = !n }
$('list').addEventListener('change', count);
$('all').addEventListener('change', () => { for (const c of document.querySelectorAll('#list input')) c.checked = $('all').checked; count() });

async function scan() {
  $('st').textContent = 'Mengimbas halaman…'; $('msg').textContent = '';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.url || !/^https?:/.test(tab.url)) { show({ error: 'Buka halaman carian Shopee, Lazada, Temu, Taobao, Pinduoduo, TikTok Shop atau AliExpress dahulu.' }); return }
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: scanPage });
    show(result || { error: 'Imbasan gagal.' });
  } catch (e) { show({ error: 'Tidak dapat mengimbas halaman ini: ' + e.message }) }
}

async function openApp() {
  const tabs = await chrome.tabs.query({ url: APP });
  if (tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true }); await chrome.windows.update(tabs[0].windowId, { focused: true }) }
  else await chrome.tabs.create({ url: APP });
}

$('add').addEventListener('click', async () => {
  const picks = chosen();
  const { inbox = [] } = await chrome.storage.local.get('inbox');
  await chrome.storage.local.set({ inbox: inbox.concat(picks) });
  $('msg').textContent = `${picks.length} tawaran dihantar ke senarai. Teruskan imbas platform lain, atau buka senarai.`;
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(JSON.stringify(chosen())); $('msg').textContent = 'Disalin. Tampal dalam "Import daripada sambungan" di app BandingBeli (web/telefon).' }
  catch { $('msg').textContent = 'Tidak dapat menyalin.' }
});
$('open').addEventListener('click', openApp);
$('rescan').addEventListener('click', scan);
scan();
