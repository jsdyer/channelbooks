import { $, action, cash, el, link, share } from './ui.mjs';
import { compact } from './model.mjs';
import { breakdown, programme } from './studio-model.mjs';

const cents = (n) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toFixed(2);
const focus = (id, anchor = id) => {
  $(id).focus({ preventScroll: true });
  $(anchor).scrollIntoView({ block: 'start' });
};

function television(r, name, index, state, quiz, before) {
  const tv = el('div', 'tv');
  const screen = el('div', 'tube');
  const station = el('div', 'station');
  station.append(el('span', '', '0' + (index + 1)), el('h3', '', name));
  const result = state.complete && !quiz && !before;
  const display = (state.scaled ? cents : compact)(result ? r.net : r.gross);
  const subject = result ? r.net < 0 ? 'Operating loss' : 'Operating income' : 'Revenue';
  screen.append(station, el('strong', 'readout', display), el('span', 'what', subject));
  if (r.complete) {
    // Both sets share a scale. Spending is swept in from the right, leaving
    // unspent revenue on the left. Losses extend beyond the revenue tick.
    const meter = el('div', 'meter');
    const max = quiz ? Math.max(1, ...state.channels.map((v) => v.gross)) : state.maximum;
    const percent = (n) => 100 * n / max + '%';
    meter.setAttribute('aria-hidden', 'true');
    const gross = el('div', 'gross');
    const fill = el('i', 'costs');
    const excess = el('i', 'excess');
    const tick = el('div', 'tick');
    gross.style.width = tick.style.left = percent(r.gross);
    fill.style.left = percent(Math.max(0, r.net));
    fill.style.width = percent(Math.min(r.gross, r.spent));
    excess.style.left = percent(r.gross);
    excess.style.width = percent(Math.max(0, -r.net));
    meter.append(gross);
    if (result) meter.append(fill, excess);
    meter.append(tick);
    screen.append(meter);
  }
  tv.append(screen);
  if (state.complete && !quiz) {
    const bill = el('dl', 'bill');
    const money = state.scaled ? cents : cash;
    for (const [label, amount] of [['Revenue', r.gross], ['Expenses', r.spent], ['Income', r.net]]) {
      bill.append(el('dt', '', label), el('dd', '', money(amount)));
    }
    tv.append(bill);
  }
  return tv;
}

export function createStudio({ rows, years, source, presets, short, pick, initial }) {
  let state, pair, index, names;
  let scaled = initial.get('unit') === '100';
  let mode = initial.get('view') || (initial.size ? 'table' : 'quiz');
  let game = null;
  let before = false;
  const question = () => mode === 'quiz' && state.playable;
  const select = (next, view) => {
    mode = view;
    if (mode === 'quiz') scaled = false;
    pick(next, view === 'quiz' ? 'revenue' : 'income');
    focus('studioTitle', 'studio');
  };

  $('browse').onclick = () => focus('a', 'exploreTitle');
  $('backToStudio').onclick = () => {
    game = null;
    select(pair, 'studio');
  };
  $('pass').onclick = () => {
    game = null;
    select(pair, 'studio');
  };
  $('evidence').onclick = () => {
    $('proof').open = true;
    $('proof').querySelector('summary').focus();
    $('proof').scrollIntoView({ block: 'center' });
  };
  $('dollars').onclick = () => setUnit(false);
  $('hundred').onclick = () => setUnit(true);
  function setUnit(perHundred) {
    scaled = perHundred;
    pick(pair);
  }
  $('replay').onclick = () => {
    before = !before;
    redrawSets();
  };
  share($('linkResult'));
  $('continueGame').onclick = () => {
    scaled = false;
    if (game && game.round + 1 < game.rounds.length) {
      game.round++;
      game.guess = null;
      select(game.rounds[game.round], 'quiz');
    } else {
      const opening = !game && state.playable ? pair : [];
      game = newGame(opening);
      if (game.rounds.length) select(game.rounds[0], 'quiz');
    }
  };
  function newGame(opening) {
    return { rounds: programme(rows, opening, presets, index), round: 0, points: 0, guess: null };
  }
  function answer(n) {
    if (!question()) return;
    game.guess = n;
    if (n === (state.after > 0 ? 0 : 1)) game.points++;
    select(pair, 'studio');
  }

  function marks() {
    return game.points + ' / ' + game.rounds.length;
  }
  function render() {
    const quiz = question();
    const year = years[index];
    const title = $('studioTitle');
    const verdict = $('verdict');
    const entry = $('continueGame');
    const amount = state.complete && pair[0] !== pair[1];
    const winner = state.after > 0 ? 0 : 1;
    const label = game ? 'Round ' + (game.round + 1) + ' of ' + game.rounds.length : 'Channel Books';
    $('broadcast').textContent = label + '  ·  ' + year + '  ·  CAD';
    $('answers').hidden = $('pass').hidden = !quiz;
    $('analysis').hidden = quiz;
    $('answers').replaceChildren();
    $('info').replaceChildren(link(source, 'CRTC · Individuals (XLSX)'));
    if (quiz) {
      title.textContent = 'Who had higher operating income?';
      $('hint').textContent = 'Here’s the revenue. Guess who led after expenses.';
      names.forEach((name, i) => $('answers').append(action(name, () => answer(i))));
      $('info').append('  ·  ' + game.points + ' correct');
    } else {
      const final = game && game.round + 1 === game.rounds.length;
      const correct = game && game.guess === winner;
      const prefix = game ? (correct ? 'Correct! ' : 'Answer · ') : '';
      const main = !amount ? 'Try a different pair' : !state.after ? 'An exact tie'
        : names[winner] + (state.flipped ? ' takes the lead' : ' leads on income');
      title.textContent = state.scaled ? 'Where did each $100 go?' : prefix + main;
      $('hint').textContent = amount ? state.scaled ? 'Operating income divided by revenue, shown per $100.'
        : 'Revenue minus expenses = operating income'
        : 'Choose two different services with complete revenue, expenses and operating income.';
      $('info').append(' · Rows ' + pair[0].line + ' & ' + pair[1].line);
      $('replay').hidden = $('dollars').parentElement.hidden = !amount;
      $('hundred').disabled = !state.canScale;
      $('hundred').setAttribute('aria-pressed', state.scaled);
      $('dollars').setAttribute('aria-pressed', !state.scaled);
      entry.textContent = game ? final ? 'Play again' : 'Next round →'
        : state.playable ? 'Play the quiz' : 'Play another pair';
      entry.hidden = !amount && !programme(rows, [], presets, index).length;
      verdict.replaceChildren();
      if (game) verdict.append(el('strong', 'score', (final ? 'Final score ' : 'Score ') + marks() + ' · '));
      if (amount) {
        const detail = state.flipped ? names[1 - winner] + ' brought in more revenue. ' : '';
        verdict.append(detail + (!state.after ? 'Both reported the same operating income.'
          : names[winner] + ' reported ' + cash(state.gap) + ' more in operating income.'));
        if (state.canScale) {
          const rates = state.channels.map((r, i) => names[i] + ' ' + cents(r.income * 100 / r.revenue));
          const summary = state.scaled
            ? 'The quiz compares total dollars. The amounts above compare margins.'
            : 'Operating income per $100 of revenue · ' + rates.join('  /  ');
          verdict.append(el('span', 'rates', summary));
        }
      } else {
        verdict.append(pair[0] === pair[1] ? 'Both screens show the same service. Change either channel below.'
          : 'At least one figure is unavailable or does not balance. You can still explore the reported figures below.');
      }
    }
    before = false;
    redrawSets();
  }
  function redrawSets() {
    $('replay').textContent = before ? 'Subtract costs →' : '↶ Show revenue';
    $('tvs').classList.toggle('revenueOnly', before);
    $('key').hidden = question() || before || !state.complete || pair[0] === pair[1];
    $('lossKey').hidden = !state.channels.some((r) => r.income < 0);
    $('tvs').replaceChildren(...state.channels.map((r, j) => television(r, names[j], j, state, question(), before)));
  }
  return function drawStudio(x, y, i, update = 'keep') {
    index = i;
    pair = [x, y];
    names = pair.map(short);
    if (names[0] === names[1] && x !== y) names = pair.map((r) => short(r) + ' · ' + r.id);
    if (update === 'compare') {
      mode = mode === 'table' ? 'table' : 'studio';
      game = null;
    }
    if (mode !== 'quiz' && mode !== 'studio') {
      mode = 'table';
      $('studio').hidden = true;
      $('backToStudio').textContent = 'See the breakdown ↑';
      return {};
    }
    state = breakdown(x, y, index, mode === 'studio' && scaled && x !== y);
    if (mode === 'quiz' && !state.playable) mode = 'studio';
    if (question() && !game) game = newGame(pair);
    $('studio').hidden = false;
    $('backToStudio').textContent = question() ? 'Reveal costs ↑' : 'View breakdown ↑';
    render();
    return { view: mode, ...(state.scaled ? { unit: '100' } : {}) };
  };
}
