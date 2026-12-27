// The Truffle Wood v0.4.0 — bot gates. Solver certifies par;
// one-strategy bots (greedy scent-chase, dig-everywhere,
// random, no-input) must fail the deeper woods. Bots read
// only what a player reads: scent counts and their own memory
// of dug/visited tiles — never truffle positions.
import {
  LEVELS, createState, applyAction, scent, capacity, solve, isWall, boarPos,
} from '../physics.js';

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

function pathTo(state, tx, ty) {
  const key = (x, y) => x + ',' + y;
  const prev = new Map([[key(state.x, state.y), null]]);
  const q = [[state.x, state.y]];
  const bp = state.level.rules.boar ? boarPos(state) : null;
  while (q.length) {
    const [x, y] = q.shift();
    if (x === tx && y === ty) {
      const steps = [];
      let k = key(x, y);
      while (prev.get(k)) { steps.unshift(prev.get(k).a); k = prev.get(k).p; }
      return steps;
    }
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (isWall(state, nx, ny) || prev.has(key(nx, ny))) continue;
      if (bp && bp.x === nx && bp.y === ny && !(nx === tx && ny === ty)) continue;
      prev.set(key(nx, ny), { p: key(x, y), a: { type: 'step', dx, dy } });
      q.push([nx, ny]);
    }
  }
  return null;
}

function nearestTile(state, pred) {
  let best = null, bd = Infinity;
  for (let y = 0; y < state.parsed.h; y++) {
    for (let x = 0; x < state.parsed.w; x++) {
      if (isWall(state, x, y) || !pred(x, y)) continue;
      const p = pathTo(state, x, y);
      if (p && p.length < bd) { bd = p.length; best = p; }
    }
  }
  return best;
}

function runBot(level, decide, maxTurns = 800) {
  let s = createState(level);
  const mem = { visited: new Set(), prevScent: null, denied: 0, scatters: 0, vagueTurns: 0 };
  let guard = 0;
  while (s.status === 'playing' && guard++ < maxTurns) {
    const a = decide(s, mem);
    if (!a) break;
    const r = applyAction(s, a);
    if (r.denied) {
      if (++mem.denied > 8) break;
      s = applyAction(s, { type: 'wait' }).state; // let the boar move on
      continue;
    }
    s = r.state;
    if (r.events.some((e) => e.type === 'scatter')) mem.scatters++;
    if (scent(s).vague) mem.vagueTurns++;
  }
  s._mem = mem;
  return s;
}

function goHome(s) {
  const p = pathTo(s, s.parsed.home.x, s.parsed.home.y);
  return p && p.length ? p[0] : { type: 'wait' };
}

// Greedy scent-chaser: sweep unvisited tiles (E,S,W,N bias),
// dig when the scent count falls to zero after being positive
// (stepped onto the source), home when full. After the sweep,
// digs remaining unknown tiles nearest-first. No triangulation.
function greedy(s, mem) {
  const home = s.parsed.home;
  if (s.basket >= capacity(s.level)) return goHome(s);
  const sc = scent(s);
  const key = s.x + ',' + s.y;
  mem.visited.add(key);
  const unknown = !s.dugTiles.has(key) && !(s.x === home.x && s.y === home.y);
  const prev = mem.prevScent;
  mem.prevScent = sc.vague ? null : sc.count;
  if (unknown && !sc.vague && sc.count === 0 && prev > 0) return { type: 'dig' };
  const bp = s.level.rules.boar ? boarPos(s) : null;
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const nx = s.x + dx, ny = s.y + dy;
    if (bp && bp.x === nx && bp.y === ny) continue;
    if (!isWall(s, nx, ny) && !mem.visited.has(nx + ',' + ny)) {
      return { type: 'step', dx, dy };
    }
  }
  const toUnvisited = nearestTile(s, (x, y) => !mem.visited.has(x + ',' + y));
  if (toUnvisited && toUnvisited.length) return toUnvisited[0];
  if (unknown) return { type: 'dig' };
  const toUndug = nearestTile(s, (x, y) =>
    !s.dugTiles.has(x + ',' + y) && !(x === home.x && y === home.y));
  if (toUndug && toUndug.length) return toUndug[0];
  if (s.basket > 0) return goHome(s);
  return { type: 'wait' };
}

// Dig-everywhere: nearest undug tile, dig it, repeat; home when full.
function digAll(s) {
  const home = s.parsed.home;
  if (s.basket >= capacity(s.level)) return goHome(s);
  const key = s.x + ',' + s.y;
  if (!s.dugTiles.has(key) && !(s.x === home.x && s.y === home.y)) {
    return { type: 'dig' };
  }
  const p = nearestTile(s, (x, y) =>
    !s.dugTiles.has(x + ',' + y) && !(x === home.x && y === home.y));
  if (p && p.length) return p[0];
  if (s.basket > 0) return goHome(s);
  return { type: 'wait' };
}

function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

for (const lv of LEVELS) {
  const sol = solve(lv);
  console.log(`wood ${lv.n} ${lv.name}: par ${sol.par}, dusk ${lv.dusk}, ` +
    `truffles ${createState(lv).parsed.truffles.length}, basket ${lv.basket}`);
  check(`wood ${lv.n} par certified`, sol.par === lv.par);

  const g = runBot(lv, greedy);
  console.log(`  greedy-scent: ${g.status} at turn ${g.turn}, delivered ${g.delivered}/${g.parsed.truffles.length}, scatters ${g._mem.scatters}, vague ${g._mem.vagueTurns}`);
  const d = runBot(lv, digAll);
  console.log(`  dig-everywhere: ${d.status} at turn ${d.turn}, delivered ${d.delivered}/${d.parsed.truffles.length}`);
  const idle = runBot(lv, () => ({ type: 'wait' }));
  console.log(`  no-input: ${idle.status} at turn ${idle.turn}`);

  // Greedy fails every wood (dusk is par plus a human
  // deduction allowance, never enough for blind sweeping).
  check(`wood ${lv.n} greedy-scent FAILS`, g.status !== 'won', `${g.status} turn ${g.turn}`);
  check(`wood ${lv.n} dig-everywhere FAILS`, d.status !== 'won', `${d.status} turn ${d.turn}`);
  check(`wood ${lv.n} no-input FAILS`, idle.status === 'lost');

  // random walks: 300 seeded trials
  let wins = 0;
  for (let trial = 0; trial < 300; trial++) {
    const rand = mulberry(1234 + lv.n * 10000 + trial);
    const s = runBot(lv, () => {
      const roll = rand();
      if (roll < 0.22) return { type: 'dig' };
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const [dx, dy] = dirs[Math.floor(rand() * 4)];
      return { type: 'step', dx, dy };
    });
    if (s.status === 'won') wins++;
  }
  console.log(`  random: ${wins}/300 wins`);
  check(`wood ${lv.n} random wins 0/300`, wins === 0, wins);
}

// ---- M4 ablation: each unsealed system is load-bearing ----
// Shallow basket: solver par rises when it binds (IX-XII).
for (const n of [9, 10, 11, 12]) {
  const lv = LEVELS[n - 1];
  const off = { ...lv, rules: { ...lv.rules, shallow: false } };
  const parOff = solve(off).par;
  console.log(`ablation wood ${n} shallow: par ${parOff} off -> ${lv.par} on (+${lv.par - parOff})`);
  check(`wood ${n} shallow basket raises par`, lv.par > parOff, `${parOff} -> ${lv.par}`);
}
// Boar: the same greedy keeper delivers far less with the boar
// walking its round (scatter-blurred scent, barred tile).
{
  const viii = LEVELS[7];
  const on = runBot(viii, greedy);
  const off = runBot({ ...viii, rules: { ...viii.rules, boar: false } }, greedy);
  console.log(`ablation VIII boar: greedy delivered ${off.delivered}/7 off -> ${on.delivered}/7 on, scatters ${on._mem.scatters}`);
  check('boar cuts greedy delivery in VIII', on.delivered < off.delivered,
    `${off.delivered} -> ${on.delivered}`);
  check('boar scatters the hound repeatedly in VIII', on._mem.scatters >= 5, on._mem.scatters);
}
// Rain: exact readings vanish for a large share of VII, and a
// keeper who waits for a true count before digging pays turns.
{
  const vii = LEVELS[6];
  const g = runBot(vii, greedy);
  console.log(`ablation VII rain: greedy vague turns ${g._mem.vagueTurns}/${g.turn}`);
  check('rain blurs a large share of VII readings', g._mem.vagueTurns >= 15, g._mem.vagueTurns);
  let s = createState(vii), waits = 0, vague = 0;
  for (const a of solve(vii).path) {
    if (a.type === 'dig') {
      let guard = 0;
      while (scent(s).vague && guard++ < 12) { s = applyAction(s, { type: 'wait' }).state; waits++; }
    }
    s = applyAction(s, a).state;
    if (scent(s).vague) vague++;
  }
  console.log(`ablation VII rain tax: cautious digger waits ${waits}, vague readings ${vague}/42, wins turn ${s.turn} vs par ${vii.par}`);
  check('waiting out rain costs turns in VII', waits >= 1 && s.status === 'won' && s.turn > vii.par,
    `waits ${waits} turn ${s.turn}`);
}

console.log(`bot: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
