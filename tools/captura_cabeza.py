import sys
from playwright.sync_api import sync_playwright
url = "file://" + sys.argv[1]; out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(2000)
    pg.evaluate("window.__app.openStop()"); pg.wait_for_timeout(6000)
    pg.evaluate("document.getElementById('ficha').hidden=true; window.__app.camera.clearViewOffset()")
    for name,(x,y,z) in {"cabeza_lado":(2.2,1.6,6.5),"cabeza_frente":(7.5,2.2,3.5)}.items():
        pg.evaluate("""([x,y,z])=>{const a=window.__app; const v=a.camera.position.clone();
          a.camera.position.copy(a.lead.localToWorld(v.set(x,y,z)));
          a.controls.target.copy(a.lead.localToWorld(v.clone().set(2.2,1.5,0))); }""",[x,y,z])
        pg.wait_for_timeout(1500); pg.screenshot(path=f"{out}/{name}.png")
    print(errs or "ok"); b.close()
