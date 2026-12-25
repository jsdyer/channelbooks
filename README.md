# Channel Books

[Channel Books on CoolCode](https://coolcode.ca/channelbooks/) · [Sources and method](https://coolcode.ca/channelbooks/#method)

Play the [five-round quiz](https://coolcode.ca/channelbooks/#a=305417265&b=314600537&m=revenue&year=2025&view=quiz) or [replay the Sportsnet and TSN comparison](https://coolcode.ca/channelbooks/#a=305417265&b=314600537&m=income&year=2025&view=studio). Compare revenue, operating income, total expenses and Canadian programming expenses from 2021 to 2025.

<!-- coolcode:guide -->
Guess whether Sportsnet or TSN had higher operating income in 2025. Press Show revenue and then Subtract costs to see the lead change hands. Switch to Per $100 to compare margins, or try News for an example with an operating loss. Check the figures opens the workbook cell references.
<!-- /coolcode:guide -->

## What the records mean

The CRTC’s 2025 financial summaries report five years of figures for individual discretionary and on-demand services. The directory contains 146 services. Operating income is the workbook’s reported measure. A dash means a value was absent or withheld. Bars compare magnitudes, with a separate treatment for losses.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## How the quiz works

Each round uses two services in the same reporting year. Pick the greater operating income in dollars for one point. An operating loss of $2 ranks above a loss of $5. This measure precedes interest and taxes. It cannot establish net profit. The quiz uses only distinct pairs with different operating incomes where revenue and expenses are non-negative and revenue minus expenses matches the published income. This works for 67 services in 2021 and 68 annually in 2022–25. All 146 services remain in the directory. You can select any of them and change years.

In 2025, the CRTC’s Individuals sheet gives Sportsnet $759,171,310 in revenue (K2681), $754,057,007 in expenses (K2687) and $5,114,303 in operating income (K2688). For TSN the same measures were $617,407,139 (K5649), $467,470,132 (K5655) and $149,937,007 (K5656). On $100 of revenue, operating income was $0.67 and $24.28 respectively. Each ratio uses the unrounded amount divided by the service’s own revenue and multiplied by 100. Zero revenue disables the ratio. Dollar comparisons always use full amounts.

Both screens use one scale. The pale tick marks revenue. Stripes cover the part spent, with a red extension for spending above revenue. The sweep illustrates annual subtraction. It does not trace individual transactions. The comparison table below retains its five-year scale and shows losses with hatching. Use the separate Canadian programming series as reported. It is never subtracted a second time.

## Privacy and navigation

Search, selection and scoring run locally. Reloading clears guesses and scores. A shared quiz opens at the displayed pair and year. The remaining pairs can vary. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

1. Edit [web/presets.json](web/presets.json). Append an array with the button label and two numeric undertaking IDs from the Individuals sheet. The first entry opens by default. Visitors can use the complete index. The quiz starts with the selected pair, tries the other eligible presets for the first three slots, then draws from the index. Replaying shuffles the whole set. A pair with missing figures stays out of the game.
2. A preset change needs no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Install openpyxl for collection only. Replace the workbook entry for a new release and review the accepted years. Recheck the fields and validation in scripts/collect.py for a new edition. The collector reads the actual worksheet row and column for each metric and service, since the spacing varies. Never use a fixed offset from a service header.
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
