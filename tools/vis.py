# Capturas de revisión visual. Uso: python3 vis.py <index.html> <salida> [nombres...]
import sys
from playwright.sync_api import sync_playwright
url = "file://" + sys.argv[1] + "?q=high"; out = sys.argv[2]; want = set(sys.argv[3:])
def on(n): return not want or n in want
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    logs=[]
    pg.on("console", lambda m: logs.append(m.type+": "+m.text[:300]) if (m.type in ("error","warning") or "instancias" in m.text) and "GPU stall" not in m.text else None)
    pg.on("pageerror", lambda e: logs.append("PAGEERROR: "+str(e)[:400]))
    pg.goto(url); pg.wait_for_timeout(3000)
    def shot(n, wait=2500):
        pg.wait_for_timeout(wait); pg.screenshot(path=f"{out}/{n}.png")
    if on("hoy"): pg.evaluate("window.__app.today()"); shot("hoy")
    if on("hoy_lago"): pg.evaluate("window.__app.today(); window.__app.view([1050,95,900],[1420,20,380])"); shot("hoy_lago")
    if on("medio"): pg.evaluate("window.__app.today(); window.__app.era(0.5)"); shot("medio")
    if on("escena"): pg.evaluate("window.__app.skip()"); shot("escena")
    if on("bajo"): pg.evaluate("window.__app.skip(); window.__app.view([1262,13,580],[1300,9,500])"); shot("bajo")
    if on("humeda"):
        pg.evaluate("window.__app.skip(); window.__app.season(1)"); shot("humeda", 7000); pg.evaluate("window.__app.season(0)"); pg.wait_for_timeout(5000)
    for i in range(7):
        if on(f"p{i+1}"):
            pg.evaluate("window.__app.skip()"); pg.evaluate("i=>window.__app.openStop(i)", i); shot(f"p{i+1}", 6500)
            pg.evaluate("window.__app.closeStop()"); pg.wait_for_timeout(500)
    print("\n".join(logs[:25]) or "sin errores")
    b.close()
