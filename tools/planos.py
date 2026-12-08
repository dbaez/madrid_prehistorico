# Fotogramas limpios (16:9, sin interfaz) de los planos del vídeo. Uso: python3 planos.py <index.html> <salida>
import sys
from playwright.sync_api import sync_playwright
out=sys.argv[2]
REL = """([i,x,y,z,tx,ty])=>{const a=window.__app, an=a.animals[i], r=an.root, v=a.camera.position.clone();
  const L=an.rig.legs[0].len/0.55;
  a.shot('clima');
  a.view(r.localToWorld(v.set(x*L,y*L,z*L)).toArray(), r.localToWorld(v.clone().set(tx*L,ty*L,0)).toArray());}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1280,"height":720})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://"+sys.argv[1]+"?q=high&clean=1"); pg.wait_for_timeout(3000)
    def shot(n, js, arg=None, wait=2600):
        pg.evaluate(js, arg) if arg is not None else pg.evaluate(js); pg.wait_for_timeout(wait); pg.screenshot(path=f"{out}/{n}.png")
    shot("01a_madrid_hoy", "window.__app.today()")
    shot("01b_mismo_lugar_14ma", "window.__app.today(); window.__app.era(1)")
    shot("02_charca_general", "window.__app.skip()")
    shot("03_mastodontes", REL, [2, 2.9, 0.6, -1.3, 0.9, 0.6])
    shot("04_rinoceronte", "window.__app.shot('rinoceronte')")
    shot("05_caballos", "window.__app.shot('anchitherium')")
    shot("06_perro_oso", REL, [12, 2.0, 0.6, 2.2, 0.2, 0.5])
    print(errs or "ok"); b.close()
