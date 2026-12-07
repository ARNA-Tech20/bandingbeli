// Salin app web ke dalam sambungan Chrome:  node scripts/build-extension.mjs
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
rmSync(root + 'extension/app', { recursive: true, force: true });
mkdirSync(root + 'extension/app', { recursive: true });
for (const f of ['index.html', 'app.js', 'trust.js', 'share.js', 'stack.js', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'])
  cpSync(root + 'public/' + f, root + 'extension/app/' + f);
console.log('extension/app dikemas kini');
