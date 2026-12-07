// Jambatan antara app BandingBeli (GitHub Pages) dan sambungan. Hanya menyampaikan mesej carian.
(() => {
  const version = chrome.runtime.getManifest().version;
  document.documentElement.dataset.bbExt = version;
  const post = m => window.postMessage({ source: 'bb-ext', ...m }, location.origin);
  window.addEventListener('message', e => {
    if (e.source !== window || e.origin !== location.origin || e.data?.source !== 'bb-app') return;
    const d = e.data;
    if (d.type === 'search') chrome.runtime.sendMessage({ type: 'search', q: String(d.q || ''), platforms: Array.isArray(d.platforms) ? d.platforms.map(String) : undefined, max: +d.max || 8 });
    else if (d.type === 'cancel') chrome.runtime.sendMessage({ type: 'cancel' });
    else if (d.type === 'ping') post({ type: 'hello', version });
  });
  chrome.runtime.onMessage.addListener(m => { if (m?.from === 'bb-bg') post(m) });
  post({ type: 'hello', version });
})();
