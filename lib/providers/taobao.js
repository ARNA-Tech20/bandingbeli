import { topSign } from '../sign.js';
import { pick, parseCount, parsePrice, monthsSince } from '../util.js';

const isFlagship = (name, url) => /旗舰店|flagship/i.test(name || '') || /tmall\.com/.test(url || '');

/** Format masa TOP: "YYYY-MM-DD HH:mm:ss" waktu China (GMT+8). */
export function topTimestamp(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 3600e3).toISOString();
  return t.slice(0, 10) + ' ' + t.slice(11, 19);
}

/** Pemetaan bertahan untuk taobao.tbk.dg.material.optional(.upgrade) — beta. */
export function mapOfficial(m) {
  let url = pick(m, 'publish_info.click_url', 'coupon_share_url', 'url', 'item_url');
  if (url && url.startsWith('//')) url = 'https:' + url;
  const shop = pick(m, 'item_basic_info.shop_title', 'shop_title');
  const userType = pick(m, 'item_basic_info.user_type', 'user_type');
  return {
    platform: 'taobao', id: String(pick(m, 'item_id', 'num_iid')), title: pick(m, 'item_basic_info.title', 'title'),
    url, image: pick(m, 'item_basic_info.pict_url', 'pict_url'),
    price: parsePrice(pick(m, 'price_promotion_info.final_promotion_price', 'price_promotion_info.zk_final_price', 'zk_final_price', 'reserve_price')),
    currency: 'CNY', rating: null, reviewCount: null,
    sold: parseCount(pick(m, 'item_basic_info.annual_vol', 'item_basic_info.volume', 'volume', 'annual_vol')),
    shopName: shop, shopType: +userType === 1 || isFlagship(shop) ? 'mall' : 'norm',
    shopAgeMonths: null, source: 'rasmi', taxed: true,
  };
}

export async function search(q, { env, max, fetchImpl = fetch }) {
  if (!env.TAOBAO_APP_KEY || !env.TAOBAO_APP_SECRET || !env.TAOBAO_ADZONE_ID) throw new Error('Taobao: tetapkan kunci 淘宝联盟 (percuma)');
  {
    const method = env.TAOBAO_METHOD || 'taobao.tbk.dg.material.optional.upgrade';
    const params = { method, app_key: env.TAOBAO_APP_KEY, timestamp: topTimestamp(), format: 'json', v: '2.0',
      sign_method: 'md5', q, adzone_id: env.TAOBAO_ADZONE_ID, page_size: String(max), page_no: '1' };
    params.sign = topSign(params, env.TAOBAO_APP_SECRET);
    const res = await fetchImpl('https://eco.taobao.com/router/rest', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
      body: new URLSearchParams(params).toString(),
    });
    const j = await res.json();
    if (j.error_response) throw new Error('Taobao: ' + (j.error_response.sub_msg || j.error_response.msg));
    const root = j[method.replace(/\./g, '_').replace(/^taobao_/, '') + '_response'] || Object.values(j)[0] || {};
    return (root.result_list?.map_data || []).map(mapOfficial);
  }
}
