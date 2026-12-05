"""Render each workflow diagram to PNG at 2x.
Usage: python flowshot.py OUT_DIR id [id ...]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).parent
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1400, 'height': 900}, device_scale_factor=2)
    for i in sys.argv[2:]:
        pg.goto((here / 'render.html').as_uri() + '?id=' + i)
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(out / f'{i}.png'), full_page=True)
        print(i, pg.evaluate('document.body.scrollHeight'))
    b.close()
