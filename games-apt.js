(function () {
'use strict';
const { h, rand, pick, shuffle, mean } = U;
const G = window.GAMES;
const pct = s => s + '%';

/* 13. Mental math */
const OPS = [['add', 'Addition'], ['sub', 'Subtraction'], ['mul', 'Multiplication'], ['div', 'Division'], ['pct', 'Percentages']];
function mathQ(lv, ops) {
  const op = pick(ops); let a, b;
  if (op === 'add') {
    if (lv === 0) { a = rand(10, 99); b = rand(10, 99); } else if (lv === 1) { a = rand(100, 999); b = rand(100, 999); } else { a = rand(1000, 9999); b = rand(101, 999); }
    return { q: a + ' + ' + b, a: a + b };
  }
  if (op === 'sub') {
    if (lv === 0) { a = rand(30, 99); b = rand(10, a - 1); } else if (lv === 1) { a = rand(300, 999); b = rand(100, a - 1); } else { a = rand(2000, 9999); b = rand(1000, a - 1); }
    return { q: a + ' − ' + b, a: a - b };
  }
  if (op === 'mul') {
    if (lv === 0) { a = rand(2, 12); b = rand(2, 12); } else if (lv === 1) { a = rand(12, 25); b = rand(3, 9); } else { a = rand(11, 49); b = rand(11, 29); }
    return { q: a + ' × ' + b, a: a * b };
  }
  if (op === 'div') {
    if (lv === 0) { b = rand(2, 9); a = b * rand(2, 12); } else if (lv === 1) { b = rand(3, 12); a = b * rand(6, 30); } else { b = rand(6, 19); a = b * rand(12, 60); }
    return { q: a + ' ÷ ' + b, a: a / b };
  }
  const p = pick(lv === 0 ? [10, 20, 50] : lv === 1 ? [5, 10, 15, 20, 25] : [5, 15, 25, 35, 45]);
  const n = lv === 0 ? rand(2, 20) * 10 : rand(2, lv === 1 ? 30 : 40) * 20;
  return { q: p + '% of ' + n, a: p * n / 100 };
}
G.push({
  id: 'mental', cat: 'apt', name: 'Mental Math', tagline: 'Sixty seconds. No calculator.',
  skill: 'Speed and accuracy with arithmetic.',
  where: 'Banks and prop shops use timed math in online tests and live interviews. Superday interviewers often ask quick mental calculations too.',
  fmt: s => s + ' pts', gen: mathQ,
  help: {
    what: 'Answer as many arithmetic questions as you can in 60 seconds. Pick which operations to drill, or choose All. Points are correct answers times a level bonus: Easy 1x, Medium 1.5x, Hard 2x.',
    how: ['Choose one or more operations, or All.', 'Choose a level to begin.', 'Type your answer and press Enter. A wrong answer moves on to the next question.'],
    tips: ['Break numbers apart. 17 × 6 is 10 × 6 plus 7 × 6.', 'Percent of a number: find 10% first, then scale.', 'Drill your weakest operation on its own, then mix them.'],
    note: 'Scores from different operation mixes are tracked together, so compare like with like.'
  },
  start(c) {
    const sel = new Set(OPS.map(o => o[0]));
    const chipRow = h('div', { class: 'filters', style: 'justify-content:center' });
    const lvRow = h('div', { class: 'row' });
    function draw() {
      const all = sel.size === OPS.length;
      chipRow.replaceChildren(h('button', { class: 'fchip' + (all ? ' on' : ''), onclick: () => { OPS.forEach(o => sel.add(o[0])); draw(); } }, 'All'),
        ...OPS.map(o => h('button', { class: 'fchip' + (sel.has(o[0]) && !all ? ' on' : ''), onclick: () => {
          if (all) sel.clear();
          if (sel.has(o[0])) sel.delete(o[0]); else sel.add(o[0]);
          if (!sel.size) OPS.forEach(x => sel.add(x[0]));
          draw();
        } }, o[1])));
      lvRow.replaceChildren(...['Easy', 'Medium', 'Hard'].map((n, i) => h('button', { class: 'btn', onclick: () => run(i) }, n)));
    }
    c.root.append(h('p', {}, 'Pick what to practice, then a level. You get 60 seconds.'), chipRow, lvRow);
    draw();
    function run(lv) {
      const ops = OPS.map(o => o[0]).filter(k => sel.has(k)), label = ops.length === OPS.length ? 'All operations' : OPS.filter(o => sel.has(o[0])).map(o => o[1]).join(', ');
      let ok = 0, bad = 0, q = mathQ(lv, ops); const t0 = U.now();
      const clock = h('p', { class: 'timer' }, '60s'), qEl = h('div', { class: 'big-q' }, q.q);
      const inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'inp' });
      const submit = () => {
        if (inp.value.trim() === '') return;
        if (Number(inp.value) === q.a) ok++; else bad++;
        inp.value = ''; q = mathQ(lv, ops); qEl.textContent = q.q; inp.focus();
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
      c.root.replaceChildren(h('p', { class: 'muted' }, label), clock, qEl, h('div', {}, inp, h('button', { class: 'btn', onclick: submit }, 'Enter')));
      inp.focus();
      c.interval(() => {
        const left = 60 - (U.now() - t0) / 1000;
        clock.textContent = Math.max(0, Math.ceil(left)) + 's';
        if (left <= 0) c.finish(Math.round(ok * [1, 1.5, 2][lv]), [label + ', ' + ['Easy', 'Medium', 'Hard'][lv] + ' level', ok + ' correct, ' + bad + ' wrong', 'Accuracy ' + (ok + bad ? Math.round(ok / (ok + bad) * 100) : 0) + '%']);
      }, 250);
    }
  }
});

/* 14. Numerical reasoning */
const UNITS = ['Retail', 'Wholesale', 'Online', 'Licensing', 'Services', 'Export'];
const YEARS = [2022, 2023, 2024];
function opts(correct, f, wrongs) {
  const set = new Set([f(correct)]);
  wrongs.forEach(w => { if (set.size < 5 && isFinite(w)) set.add(f(w)); });
  let k = 1;
  while (set.size < 5) { set.add(f(correct + (k % 2 ? 1 : -1) * k * (Math.abs(correct) > 20 ? 3 : 1.5))); k++; }
  return shuffle([...set]);
}
function numericSet() {
  const units = shuffle(UNITS).slice(0, 4);
  const d = {};
  units.forEach(u => { d[u] = YEARS.map(() => rand(12, 190) * 5); });
  const tot = yi => units.reduce((s, u) => s + d[u][yi], 0);
  const table = h('table', { class: 'data' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Revenue ($m)'), YEARS.map(y => h('th', {}, y)))),
    h('tbody', {}, units.map(u => h('tr', {}, h('td', {}, u), d[u].map(v => h('td', {}, v))))));
  const pc = x => x.toFixed(1) + '%', mm = x => '$' + x.toFixed(1) + 'm';
  const T = [
    () => {
      const u = pick(units), a = pick([0, 1]), b = a === 0 ? pick([1, 2]) : 2, v1 = d[u][a], v2 = d[u][b], ans = (v2 - v1) / v1 * 100;
      return { q: 'What was the percentage growth in ' + u + ' revenue from ' + YEARS[a] + ' to ' + YEARS[b] + '?', options: opts(ans, pc, [(v2 - v1) / v2 * 100, v2 / v1 * 100, ans * 1.1, ans * 0.9]), answer: pc(ans),
        explain: '(' + v2 + ' − ' + v1 + ') ÷ ' + v1 + ' = ' + pc(ans) + '. Growth uses the starting year as the base.' };
    },
    () => {
      const u = pick(units), y = rand(0, 2), v = d[u][y], T0 = tot(y), ans = v / T0 * 100;
      return { q: 'What share of total ' + YEARS[y] + ' revenue came from ' + u + '?', options: opts(ans, pc, [v / (T0 - v) * 100, ans + 4, ans - 3.5, v / d[u][0] * 100]), answer: pc(ans),
        explain: v + ' ÷ ' + T0 + ' = ' + pc(ans) + '. Total is the sum of all four units.' };
    },
    () => {
      const y = rand(0, 2), T0 = tot(y), ans = T0 / units.length;
      return { q: 'What was the average revenue per unit in ' + YEARS[y] + '?', options: opts(ans, mm, [T0 / (units.length - 1), ans * 1.1, ans * 0.9, T0 / 2]), answer: mm(ans),
        explain: T0 + ' ÷ ' + units.length + ' = ' + mm(ans) + '.' };
    },
    () => {
      const g = units.map(u => (d[u][2] - d[u][0]) / d[u][0]), mx = Math.max(...g);
      if (g.filter(x => x === mx).length > 1) return null;
      const best = units[g.indexOf(mx)];
      return { q: 'Which unit grew fastest from 2022 to 2024 in percentage terms?', options: shuffle(units.concat(['Cannot be determined'])), answer: best,
        explain: 'Growth rates: ' + units.map((u, i) => u + ' ' + (g[i] * 100).toFixed(1) + '%').join(', ') + '.' };
    },
    () => {
      const u = pick(units), gr = pick([5, 8, 12, 15]), v = d[u][2], ans = v * (1 + gr / 100);
      return { q: u + ' revenue grows ' + gr + '% in 2025 from its 2024 level. What is 2025 revenue?', options: opts(ans, mm, [v * gr / 100, v * (1 + gr / 10), v * Math.pow(1 + gr / 100, 2), v + gr]), answer: mm(ans),
        explain: v + ' × ' + (1 + gr / 100).toFixed(2) + ' = ' + mm(ans) + '.' };
    }
  ];
  const qs = [];
  shuffle(T).forEach(f => { if (qs.length < 3) { const r = f(); if (r) qs.push(r); } });
  return qs.map(r => ({ prompt: h('div', {}, table.cloneNode(true), h('div', { class: 'qtext' }, r.q)), options: r.options, answer: r.answer, explain: r.explain }));
}
G.push({
  id: 'numeric', cat: 'apt', name: 'Numerical Reasoning', tagline: 'Read the table, pick the right figure.',
  skill: 'Percentages, ratios and averages from business data.',
  where: 'SHL style numerical tests are widely reported in bank screening, usually with a calculator allowed.',
  fmt: pct, gen: numericSet,
  help: {
    what: 'Three tables, three questions each. Choose from five options. You may use a calculator, as most real tests allow.',
    how: ['Read the table.', 'Pick an answer.', 'Read the short explanation after each question.'],
    tips: ['Growth percent uses the starting year as the base.', 'Check units and years in the question before you calculate.', 'Wrong answers on tests are usually the common mistakes. The options here copy that.'],
    note: 'Questions are generated fresh each time.'
  },
  start(c) { U.mcFlow(c, numericSet().concat(numericSet(), numericSet()), { label: 'Question' }); }
});

/* 15. Verbal reasoning */
const PASSAGES = [
  {
    text: 'Meridian Capital reported revenue of $4.2 billion for fiscal 2025, an increase of 8% over the prior year. The advisory division contributed 35% of revenue, while the trading division contributed 40%. Management said it expects advisory revenue to grow faster than trading revenue next year, but it gave no specific target. The firm has not made an acquisition since 2021.',
    s: [['Trading was the largest single revenue contributor in fiscal 2025.', 'True', 'Trading was 40%. Advisory was 35% and the remaining 25% is split among other areas, so no other division can beat 40%.'],
      ['Meridian revenue in fiscal 2024 was above $4.0 billion.', 'False', '$4.2 billion divided by 1.08 is about $3.89 billion, which is below $4.0 billion.'],
      ['Advisory revenue will be larger than trading revenue next year.', 'Cannot say', 'Faster growth does not guarantee it will overtake. The gap, 35% versus 40%, is not given in dollars for next year.']]
  },
  {
    text: 'When a central bank raises its policy rate, borrowing costs for businesses and households generally rise. Higher costs tend to reduce spending and investment, which can slow inflation. Economists note the effect is not immediate and can take several quarters to show up in prices. Rate cuts are generally expected to have the opposite effect on borrowing costs.',
    s: [['Raising the policy rate lowers inflation immediately.', 'False', 'The passage says the effect is not immediate and can take several quarters.'],
      ['A rate cut is generally expected to lower borrowing costs.', 'True', 'Cuts have the opposite effect of rises on borrowing costs.'],
      ['Governments, not central banks, set inflation targets.', 'Cannot say', 'The passage says nothing about who sets targets.']]
  },
  {
    text: 'Harbor Logistics has 1,200 employees across offices in Chicago, Dallas and Atlanta. The Chicago office has twice as many employees as the Dallas office. Atlanta is the smallest office, with 240 employees. All employees work full time.',
    s: [['The Chicago office has 640 employees.', 'True', 'Dallas plus Chicago equals 1,200 − 240 = 960. With Chicago at twice Dallas, Dallas is 320 and Chicago is 640.'],
      ['Atlanta has more than 300 employees.', 'False', 'Atlanta has 240.'],
      ['Employees in Chicago are paid more than employees in Atlanta.', 'Cannot say', 'Pay is not mentioned.']]
  },
  {
    text: 'Enterprise value equals equity value plus net debt. Net debt is total debt minus cash. A company with $500 million of equity value, $200 million of debt and $50 million of cash therefore has an enterprise value of $650 million.',
    s: [['The company has net debt of $150 million.', 'True', '$200 million of debt minus $50 million of cash is $150 million.'],
      ['Enterprise value is always greater than equity value.', 'False', 'If cash exceeds debt, net debt is negative and enterprise value falls below equity value.'],
      ['The company plans to repay its debt this year.', 'Cannot say', 'The passage gives no plans.']]
  },
  {
    text: 'Northwind Energy completed its initial public offering in March, selling 20 million shares at $25 each. The company said proceeds would be used to repay debt and fund two new wind projects. Shares closed the first day at $31. Analysts at several banks have since started coverage, and most gave a neutral rating.',
    s: [['Gross proceeds from the offering were $500 million.', 'True', '20 million shares times $25 equals $500 million.'],
      ['All proceeds will be used to fund new wind projects.', 'False', 'Some proceeds are also meant to repay debt.'],
      ['The stock will rise further after the first day.', 'Cannot say', 'The passage reports only the first day close.']]
  }
];
G.push({
  id: 'verbal', cat: 'apt', name: 'Verbal Reasoning', tagline: 'True, false or cannot say.',
  skill: 'Reading carefully and judging only from the text.',
  where: 'A standard format in SHL style tests used across banks and consulting.',
  fmt: pct,
  help: {
    what: 'Read a passage, then judge each statement as True, False or Cannot say, using only the passage.',
    how: ['True means the text proves it.', 'False means the text contradicts it.', 'Cannot say means the text does not give enough to decide.'],
    tips: ['Ignore what you know about the real world.', 'Watch for words like always, all, never and most.'],
    note: 'Fifteen statements across five short passages.'
  },
  start(c) {
    const items = shuffle(PASSAGES).flatMap(p => p.s.map(x => ({
      prompt: h('div', {}, h('blockquote', {}, p.text), h('div', { class: 'qtext' }, x[0])),
      options: ['True', 'False', 'Cannot say'], answer: x[1], explain: x[2]
    })));
    U.mcFlow(c, items, { label: 'Statement' });
  }
});

/* 16. Inductive reasoning (sequences) */
function seqQ() {
  const t = rand(0, 6); let shown, ans, rule, last;
  if (t === 0) { const a = rand(2, 30), d = rand(2, 13); shown = [0, 1, 2, 3, 4].map(i => a + d * i); ans = a + d * 5; rule = 'Add ' + d + ' each time.'; last = d; }
  else if (t === 1) { const a = rand(1, 5), r = rand(2, 4); shown = [0, 1, 2, 3, 4].map(i => a * Math.pow(r, i)); ans = a * Math.pow(r, 5); rule = 'Multiply by ' + r + ' each time.'; last = shown[4] * (r - 1); }
  else if (t === 2) { const s = rand(5, 40), a = rand(6, 15), b = rand(1, 5), all = [s]; for (let i = 0; i < 6; i++) all.push(all[i] + (i % 2 === 0 ? a : -b)); shown = all.slice(0, 6); ans = all[6]; rule = 'Alternately add ' + a + ' and subtract ' + b + '.'; last = a; }
  else if (t === 3) { const k = rand(-3, 9); shown = [1, 2, 3, 4, 5].map(n => n * n + k); ans = 36 + k; rule = 'Square numbers plus ' + k + '.'; last = 11; }
  else if (t === 4) { const s = rand(1, 20), d0 = rand(1, 4), st = rand(1, 3), all = [s]; for (let i = 0; i < 6; i++) all.push(all[i] + d0 + st * i); shown = all.slice(0, 6); ans = all[6]; rule = 'The gap grows by ' + st + ' each step, starting at ' + d0 + '.'; last = d0 + st * 4; }
  else if (t === 5) { const x = rand(1, 6), y = rand(1, 6), all = [x, y]; for (let i = 2; i < 7; i++) all.push(all[i - 1] + all[i - 2]); shown = all.slice(0, 6); ans = all[6]; rule = 'Each term is the sum of the two before it.'; last = shown[4]; }
  else { const a1 = rand(2, 20), d1 = rand(2, 7), a2 = rand(30, 60), d2 = rand(2, 6), all = []; for (let i = 0; i < 4; i++) { all.push(a1 + d1 * i); all.push(a2 - d2 * i); } shown = all.slice(0, 7); ans = all[7]; rule = 'Two interleaved sequences: one adds ' + d1 + ', the other subtracts ' + d2 + '.'; last = d2; }
  const set = new Set([String(ans)]);
  [ans + 1, ans - 1, ans + 2, ans - 2, ans + last, ans - last, ans + 10, ans * 2].forEach(x => { if (set.size < 5 && x !== ans && x > 0) set.add(String(x)); });
  let k = 3; while (set.size < 5) { set.add(String(ans + k)); k++; }
  return { prompt: h('div', {}, h('div', { class: 'big-q' }, shown.join(',  ') + ',  ?'), h('div', { class: 'qtext' }, 'What comes next?')), options: shuffle([...set]), answer: String(ans), explain: rule, ans };
}
G.push({
  id: 'inductive', cat: 'apt', name: 'Pattern Sequences', tagline: 'Find the rule, give the next number.',
  skill: 'Inductive and logical reasoning.',
  where: 'Inductive or logical reasoning is the third piece of most SHL style batteries.',
  fmt: pct, gen: seqQ,
  help: {
    what: 'Each question shows a number sequence that follows a hidden rule. Choose the next number.',
    how: ['Look at the gaps between numbers first.', 'If gaps are not constant, look at the gaps of the gaps, or ratios.', '12 questions.'],
    tips: ['Check if the sequence is really two sequences woven together.', 'Test your rule on every term, not just the first two.'],
    note: 'The explanation after each answer names the rule.'
  },
  start(c) { U.mcFlow(c, Array.from({ length: 12 }, seqQ), { label: 'Sequence' }); }
});

/* 17. Brainteasers */
const BT = [
  ['Two fair dice are rolled. What is the probability the sum is 7?', ['1/12', '1/6', '1/9', '5/36', '7/36'], '1/6', '6 of the 36 outcomes sum to 7, so 6/36 = 1/6.'],
  ['A fair coin is flipped 3 times. What is the probability of exactly 2 heads?', ['1/4', '3/8', '1/2', '1/3', '5/8'], '3/8', 'HHT, HTH and THH are 3 of the 8 equally likely outcomes.'],
  ['What is the expected value of one roll of a fair six sided die?', ['3', '3.5', '4', '3.25', '6'], '3.5', '(1+2+3+4+5+6) ÷ 6 = 3.5.'],
  ['Eight balls look identical but one is slightly heavier. What is the fewest weighings on a balance scale that always finds it?', ['1', '2', '3', '4', '8'], '2', 'Weigh 3 against 3. If they tie, the heavy ball is among the last 2, so weigh those. If one side is heavier, weigh two of its three.'],
  ['Using the rule of 72, about how long does money take to double at 8% a year?', ['6 years', '9 years', '12 years', '8 years', '72 years'], '9 years', '72 ÷ 8 = 9.'],
  ['A bat and a ball cost $1.10 together. The bat costs $1.00 more than the ball. How much is the ball?', ['$0.10', '$0.05', '$0.15', '$0.01', '$0.20'], '$0.05', 'Ball x and bat x + 1.00 give 2x + 1.00 = 1.10, so x = 0.05.'],
  ['A patch of lily pads doubles every day and covers a whole lake on day 48. On which day did it cover half?', ['Day 24', 'Day 46', 'Day 47', 'Day 40', 'Day 1'], 'Day 47', 'It doubles each day, so it was half the size one day before.'],
  ['$100 earns 10% a year, compounded annually. What is it worth after 2 years?', ['$120', '$121', '$110', '$122', '$125'], '$121', '100 × 1.1 × 1.1 = 121.'],
  ['What is the probability of at least one head in 3 fair coin flips?', ['1/2', '3/4', '7/8', '5/8', '1/8'], '7/8', '1 minus the probability of all tails, 1 − 1/8 = 7/8.'],
  ['At 3:15, what is the smaller angle between the hour and minute hands?', ['0°', '7.5°', '15°', '22.5°', '30°'], '7.5°', 'The minute hand is at 90°. The hour hand has moved a quarter of the way from 90° to 120°, so it is at 97.5°.'],
  ['Monty Hall: you pick one of three doors, the host opens a losing door you did not pick, then offers a switch. What is your win probability if you switch?', ['1/3', '1/2', '2/3', '3/4', '1'], '2/3', 'Your first pick is right 1/3 of the time. Switching wins whenever it was wrong, which is 2/3.'],
  ['What is the expected number of rolls of a fair die until the first 6?', ['3', '6', '12', '3.5', '36'], '6', 'Each roll has a 1/6 chance, so the expected wait is 6.'],
  ['A stock falls 50% and then rises 50%. What is the net change?', ['0%', '−25%', '−50%', '+25%', '−10%'], '−25%', '1 × 0.5 × 1.5 = 0.75, a 25% loss.'],
  ['What is the smallest group size where the chance that two people share a birthday passes 50%?', ['23', '50', '100', '183', '365'], '23', 'The probability that all birthdays differ drops below one half at 23 people.'],
  ['You know at least one of two fair coin flips is heads. What is the probability both are heads?', ['1/2', '1/3', '1/4', '2/3', '3/4'], '1/3', 'The possible outcomes are HH, HT and TH. Only one of the three is HH.']
];
G.push({
  id: 'brainteasers', cat: 'apt', name: 'Brainteasers', tagline: 'Probability and logic classics.',
  skill: 'Structured thinking under a little pressure.',
  where: 'Live interview rounds and superdays often include quick probability or logic questions.',
  fmt: pct,
  help: {
    what: 'Ten classic interview style puzzles drawn from a pool of fifteen. Pick the correct answer from five options.',
    how: ['Think it through on paper if you like.', 'Read the explanation after each one.'],
    tips: ['Interviewers care about your reasoning out loud.', 'Write the sample space for small probability problems.'],
    note: 'Questions are shuffled each time.'
  },
  start(c) { U.mcFlow(c, shuffle(BT).slice(0, 10).map(x => ({ prompt: x[0], options: shuffle(x[1]), answer: x[2], explain: x[3] })), { label: 'Puzzle' }); }
});

/* 18. Technical flashcards */
const CARDS = [
  ['How do the three financial statements link?', 'Net income from the income statement flows into retained earnings on the balance sheet and starts the cash flow statement. Ending cash from the cash flow statement is the cash line on the balance sheet.'],
  ['Depreciation rises by $10 and the tax rate is 40%. What happens to cash?', 'Net income falls by $6. Add back the $10 non cash expense, so cash rises by $4.'],
  ['How do you calculate enterprise value?', 'Equity value plus debt plus preferred stock plus non controlling interest, minus cash.'],
  ['Why use EV/EBITDA instead of P/E?', 'EV/EBITDA ignores capital structure, so companies with different debt levels compare more fairly. EBITDA also strips out differences in depreciation.'],
  ['Walk me through a DCF.', 'Project unlevered free cash flow, discount it at WACC, add a discounted terminal value, sum to enterprise value, then subtract net debt to reach equity value.'],
  ['What is the WACC formula?', 'E/(D+E) × cost of equity + D/(D+E) × cost of debt × (1 − tax rate).'],
  ['How is cost of equity calculated with CAPM?', 'Risk free rate plus beta times the equity risk premium.'],
  ['What is unlevered free cash flow?', 'EBIT × (1 − tax rate) + D&A − capital expenditures − increase in net working capital.'],
  ['In an all stock deal, when is it generally accretive to the acquirer?', 'When the acquirer P/E is higher than the P/E the acquirer is effectively paying for the target.'],
  ['A company buys back shares with cash. What happens?', 'Cash falls and shareholders equity falls. Share count falls, so EPS usually rises.'],
  ['What is goodwill?', 'The purchase price paid above the fair value of the target net identifiable assets.'],
  ['Accounts receivable rises by $10. What happens to cash flow from operations?', 'It falls by $10. Revenue was recorded but cash has not been collected.'],
  ['A company holds more cash than debt. Which is higher, enterprise value or equity value?', 'Equity value is higher, because net debt is negative.'],
  ['Why might you value an unprofitable company on EV/Revenue?', 'Earnings and EBITDA are negative, so P/E and EV/EBITDA are not meaningful.'],
  ['What makes a good LBO candidate?', 'Stable cash flows, low capital needs, a strong management team, room to cut costs and a reasonable entry price, so debt can be paid down.'],
  ['What is the Gordon growth terminal value formula?', 'Final year free cash flow × (1 + g) ÷ (WACC − g).'],
  ['How do rising interest rates affect existing bond prices?', 'Prices fall. Existing bonds pay lower coupons than new ones, so they are worth less.'],
  ['What is net debt?', 'Total debt minus cash and cash equivalents.'],
  ['What is the difference between EBIT and EBITDA?', 'EBITDA adds back depreciation and amortization to EBIT.'],
  ['What is net working capital?', 'Operating current assets minus operating current liabilities, usually excluding cash and debt.']
];
G.push({
  id: 'flashcards', cat: 'apt', name: 'Technical Flashcards', tagline: 'Accounting and valuation basics, quick fire.',
  skill: 'Core technical knowledge that shows up in interviews.',
  where: 'Technical rounds at banks start with accounting, valuation and deal basics.',
  fmt: pct,
  help: {
    what: 'Twelve cards drawn from twenty. Say your answer out loud, reveal the card, then mark yourself honestly.',
    how: ['Read the question and answer aloud.', 'Click Show answer.', 'Mark Got it or Missed it.'],
    tips: ['Honest marking makes the trend useful.', 'Replay until your score stays high across several days.'],
    note: 'Not a full technical guide. Use it for repetition.'
  },
  start(c) {
    const deck = shuffle(CARDS).slice(0, 12); let i = 0, ok = 0; const missed = [];
    function show() {
      if (i >= deck.length) return c.finish(Math.round(ok / deck.length * 100), [ok + ' of ' + deck.length + ' known'].concat(missed.length ? ['Review: ' + missed.join(' | ')] : []));
      const cd = deck[i];
      const ans = h('div', { class: 'fb', hidden: true }, cd[1]);
      const grade = h('div', { class: 'row', hidden: true },
        h('button', { class: 'btn', onclick: () => { ok++; i++; show(); } }, 'Got it'),
        h('button', { class: 'btn alt', onclick: () => { missed.push(cd[0]); i++; show(); } }, 'Missed it'));
      const reveal = h('button', { class: 'btn ghost', onclick: () => { ans.hidden = false; grade.hidden = false; reveal.hidden = true; } }, 'Show answer');
      c.root.replaceChildren(h('div', { class: 'status' }, 'Card ' + (i + 1) + ' of ' + deck.length), h('div', { class: 'qtext' }, cd[0]), reveal, ans, grade);
    }
    show();
  }
});

/* 19b. Sales and trading teasers */
const TR = [
  ['You are paid in dollars equal to the face value of one roll of a fair die. What is the fair price to play?', ['$3.00', '$3.50', '$4.00', '$6.00', '$2.50'], '$3.50', 'The average of 1 through 6 is 3.5.'],
  ['You roll a fair die and may roll once more, keeping the second roll. With the best strategy, what is your expected payoff?', ['$3.50', '$4.00', '$4.25', '$4.50', '$5.00'], '$4.25', 'Keep a first roll of 4, 5 or 6 (average 5) and reroll 1, 2 or 3 (average 3.5). Half the time each: 0.5 × 5 + 0.5 × 3.5 = 4.25.'],
  ['You roll two fair dice and are paid the larger number. What is the expected payoff?', ['$3.50', '$4.00', '$4.25', '$4.47', '$5.00'], '$4.47', 'Summing over the 36 outcomes gives 161 ÷ 36, about 4.47.'],
  ['You quote a market of 99 bid and 101 offer. A client buys one at 101 and another client sells one at 99. If fair value never moves, what is your profit?', ['$0', '$1', '$2', '$4', '$100'], '$2', 'You sold at 101 and bought at 99, so you earn the 2 point spread.'],
  ['You are making a market and an aggressive client who seems well informed keeps buying. What should you do?', ['Move quotes up and widen the spread', 'Tighten the spread to win more flow', 'Keep your quotes unchanged', 'Keep selling at the same offer'], 'Move quotes up and widen the spread', 'Informed buying is a signal the price may be too low. Adjusting protects you from adverse selection.'],
  ['An ETF trades at $50.50 while the underlying basket is worth $50.00. What is the classic trade, ignoring costs?', ['Buy the ETF and sell the basket', 'Sell the ETF and buy the basket', 'Buy both', 'Do nothing'], 'Sell the ETF and buy the basket', 'Sell the expensive one, buy the cheap one, and the gap should close.'],
  ['A bond has a modified duration of 6. Yields rise by 0.5%. About how much does the price change?', ['+3%', '−3%', '−0.5%', '−6%', '+0.5%'], '−3%', 'Price change ≈ −duration × yield change = −6 × 0.5% = −3%.'],
  ['A stock trades at $105. What is the intrinsic value of a call option with a $100 strike?', ['$0', '$5', '$100', '$105', '$10'], '$5', 'Intrinsic value is the stock price minus the strike, 105 − 100 = 5.'],
  ['A stock is $50. The 50 strike call costs $6 and the 50 strike put costs $4, same expiry, interest rates zero. What is the arbitrage?', ['Sell the call, buy the put, buy the stock', 'Buy the call, sell the put, sell the stock', 'There is no arbitrage', 'Buy the call and the put'], 'Sell the call, buy the put, buy the stock', 'You pay 48 now (−6 + 4 + 50) and are certain to receive 50 at expiry whatever happens, locking in $2.'],
  ['On an American roulette wheel with 38 slots, a $1 bet on red (18 red slots) pays even money. What is the expected value per bet?', ['−$0.053', '$0', '−$0.50', '+$0.053', '−$0.18'], '−$0.053', '18/38 × 1 − 20/38 × 1 = −2/38, about −5.3 cents.'],
  ['You make a market on the sum of two fair dice. What is the fair value?', ['6', '7', '7.5', '8', '12'], '7', 'The expected value of each die is 3.5, so the sum is 7.'],
  ['A bet wins 60% of the time at even odds. What fraction of your bankroll does the Kelly criterion say to bet?', ['10%', '20%', '40%', '60%', '5%'], '20%', 'Kelly fraction for even odds is 2p − 1 = 2(0.6) − 1 = 0.2.'],
  ['You buy 100 shares at $20, sell 60 at $22 and the remaining 40 are now marked at $19. What is your total P&L?', ['$80', '$120', '$40', '$160', '−$40'], '$80', 'Realized: 60 × 2 = +120. Unrealized: 40 × (−1) = −40. Total +80.'],
  ['You are short 10 call contracts (100 shares each), and each call has a delta of 0.5. How many shares do you buy to be delta neutral?', ['500', '1,000', '50', '5,000', '10'], '500', '10 × 100 × 0.5 = 500 shares of delta, and being short calls leaves you short delta, so you buy 500.'],
  ['An overnight rate of 3.65% a year is paid on $10 million on an actual/365 basis. About how much interest accrues for one day?', ['$100', '$1,000', '$10,000', '$365', '$3,650'], '$1,000', '10,000,000 × 0.0365 ÷ 365 = 1,000.'],
  ['You hold 1,000 shares and the stock gaps down 8% overnight from $50. What is your loss?', ['$400', '$4,000', '$8,000', '$40,000', '$800'], '$4,000', '8% of $50 is $4 per share, times 1,000 shares.']
];
G.push({
  id: 'trading', cat: 'apt', name: 'Sales and Trading Teasers', tagline: 'Market making, expected value, options and rates.',
  skill: 'Quick pricing, probability and market sense.',
  where: 'Sales and trading, markets and quant style interviews lean on these kinds of games and questions.',
  fmt: pct,
  help: {
    what: 'Ten questions drawn from a pool of sixteen, covering dice games, market making, arbitrage, bonds, options and P&L.',
    how: ['Work it out on paper if you like.', 'Pick an answer.', 'Read the explanation, especially for ones you miss.'],
    tips: ['For game questions, compute expected value first.', 'For market making, think about who is on the other side and what they know.', 'Say your reasoning out loud in a live interview.'],
    note: 'Questions are shuffled each time.'
  },
  start(c) { U.mcFlow(c, shuffle(TR).slice(0, 10).map(x => ({ prompt: x[0], options: shuffle(x[1]), answer: x[2], explain: x[3] })), { label: 'Question' }); }
});
})();
