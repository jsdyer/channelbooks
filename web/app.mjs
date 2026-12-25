import {
  $,
  cash,
  el,
  action,
  link,
  options,
  params,
  route,
  share,
  start,
} from './ui.mjs';
import { comparison, ranking, measures, compact } from './model.mjs';

import { createStudio } from './studio.mjs';

const pairs = await fetch('./presets.json').then((r) => r.json());
start(({ rows, years, source }) => {
  const p = params(),
    look = (id) => rows.find((r) => r.id === String(id)),
    choices = rows.map((r) => [
      r.id,
      r.id === '314600537' ? 'TSN (The Sports Network)' : r.name,
    ]);
  let key = Object.hasOwn(measures, p.get('m')) ? p.get('m') : 'revenue',
    slot = 'a',
    limit = 12;
  for (const [i, s] of ['a', 'b'].entries()) {
    options($(s), choices);
    $(s).value = (look(p.get(s)) || look(pairs[0][i + 1]) || rows[i]).id;
    $(s).onchange = draw;
  }
  options(
    $('year'),
    years.map((y) => [y, y]),
  );
  $('year').value = years.includes(+p.get('year'))
    ? p.get('year')
    : years.at(-1);
  $('year').onchange = draw;
  $('swap').onclick = () => {
    [$('a').value, $('b').value] = [$('b').value, $('a').value];
    draw();
  };
  for (const [name, a, b] of pairs) {
    if (look(a) && look(b))
      $('pairs').append(
        action(name, () => {
          $('a').value = a;
          $('b').value = b;
          draw();
        }),
      );
  }
  $('pairs').append(
    action('Shuffle ↝', () => {
      const a = Math.floor(Math.random() * rows.length),
        b =
          (a + 1 + Math.floor(Math.random() * (rows.length - 1))) % rows.length;
      $('a').value = rows[a].id;
      $('b').value = rows[b].id;
      draw();
    }),
  );
  for (const k of Object.keys(measures))
    $('metrics').append(
      action(measures[k][0], () => {
        key = k;
        draw();
      }),
    );
  for (const s of ['a', 'b'])
    $('slots').append(
      action('Replace ' + (s === 'a' ? '01' : '02'), () => {
        slot = s;
        directory();
      }),
    );
  $('find').oninput = () => {
    limit = 12;
    directory();
  };
  $('more').onclick = () => {
    limit += 24;
    directory();
  };
  share($('share'));
  function directory() {
    const i = years.indexOf(+$('year').value),
      found = ranking(rows, $('find').value, key, i);
    [...$('slots').children].forEach((b, j) =>
      b.setAttribute('aria-pressed', j === (slot === 'a' ? 0 : 1)),
    );
    $('total').textContent = found.length
      ? found.length + ' services · ' + measures[key][0] + ' · ' + years[i]
      : 'No services found. Try a shorter name.';
    $('guide').replaceChildren();
    for (const r of found.slice(0, limit)) {
      const b = action(r.name, () => {
        $(slot).value = r.id;
        draw();
        $(slot).focus();
        $('main').scrollIntoView();
      });
      b.append(
        el('small', '', r.owner || 'Owner not shown'),
        el('span', '', cash(r[key][i]) + ' ↗'),
      );
      $('guide').append(b);
    }
    $('more').hidden = found.length <= limit;
  }
  const short = (r) =>
    r.id === '314600537' ? 'TSN' : r.name.split(/ \((?:former|formal)/i)[0];
  const studio = createStudio({
    rows, years, source, presets: pairs, initial: p, short,
    pick([a, b], selected) {
      $('a').value = a.id;
      $('b').value = b.id;
      key = selected ?? key;
      draw('keep');
    },
  });
  function draw(update) {
    const x = look($('a').value),
      y = look($('b').value),
      year = +$('year').value,
      i = years.indexOf(year);
    const score = comparison(x[key][i], y[key][i]),
      [label, desc] = measures[key];
    const extra = studio(x, y, i, update === 'keep' ? 'keep' : 'compare');
    route({ a: x.id, b: y.id, m: key, year, ...extra });
    [...$('metrics').children].forEach((b, j) =>
      b.setAttribute('aria-pressed', Object.keys(measures)[j] === key),
    );
    [...$('pairs').children].forEach((b, j) =>
      b.setAttribute(
        'aria-pressed',
        pairs[j]?.[1] === +x.id && pairs[j]?.[2] === +y.id,
      ),
    );
    $('definition').textContent = desc + ' Figures in CAD.';
    $('duel').replaceChildren();
    $('raw').replaceChildren();
    [x, y].forEach((r, j) => {
      const panel = el('div', 'screen');
      panel.append(
        el('strong', '', short(r)),
        el('b', '', compact(r[key][i])),
        el('small', '', cash(r[key][i]) + ' · ' + year),
      );
      $('duel').append(panel);
      const detail = el(
        'p',
        '',
        r.name +
          ' · ' +
          r.owner +
          ' · undertaking ' +
          r.id +
          ' · Individuals row ' +
          r.line +
          '.',
      );
      $('raw').append(
        detail,
        el(
          'p',
          '',
          year +
            ' revenue (' + r.cells.revenue[i] + ') ' +
            cash(r.revenue[i]) +
            ' · Total expenses (' + r.cells.expenses[i] + ') ' +
            cash(r.expenses[i]) +
            ' · Operating income (' + r.cells.income[i] + ') ' +
            cash(r.income[i]) +
            ' · Canadian programming (' + r.cells.canadian[i] + ') ' +
            cash(r.canadian[i]),
        ),
      );
    });
    const src = el('p');
    src.append(link(source, 'Download the CRTC workbook (XLSX)'));
    $('raw').append(src);
    $('take').textContent =
      x === y
        ? 'Choose a different second service to compare.'
        : !score
          ? 'One or both figures are unavailable for this year.'
          : !score.gap
            ? 'Both reported the same amount.'
            : short(score.leader > 0 ? x : y) +
              ' reported ' +
              cash(score.gap) +
              ' more in ' +
              (key === 'canadian'
                ? 'Canadian programming expenses'
                : label.toLowerCase()) +
              ' in ' +
              year +
              '.';
    $('axis').textContent = label + ' · CAD';
    const max = Math.max(1, ...[...x[key], ...y[key]].map(Math.abs));
    $('bars').replaceChildren();
    years.forEach((yr, index) => {
      const btn = action(
        '',
        () => {
          $('year').value = yr;
          draw();
          $('bars').children[index].focus({ preventScroll: true });
        },
        'barline',
      );
      btn.setAttribute('aria-pressed', yr === year);
      btn.append(el('strong', '', yr));
      for (const [n, r] of [x, y].entries()) {
        const v = r[key][index],
          lane = el('div', 'lane', '0' + (n + 1)),
          track = el('div', 'track'),
          bar = el('i', v < 0 ? 'loss' : '');
        bar.style.width = (Math.abs(v) / max) * 100 + '%';
        track.append(bar);
        lane.append(track, el('span', '', cash(v)));
        lane.title = short(r) + ' · ' + cash(v);
        btn.append(lane);
      }
      $('bars').append(btn);
    });
    directory();
  }
  draw('keep');
});
