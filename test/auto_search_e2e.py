from playwright.sync_api import sync_playwright
import time, os, mimetypes
EXT='/home/claude/bandingbeli-app/extension'; PUB='/home/claude/bandingbeli-app/public/'; FX='/home/claude/bandingbeli-app/test/fixtures/'
MAP=[('shopee.com.my','shopee.html'),('lazada.com.my','lazada.html'),('temu.com','temu.html'),('taobao.com','taobao.html'),('yangkeduo.com','pdd.html'),('tiktok.com','tiktok.html'),('aliexpress.com','aliexpress.html')]
def handler(route, req):
    u=req.url
    if u.startswith('https://arna-tech20.github.io/bandingbeli/'):
        path=u.split('/bandingbeli/',1)[1].split('?')[0] or 'index.html'
        fp=PUB+path
        if os.path.isfile(fp):
            return route.fulfill(status=200, body=open(fp,'rb').read(), content_type=mimetypes.guess_type(fp)[0] or 'text/plain')
        return route.fulfill(status=404, body='nf')
    for host,fx in MAP:
        if host in u.split('/')[2]:
            if req.resource_type=='document': return route.fulfill(status=200, body=open(FX+fx,'rb').read(), content_type='text/html; charset=utf-8')
            return route.abort()
    if 'fonts.g' in u: return route.continue_()
    return route.abort()
with sync_playwright() as p:
    ctx=p.chromium.launch_persistent_context('/tmp/bbauto', executable_path='/usr/bin/google-chrome', headless=False, viewport={'width':1200,'height':900},
        args=['--no-sandbox','--headless=new',f'--disable-extensions-except={EXT}',f'--load-extension={EXT}'])
    ctx.route('**/*', handler)
    errs=[]
    pg=ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('https://arna-tech20.github.io/bandingbeli/'); time.sleep(1.5)
    print('bridge attr:',pg.evaluate('document.documentElement.dataset.bbExt'),'| stat:',pg.inner_text('#stat'))
    pg.fill('#q','earbuds'); pg.click('#go')
    t0=time.time()
    while time.time()-t0<90:
        time.sleep(2)
        h=pg.locator('.sph b').first.inner_text() if pg.locator('.sph b').count() else ''
        if h.startswith('Selesai'): break
    print('panel:',h,'| %.0fs'%(time.time()-t0))
    print('tiles:',[t.replace('\n',' ') for t in pg.locator('.spt').all_inner_texts()])
    print('cards:',pg.locator('.card').count(),'| groups:',pg.locator('.grp').count(),'| open tabs:',len(ctx.pages))
    print('verdict:',pg.inner_text('#verdict'))
    rows=pg.evaluate("JSON.parse(localStorage.getItem('bb3-rows')||'[]').map(o=>[o.platform,o.title,o.url])")
    for r in rows: print('  ',r)
    pg.screenshot(path='/tmp/auto1.png')
    print('ERR',errs); ctx.close()
