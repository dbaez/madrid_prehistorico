import sys
from playwright.sync_api import sync_playwright
out=sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://"+sys.argv[1]+"?q=high"); pg.wait_for_timeout(2500)
    pg.evaluate("window.__app.skip()"); pg.evaluate("window.__app.openStop(3)"); pg.wait_for_timeout(5000)
    pg.evaluate("document.getElementById('ficha').hidden=true; window.__app.camera.clearViewOffset()")
    pg.evaluate("""()=>{const a=window.__app,h=a.human.position; const c=a.camera.position.clone().sub(h).setY(0).normalize();
      a.view([h.x+c.x*3.2+c.z*1.2,h.y+1.3,h.z+c.z*3.2-c.x*1.2],[h.x,h.y+0.95,h.z]);}""")
    pg.wait_for_timeout(2000); pg.screenshot(path=out+"/humano.png")
    pg.evaluate("window.__app.today(); window.__app.view([2300,260,-4300],[5200,150,-7300])"); pg.wait_for_timeout(2500); pg.screenshot(path=out+"/torres.png")
    print(errs or "ok"); b.close()
