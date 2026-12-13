(function () {
'use strict';
const { h, rand, pick, shuffle, mean, ms } = U;
const G = window.GAMES;
const pct = s => s + '%';

/* 19. Stroop */
G.push({
  id: 'stroop', cat: 'soft', name: 'Color Word Clash', tagline: 'Name the ink color, not the word.',
  skill: 'Focus and mental control when information conflicts.',
  where: 'A classic attention task. Useful practice for staying sharp when a long day gets noisy.',
  fmt: pct,
  help: {
    what: 'A color word appears in colored ink. Choose the color of the ink, not what the word says.',
    how: ['Click a color button or press 1, 2, 3 or 4.', '32 words. About half conflict.'],
    tips: ['Look at the color first and ignore reading.', 'Slow down a touch if you start to miss.'],
    note: 'Compare your speed on matching versus conflicting words in the results.'
  },
  start(c) {
    const C = [['RED', '#dc2626'], ['BLUE', '#2563eb'], ['GREEN', '#16a34a'], ['YELLOW', '#ca8a04']];
    const N = 32; let n = 0, ok = 0, cur = null; const rt = { c: [], i: [] };
    const word = h('div', { class: 'big-q' });
    c.root.append(h('div', { class: 'status' }, 'Pick the ink color'), word,
      h('div', { class: 'row' }, C.map((x, i) => h('button', { class: 'btn ghost', onclick: () => ans(i) }, (i + 1) + '  ' + x[0]))));
    function trial() {
      if (n >= N) return c.finish(Math.round(ok / N * 100), [ok + ' of ' + N + ' correct', 'Matching words: ' + (rt.c.length ? ms(mean(rt.c)) : 'n/a'), 'Conflicting words: ' + (rt.i.length ? ms(mean(rt.i)) : 'n/a')]);
      n++;
      const w = rand(0, 3), cong = Math.random() < 0.5, ink = cong ? w : (w + rand(1, 3)) % 4;
      word.textContent = C[w][0]; word.style.color = C[ink][1]; cur = { ink, cong, t: U.now() };
    }
    function ans(i) {
      if (!cur) return;
      const t = U.now() - cur.t; if (i === cur.ink) { ok++; rt[cur.cong ? 'c' : 'i'].push(t); }
      cur = null; word.textContent = ''; c.timeout(trial, 250);
    }
    c.key(e => { const k = '1234'.indexOf(e.key); if (k >= 0) ans(k); });
    trial();
  }
});

/* 20. N-back */
G.push({
  id: 'nback', cat: 'soft', name: '2-Back', tagline: 'Spot the letter that matches two steps ago.',
  skill: 'Working memory, which supports tracking many moving pieces in a model or deal.',
  where: 'A well known working memory exercise from cognitive science.',
  fmt: pct,
  help: {
    what: 'Letters appear one at a time. Press Match when the current letter is the same as the one shown two letters earlier.',
    how: ['Press Space or tap Match when the letter equals the one two back.', 'Do nothing otherwise. 25 letters, about 50 seconds.'],
    tips: ['Keep the last two letters repeating in your head.', 'Score is the average of your hit rate and your correct rejection rate.'],
    note: 'The first two letters can never be matches.'
  },
  start(c) {
    const L = 'BCDFGHKLMNPR', N = 25, seq = [];
    for (let i = 0; i < N; i++) {
      if (i >= 2 && Math.random() < 0.3) seq.push(seq[i - 2]);
      else { let x; do { x = pick(L.split('')); } while (i >= 2 && x === seq[i - 2]); seq.push(x); }
    }
    let i = -1, pressed = false, hits = 0, miss = 0, fa = 0, cr = 0;
    const letter = h('div', { class: 'digit' });
    c.root.append(h('p', { class: 'muted' }, 'Press Match if this letter equals the one two back.'), letter, h('button', { class: 'btn big', onclick: () => { if (i >= 0) pressed = true; } }, 'Match'));
    c.key(e => { if (e.code === 'Space' && i >= 0) pressed = true; });
    function step() {
      if (i >= 2) { if (seq[i] === seq[i - 2]) { pressed ? hits++ : miss++; } else { pressed ? fa++ : cr++; } }
      i++; pressed = false;
      if (i >= N) {
        const hr = hits + miss ? hits / (hits + miss) : 1, cr2 = cr + fa ? cr / (cr + fa) : 1;
        return c.finish(Math.round((hr + cr2) / 2 * 100), ['Matches found ' + hits + ' of ' + (hits + miss), 'False alarms ' + fa]);
      }
      letter.textContent = seq[i];
      c.timeout(() => { letter.textContent = ''; }, 1500);
      c.timeout(step, 2000);
    }
    c.timeout(step, 800);
  }
});

/* 21. Calibration */
const FACTS = [
  ['Height of Mount Everest in meters', 8849], ['Average distance from Earth to the Moon in kilometers', 384400],
  ['Number of keys on a standard piano', 88], ['Year the US Federal Reserve was created', 1913],
  ['Number of member states of the United Nations', 193], ['Speed of light in kilometers per second', 299792],
  ['Land and water area of Texas in square miles', 268596], ['Length of the equator in kilometers', 40075],
  ['Year the first iPhone was released', 2007], ['Diameter of the Earth in kilometers', 12742]
];
G.push({
  id: 'calibration', cat: 'soft', name: 'Estimate and Calibrate', tagline: 'Give a range you are 90% sure contains the answer.',
  skill: 'Knowing how much you do and do not know. Core to market sizing and sanity checks.',
  where: 'Market sizing and estimation questions appear in many interviews.',
  fmt: pct,
  help: {
    what: 'For each fact, enter a low and a high number so you are 90% sure the true value sits between them.',
    how: ['Enter low and high.', 'After 8 questions you see how many ranges caught the truth.'],
    tips: ['Ideal is 7 of 8. Almost always right means your ranges are too wide to be useful.', 'Too many misses means you are overconfident.'],
    note: 'Score is 100 minus the distance between your hit rate and 90%.'
  },
  start(c) {
    const qs = shuffle(FACTS).slice(0, 8); let i = 0, hits = 0; const log = [];
    function show() {
      if (i >= qs.length) {
        const rate = hits / qs.length * 100;
        return c.finish(Math.round(100 - Math.abs(rate - 90)), [hits + ' of ' + qs.length + ' ranges contained the truth (aim for about 7)'].concat(log));
      }
      const q = qs[i], lo = h('input', { type: 'number', step: 'any', class: 'inp', placeholder: 'Low' }), hi = h('input', { type: 'number', step: 'any', class: 'inp', placeholder: 'High' });
      let sent = false;
      const submit = () => {
        if (sent) return;
        let a = parseFloat(lo.value), b = parseFloat(hi.value);
        if (isNaN(a) || isNaN(b)) return;
        sent = true;
        if (a > b) { const t = a; a = b; b = t; }
        const hit = q[1] >= a && q[1] <= b; if (hit) hits++;
        log.push((hit ? 'Hit: ' : 'Miss: ') + q[0] + ', truth ' + q[1].toLocaleString() + ', your range ' + a.toLocaleString() + ' to ' + b.toLocaleString());
        i++; show();
      };
      [lo, hi].forEach(x => x.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); }));
      const form = h('div', {}, lo, hi, h('button', { class: 'btn', onclick: submit }, 'Lock in'));
      c.root.replaceChildren(h('div', { class: 'status' }, 'Question ' + (i + 1) + ' of ' + qs.length), h('div', { class: 'qtext' }, q[0]), form); lo.focus();
    }
    show();
  }
});

/* 22. Odds trainer */
function bet() {
  for (;;) {
    const p = rand(4, 16) * 5, W = rand(2, 20) * 10, L = rand(2, 20) * 10, ev = p / 100 * W - (1 - p / 100) * L;
    if (Math.abs(ev) >= 5) return { p, W, L, ev };
  }
}
G.push({
  id: 'odds', cat: 'soft', name: 'Take the Bet?', tagline: 'Quick expected value calls.',
  skill: 'Judging risk and reward fast, the habit behind sizing deals and trades.',
  where: 'Trading and markets interviews, and a handy daily habit for anyone in finance.',
  fmt: pct, gen: bet,
  help: {
    what: 'Each bet has a win chance, a win amount and a loss amount. Take it if the expected value is positive, pass if it is negative.',
    how: ['Expected value = chance × win − (1 − chance) × loss.', 'Press Take or Pass. You can also press T or P.', '15 bets.'],
    tips: ['Compute the two pieces separately, then compare.', 'Ignore how big the win looks. Weight it by probability.'],
    note: 'Bets with an expected value very close to zero are filtered out.'
  },
  start(c) {
    const N = 15; let n = 0, ok = 0, left = 0, t0 = U.now(); let cur, locked = false;
    const info = h('div', { class: 'qtext' }), fb = h('p', { class: 'status' }, ' ');
    c.root.append(h('div', { class: 'status', id: 'oc' }), info, h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => ans(true) }, 'Take (T)'), h('button', { class: 'btn ghost', onclick: () => ans(false) }, 'Pass (P)')), fb);
    function trial() {
      if (n >= N) return c.finish(Math.round(ok / N * 100), [ok + ' of ' + N + ' correct', 'Average ' + ((U.now() - t0) / 1000 / N).toFixed(1) + ' seconds per bet', 'Expected value left on the table: $' + left.toFixed(0)]);
      n++; locked = false; cur = bet();
      info.textContent = cur.p + '% chance to win $' + cur.W + ', otherwise lose $' + cur.L + '.';
      c.root.firstChild.textContent = 'Bet ' + n + ' of ' + N;
    }
    function ans(take) {
      if (locked) return; locked = true;
      const good = take === (cur.ev > 0); if (good) ok++; else left += Math.abs(cur.ev);
      fb.textContent = (good ? 'Correct. ' : 'Not quite. ') + 'Expected value was ' + (cur.ev >= 0 ? '+' : '-') + '$' + Math.abs(cur.ev).toFixed(2) + '.';
      c.timeout(trial, 1100);
    }
    c.key(e => { if (e.key === 't' || e.key === 'T') ans(true); if (e.key === 'p' || e.key === 'P') ans(false); });
    trial();
  }
});

/* 23. Situational judgment */
const SJT = [
  ['It is 11pm. You find an error in a model you sent to the client yesterday.',
    ['Wait until morning to see if anyone notices.', 'Quietly fix it and resend without telling anyone.', 'Tell your associate right away, with the fix and what it changes.', 'Ask a fellow analyst to double check before you decide.'],
    2, 'Raise it fast and bring the fix. Hiding it or waiting makes the damage and the trust problem bigger.'],
  ['Two VPs give you conflicting priorities, and both tasks are due tomorrow.',
    ['Do whatever the more senior VP asked.', 'Try to do both and say nothing.', 'Send both VPs a short note with your timeline and ask them to agree on the priority.', 'Finish the easier task first.'],
    2, 'Make the conflict visible, offer a plan and let the people who own the priorities decide.'],
  ['A teammate presents your analysis in a meeting as their own.',
    ['Correct them in front of everyone.', 'Say nothing and move on.', 'Talk to them privately and make sure your work is credited going forward.', 'Escalate to your manager the same day.'],
    2, 'Start with a private, direct conversation. Escalation is for when that does not work.'],
  ['You are asked to build something in Excel that you have never done before.',
    ['Pretend you know how and figure it out.', 'Try for a reasonable time, then ask with a specific question and what you tried.', 'Ask a colleague to do it for you right away.', 'Tell the team it is not possible.'],
    1, 'Show effort first, then ask a focused question. It respects both your time and theirs.'],
  ['A senior colleague asks you to tweak numbers in a presentation so they look better than the data supports.',
    ['Do it. It is their call.', 'Quietly refuse and say nothing.', 'Explain your concern to them and ask how to present the data fairly. Involve compliance if needed.', 'Do it but note your doubts in an email.'],
    2, 'Raise the concern clearly and offer a legitimate alternative. Use the right channel if it persists.'],
  ['A client asks a question on a call that you cannot answer.',
    ['Give your best guess with confidence.', 'Say you will confirm the exact figures with the team and follow up, then do it promptly.', 'Change the subject.', 'Stay silent and hope someone else answers.'],
    1, 'An honest, prompt follow up builds more trust than a confident guess.']
];
G.push({
  id: 'sjt', cat: 'soft', name: 'Judgment Calls', tagline: 'Pick the best response at work.',
  skill: 'Professional judgment, honesty and teamwork.',
  where: 'Situational judgment tests are common in bank screening, often alongside the numerical tests.',
  fmt: pct,
  help: {
    what: 'Six short workplace scenarios. Choose the response that best fits a strong analyst.',
    how: ['Read the scenario.', 'Choose one option.', 'Read why the best option works.'],
    tips: ['Good answers tend to be honest, early and collaborative.', 'Avoid options that hide problems or avoid the right person.'],
    note: 'These are my own scenarios. Real tests use their own scoring keys, and judgment calls can have more than one defensible answer.'
  },
  start(c) {
    U.mcFlow(c, shuffle(SJT).map(x => ({ prompt: x[0], options: x[1].slice(), answer: x[1][x[2]], explain: x[3] })), { label: 'Scenario' });
  }
});
})();
