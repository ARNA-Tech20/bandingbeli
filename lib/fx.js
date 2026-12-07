/** Kadar tukaran ke MYR. Cuba API percuma (open.er-api.com), jatuh balik ke env/lalai. */
let cached = null;

export function defaultRates(env = process.env) {
  return {
    MYR: 1,
    CNY: parseFloat(env.FX_CNY_MYR) || 0.605,
    USD: parseFloat(env.FX_USD_MYR) || 4.2,
    source: 'lalai',
  };
}

export async function getRates({ env = process.env, fetchImpl = fetch, now = Date.now() } = {}) {
  if (cached && now - cached.at < 6 * 3600e3) return cached.rates;
  const fallback = defaultRates(env);
  try {
    const res = await fetchImpl('https://open.er-api.com/v6/latest/MYR');
    const j = await res.json();
    if (j?.result === 'success' && j.rates?.CNY && j.rates?.USD) {
      const rates = { MYR: 1, CNY: +(1 / j.rates.CNY).toFixed(4), USD: +(1 / j.rates.USD).toFixed(4), source: 'open.er-api.com' };
      cached = { at: now, rates };
      return rates;
    }
  } catch { /* guna lalai */ }
  return fallback;
}

export function toMyr(amount, currency, rates) {
  if (amount == null) return null;
  const r = rates[(currency || 'MYR').toUpperCase()];
  return r ? +(amount * r).toFixed(2) : null;
}

export function _resetFxCache() { cached = null; }
