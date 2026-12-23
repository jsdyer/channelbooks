# Channel Books

[Channel Books on CoolCode](https://coolcode.ca/channelbooks/) · [Sources and method](https://coolcode.ca/channelbooks/#method)

Put two Canadian TV channels side by side. Explore revenue, operating income and Canadian programming expenses from 2021 to 2025.

<!-- coolcode:guide -->
Start with Sportsnet and TSN in 2025. Switch from revenue to operating income to see which service led after operating expenses. A blank figure means the workbook gives no usable amount for that service and year.
<!-- /coolcode:guide -->

## What the records mean

The CRTC’s 2025 financial summaries report five years of figures for individual discretionary and on-demand services. The directory contains 146 services. Operating income is the workbook’s reported measure. A dash means a value was absent or withheld. Bars compare magnitudes, with a separate treatment for losses.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

1. Edit [web/presets.json](web/presets.json). Append an array with the button label and two numeric undertaking IDs from the Individuals sheet. The first entry opens by default. Visitors can use the complete index.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Install openpyxl for collection only. Replace the workbook entry for a new release and review the accepted years. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/channelbooks-review.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying the result to web/records.json. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live page, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

## Checks

The build requires Python 3. Browser checks use Playwright and Chromium.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```
