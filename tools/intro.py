# Fotogramas del viaje automático (presente → charca). Uso: python3 intro.py <index.html> <salida>
import sys
from playwright.sync_api import sync_playwright
out=sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://"+sys.argv[1]+"?q=high"); pg.wait_for_timeout(2000)
    for i,u in enumerate([0, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1]):
        pg.evaluate("u=>window.__app.travel(u)", u); pg.wait_for_timeout(2200); pg.screenshot(path=f"{out}/intro{i}.png")
    print(errs or "ok"); b.close()
