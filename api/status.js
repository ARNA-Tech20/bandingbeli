import { sourcesFor } from '../lib/search.js';

/** Tunjuk platform mana yang aktif (tanpa mendedahkan kunci). */
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ sources: sourcesFor(process.env), needsCode: !!process.env.ACCESS_CODE });
}
