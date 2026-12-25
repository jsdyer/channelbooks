"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def studio(page):
    get = page.locator
    get('#app').wait_for()
    assert get('#studio').is_visible()
    assert 'view=quiz' in page.url
    assert get('#answers button').all_text_contents() == ['Sportsnet', 'TSN']
    assert get('#tvs .readout').all_text_contents() == ['$759.17M', '$617.41M']
    get('#answers button').nth(1).press('Enter')
    assert 'TSN takes the lead' in get('#studioTitle').inner_text()
    assert 'Score 1 / 5' in get('#verdict').inner_text()
    assert '$144,822,704' in get('#verdict').inner_text()
    assert get('#tvs .costs').count() == 2
    assert 'view=studio' in page.url
    assert 'score' not in page.url
    get('#hundred').click()
    assert get('#tvs .readout').all_text_contents() == ['$0.67', '$24.28']
    assert 'unit=100' in page.url
    get('#replay').click()
    assert get('#tvs .readout').all_text_contents() == ['$100.00', '$100.00']
    get('#replay').click()
    assert 'Score 1 / 5' in get('#verdict').inner_text()
    get('#evidence').click()
    assert 'K2688' in get('#raw').inner_text() and 'K5656' in get('#raw').inner_text()
    assert get('#proof').evaluate('x=>x.open')
    get('#continueGame').click()
    assert 'Round 2' in get('#broadcast').text_content()
    assert 'unit=100' not in page.url
    get('#answers button').first.click()
    assert 'Score 1 / 5' in get('#verdict').inner_text()
    assert get('#lossKey').is_visible()
    assert '−$18.85M' in get('#tvs').inner_text()
    for n in range(3, 6):
        get('#continueGame').click()
        assert f'Round {n}' in get('#broadcast').text_content()
        get('#answers button').first.click()
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    assert 'Final score' in get('#verdict').inner_text()
    get('#continueGame').click()
    assert '0 correct' in get('#info').inner_text()
    get('#pass').click()
    get('#pairs button').nth(2).click()
    assert 'different pair' in get('#studioTitle').inner_text()
    assert get('#hundred').is_hidden()
    assert get('#answers').is_hidden()
    get('#pairs button').first.click()
    get('#hundred').click()
    page.reload()
    get('#app').wait_for()
    assert 'Score' not in get('#verdict').inner_text()
    assert get('#tvs .readout').all_text_contents() == ['$0.67', '$24.28']
    get('#metrics button').nth(2).click()
    assert 'Total expenses' in get('#axis').inner_text()
    assert 'Sportsnet reported $286,586,875' in get('#take').inner_text()
    # Existing deep links retain their original comparison.
    page.goto(page.url.split('#')[0] + '#a=305417265&b=314600537&m=income&year=2025')
    page.reload()
    get('#app').wait_for()
    assert get('#studio').is_hidden()
    assert 'TSN reported $144,822,704' in get('#take').inner_text()
    get('#backToStudio').click()
    assert get('#studio').is_visible()
    assert get('#year').input_value() == '2025'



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
            for width in (320, 390, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                studio(page)
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                page.reload()
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
