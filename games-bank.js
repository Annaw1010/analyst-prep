(function () {
'use strict';
const { h, rand, pick, shuffle, mean, ms, money } = U;
const G = window.GAMES;
const pct = s => s + '%';
const NOTE = 'This is my own practice version of the task type. The real assessment looks and scores differently.';

/* 1. Balloon */
G.push({
  id: 'balloon', cat: 'bank', name: 'Balloon', tagline: 'Pump for cash. Collect before it pops.',
  skill: 'Risk appetite and how you adjust after a pop.',
  where: 'One of the 12 Pymetrics games. Prep guides list it for JPMorgan early career screening.',
  fmt: money,
  help: {
    what: 'You earn $0.05 for every pump. If the balloon pops you lose what that balloon earned. Each color tends to pop at a different size, and nobody tells you which is which.',
    how: ['Press Pump (or Space) to inflate and earn money.', 'Press Collect (or Enter) to bank the money for this balloon.', 'There are 15 balloons, five of each color.'],
    tips: ['There is no official right answer. Real scoring compares your style to a role profile.', 'Treat each color as its own level of risk and learn from each one.', 'Try to play the same way after a pop as before it.'],
    note: NOTE
  },
  start(c) {
    const types = [{ n: 'Blue', col: '#3b82f6', max: 10 }, { n: 'Orange', col: '#f59e0b', max: 24 }, { n: 'Red', col: '#ef4444', max: 48 }];
    const seq = shuffle(types.flatMap(t => [t, t, t, t, t]));
    const st = {}; types.forEach(t => st[t.n] = { sum: 0, kept: 0, pops: 0 });
    let i = -1, pumps = 0, burst = 0, bank = 0, busy = false;
    const status = h('div', { class: 'status' });
    const balloon = h('div', { class: 'balloon' });
    c.root.append(status, h('div', { class: 'balloonStage' }, balloon),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: pump }, 'Pump  +$0.05'), h('button', { class: 'btn ghost', onclick: collect }, 'Collect')));
    function draw() {
      const s = Math.min(230, 40 + pumps * 6);
      balloon.style.width = s + 'px'; balloon.style.height = (s * 1.12) + 'px';
      status.textContent = 'Balloon ' + (i + 1) + ' of ' + seq.length + '  ·  This balloon ' + money(pumps * 0.05) + '  ·  Banked ' + money(bank);
    }
    function next() {
      i++;
      if (i >= seq.length) return end();
      pumps = 0; burst = rand(1, seq[i].max); balloon.style.background = seq[i].col; balloon.textContent = ''; busy = false; draw();
    }
    function pump() {
      if (busy) return;
      pumps++;
      if (pumps >= burst) {
        busy = true; st[seq[i].n].pops++; balloon.textContent = 'POP'; balloon.classList.add('pop');
        status.textContent = 'Popped. That balloon earns nothing.';
        c.timeout(() => { balloon.classList.remove('pop'); next(); }, 900);
      } else draw();
    }
    function collect() {
      if (busy || pumps === 0) return;
      busy = true; bank += pumps * 0.05; const s = st[seq[i].n]; s.kept++; s.sum += pumps; next();
    }
    function end() {
      c.finish(Math.round(bank * 100) / 100, types.map(t => {
        const s = st[t.n];
        return t.n + ': ' + (s.kept ? (s.sum / s.kept).toFixed(1) : 'n/a') + ' average pumps when collected, ' + s.pops + ' pops';
      }).concat(['Blue pops early, Red pops late on average. Did your pumping change by color?']));
    }
    c.key(e => { if (e.code === 'Space') pump(); if (e.code === 'Enter') collect(); });
    next();
  }
});

/* 2. Digits */
G.push({
  id: 'digits', cat: 'bank', name: 'Digits', tagline: 'Remember the sequence of numbers.',
  skill: 'Short term memory.', where: 'A Pymetrics game. Memory span is also tested in many aptitude batteries.',
  fmt: s => s + ' digits',
  help: {
    what: 'Digits flash one at a time. Type them back in the same order.',
    how: ['Watch each digit appear.', 'Type the full sequence and press Enter.', 'Correct answers add a digit. Two misses end the game.'],
    tips: ['Group digits into chunks of two or three.', 'Saying them quietly in your head helps.'], note: NOTE
  },
  start(c) {
    let len = 3, fails = 0, best = 0;
    const box = h('div', { class: 'digit' }), info = h('p', { class: 'muted' });
    c.root.append(info, box);
    async function round() {
      if (c.dead) return;
      info.textContent = 'Length ' + len + '  ·  Misses ' + fails + ' of 2';
      const seq = Array.from({ length: len }, () => rand(0, 9));
      box.textContent = 'Ready'; await c.sleep(900);
      for (const d of seq) { if (c.dead) return; box.textContent = d; await c.sleep(700); box.textContent = ''; await c.sleep(200); }
      if (c.dead) return;
      box.textContent = '?';
      const inp = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', class: 'inp' });
      let sent = false;
      const submit = () => {
        if (sent) return; sent = true;
        const ok = inp.value.replace(/\D/g, '') === seq.join('');
        form.remove();
        if (ok) { best = Math.max(best, len); len++; } else { fails++; if (len > 3) len--; }
        if (fails >= 2) return c.finish(best, ['Longest sequence recalled: ' + best]);
        round();
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
      const form = h('div', {}, inp, h('button', { class: 'btn', onclick: submit }, 'Submit'));
      c.root.append(form); inp.focus();
    }
    round();
  }
});

/* 3. Keypresses */
G.push({
  id: 'keypress', cat: 'bank', name: 'Keypresses', tagline: 'Press fast on START, freeze on STOP.',
  skill: 'Sustained attention and impulse control.', where: 'A Pymetrics game.',
  fmt: s => s + ' pts',
  help: {
    what: 'A cue switches between START and STOP. Tap as fast as you can on START and do nothing on STOP.',
    how: ['Press Space (or tap the button) repeatedly during START.', 'Stop pressing the moment STOP appears.', 'The round lasts 30 seconds.'],
    tips: ['Watch the cue, not your hand.', 'Presses during STOP cost you 3 points each.'], note: NOTE
  },
  start(c) {
    let phase = 'go', last = U.now(), valid = 0, err = 0; const t0 = last, total = 30000;
    const cue = h('div', { class: 'cue' }), clock = h('p', { class: 'timer' });
    const btn = h('button', { class: 'btn big', onclick: press }, 'Tap');
    c.root.append(clock, cue, btn);
    function paint() { cue.textContent = phase === 'go' ? 'START' : 'STOP'; cue.className = 'cue' + (phase === 'stop' ? ' stop' : ''); }
    function sw() { phase = phase === 'go' ? 'stop' : 'go'; last = U.now(); paint(); c.timeout(sw, rand(2500, 5000)); }
    function press() { if (phase === 'go') valid++; else if (U.now() - last > 350) err++; }
    c.key(e => { if (e.code === 'Space') press(); });
    c.interval(() => {
      const left = total - (U.now() - t0);
      clock.textContent = Math.max(0, Math.ceil(left / 1000)) + 's';
      if (left <= 0) c.finish(Math.max(0, valid - err * 3), [valid + ' valid presses', err + ' presses during STOP']);
    }, 100);
    paint(); c.timeout(sw, rand(2500, 4000));
  }
});

/* 4. Stop (go / no go) */
G.push({
  id: 'stop', cat: 'bank', name: 'Stop', tagline: 'Respond to the green circle, ignore the red square.',
  skill: 'Attention and reaction control.', where: 'A Pymetrics game, and a common pattern in cognitive batteries.',
  fmt: pct,
  help: {
    what: 'Shapes appear one at a time. Respond fast to the green circle and never respond to the red square.',
    how: ['Press Space (or tap) for a green circle.', 'Do nothing for a red square.', 'There are 40 shapes.'],
    tips: ['Speed matters, but a wrong press on red counts against you.', 'Stay relaxed. Mistakes often come from rushing.'], note: NOTE
  },
  start(c) {
    const N = 40; let n = 0, hits = 0, miss = 0, fa = 0, cr = 0; const rts = []; let cur = null;
    const area = h('div', { class: 'shape' });
    c.root.append(h('p', { class: 'muted' }, 'Green circle: respond.  Red square: do not.'), area, h('button', { class: 'btn big', onclick: respond }, 'Tap'));
    function respond() {
      if (!cur || cur.done) return;
      cur.done = true;
      if (cur.go) { hits++; rts.push(U.now() - cur.t); } else fa++;
    }
    c.key(e => { if (e.code === 'Space') respond(); });
    function trial() {
      if (n >= N) return end();
      n++;
      const go = Math.random() < 0.75;
      cur = { go, t: U.now(), done: false };
      area.style.cssText = go ? 'background:#16a34a;border-radius:50%' : 'background:#dc2626;border-radius:6px';
      c.timeout(() => {
        if (!cur.done) { if (cur.go) miss++; else cr++; }
        cur = null; area.style.cssText = ''; c.timeout(trial, 500 + rand(0, 400));
      }, 900);
    }
    function end() {
      const acc = Math.round((hits + cr) / N * 100);
      c.finish(acc, ['Hits ' + hits + ', misses ' + miss, 'Correct holds ' + cr + ', false presses ' + fa, 'Average response ' + (rts.length ? ms(mean(rts)) : 'n/a')]);
    }
    c.timeout(trial, 700);
  }
});

/* 5. Arrows */
G.push({
  id: 'arrows', cat: 'bank', name: 'Arrows', tagline: 'Which way does the middle arrow point?',
  skill: 'Focus when surrounded by distraction.', where: 'A Pymetrics game, similar to the flanker task in psychology.',
  fmt: pct,
  help: {
    what: 'Five arrows appear. Only the middle one counts. Sometimes the others point the other way.',
    how: ['Press the left or right arrow key, or tap a button, to match the middle arrow.', 'There are 40 rounds.'],
    tips: ['Look at the center only.', 'Slow down slightly on the tricky ones. Accuracy counts.'], note: NOTE
  },
  start(c) {
    const N = 40; let n = 0, ok = 0, miss = 0; const rt = { c: [], i: [] }; let cur = null, to = null;
    const stim = h('div', { class: 'stim' }, '+');
    c.root.append(stim, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => answer('L') }, '← Left'), h('button', { class: 'btn', onclick: () => answer('R') }, 'Right →')));
    const A = x => x === 'L' ? '←' : '→';
    function trial() {
      if (n >= N) return end();
      n++;
      const dir = pick(['L', 'R']), cong = Math.random() < 0.5, fl = cong ? dir : (dir === 'L' ? 'R' : 'L');
      stim.textContent = [fl, fl, dir, fl, fl].map(A).join(' ');
      cur = { dir, cong, t: U.now() };
      to = c.timeout(() => { if (cur) { miss++; cur = null; stim.textContent = '+'; c.timeout(trial, 400); } }, 1800);
    }
    function answer(d) {
      if (!cur) return;
      const rtv = U.now() - cur.t;
      if (d === cur.dir) { ok++; rt[cur.cong ? 'c' : 'i'].push(rtv); }
      cur = null; c.clear(to); stim.textContent = '+'; c.timeout(trial, 400 + rand(0, 300));
    }
    c.key(e => { if (e.code === 'ArrowLeft') answer('L'); if (e.code === 'ArrowRight') answer('R'); });
    c.timeout(trial, 700);
    function end() {
      c.finish(Math.round(ok / N * 100), [ok + ' of ' + N + ' correct, ' + miss + ' timed out',
        'Same direction trials: ' + (rt.c.length ? ms(mean(rt.c)) : 'n/a'), 'Conflicting trials: ' + (rt.i.length ? ms(mean(rt.i)) : 'n/a')]);
    }
  }
});

/* 6. Tower */
G.push({
  id: 'tower', cat: 'bank', name: 'Tower', tagline: 'Move the stack to the right peg in as few moves as you can.',
  skill: 'Planning ahead.', where: 'A Pymetrics game. Planning tasks like this also appear in other cognitive tests.',
  fmt: pct,
  help: {
    what: 'A classic Tower of Hanoi puzzle. Move every disc from the left peg to the right peg.',
    how: ['Click a peg to pick up its top disc, then click the peg where it should go.', 'A larger disc can never sit on a smaller one.', 'Three puzzles, with 3, 3 and 4 discs.'],
    tips: ['Plan several moves ahead before you start.', 'Your score is the minimum possible moves divided by your moves.'], note: NOTE
  },
  start(c) {
    const sizes = [3, 3, 4]; let pi = 0, pegs, moves, sel = null; const effs = [];
    const board = h('div', { class: 'board' }), info = h('p', { class: 'status' });
    c.root.append(info, board);
    function setup() {
      const n = sizes[pi]; pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; moves = 0; sel = null; draw();
    }
    function draw() {
      info.textContent = 'Puzzle ' + (pi + 1) + ' of ' + sizes.length + '  ·  Moves ' + moves + '  ·  Best possible ' + (Math.pow(2, sizes[pi]) - 1);
      board.replaceChildren(...pegs.map((p, idx) => h('div', { class: 'peg' + (sel === idx ? ' sel' : ''), onclick: () => click(idx) },
        p.map(d => h('div', { class: 'disc', style: 'width:' + (30 + d * 22) + 'px;opacity:' + (0.55 + d * 0.1) })))));
    }
    function click(idx) {
      if (sel === null) { if (pegs[idx].length) sel = idx; }
      else {
        if (idx !== sel) {
          const d = pegs[sel][pegs[sel].length - 1], top = pegs[idx][pegs[idx].length - 1];
          if (!top || d < top) { pegs[idx].push(pegs[sel].pop()); moves++; }
        }
        sel = null;
      }
      draw();
      if (pegs[2].length === sizes[pi]) {
        const opt = Math.pow(2, sizes[pi]) - 1; effs.push(Math.min(100, opt / moves * 100));
        pi++;
        info.textContent = 'Solved in ' + moves + ' moves.';
        c.timeout(() => { if (pi >= sizes.length) c.finish(Math.round(mean(effs)), effs.map((e, k) => 'Puzzle ' + (k + 1) + ' efficiency ' + Math.round(e) + '%')); else setup(); }, 900);
      }
    }
    setup();
  }
});

/* 7. Cards */
G.push({
  id: 'cards', cat: 'bank', name: 'Cards', tagline: 'Pick a deck. Learn which one pays.',
  skill: 'Risk tolerance, learning from outcomes and spotting patterns.', where: 'A Pymetrics game.',
  fmt: s => (s > 0 ? '+' : '') + s + ' pts',
  help: {
    what: 'Two decks. Each draw wins or loses a point. One deck is better, and halfway through the better deck may switch.',
    how: ['Click Deck A or Deck B for 50 draws.', 'Watch your results and adjust.'],
    tips: ['Do not switch after one bad draw. Look at the run of results.', 'Notice quickly when the pattern changes.'], note: NOTE
  },
  start(c) {
    const N = 50; let n = 0, pts = 0, pA = 0.75, pB = 0.3; const good = [0, 0], cnt = [0, 0];
    const fb = h('p', { class: 'status' }, 'Draw from a deck.'), score = h('p', { class: 'qtext' }, '0 pts');
    c.root.append(score, h('div', { class: 'row' }, h('button', { class: 'deck', onclick: () => draw('A') }, 'Deck A'), h('button', { class: 'deck', onclick: () => draw('B') }, 'Deck B')), fb);
    function draw(w) {
      if (n >= N) return;
      const win = Math.random() < (w === 'A' ? pA : pB);
      pts += win ? 1 : -1; n++;
      const half = n <= 25 ? 0 : 1; cnt[half]++;
      const better = pA > pB ? 'A' : 'B'; if (w === better) good[half]++;
      fb.textContent = (win ? 'Win +1' : 'Loss -1') + '  ·  Draw ' + n + ' of ' + N;
      score.textContent = (pts > 0 ? '+' : '') + pts + ' pts';
      if (n === 25) { const t = pA; pA = pB; pB = t; }
      if (n >= N) c.finish(pts, ['Picked the better deck ' + Math.round(good[0] / cnt[0] * 100) + '% of the time before the switch', 'Picked the better deck ' + Math.round(good[1] / cnt[1] * 100) + '% after the switch']);
    }
  }
});

/* 8. Lengths */
G.push({
  id: 'lengths', cat: 'bank', name: 'Lengths', tagline: 'Click the longer line. Learn from the feedback.',
  skill: 'Learning from feedback and fine visual judgment.', where: 'A Pymetrics game, described by prep guides as a feedback learning task.',
  fmt: pct,
  help: {
    what: 'Two lines appear. Click the longer one. You see right or wrong after each choice, and the gap shrinks as you improve.',
    how: ['Click the longer line.', '30 rounds.'], tips: ['Use the feedback to calibrate your eye.', 'Do not rush. Accuracy is the score.'], note: NOTE
  },
  start(c) {
    const N = 30; let n = 0, ok = 0, diff = 26, lock = false;
    const wrap = h('div', { class: 'lines' }), fb = h('p', { class: 'status' }, ' ');
    c.root.append(wrap, fb);
    function trial() {
      if (n >= N) return c.finish(Math.round(ok / N * 100), ['Final length gap: ' + diff.toFixed(1) + ' px']);
      n++; lock = false;
      const topLong = Math.random() < 0.5, base = 260;
      const mk = (len, isLong) => h('div', { class: 'lbar', style: 'width:' + len + 'px', onclick: () => pickIt(isLong) });
      wrap.replaceChildren(mk(topLong ? base + diff : base, topLong), mk(topLong ? base : base + diff, !topLong));
      fb.textContent = 'Round ' + n + ' of ' + N;
    }
    function pickIt(isLong) {
      if (lock) return; lock = true;
      if (isLong) { ok++; diff = Math.max(2, diff * 0.88); fb.textContent = 'Correct'; } else { diff = Math.min(40, diff * 1.2); fb.textContent = 'Wrong'; }
      c.timeout(trial, 500);
    }
    trial();
  }
});

/* 9. Faces */
G.push({
  id: 'faces', cat: 'bank', name: 'Faces', tagline: 'How is this person feeling?',
  skill: 'Reading emotion, which matters for client work.', where: 'A Pymetrics game. The real one uses photos, so this version is easier.',
  fmt: pct,
  help: { what: 'A face appears. Pick the emotion it shows.', how: ['Click one of four choices.', '20 faces.'], tips: ['Go with your first read.'], note: NOTE },
  start(c) {
    const E = { Happy: '😄', Sad: '😢', Angry: '😠', Afraid: '😨', Surprised: '😮', Neutral: '😐', Disgusted: '🤢', Worried: '😟' };
    const keys = Object.keys(E), N = 20; let n = 0, ok = 0; const rts = [];
    function trial() {
      if (n >= N) return c.finish(Math.round(ok / N * 100), [ok + ' of ' + N + ' correct', 'Average response ' + ms(mean(rts))]);
      n++;
      const ans = pick(keys), opts = shuffle([ans].concat(shuffle(keys.filter(k => k !== ans)).slice(0, 3))), t = U.now();
      c.root.replaceChildren(h('div', { class: 'status' }, 'Face ' + n + ' of ' + N), h('div', { class: 'face' }, E[ans]),
        h('div', { class: 'row' }, opts.map(o => h('button', { class: 'btn ghost', onclick: () => { rts.push(U.now() - t); if (o === ans) ok++; trial(); } }, o))));
    }
    trial();
  }
});

/* 10. Easy or Hard */
G.push({
  id: 'effort', cat: 'bank', name: 'Easy or Hard', tagline: 'Choose your effort. Rewards are not guaranteed.',
  skill: 'How you trade effort for reward under uncertainty.', where: 'A Pymetrics game.',
  fmt: money,
  help: {
    what: 'Each round you pick an Easy task for $1.00 or a Hard task for a bigger prize. You only get paid if you finish the task and the payout chance comes through.',
    how: ['Read the payout chance shown for the round.', 'Pick Easy or Hard.', 'Tap the big button or press Space enough times before time runs out.'],
    tips: ['Check the chance of payout, not just the prize.', 'Hard tasks that you fail pay nothing.'], note: NOTE
  },
  start(c) {
    const rounds = shuffle([12, 12, 50, 50, 88, 88]); let r = 0, total = 0, active = null; const hardBy = { 12: [0, 0], 50: [0, 0], 88: [0, 0] };
    function offer() {
      if (r >= rounds.length) return c.finish(Math.round(total * 100) / 100, ['Hard chosen when payout chance was 12%: ' + hardBy[12][0] + ' of ' + hardBy[12][1],
        'Hard chosen at 50%: ' + hardBy[50][0] + ' of ' + hardBy[50][1], 'Hard chosen at 88%: ' + hardBy[88][0] + ' of ' + hardBy[88][1]]);
      const p = rounds[r], prize = 1.24 + Math.random() * 2.97;
      c.root.replaceChildren(h('div', { class: 'status' }, 'Round ' + (r + 1) + ' of ' + rounds.length + '  ·  Total ' + money(total)),
        h('p', { class: 'qtext' }, 'Chance of payout if you finish: ' + p + '%'),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => task(p, 1, false) }, 'Easy: $1.00  (12 presses in 4 s)'),
          h('button', { class: 'btn alt', onclick: () => task(p, prize, true) }, 'Hard: ' + money(prize) + '  (40 presses in 10 s)')));
    }
    function task(p, prize, hard) {
      hardBy[p][1]++; if (hard) hardBy[p][0]++;
      const need = hard ? 40 : 12; let left = hard ? 10 : 4, n = 0;
      const cnt = h('p', { class: 'big-q' }, '0 / ' + need), clock = h('p', { class: 'timer' }, left + 's');
      c.root.replaceChildren(clock, cnt, h('button', { class: 'btn big', onclick: press }, 'Press'));
      active = { done: false };
      function press() { if (!active || active.done) return; n++; cnt.textContent = n + ' / ' + need; if (n >= need) finish(true); }
      active.press = press;
      const id = c.interval(() => { left -= 0.5; clock.textContent = Math.max(0, Math.ceil(left)) + 's'; if (left <= 0) finish(false); }, 500);
      function finish(done) {
        if (active.done) return; active.done = true; c.clear(id);
        const paid = done && Math.random() * 100 < p;
        if (paid) total += prize;
        c.root.replaceChildren(h('p', { class: 'qtext' }, !done ? 'Time ran out. No payout.' : paid ? 'You earned ' + money(prize) + '.' : 'Finished, but the payout chance did not come through.'));
        r++; c.timeout(offer, 1400);
      }
    }
    c.key(e => { if (e.code === 'Space' && active && active.press) active.press(); });
    offer();
  }
});

/* 11 and 12. Money exchange */
function moneyGame(o) {
  G.push({
    id: o.id, cat: 'bank', name: o.name, tagline: o.tagline, skill: o.skill,
    where: 'A Pymetrics game. Partners here are simulated, as they are in the real game.', fmt: pct,
    help: {
      what: o.what, how: o.how,
      tips: ['There is no correct amount. Choose what feels true to you and stay consistent.', 'After each round you rate how fair your partner was.'],
      note: NOTE
    },
    start(c) {
      const names = shuffle(['Jordan', 'Sam', 'Riley', 'Casey', 'Morgan', 'Taylor']);
      const fr = shuffle([0.5, 0.1, 0.33, 0, 0.45, 0.25]), ends = shuffle([0, 3, 5, 10, 0, 5]);
      let r = 0, earned = 0; const given = [], rates = [];
      function round() {
        if (r >= 6) return c.finish(Math.round(mean(given)), o.summary(given, rates, earned));
        const slider = h('input', { type: 'range', min: 0, max: 10, value: 5, step: 1, class: 'slider' });
        const lab = h('p', { class: 'qtext' });
        const upd = () => { const x = +slider.value; lab.textContent = o.mode === 'trust' ? 'Send ' + money(x) + '. ' + names[r] + ' receives ' + money(x * 3) + '.' : 'Give ' + money(x) + ' to ' + names[r] + '.'; };
        slider.addEventListener('input', upd); upd();
        c.root.replaceChildren(h('div', { class: 'status' }, 'Round ' + (r + 1) + ' of 6'),
          h('p', {}, o.mode === 'trust' ? 'You have $10.00. Whatever you send is tripled. ' + names[r] + ' then chooses how much to send back.' : 'You have $10.00. ' + names[r] + ' has ' + money(ends[r]) + '. ' + names[r] + ' cannot send anything back.'),
          slider, lab, h('button', { class: 'btn', onclick: () => resolve(+slider.value) }, 'Confirm'));
      }
      function resolve(x) {
        given.push(x * 10); let msg;
        if (o.mode === 'trust') {
          const back = Math.round(x * 3 * fr[r] * 100) / 100; earned += 10 - x + back;
          msg = 'You sent ' + money(x) + '. ' + names[r] + ' got ' + money(x * 3) + ' and sent back ' + money(back) + '. You keep ' + money(10 - x + back) + '.';
        } else { earned += 10 - x; msg = 'You gave ' + money(x) + ' and kept ' + money(10 - x) + '.'; }
        c.root.replaceChildren(h('p', { class: 'qtext' }, msg), h('p', {}, 'How fair was ' + names[r] + ' (or the split)?'),
          h('div', { class: 'row' }, [1, 2, 3, 4, 5].map(k => h('button', { class: 'btn ghost', onclick: () => { rates.push(k); r++; round(); } }, k + (k === 1 ? ' Unfair' : k === 5 ? ' Fair' : '')))));
      }
      round();
    }
  });
}
moneyGame({
  id: 'money1', name: 'Money Exchange 1', mode: 'trust', tagline: 'Decide how much to trust another player.',
  skill: 'Trust and risk with other people.',
  what: 'You can send money to a partner. It triples, and they decide how much to return. The score shown is the average share of your $10 you chose to send.',
  how: ['Move the slider to choose an amount to send.', 'See what your partner returns.', 'Rate how fair they were. Six rounds, six partners.'],
  summary: (g, r, e) => ['Average amount sent: ' + Math.round(mean(g)) + '% of your money', 'Total kept across rounds: ' + money(e), 'Average fairness rating you gave: ' + mean(r).toFixed(1) + ' of 5']
});
moneyGame({
  id: 'money2', name: 'Money Exchange 2', mode: 'give', tagline: 'Decide how much to share when nothing comes back.',
  skill: 'Generosity and fairness.',
  what: 'You hold $10 and can give any part of it to a partner who cannot repay you. The score shown is the average share you gave.',
  how: ['Move the slider to choose an amount to give.', 'Rate how fair the result feels. Six rounds, six partners with different amounts.'],
  summary: (g, r, e) => ['Average amount given: ' + Math.round(mean(g)) + '% of your money', 'Total kept across rounds: ' + money(e), 'Average fairness rating you gave: ' + mean(r).toFixed(1) + ' of 5']
});
})();
