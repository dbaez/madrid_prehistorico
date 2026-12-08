import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"])
    pg = b.new_page(viewport={"width":1180,"height":820})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file://"+sys.argv[1]); pg.wait_for_timeout(22000)
    print(pg.evaluate("document.getElementById('era').textContent"), "| marcadores visibles:", pg.locator(".marker:visible").count(), "| recorrido:", pg.is_visible("#tour"))
    pg.screenshot(path=sys.argv[2]+"/auto_fin.png")
    pg.click("#tour"); pg.wait_for_timeout(4000); pg.click("#next"); pg.wait_for_timeout(4000)
    print(pg.evaluate("document.getElementById('f-num').textContent"), errs or "ok")
    b.close()
