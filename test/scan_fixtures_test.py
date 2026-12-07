from playwright.sync_api import sync_playwright
import json
F='/home/claude/bandingbeli-app/test/fixtures/'
scan=open('/home/claude/bandingbeli-app/extension/scan.js').read()
cases=[('https://shopee.com.my/search?keyword=tws','shopee.html'),('https://www.lazada.com.my/catalog/?q=sony','lazada.html'),
('https://www.lazada.com.my/products/sony-i3456789.html','lazada-detail.html'),('https://www.temu.com/my/search_result.html?search_key=earbuds','temu.html'),
('https://s.taobao.com/search?q=耳机','taobao.html'),('https://mobile.yangkeduo.com/search_result.html?search_key=耳机','pdd.html'),('https://shopee.com.my/TWS-Pro-5-i.123456.987654','shopee-detail.html'),('https://www.aliexpress.com/w/wholesale-earbuds.html','aliexpress.html'),('https://www.tiktok.com/search?q=earbuds','tiktok.html'),('https://example.com/','pdd.html')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for url,fx in cases:
        pg=b.new_page()
        html=open(F+fx).read()
        def handler(route, req, h=html):
            if req.resource_type=='document': route.fulfill(status=200, content_type='text/html; charset=utf-8', body=h)
            else: route.abort()
        pg.route('**/*', handler)
        pg.goto(url)
        res=pg.evaluate('()=>{'+scan+'; return scanPage()}')
        print('==',fx,url.split('/')[2],'platform=',res['platform'],'err=',res['error'])
        for o in res['offers']:
            print('  ',{k:o.get(k) for k in ['id','title','price','currency','rating','reviewCount','sold','shopType','image','reviews']})
        pg.close()
    b.close()
