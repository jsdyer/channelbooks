"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#app').wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=ROOT / 'browser-checks' / f"{page.viewport_size['width']}.png")
    assert 'Sportsnet reported $141,764,171' in get('#take').inner_text()
    get('#metrics button').nth(1).click()
    assert 'TSN reported $144,822,704' in get('#take').inner_text()
    get('#bars button').first.click()
    assert get('#year').input_value() == '2021'
    page.reload()
    get('#app').wait_for()
    assert get('#year').input_value() == '2021'
    assert get('#raw a').get_attribute('href').lower().endswith('.xlsx')
    get('#find').fill('zznonexistent')
    assert 'No services' in get('#total').inner_text()
    get('#find').fill('ABC Spark')
    get('#guide button').first.click()
    assert 'unavailable' in get('#take').inner_text()
    get('#pairs button').nth(1).click()
    assert get('#a').input_value() == '334805116'
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (375, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
