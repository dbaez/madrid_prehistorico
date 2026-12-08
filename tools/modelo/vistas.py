# Renderiza las vistas fijas de un animal con el visor modelo.html.
# Uso: python3 vistas.py <carpeta con modelo.html> <prefijo de salida> [animal] [vistas...]
import sys
from playwright.sync_api import sync_playwright
base, pref = sys.argv[1], sys.argv[2]; animal = sys.argv[3] if len(sys.argv) > 3 else 'gomphotherium'
want = sys.argv[4:] or ['lado', 'frente', 'detras', 'arriba', 'tres', 'bajo_vientre', 'beber:lado', 'beber:tres']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox", "--allow-file-access-from-files"])
    pg = b.new_page(viewport={"width": 1100, "height": 700})
    logs = []; pg.on("pageerror", lambda e: logs.append("PAGEERROR " + str(e)[:500])); pg.on("console", lambda m: logs.append(m.text[:300]) if m.type == "error" else None)
    pg.goto(f"file://{base}/modelo.html?animal={animal}"); pg.wait_for_timeout(1500)
    for w in want:
        po, v = (w.split(':') + [None])[:2] if ':' in w else ('reposo', w)
        pg.evaluate("([po,v])=>{window.__m.pose(po); window.__m.vista(v);}", [po, v]); pg.wait_for_timeout(250)
        pg.screenshot(path=f"{pref}_{w.replace(':','_')}.png")
    print("tris", pg.evaluate("window.__m.tris()")); print("\n".join(logs[:10]) or "sin errores"); b.close()
