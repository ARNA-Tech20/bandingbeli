import { pddSign } from '../sign.js';
import { parseCount } from '../util.js';

/** merchant_type: 1 individu, 2 syarikat, 3 flagship (旗舰店), 4 kedai eksklusif (专卖店), 5 kedai khusus (专营店), 6 biasa */
export function mapOfficial(g) {
  const coupon = g.has_coupon ? (g.coupon_discount || 0) : 0;
  const mt = +g.merchant_type;
  return {
    platform: 'pdd', id: String(g.goods_sign || g.goods_id), title: g.goods_name,
    url: 'https://mobile.yangkeduo.com/search_result.html?search_key=' + encodeURIComponent(g.goods_name || ''),
    image: g.goods_thumbnail_url || g.goods_image_url,
    price: Math.max(0, (g.min_group_price - coupon)) / 100, currency: 'CNY',
    rating: null, reviewCount: null, sold: parseCount(g.sales_tip),
    shopName: g.mall_name, shopType: mt === 3 ? 'mall' : (mt === 4 || mt === 5) ? 'pref' : mt ? 'norm' : null,
    shopAgeMonths: null, source: 'rasmi', taxed: true,
    note: [g.desc_txt && `Penerangan: ${g.desc_txt}`, g.serv_txt && `Servis: ${g.serv_txt}`, g.lgst_txt && `Logistik: ${g.lgst_txt}`].filter(Boolean).join(' · ') || null,
  };
}

export async function search(q, { env, max, fetchImpl = fetch }) {
  if (!env.PDD_CLIENT_ID || !env.PDD_CLIENT_SECRET) {
    throw new Error('Pinduoduo: tiada carian awam — tetapkan PDD_CLIENT_ID & PDD_CLIENT_SECRET (akaun 多多进宝). Guna butang carian manual buat masa ini.');
  }
  const params = { type: 'pdd.ddk.goods.search', client_id: env.PDD_CLIENT_ID, timestamp: String(Math.floor(Date.now() / 1000)),
    data_type: 'JSON', keyword: q, page_size: String(max), pid: env.PDD_PID, custom_parameters: env.PDD_CUSTOM_PARAMS };
  params.sign = pddSign(params, env.PDD_CLIENT_SECRET);
  const body = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
  const res = await fetchImpl('https://gw-api.pinduoduo.com/api/router', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  });
  const j = await res.json();
  if (j.error_response) throw new Error('Pinduoduo: ' + (j.error_response.sub_msg || j.error_response.error_msg));
  return (j.goods_search_response?.goods_list || []).slice(0, max).map(mapOfficial);
}
