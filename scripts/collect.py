"""Re-create a pinned release. Network access is optional with --cache."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def read_source(item, cache):
    if cache:
        content = (cache / item['file']).read_bytes()
    else:
        with urllib.request.urlopen(item['url'], timeout=90) as response:
            content = response.read(50_000_000)
    if hashlib.sha256(content).hexdigest() != item['sha256']:
        raise ValueError(f"Changed source. Review the edition and checksum for {item['url']}")
    return content


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'sources.json').read_text())
    items = manifest['sources']
    results = prepare(items, args.cache)
    results['edition'] = manifest['edition']
    args.output.write_text(json.dumps(results, ensure_ascii=False, separators=(',', ':'), allow_nan=False) + '\n')


def prepare(items, cache):
    from io import BytesIO
    import openpyxl
    from openpyxl.utils import get_column_letter
    book = openpyxl.load_workbook(BytesIO(read_source(items[0], cache)), read_only=True, data_only=True)
    rows = list(book['Individuals'].values)
    offsets = [n for n, r in enumerate(rows) if r[1] == 'Undertaking #' and r[2] == 'Service Name']
    results = []
    for a, b in zip(offsets, offsets[1:] + [len(rows)]):
        header = rows[a + 1]
        data = {r[1]: r for r in rows[a:b]}
        columns = [i for i, value in enumerate(data['($)']) if isinstance(value, int)]
        years = [data['($)'][i] for i in columns]
        if years != [2021, 2022, 2023, 2024, 2025]:
            raise ValueError(f'Unexpected periods at row {a + 1}')
        def metric(label):
            return [data[label][i] if type(data[label][i]) in (float, int) else None for i in columns]
        # Some blocks have extra headings, so never infer the amount's address
        # from the service number or the position of a different service.
        def references(label):
            lines = [j + 1 for j in range(a, b) if rows[j][1] == label]
            if len(lines) != 1:
                raise ValueError(f'Expected one {label} for {header[1]}')
            return [f'{get_column_letter(i + 1)}{lines[0]}' for i in columns]
        cells = dict(revenue=references('Total Revenue'), expenses=references('Total Expenses'),
                     income=references('Operating Income'), canadian=references('Total Canadian Programming'))
        results.append(dict(id=str(header[1]), name=header[2], owner=header[6], line=a+2, cells=cells,
                            revenue=metric('Total Revenue'), income=metric('Operating Income'),
                            canadian=metric('Total Canadian Programming'), expenses=metric('Total Expenses')))
    if len({r['id'] for r in results}) != len(offsets) or len(results) < 140:
        raise ValueError('Review missing or duplicate undertakings')
    return dict(rows=results, years=years, source=items[0]['url'])


if __name__ == '__main__':
    main()
