# Planos bajos de la charca para revisar el agua. Uso: python3 agua.py <index.html> <salida>
import sys
from playwright.sync_api import sync_playwright
out=sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://"+sys.argv[1]+"?q=high"); pg.wait_for_timeout(2500)
    pg.evaluate("window.__app.skip()"); pg.wait_for_timeout(1500)
    # a ras de agua, mirando a los mastodontes desde la otra orilla
    pg.evaluate("""()=>{const a=window.__app,m=a.animals[0].root.position, c=a.pond;
      const d={x:c.x-m.x,z:c.z-m.z}, l=Math.hypot(d.x,d.z);
      a.view([c.x+d.x/l*20, m.y+1.6, c.z+d.z/l*20],[m.x,m.y+1.2,m.z]);}""")
    pg.wait_for_timeout(2500); pg.screenshot(path=out+"/agua1.png")
    pg.evaluate("""()=>{const a=window.__app,w=a.waders[0].rig.root.position;
      const c=a.pond, d={x:w.x-c.x,z:w.z-c.z}, l=Math.hypot(d.x,d.z);
      a.view([w.x+d.x/l*2.2+d.z/l*1.5, w.y+0.75, w.z+d.z/l*2.2-d.x/l*1.5],[w.x,w.y+0.3,w.z]);}""")
    pg.wait_for_timeout(2500); pg.screenshot(path=out+"/agua2.png")
    print(errs or "ok"); b.close()
