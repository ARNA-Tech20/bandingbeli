import { createHash, createHmac } from 'node:crypto';

const md5 = s => createHash('md5').update(s, 'utf8').digest('hex');
const sha256 = s => createHash('sha256').update(s, 'utf8').digest('hex');

/** Susun param ikut nama (ASCII) dan cantum "k1v1k2v2…", abaikan nilai kosong. */
export function joinSorted(params) {
  return Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map(k => k + params[k])
    .join('');
}

/** Pinduoduo (多多进宝): MD5(secret + k1v1k2v2… + secret), huruf besar. */
export function pddSign(params, secret) {
  return md5(secret + joinSorted(params) + secret).toUpperCase();
}

/** Taobao TOP: sign_method=md5 → MD5(secret + k1v1… + secret), huruf besar. */
export function topSign(params, secret) {
  return md5(secret + joinSorted(params) + secret).toUpperCase();
}

/**
 * Shopee Affiliate Open API:
 * Authorization: SHA256 Credential={appId}, Timestamp={ts}, Signature=sha256(appId+ts+payload+secret)
 */
export function shopeeAuthHeader(appId, secret, payload, ts = Math.floor(Date.now() / 1000)) {
  const sig = sha256(`${appId}${ts}${payload}${secret}`);
  return `SHA256 Credential=${appId}, Timestamp=${ts}, Signature=${sig}`;
}

/** Lazada Open Platform: HMAC-SHA256(apiPath + k1v1…, secret), huruf besar. */
export function lazadaSign(apiPath, params, secret) {
  return createHmac('sha256', secret).update(apiPath + joinSorted(params), 'utf8').digest('hex').toUpperCase();
}
