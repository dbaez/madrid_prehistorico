# Graba el vuelo de dron de la escena 3D, fotograma a fotograma (referencia de cámara para Seedance).
# Uso: python3 vuelo.py <index.html> <salida> hoja              una imagen por momento clave, para revisar el recorrido
#      python3 vuelo.py <index.html> <salida> tramo <t0> <t1>   fotogramas a 24 fps de ese intervalo (f_00000.jpg ...)
#      python3 vuelo.py <index.html> <salida> puntos 0,6,28.2   solo esos instantes
import sys, time
from playwright.sync_api import sync_playwright
html, out, modo = sys.argv[1], sys.argv[2], sys.argv[3]
FPS, W, H = 24, 854, 480
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width": W, "height": H})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://" + html + "?q=high&clean=1"); pg.wait_for_timeout(2500)
    info = pg.evaluate("window.__app.flightInfo()")
    def cuadro(t, dt, ruta=None):
        pg.evaluate("([t,dt])=>window.__app.flight(t,dt)", [t, dt])
        if ruta: pg.screenshot(path=ruta, type="jpeg", quality=93)
    if modo == "hoja":
        # antes de entrar en modo manual: planta del lago y vista aérea de hoy, para comprobar forma y escala
        pg.evaluate("window.__app.today(); window.__app.view([1300, 950, 501], [1300, 0, 500])"); pg.wait_for_timeout(5000); pg.screenshot(path=f"{out}/x_lago_planta.jpg", type="jpeg", quality=92)
        pg.evaluate("window.__app.today()"); pg.wait_for_timeout(5000); pg.screenshot(path=f"{out}/x_aerea_hoy.jpg", type="jpeg", quality=92)
        for k in range(12): cuadro(0, 0.1)                       # asentar sombras y polvo
        ts = [0, 2.5, 4.5, 6, 7.5, 9, 11.5, 13.4, 14.6, 15.1, 15.6, 16.3, 17, 21, 24, 25.8, 27, 27.6, 28.2, 28.8, 29.7, 30.6, 31, 31.3, 32, 32.9, 34, 35.5, 37, 40]
        for t in ts: cuadro(t, 0.1); cuadro(t, 0.1, f"{out}/h_{t:05.1f}.jpg")
    elif modo == "puntos":
        for k in range(8): cuadro(0, 0.1)
        for t in [float(v) for v in sys.argv[4].split(",")]: cuadro(t, 0.1); cuadro(t, 0.1, f"{out}/h_{t:05.1f}.jpg")
    else:
        t0, t1 = float(sys.argv[4]), float(sys.argv[5])
        for k in range(25): cuadro(t0, 0.1)
        n0, n1 = round(t0 * FPS), round(t1 * FPS); ini = time.time()
        for i in range(n0, n1 + 1): cuadro(i / FPS, 1 / FPS, f"{out}/f_{i:05d}.jpg")
        print(f"{n1 - n0 + 1} fotogramas en {time.time() - ini:.0f} s")
    print(info, errs or "ok"); b.close()
