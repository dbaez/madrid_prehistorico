# Fotogramas limpios (sin interfaz) en 16:9, para usar como referencia en Seedance u otros generadores de vídeo.
# Uso: python3 captura_limpia.py <ruta a index.html> <carpeta de salida> [ancho alto]   (necesita Playwright y Chrome)
import sys
from playwright.sync_api import sync_playwright
url = "file://" + sys.argv[1] + "?captura&q=high"; out = sys.argv[2]
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1920, 1080)
PARADAS = {3: "mastodontes", 4: "anchitherium", 5: "rinoceronte", 6: "amphicyon"}   # índice de parada → nombre
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width": W, "height": H})
    logs = []
    pg.on("console", lambda m: logs.append(m.type+": "+m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: logs.append("PAGEERROR: "+str(e)))
    pg.goto(url); pg.wait_for_timeout(2000)
    shot = lambda n: pg.screenshot(path=f"{out}/{n}.png")
    pg.evaluate("window.__app.today()"); pg.wait_for_timeout(2500); shot("limpia_hoy")
    pg.evaluate("window.__app.travel(0.45)"); pg.wait_for_timeout(2000); shot("limpia_viaje")
    pg.evaluate("window.__app.skip()"); pg.wait_for_timeout(2500); shot("limpia_charca")
    for i, n in PARADAS.items():
        pg.evaluate("i=>window.__app.openStop(i)", i); pg.wait_for_timeout(5000); shot("limpia_" + n)
    pg.evaluate("window.__app.closeStop()"); pg.wait_for_timeout(3000)
    pg.evaluate("window.__app.season(1)"); pg.wait_for_timeout(6000); shot("limpia_charca_humeda")
    print("\n".join(logs[:20]) or "sin errores de consola")
    b.close()
