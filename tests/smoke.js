// The Truffle Wood v0.5.0 — sim smoke tests (pure physics).
import {
  VERSION, LEVELS, createState, applyAction, scent, capacity,
  rankFor, solve, boarPos, rainActive, rainIn, parseLevel,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

check('VERSION 0.5.0', VERSION === '0.5.0');
check('12 woods at M4', LEVELS.length === 12);
check('truffle counts 3/5/6/5/7/7/6/7/8/7/9/10',
  LEVELS.map((l) => parseLevel(l).truffles.length).join() ===
  '3,5,6,5,7,7,6,7,8,7,9,10');
check('basket smaller than truffles every wood',
  LEVELS.every((l) => l.basket < parseLevel(l).truffles.length));
check('depth systems unsealed on schedule (VII rain, VIII boar, IX shallow, X-XII all)',
  LEVELS.slice(0, 6).every((l) => !l.rules.rain && !l.rules.boar && !l.rules.shallow) &&
  LEVELS[6].rules.rain && !LEVELS[6].rules.boar && !LEVELS[6].rules.shallow &&
  !LEVELS[7].rules.rain && LEVELS[7].rules.boar && !LEVELS[7].rules.shallow &&
  !LEVELS[8].rules.rain && !LEVELS[8].rules.boar && LEVELS[8].rules.shallow &&
  LEVELS.slice(9).every((l) => l.rules.rain && l.rules.boar && l.rules.shallow));
check('effective basket smaller than truffles every wood',
  LEVELS.every((l) => capacity(l) < parseLevel(l).truffles.length));
check('depth data rides in every wood (rain/boar path)',
  LEVELS.every((l) => l.rainEvery > 0 && l.boarPath.length >= 4));
check('boar tell never sits on a truffle or the cottage (no oracle)',
  LEVELS.every((l) => {
    const p = parseLevel(l);
    return l.boarPath.every(([x, y]) =>
      !p.truffles.some((tr) => tr.x === x && tr.y === y) &&
      !(p.home.x === x && p.home.y === y));
  }));
check('sawtooth pacing IV rest < III spike < V build < VI spike',
  LEVELS[3].par < LEVELS[2].par && LEVELS[2].par < LEVELS[4].par &&
  LEVELS[4].par < LEVELS[5].par);
check('sawtooth VII rest < VI < VIII < IX spike, X rest < IX, XII climax > XI',
  LEVELS[6].par < LEVELS[5].par && LEVELS[5].par < LEVELS[7].par &&
  LEVELS[9].par < LEVELS[8].par && LEVELS[11].par > LEVELS[10].par &&
  LEVELS[11].par === Math.max(...LEVELS.map((l) => l.par)));
check('boar patrols VII-XII step tile-to-tile (no teleport)',
  LEVELS.slice(6).every((l) => l.boarPath.every((b, i) => {
    const n = l.boarPath[(i + 1) % l.boarPath.length];
    return Math.abs(b[0] - n[0]) + Math.abs(b[1] - n[1]) === 1;
  })));
check('every wood fully reachable from the cottage',
  LEVELS.every((l) => {
    const p = parseLevel(l);
    const seen = new Set([p.home.x + ',' + p.home.y]);
    const q = [[p.home.x, p.home.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (!p.walls.has(k) && nx >= 0 && ny >= 0 && nx < p.w && ny < p.h &&
            !seen.has(k)) { seen.add(k); q.push([nx, ny]); }
      }
    }
    return seen.size === p.w * p.h - p.walls.size;
  }));
check('boar path tiles are walkable',
  LEVELS.every((l) => {
    const p = parseLevel(l);
    return l.boarPath.every(([x, y]) => !p.walls.has(x + ',' + y));
  }));

const L1 = LEVELS[0];
let s = createState(L1);
check('starts at cottage, turn 0, playing',
  s.x === s.parsed.home.x && s.y === s.parsed.home.y && s.turn === 0 && s.status === 'playing');
check('scent at cottage counts neighbours only (exact, not vague)',
  scent(s).vague === false && typeof scent(s).count === 'number');

// wall denial is named and free
let r = applyAction(s, { type: 'step', dx: -1, dy: 0 });
check('oak trunk denial named + free',
  /oak trunk/.test(r.denied) && r.state.turn === 0 && r.state.x === s.x);
// diagonal denial
r = applyAction(s, { type: 'step', dx: 1, dy: 1 });
check('diagonal denial named + free', /One tile/.test(r.denied) && r.state.turn === 0);
// dig at cottage denial
r = applyAction(s, { type: 'dig' });
check('cottage dig denial named + free', /cottage step/.test(r.denied) && r.state.turn === 0);

// walk east, dig empty costs a turn and is named by event
r = applyAction(s, { type: 'step', dx: 1, dy: 0 });
check('step spends a turn', !r.denied && r.state.turn === 1);
s = r.state;
r = applyAction(s, { type: 'dig' });
check('empty dig spends a turn, event empty',
  r.state.turn === 2 && r.events.some((e) => e.type === 'empty') && r.state.basket === 0);
s = r.state;
r = applyAction(s, { type: 'dig' });
check('re-dig denial named + free',
  /already dug/.test(r.denied) && r.state.turn === 2);

// solver path wins every wood at par, inside dusk
for (const lv of LEVELS) {
  const sol = solve(lv);
  check(`wood ${lv.n} solver par ${lv.par}`, sol && sol.par === lv.par, sol && sol.par);
  check(`wood ${lv.n} par inside dusk`, lv.par < lv.dusk);
  let st = createState(lv);
  for (const a of sol.path) st = applyAction(st, a).state;
  check(`wood ${lv.n} solver path wins at par`,
    st.status === 'won' && st.turn === lv.par && st.delivered === st.parsed.truffles.length);
}

// full-basket dig denial (free, named) on wood I solver route
{
  let st = createState(L1);
  const sol = solve(L1);
  // walk the solver path until basket is full, then try digging a fresh tile
  for (const a of sol.path) {
    st = applyAction(st, a).state;
    if (st.basket >= capacity(L1)) break;
  }
  check('basket fills on solver route', st.basket === capacity(L1));
  const rr = applyAction(st, { type: 'dig' });
  check('full-basket dig denial named + free',
    /basket is full/.test(rr.denied) && rr.state.turn === st.turn);
}

// scent: standing beside a truffle counts it; on it, it does not count itself
{
  const lv = L1;
  const t = parseLevel(lv).truffles[0];
  let st = createState(lv);
  st = { ...st, x: t.x, y: t.y };
  const onTop = scent(st).count;
  st = { ...st, x: t.x - 1, y: t.y };
  const beside = scent(st).count;
  check('scent counts neighbours, not own tile', beside >= 1 && onTop < beside + 1,
    `on=${onTop} beside=${beside}`);
  // dug truffles stop scenting
  st = { ...st, dugMask: (1 << 0) };
  check('dug truffle stops scenting', scent(st).count === beside - 1);
}

// dusk loss: waiting out the clock loses and names the shortfall
{
  let st = createState(L1);
  while (st.status === 'playing') st = applyAction(st, { type: 'wait' }).state;
  check('no-input dusk loss at dusk turn', st.status === 'lost' && st.turn === L1.dusk);
  const rr = applyAction(st, { type: 'wait' });
  check('actions after loss denied', /round is over/.test(rr.denied));
}

// win exactly at dusk counts
{
  const lv = { ...L1, dusk: L1.par };
  let st = createState(lv);
  for (const a of solve(L1).path) st = applyAction(st, a).state;
  check('win on the dusk turn counts', st.status === 'won');
}

// ranks deterministic, S above par, B reachable inside dusk
for (const lv of LEVELS) {
  check(`wood ${lv.n} rank S/A/B bands`,
    rankFor(lv, lv.par) === 'S' &&
    rankFor(lv, lv.dusk) === 'B' &&
    ['S', 'A', 'B'].includes(rankFor(lv, Math.floor((lv.par + lv.dusk) / 2))));
}

// ---- depth systems live in their teaching woods ----
// rain: vague scent during the front
{
  const lv = LEVELS[6]; // VII The Rain Hollow
  let st = createState(lv);
  check('wood VII opens dry, front forecast counts in',
    rainActive(st) === false && rainIn(st) === lv.rainEvery - lv.rainTurns);
  st = { ...st, turn: lv.rainEvery - lv.rainTurns };
  check('rain front active on schedule', rainActive(st) === true && rainIn(st) === 0);
  const sc = scent(st);
  check('rain scent is vague with a word label',
    sc.vague === true && sc.count === null && ['none', 'faint', 'strong'].includes(sc.label));
  st = { ...st, turn: lv.rainEvery };
  check('rain passes, scent exact again', rainActive(st) === false && scent(st).vague === false);
}
// shallow basket: capacity -1, dig denial at the lower cap
{
  const lv = LEVELS[8]; // IX The Long Carry
  check('shallow basket capacity -1 (IX holds 2)', capacity(lv) === lv.basket - 1 && capacity(lv) === 2);
  check('combined woods hold one less (XI/XII hold 3)',
    capacity(LEVELS[10]) === 3 && capacity(LEVELS[11]) === 3);
}
// boar: tile blocked, adjacency scatters (scent vague next turn)
{
  const lv = LEVELS[7]; // VIII The Boar's Round
  let st = createState(lv);
  const b = boarPos(st);
  check('boar patrol position from turn', b.x === lv.boarPath[0][0] && b.y === lv.boarPath[0][1]);
  st = { ...st, x: b.x - 1, y: b.y };
  // stepping onto the boar tile: need a walkable approach; if the
  // west tile is a wall in this layout, approach from the south.
  let rr = applyAction(st, { type: 'step', dx: 1, dy: 0 });
  check('boar tile denial named + free',
    /boar holds/.test(rr.denied || '') && rr.state.turn === st.turn, rr.denied);
  // scatter: step to a tile beside where the boar will be next turn
  const next = lv.boarPath[1];
  let st2 = createState(lv);
  st2 = { ...st2, x: next[0], y: next[1] + 2 };
  rr = applyAction(st2, { type: 'step', dx: 0, dy: -1 });
  if (!rr.denied) {
    check('stepping beside boar scatters hound (scent vague)',
      rr.events.some((e) => e.type === 'scatter') && scent(rr.state).vague === true,
      JSON.stringify(rr.events));
  } else {
    check('stepping beside boar scatters hound (scent vague)', false, rr.denied);
  }
}

console.log(`smoke: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
