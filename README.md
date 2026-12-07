# BandingBeli — percuma sepenuhnya

Bandingkan harga **Shopee, Lazada, Temu, Taobao, Pinduoduo, TikTok Shop dan AliExpress** dalam RM (harga + pos + cukai 10% untuk barang import) dengan **skor kebolehpercayaan 0–100** untuk setiap penjual. Tiada kredit, tiada langganan, tiada kunci API diperlukan.

## Carian AUTO (PC, percuma)

Pasang sambungan Chrome (langkah 1 di bawah), kemudian buka **https://arna-tech20.github.io/bandingbeli/** dan tekan **Cari**. Sambungan membuka setiap kedai di tab latar, mengimbas hasil, menutup tab, dan harga **masuk sendiri** ke senarai (±30 saat). Panel menunjukkan status setiap kedai.

| Kedai | Carian auto | Nota |
|---|---|---|
| AliExpress | ✅ Diuji pada laman sebenar | Harga "pengguna baharu" ditanda dengan harga biasa |
| Shopee, Lazada | ✅ jika anda sudah log masuk | Jika laman minta "sahkan anda bukan robot", buka kedai itu sekali, selesaikan, kemudian Cari semula |
| Temu, Taobao, Pinduoduo | ✅ selepas log masuk sekali di Chrome | Tanpa log masuk laman ini terus ke halaman log masuk |
| TikTok Shop | ❌ | Laman web TikTok tidak memaparkan produk Shop — guna **Kongsi** dari app TikTok |

Telefon: Chrome Android tidak menyokong sambungan, jadi auto hanya di PC. Di telefon guna **Kongsi → BandingBeli**.

## Tiga cara tambah tawaran

| Cara | Peranti | Platform | Bagaimana |
|---|---|---|---|
| **Sambungan Chrome** | PC / laptop | Kesemua 7 | Buka carian di platform → klik ikon BandingBeli → pilih produk → *Tambah ke lejar* |
| **Kongsi pautan** | Telefon (Android) | Kesemua 7 | Dalam app Shopee/Lazada/…: *Kongsi* → pilih **BandingBeli** → borang terisi sendiri |
| **Tampal / manual** | Mana-mana | Kesemua 7 | Tampal pautan atau teks kongsi → *Isi borang*, atau isi sendiri |

Sambungan membaca halaman yang **anda sendiri buka** dalam pelayar anda — sama seperti anda membacanya. Ia tidak menghantar data ke mana-mana pelayan.

---

## 1. Pasang sambungan Chrome (PC) — 2 minit

1. Ekstrak `bandingbeli.zip`.
2. Chrome → `chrome://extensions` → hidupkan **Developer mode** (atas kanan).
3. **Load unpacked** → pilih folder **`extension`**.
4. Pin ikon BandingBeli pada bar Chrome (ikon kepingan puzzle → pin).

Guna:
1. Buka `shopee.com.my`, cari barang, **tatal sedikit** supaya hasil dimuatkan.
2. Klik ikon BandingBeli → senarai produk muncul → **Tambah ke lejar**.
3. Ulang di Lazada, Temu, Taobao (`s.taobao.com`), Pinduoduo (`mobile.yangkeduo.com`), TikTok Shop dan AliExpress.
4. **Buka lejar** → lihat cadangan, paling murah, paling dipercayai.

Halaman produk tunggal juga boleh diimbas (Lazada & sesetengah kedai memberi rating penuh di situ).

## 2. Kongsi pautan dari telefon — hos percuma

App web perlu dihos sekali sahaja (percuma) supaya boleh dipasang di telefon:

**GitHub Pages** — repo `ARNA-Tech20/bandingbeli` sudah ada dan mengandungi aliran terbit automatik (`.github/workflows/pages.yml`). Repo dibuat **peribadi**; GitHub Pages percuma perlukan repo awam:

1. github.com/ARNA-Tech20/bandingbeli → **Settings → General** → bawah sekali *Danger Zone* → **Change visibility → Public**.
2. **Settings → Pages** → *Build and deployment* → Source: **GitHub Actions**.
3. **Actions** → *Terbit ke GitHub Pages* → **Run workflow** (atau tunggu push seterusnya).
4. Buka `https://arna-tech20.github.io/bandingbeli/` di Chrome Android → menu ⋮ → **Add to Home screen / Install app**.

Selepas dipasang, **BandingBeli muncul dalam menu Kongsi** Android. Dari app Shopee/Lazada/Temu/Taobao: *Kongsi → BandingBeli*. Nama, pautan dan harga (jika ada dalam teks kongsi) diisi sendiri; anda tambah rating/jualan jika mahu skor lebih tepat.

> iPhone tidak menyokong menu Kongsi untuk app web — salin pautan dan tampal dalam kotak *Tampal pautan*.

Netlify (seret folder `public/` ke app.netlify.com/drop) juga percuma.

## 3. Pilihan masa depan: API affiliate rasmi (juga percuma)

Folder `api/` + `lib/` ialah backend pilihan untuk Vercel (percuma) yang mencari terus melalui API affiliate rasmi — **bukan** perkhidmatan berbayar:

| Platform | Daftar | Pemboleh ubah |
|---|---|---|
| Shopee | affiliate.shopee.com.my → Open API | `SHOPEE_APP_ID`, `SHOPEE_APP_SECRET` |
| Taobao | 淘宝联盟 open.taobao.com (beta) | `TAOBAO_APP_KEY`, `TAOBAO_APP_SECRET`, `TAOBAO_ADZONE_ID` |
| Pinduoduo | 多多进宝 jinbao.pinduoduo.com | `PDD_CLIENT_ID`, `PDD_CLIENT_SECRET`, `PDD_PID` |

Tanpa kunci ini, app berfungsi penuh dalam mod percuma (sambungan + kongsi). Tiada kod Apify atau perkhidmatan berbayar lagi dalam projek ini.

---

## Pembangun

```bash
node test/mock-server.mjs            # cuba app di http://localhost:3000
npm test                             # 19 ujian unit
python3 test/scan_fixtures_test.py   # uji pengimbas pada halaman contoh 5 platform (perlu Playwright)
node scripts/build-extension.mjs     # salin public/ → extension/app/ selepas ubah app
```

```
public/            app web (PWA, share target) — hos di GitHub Pages / Netlify
  app.js           logik lejar, kongsi, import, peti masuk sambungan
  trust.js         skor kebolehpercayaan & kos sebenar
  share.js         kenal pasti platform dari pautan, sahkan data import
extension/         sambungan Chrome (MV3: activeTab, scripting, storage sahaja)
  scan.js          pengimbas halaman (JSON-LD + kad hasil carian)
  popup.*          tetingkap pilih produk
  app/             salinan app web (dibina oleh scripts/build-extension.mjs)
api/, lib/         backend pilihan (API affiliate rasmi percuma)
```

## Tanda produk sama & voucher

- Tekan **Tanda** pada kad-kad yang menjual barang yang sama → namakan (cth "TWS Pro 5") → **Tanda sebagai produk sama**. Pilih produk itu di baris *Produk:* — cadangan, paling murah dan amaran harga dikira dalam produk itu sahaja.
- Medan **Voucher / diskaun (RM)** dalam borang ditolak sebelum cukai 10%.

## Had

- Platform kerap menukar reka letak halaman. Jika imbasan memulangkan 0 produk, tatal ke bawah dan imbas semula; jika masih gagal, kemas kini corak pautan dalam `extension/scan.js` (`LINK`).
- Hasil carian biasanya tidak menunjukkan umur kedai atau ulasan bergambar, jadi banyak tawaran akan bertanda *data tidak lengkap* dan dihadkan kepada "Berhati-hati". Buka produk dan **Sunting** untuk tambah butiran.
- Taobao & Pinduoduo memerlukan log masuk di pelayar sebelum hasil carian dipaparkan.
- Skor ialah panduan berdasarkan isyarat awam, bukan jaminan barang tulen.
