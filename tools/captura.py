# Capturas automáticas del prototipo: escena, cada parada y estación húmeda.
# Uso: python3 captura.py <ruta a index.html> <carpeta de salida>   (necesita Playwright y Chrome)
import sys
from playwright.sync_api import sync_playwright
url = "file://" + sys.argv[1]; out = sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    logs=[]
    pg.on("console", lambda m: logs.append(m.type+": "+m.text) if m.type=="error" else None)
    pg.on("pageerror", lambda e: logs.append("PAGEERROR: "+str(e)))
    pg.goto(url); pg.wait_for_timeout(1500)
    pg.evaluate("window.__app.skip()"); pg.wait_for_timeout(2500)
    pg.screenshot(path=out+"/escena.png")
    n = pg.evaluate("document.querySelectorAll('.marker').length")
    for i in range(n):
        pg.evaluate("i=>window.__app.openStop(i)", i); pg.wait_for_timeout(6500)
        pg.screenshot(path=f"{out}/parada{i+1}.png")
        if i == 1:
            pg.click("#season"); pg.wait_for_timeout(9000); pg.screenshot(path=out+"/parada2_humeda.png")
            pg.click("#season"); pg.wait_for_timeout(9000)
    print("\n".join(logs[:20]) or "sin errores de consola")
    b.close()
