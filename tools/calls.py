import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
    pg.goto("file://"+sys.argv[1]+"?q=high"); pg.wait_for_timeout(2500)
    pg.evaluate("window.__app.today()"); pg.wait_for_timeout(2500); print("hoy", pg.evaluate("window.__app.info()"))
    pg.evaluate("window.__app.skip()"); pg.wait_for_timeout(2500); print("charca", pg.evaluate("window.__app.info()"))
    print(errs or "ok"); b.close()
