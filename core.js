(function () {
'use strict';
const U = window.U = {};

U.h = function (tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    const v = attrs[k];
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden') e[k] = v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach(c => {
    if (c == null || c === false) return;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  });
  return e;
};
const h = U.h;
U.rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
U.pick = a => a[Math.floor(Math.random() * a.length)];
U.shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
U.mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
U.ms = n => Math.round(n) + ' ms';
U.money = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);
U.pct = n => Math.round(n) + '%';
U.now = () => performance.now();

/* Reusable multiple choice flow. items: {prompt, options[], answer, explain} */
U.mcFlow = function (c, items, opt) {
  opt = opt || {};
  let i = 0, ok = 0;
  const t0 = U.now();
  function show() {
    if (c.dead) return;
    if (i >= items.length) {
      const secs = (U.now() - t0) / 1000 / items.length;
      const extra = opt.extra ? opt.extra() : [];
      return c.finish(Math.round(ok / items.length * 100),
        [ok + ' of ' + items.length + ' correct', 'Average ' + secs.toFixed(1) + ' seconds per question'].concat(extra));
    }
    const it = items[i];
    let answered = false;
    const fb = h('div', { class: 'fb' });
    const next = h('button', { class: 'btn', hidden: true, onclick: () => { i++; show(); } }, i === items.length - 1 ? 'See score' : 'Next');
    const btns = it.options.map(o => h('button', { class: 'opt', onclick: () => choose(o) }, o));
    function choose(o) {
      if (answered) return;
      answered = true;
      const good = o === it.answer;
      if (good) ok++;
      btns.forEach(b => { if (b.textContent === it.answer) b.classList.add('right'); else if (b.textContent === o) b.classList.add('wrong'); });
      fb.className = 'fb ' + (good ? 'good' : 'bad');
      fb.textContent = (good ? 'Correct. ' : 'Not quite. ') + (it.explain || '');
      next.hidden = false;
      next.focus();
    }
    c.root.replaceChildren(
      h('div', { class: 'status' }, (opt.label || 'Question') + ' ' + (i + 1) + ' of ' + items.length),
      h('div', { class: 'pbar' }, h('i', { style: 'width:' + (i / items.length * 100) + '%' })),
      typeof it.prompt === 'string' ? h('div', { class: 'qtext' }, it.prompt) : it.prompt,
      h('div', { class: 'opts' }, btns), fb, next);
  }
  show();
};

window.GAMES = [];
const GAMES = window.GAMES;
const CATS = [
  { id: 'pym', short: 'Pymetrics', color: '#011f5b', name: 'Pymetrics (Harver) style games', blurb: 'Look-alikes of the 12 behavioral games used by JPMorgan and others. Most have no right answer, so the goal is to learn your own patterns and stay consistent.',
    games: ['balloon', 'digits', 'keypress', 'stop', 'arrows', 'tower', 'cards', 'lengths', 'faces', 'effort', 'money1', 'money2'] },
  { id: 'shl', short: 'SHL style', color: '#0b6e4f', name: 'SHL style aptitude tests', blurb: 'Timed numerical, verbal and logical reasoning like the tests many banks send after the application.',
    games: ['numeric', 'verbal', 'inductive'] },
  { id: 'math', short: 'Mental Math', color: '#b45309', name: 'Mental math', blurb: 'Sixty second arithmetic drills. Pick your operations and level.',
    games: ['mental'] },
  { id: 'acct', short: 'Accounting', color: '#1d4ed8', name: 'Accounting and technicals', blurb: 'Three statement scenarios with fill in the blank statements and visual walkthroughs, plus quick fire technical flashcards.',
    games: ['acct', 'flashcards'] },
  { id: 'mkts', short: 'Interview', color: '#990000', name: 'Interview brainteasers and markets', blurb: 'Probability puzzles, sales and trading questions and expected value calls for live interview rounds.',
    games: ['brainteasers', 'trading', 'odds'] },
  { id: 'sjt', short: 'Judgment', color: '#6d28d9', name: 'Situational judgment', blurb: 'Workplace scenarios like the judgment tests that often come with bank screens.',
    games: ['sjt'] },
  { id: 'focus', short: 'Focus', color: '#475569', name: 'Focus and memory training', blurb: 'General brain drills for attention, working memory and calibration. Not tied to one vendor.',
    games: ['stroop', 'nback', 'calibration'] }
];
const groupOf = g => CATS.find(x => x.games.includes(g.id));
const groupGames = cat => cat.games.map(id => GAMES.find(g => g.id === id)).filter(Boolean);
const tagEl = cat => h('span', { class: 'tag', style: 'background:' + cat.color }, cat.short);

/* storage */
const KEY = 'analystPrep.v1';
let mem = { runs: [] };
try { const s = localStorage.getItem(KEY); if (s) mem = JSON.parse(s); } catch (e) {}
if (!mem.runs) mem.runs = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
const runsOf = g => mem.runs.filter(r => r.g === g.id);
const bestOf = g => { const r = runsOf(g).map(x => x.s); if (!r.length) return null; return g.lowerBetter ? Math.min(...r) : Math.max(...r); };
const fmt = (g, s) => g.fmt ? g.fmt(s) : String(s);

let app, current = null;
function destroy() { if (current) { current.destroy(); current = null; } }

function makeCtx(g, root, stage) {
  const timers = [], keys = [];
  const ctx = {
    root, dead: false,
    timeout(fn, ms) { const id = setTimeout(() => { if (!ctx.dead) fn(); }, ms); timers.push(id); return id; },
    interval(fn, ms) { const id = setInterval(() => { if (!ctx.dead) fn(); }, ms); timers.push(id); return id; },
    clear(id) { clearTimeout(id); clearInterval(id); },
    sleep(ms) { return new Promise(r => ctx.timeout(r, ms)); },
    key(fn) {
      const f = e => {
        if (e.code === 'Space' && !/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault();
        if (e.repeat) return;
        fn(e);
      };
      document.addEventListener('keydown', f); keys.push(f);
    },
    destroy() {
      ctx.dead = true;
      timers.forEach(id => { clearTimeout(id); clearInterval(id); });
      keys.forEach(f => document.removeEventListener('keydown', f));
    },
    finish(score, details) {
      if (ctx.dead) return;
      details = details || [];
      const prev = bestOf(g);
      mem.runs.push({ g: g.id, s: score, t: Date.now(), d: details });
      save();
      const better = prev !== null && (g.lowerBetter ? score < prev : score > prev);
      ctx.destroy();
      stage.replaceChildren(h('div', { class: 'result' },
        h('div', { class: 'big' }, fmt(g, score)),
        better ? h('span', { class: 'badge' }, 'New personal best') : null,
        h('p', { class: 'muted' }, prev === null ? 'First run saved.' : 'Previous best: ' + fmt(g, prev)),
        h('ul', {}, details.map(d => h('li', {}, d))),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => begin(g, stage) }, 'Play again'),
          h('a', { class: 'btn ghost', href: '#/' }, 'All games'),
          h('a', { class: 'btn ghost', href: '#/progress' }, 'Progress'))));
    }
  };
  return ctx;
}

function begin(g, stage) {
  destroy();
  const root = h('div', { class: 'play' });
  stage.replaceChildren(root);
  current = makeCtx(g, root, stage);
  g.start(current);
}

function openHelp(g) {
  const hp = g.help || {};
  const body = document.getElementById('mbody');
  body.replaceChildren(
    h('h3', {}, g.name + ' help'),
    h('p', {}, hp.what || g.tagline),
    hp.how ? h('div', {}, h('h4', {}, 'How to play'), h('ol', {}, hp.how.map(x => h('li', {}, x)))) : null,
    hp.tips ? h('div', {}, h('h4', {}, 'Tips'), h('ul', {}, hp.tips.map(x => h('li', {}, x)))) : null,
    hp.note ? h('p', { class: 'muted' }, hp.note) : null);
  document.getElementById('modal').hidden = false;
}
function closeHelp() { document.getElementById('modal').hidden = true; }

function statLine(g) {
  const r = runsOf(g);
  if (!r.length) return 'Not played yet';
  return r.length + (r.length === 1 ? ' play' : ' plays') + '  ·  best ' + fmt(g, bestOf(g));
}

/* pages */
function home(filter) {
  filter = filter || 'all';
  const chips = [{ id: 'all', name: 'All' }].concat(CATS).map(cat =>
    h('button', { class: 'fchip' + (filter === cat.id ? ' on' : ''), onclick: () => home(cat.id) }, cat.short || cat.name));
  const sections = CATS.filter(cat => filter === 'all' || filter === cat.id).map(cat => h('section', {},
    h('h2', { class: 'secH', style: 'border-left-color:' + cat.color }, cat.name), h('p', { class: 'sub' }, cat.blurb),
    h('div', { class: 'grid' }, groupGames(cat).map(g => h('div', { class: 'card', style: 'border-top:4px solid ' + cat.color },
      tagEl(cat),
      h('div', { class: 'cardtop' }, h('h3', {}, g.name),
        h('button', { class: 'qm', 'aria-label': 'Help for ' + g.name, onclick: () => openHelp(g) }, '?')),
      h('p', {}, g.tagline), h('p', { class: 'chip' }, g.skill),
      h('div', { class: 'cardfoot' }, h('span', { class: 'muted' }, statLine(g)),
        h('a', { class: 'btn small', href: '#/game/' + g.id }, 'Play')))))));
  app.replaceChildren(h('h1', {}, 'Practice for bank online assessments'),
    h('p', { class: 'sub' }, GAMES.length + ' games, grouped by the kind of assessment they practice. The colored label on each card shows its group. Tap the ? on any card for the rules. Progress saves in this browser.'),
    h('div', { class: 'filters' }, chips), ...sections);
}

function gamePage(id) {
  const g = GAMES.find(x => x.id === id);
  if (!g) { go('#/'); return; }
  const stage = h('div', { class: 'panel' });
  app.replaceChildren(
    h('a', { href: '#/', class: 'back' }, '← All games'),
    h('div', { class: 'ghead' }, h('div', {}, groupOf(g) ? tagEl(groupOf(g)) : null, h('h1', {}, g.name), h('p', { class: 'sub' }, g.tagline)),
      h('button', { class: 'btn ghost', onclick: () => openHelp(g) }, '? Help')),
    stage);
  stage.replaceChildren(h('div', { class: 'intro' },
    h('p', {}, h('strong', {}, 'Measures: '), g.skill),
    h('p', {}, h('strong', {}, 'Where it shows up: '), g.where || ''),
    h('p', { class: 'muted' }, statLine(g)),
    h('button', { class: 'btn', onclick: () => begin(g, stage) }, 'Start')));
}

function spark(vals) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', 90); svg.setAttribute('height', 24); svg.setAttribute('viewBox', '0 0 90 24');
  if (vals.length < 2) return svg;
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = (mx - mn) || 1;
  const pts = vals.map((v, i) => (i / (vals.length - 1) * 86 + 2).toFixed(1) + ',' + (22 - (v - mn) / rg * 20).toFixed(1)).join(' ');
  const pl = document.createElementNS(ns, 'polyline');
  pl.setAttribute('points', pts); pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#011f5b'); pl.setAttribute('stroke-width', 2);
  svg.appendChild(pl);
  return svg;
}

function streak() {
  const days = new Set(mem.runs.map(r => new Date(r.t).toDateString()));
  let n = 0; const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function progressPage() {
  const total = mem.runs.length;
  const dayCount = new Set(mem.runs.map(r => new Date(r.t).toDateString())).size;
  const rows = [];
  CATS.forEach(cat => {
    rows.push(h('tr', { class: 'cat' }, h('td', { colspan: 5 }, cat.name)));
    groupGames(cat).forEach(g => {
      const r = runsOf(g);
      const last = r.length ? r[r.length - 1].s : null;
      rows.push(h('tr', {},
        h('td', {}, h('a', { href: '#/game/' + g.id }, g.name)),
        h('td', {}, r.length), h('td', {}, r.length ? fmt(g, bestOf(g)) : ''),
        h('td', {}, last === null ? '' : fmt(g, last)), h('td', {}, spark(r.slice(-12).map(x => x.s)))));
    });
  });
  const file = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!d || !Array.isArray(d.runs)) throw new Error('bad');
        const seen = new Set(mem.runs.map(r => r.g + r.t));
        d.runs.forEach(r => { if (r && r.g && typeof r.s === 'number' && !seen.has(r.g + r.t)) mem.runs.push({ g: r.g, s: r.s, t: r.t || Date.now(), d: r.d || [] }); });
        save(); progressPage();
      } catch (err) { alert('That file is not a valid progress export.'); }
    };
    rd.readAsText(f);
  } });
  app.replaceChildren(h('h1', {}, 'Your progress'),
    h('p', { class: 'sub' }, 'Stored only in this browser. Export a backup before clearing browser data.'),
    h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('b', {}, total), 'total plays'),
      h('div', { class: 'stat' }, h('b', {}, dayCount), 'days practiced'),
      h('div', { class: 'stat' }, h('b', {}, streak()), 'day streak')),
    h('table', { class: 'pbl' }, h('thead', {}, h('tr', {}, ['Game', 'Plays', 'Best', 'Last', 'Recent trend'].map(x => h('th', {}, x)))), h('tbody', {}, rows)),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', onclick: () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(mem)], { type: 'application/json' })), download: 'analyst-prep-progress.json' });
        document.body.append(a); a.click(); a.remove();
      } }, 'Export backup'),
      h('button', { class: 'btn ghost', onclick: () => file.click() }, 'Import backup'), file,
      h('button', { class: 'btn alt', onclick: () => { if (confirm('Delete all saved scores?')) { mem.runs = []; save(); progressPage(); } } }, 'Reset all')));
}

function researchPage() {
  const L = (u, t) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, t));
  const games = [
    ['Balloon', 'Risk taking and how you adapt after a pop'],
    ['Money Exchange 1', 'Trust and risk with another player'],
    ['Money Exchange 2', 'Generosity and fairness'],
    ['Keypresses', 'Attention and impulse control'],
    ['Digits', 'Short term memory'],
    ['Stop', 'Attention and reaction control'],
    ['Cards', 'Risk tolerance, learning and pattern recognition'],
    ['Tower', 'Planning ahead'],
    ['Easy or Hard', 'Willingness to work harder for a bigger reward'],
    ['Arrows', 'Focus with distractions'],
    ['Lengths', 'Learning from feedback'],
    ['Faces', 'Reading emotion']
  ];
  app.replaceChildren(h('h1', {}, 'What the research found'),
    h('p', { class: 'sub' }, 'Compiled December 2026 from public prep guides, university career pages and the vendor site. Banks rarely publish their exact process, and formats change every cycle, so read your own invitation email first.'),
    h('h2', {}, 'The five formats you are most likely to meet'),
    h('ol', {},
      h('li', {}, 'Game based behavioral assessments such as Pymetrics (now part of Harver). JPMorgan is the most consistently reported bank user. Reports disagree on whether Goldman Sachs uses it, so check before you prep for it.'),
      h('li', {}, 'Timed aptitude tests: numerical, verbal and inductive or logical reasoning, often from SHL, Kenexa, Cubiks or similar vendors.'),
      h('li', {}, 'Recorded video interviews (HireVue and similar), often sent right after the games.'),
      h('li', {}, 'Situational judgment tests and personality questionnaires.'),
      h('li', {}, 'Technical and brainteaser questions in live rounds and superdays.')),
    h('h2', {}, 'The 12 Pymetrics games and what guides say they measure'),
    h('table', { class: 'pbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Game'), h('th', {}, 'Trait'))),
      h('tbody', {}, games.map(g => h('tr', {}, h('td', {}, g[0]), h('td', {}, g[1]))))),
    h('p', { class: 'muted' }, 'Several guides say a full session takes about 25 to 35 minutes and that there are no right or wrong answers. The score is a match against traits of people already succeeding in the role.'),
    h('h2', {}, 'How to use this site'),
    h('ul', {},
      h('li', {}, 'Behavioral games: play several times and watch for a stable pattern. Do not try to out think them.'),
      h('li', {}, 'Aptitude and technical games: these have right answers. Track your score and time.'),
      h('li', {}, 'Soft skill games: short drills for focus, memory and judgment. Ten minutes a day works better than one long session.')),
    h('h2', {}, 'Important limits'),
    h('ul', {},
      h('li', {}, 'These are my own practice versions. They imitate the type of task, not the exact real tests.'),
      h('li', {}, 'Vendor and bank usage claims vary by source and by year. Nothing here is confirmed by a bank.')),
    h('h2', {}, 'Sources'),
    h('ul', { class: 'srcs' },
      L('https://www.ox.ac.uk/careers/what-we-offer/news/the-pymetrics-games-overview-and-practice-guidelines', 'University of Oxford Careers: Pymetrics games overview'),
      L('https://harver.com/gamified-assessments', 'Harver: gamified assessments'),
      L('https://www.efinancialcareers.com/news/2019/08/jpmorgan-pymetrics', 'eFinancialCareers: JPMorgan and pymetrics'),
      L('https://www.preplounge.com/en/blog/finance/investment-banking/interview/online-assessments', 'PrepLounge: online assessments in investment banking'),
      L('https://www.superdayai.com/blog/investment-banking-online-assessments-by-bank', 'Superday AI: online assessments by bank'),
      L('https://ibinterviewquestions.com/blog/investment-banking-online-assessments', 'IB Interview Questions: online assessments'),
      L('https://www.jobtestprep.com/jpmorgan-assessment-test', 'JobTestPrep: JPMorgan assessment'),
      L('https://www.practice4me.com/pymetrics/', 'Practice4Me: Pymetrics games'),
      L('https://caseinterview.com/pymetrics', 'CaseInterview: Pymetrics games'),
      L('https://blog.theinterviewguys.com/?p=18992', 'The Interview Guys: Pymetrics in 2026'),
      L('https://www.finalroundai.com/blog/pymetrics-assessment-guide', 'Final Round AI: Pymetrics assessment guide')));
}

function setNav(p) {
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.p === p));
}

function go(href) {
  try { history.pushState(null, '', href); } catch (e) {}
  route(href);
}
function route(hash) {
  destroy();
  if (typeof hash !== 'string') hash = location.hash;
  const parts = hash.replace(/^#\/?/, '').split('/');
  const page = parts[0] || 'home';
  window.scrollTo(0, 0);
  if (page === 'game') gamePage(parts[1]);
  else if (page === 'progress') progressPage();
  else if (page === 'research') researchPage();
  else home();
  setNav(page === 'game' ? 'home' : page);
}

if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('DOMContentLoaded', () => {
    app = document.getElementById('app');
    document.getElementById('mclose').addEventListener('click', closeHelp);
    document.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeHelp(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeHelp(); });
    window.addEventListener('hashchange', () => route());
    window.addEventListener('popstate', () => route());
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute('href'));
    });
    route();
  });
}
})();
