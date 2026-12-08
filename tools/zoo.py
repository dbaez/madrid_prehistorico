# Retratos de cerca de cada animal. Uso: python3 zoo.py <index.html> <salida> [indices...]
import sys
from playwright.sync_api import sync_playwright
out=sys.argv[2]; want=[int(x) for x in sys.argv[3:]] or [0,3,4,7,11,12]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    logs=[]; pg.on("pageerror", lambda e: logs.append("PAGEERROR "+str(e)[:400]))
    pg.on("console", lambda m: logs.append(m.text[:300]) if m.type=="error" else None)
    pg.goto("file://"+sys.argv[1]+"?q=high"); pg.wait_for_timeout(3000)
    pg.evaluate("window.__app.skip()"); pg.wait_for_timeout(1500)
    for i in want:
        for name,(x,y,z) in {"lado":(0.3,0.55,2.6),"frente":(2.2,0.75,1.5)}.items():
            pg.evaluate("""([i,x,y,z])=>{const a=window.__app, an=a.animals[i], r=an.root, v=a.camera.position.clone();
              const L=an.rig.legs[0].len/0.55*an.s;   // tamaño aproximado
              const p=r.localToWorld(v.set(x*L/an.s,y*L/an.s,z*L/an.s)).toArray();
              const t=r.localToWorld(v.clone().set(0.25*L/an.s,0.5*L/an.s,0)).toArray();
              a.view(p,t);}""",[i,x,y,z])
            pg.wait_for_timeout(1800); pg.screenshot(path=f"{out}/zoo{i}_{name}.png")
    print("\n".join(logs[:10]) or "sin errores"); b.close()
