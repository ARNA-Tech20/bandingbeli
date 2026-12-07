import { shopeeAuthHeader } from '../sign.js';
import { pick, parseCount, parsePrice } from '../util.js';

export function mapOfficial(n) {
  const types = Array.isArray(n.shopType) ? n.shopType : [];
  return {
    platform: 'shopee', id: String(n.itemId), title: n.productName,
    url: n.offerLink || n.productLink, image: n.imageUrl,
    price: parsePrice(n.priceMin ?? n.price), currency: 'MYR',
    rating: n.ratingStar != null ? +n.ratingStar : null, reviewCount: null,
    sold: parseCount(n.sales), shopName: n.shopName,
    shopType: types.includes(1) ? 'mall' : (types.includes(2) || types.includes(4)) ? 'pref' : 'norm',
    shopAgeMonths: null, source: 'rasmi',
  };
}

export async function search(q, { env, max, fetchImpl = fetch }) {
  if (!env.SHOPEE_APP_ID || !env.SHOPEE_APP_SECRET) throw new Error('Shopee: tetapkan SHOPEE_APP_ID & SHOPEE_APP_SECRET (Shopee Affiliate, percuma)');
  {
    const query = `{productOfferV2(keyword:${JSON.stringify(q)},sortType:2,page:1,limit:${max}){nodes{itemId productName price priceMin ratingStar sales shopName shopType imageUrl offerLink productLink}}}`;
    const body = JSON.stringify({ query });
    const res = await fetchImpl(env.SHOPEE_API_URL || 'https://open-api.affiliate.shopee.com.my/graphql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: shopeeAuthHeader(env.SHOPEE_APP_ID, env.SHOPEE_APP_SECRET, body) },
      body,
    });
    const j = await res.json();
    if (j.errors?.length) throw new Error('Shopee: ' + j.errors[0].message);
    return (j.data?.productOfferV2?.nodes || []).map(mapOfficial);
  }
}
