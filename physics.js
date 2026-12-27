// The Truffle Wood v0.3.0 — pure deterministic sim.
// No DOM, no randomness: walking, scent, digging, basket,
// dusk, named denials and ranks live here; the browser only
// animates them.
//
// One verb: WALK THE WOOD. Keeper and hound cross a grid of
// leaf litter between oaks; truffles lie hidden under the
// litter. The hound's scent readout counts undug truffles in
// the 8 neighbouring tiles — it says how many are near, never
// which tile (no oracle). Digging the tile you stand on (D)
// costs a turn: a truffle goes in the basket, bare earth is
// named and the turn is spent. The basket holds fewer than
// the wood hides, so trips home to the cottage (which empties
// the basket on arrival) are part of the route. Win: every
// truffle delivered home before dusk (a turn limit); the
// light fails as dusk nears. Rank S/A/B is deterministic on
// turns against par, the BFS solver's shortest winning walk
// (tests/bot.js). Every refusal is named and free: an oak
// trunk, a far click, a dig with a full basket, a tile
// already dug over.
//
// Depth systems, bound here behind per-wood rules flags and
// SEALED through M2 (shown as "?" chips, tells drawn in the wood:
// a rain-dark cloud bank, the boar at its wallow, a shallow
// basket on the cottage step). They unseal one at a time —
// rain VII, the boar VIII, the shallow basket IX, all three
// combined X-XII (M4):
//   rain    — every N turns a rain front washes the scent
//             out for a few turns: the readout drops to vague
//             ("faint" / "strong") instead of a count.
//   boar    — patrols a fixed round; its tile cannot be
//             entered, and stepping beside it scatters the
//             hound: scent is lost for the next turn.
//   shallow — the basket's effective capacity is one less,
//             so home trips come oftener.
// Systems interact: rain punishes dithering, the boar punishes
// the direct line, the shallow basket punishes both. The
// journal shows scent, basket and dusk — never the truffles.

export const VERSION = '0.3.0';

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII',
  'VIII', 'IX', 'X', 'XI', 'XII'];

// Map legend: '#' oak trunk / root wall, '.' leaf litter,
// 'C' cottage (start, basket empties, home), 'T' hidden
// truffle under litter (walkable, drawn as plain litter).
// par/dusk are solver-certified in tests/bot.js; dusk is par
// plus a deduction allowance for triangulating by scent.
export const LEVELS = [
  {
    n: 1, name: 'The Cottage Clearing', place: 'Golden dusk, first scent',
    basket: 2, par: 23, dusk: 40,
    hint: 'Walk with the arrow keys or click a neighbouring tile. The hound counts truffles beside you — dig (D) where the count falls away.',
    map: [
      '########',
      '#C..#..#',
      '#...T..#',
      '#.T....#',
      '#....T.#',
      '########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 9, rainTurns: 3,
    boarPath: [[6, 1], [6, 2], [6, 3], [6, 4]],
  },
  {
    n: 2, name: 'Russet Hollow', place: 'Deeper litter, longer shadows',
    basket: 2, par: 45, dusk: 60,
    hint: 'The basket holds two of five — plan the trips home as part of the route, not an afterthought.',
    map: [
      '#########',
      '#C..#..T#',
      '#..T....#',
      '#.##.#..#',
      '#...T.T.#',
      '#T......#',
      '#########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 9, rainTurns: 3,
    boarPath: [[7, 2], [7, 3], [7, 4], [7, 5], [6, 5]],
  },
  {
    n: 3, name: 'The Old Oak Stand', place: 'Six truffles, one failing light',
    basket: 3, par: 46, dusk: 62,
    hint: 'Nearest scent first is a trap here — read two counts against each other before you spend a dig.',
    map: [
      '##########',
      '#C...#..T#',
      '#..T.....#',
      '#.##..##.#',
      '#....T...#',
      '#T...#T..#',
      '#...T....#',
      '##########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[8, 2], [8, 3], [8, 4], [8, 5], [8, 6]],
  },
  {
    n: 4, name: 'The Fern Ride', place: 'A quieter ride, deep fern',
    basket: 3, par: 37, dusk: 52,
    hint: 'A rest after the Old Oak Stand — follow a falling count, and let the basket fill before you turn for home.',
    map: [
      '#########',
      '#C......#',
      '#.##.T..#',
      '#..T....#',
      '#....##.#',
      '#.T...T.#',
      '#....T..#',
      '#########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6], [6, 6]],
  },
  {
    n: 5, name: 'The Two Rides', place: 'One oak wall, two ways round',
    basket: 3, par: 53, dusk: 70,
    hint: 'An oak wall splits this wood — choose a ride and commit; crossing back and forth eats the light.',
    map: [
      '##########',
      '#CT..#..T#',
      '#..T.#...#',
      '#....#T#.#',
      '#.##.....#',
      '#T...##T.#',
      '#...T....#',
      '##########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [7, 6]],
  },
  {
    n: 6, name: 'The Deep Stand', place: 'Seven truffles, the light going',
    basket: 3, par: 59, dusk: 80,
    hint: 'The deep stand: settle the far scent first while the basket is empty, and dig your way home.',
    map: [
      '###########',
      '#C...#...T#',
      '#..T....#.#',
      '#.##.T....#',
      '#....##T#.#',
      '#T......#.#',
      '#..T.#.T..#',
      '#.........#',
      '###########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[9, 2], [9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [8, 7]],
  },
  {
    n: 7, name: 'The Rain Hollow', place: 'A bowl of pockets, cloud overhead',
    basket: 3, par: 42, dusk: 57,
    hint: 'The hollow holds its scent in pockets — settle one pocket clean before you cross to the next.',
    map: [
      '##########',
      '#C...T...#',
      '#..##....#',
      '#.T....T.#',
      '#...T##..#',
      '#..T.....#',
      '#......T.#',
      '##########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2]],
  },
  {
    n: 8, name: "The Boar's Round", place: 'A broad ride, churned earth',
    basket: 3, par: 65, dusk: 88,
    hint: 'A broad ride crosses this wood — read the scent from both banks before you commit to the far side.',
    map: [
      '###########',
      '#C...#...T#',
      '#..T...T..#',
      '#.##...##.#',
      '#.........#',
      '#..T.#.T..#',
      '#....#...T#',
      '#T........#',
      '###########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [7, 4], [6, 4], [5, 4], [4, 4]],
  },
  {
    n: 9, name: 'The Long Carry', place: 'Far litter, a long walk home',
    basket: 3, par: 72, dusk: 97,
    hint: 'The far litter is a long carry from the store — count your trips home before you dig, not after.',
    map: [
      '###########',
      '#C........#',
      '#.##..T...#',
      '#....#..T.#',
      '#..T....#.#',
      '#.##..T...#',
      '#T....#..T#',
      '#...T...T.#',
      '###########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 4], [9, 3], [9, 2]],
  },
  {
    n: 10, name: 'The Storm Stand', place: 'Oak walls under a darkening sky',
    basket: 3, par: 63, dusk: 85,
    hint: 'Walls within walls — clear each stand on one visit; the light will not pay for a second crossing.',
    map: [
      '###########',
      '#C..#....T#',
      '#..T..##..#',
      '#.##......#',
      '#....T.##.#',
      '#.##....T.#',
      '#T...#....#',
      '#...T...T.#',
      '###########',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [8, 3], [7, 3], [6, 3]],
  },
  {
    n: 11, name: 'The Boarwood Deep', place: 'The deepest litter in the wood',
    basket: 4, par: 73, dusk: 99,
    hint: 'Deep litter, many pockets — work the far edge first and let every trip home gather on the way.',
    map: [
      '############',
      '#C....#...T#',
      '#..T.......#',
      '#.##..##.T.#',
      '#........T.#',
      '#.T.##...#.#',
      '#....#..T..#',
      '#T......#T.#',
      '#...T......#',
      '############',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [7, 4], [6, 4], [5, 4], [4, 4]],
  },
  {
    n: 12, name: 'The Last Light', place: 'Every pocket, one failing light',
    basket: 4, par: 82, dusk: 111,
    hint: 'The last light over the whole wood — no pocket twice, no trip home empty-handed, no dig on a guess.',
    map: [
      '############',
      '#C...#....T#',
      '#..T....#..#',
      '#.##.T.....#',
      '#......##T.#',
      '#T..#......#',
      '#...#..T.#.#',
      '#.T....#..T#',
      '#....T....T#',
      '############',
    ],
    rules: { rain: false, boar: false, shallow: false },
    rainEvery: 6, rainTurns: 3,
    boarPath: [[3, 4], [4, 4], [5, 4], [6, 4], [6, 5], [6, 6], [5, 6], [5, 5], [5, 4], [4, 4]],
  },

];

export function parseLevel(level) {
  const walls = new Set();
  const truffles = [];
  let home = null;
  const h = level.map.length;
  const w = level.map[0].length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = level.map[y][x];
      if (c === '#') walls.add(x + ',' + y);
      else if (c === 'C') home = { x, y };
      else if (c === 'T') truffles.push({ x, y });
    }
  }
  return { w, h, walls, truffles, home };
}

export function capacity(level) {
  return Math.max(1, level.basket - (level.rules.shallow ? 1 : 0));
}

export function createState(level) {
  const parsed = parseLevel(level);
  return {
    level, parsed,
    x: parsed.home.x, y: parsed.home.y,
    turn: 0, dugMask: 0, dugTiles: new Set(),
    basket: 0, delivered: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    scentLostUntil: -1, // boar scatter: scent vague while turn <= this
    lastEvent: 'start',
  };
}

export function cloneState(s) {
  return {
    ...s,
    dugTiles: new Set(s.dugTiles),
  };
}

export function truffleIndexAt(state, x, y) {
  return state.parsed.truffles.findIndex((t) => t.x === x && t.y === y);
}

export function isWall(state, x, y) {
  return x < 0 || y < 0 || x >= state.parsed.w || y >= state.parsed.h ||
    state.parsed.walls.has(x + ',' + y);
}

export function boarPos(state) {
  const path = state.level.boarPath;
  if (!path || !path.length) return null;
  const [x, y] = path[state.turn % path.length];
  return { x, y };
}

export function rainActive(state) {
  if (!state.level.rules.rain) return false;
  const { rainEvery, rainTurns } = state.level;
  return state.turn > 0 && (state.turn % rainEvery) < rainTurns;
}

// Scent: undug truffles in the 8 neighbouring tiles. Exact
// count normally; vague under rain or after a boar scatter.
export function scent(state) {
  let count = 0;
  for (let i = 0; i < state.parsed.truffles.length; i++) {
    if (state.dugMask & (1 << i)) continue;
    const t = state.parsed.truffles[i];
    if (Math.abs(t.x - state.x) <= 1 && Math.abs(t.y - state.y) <= 1 &&
        !(t.x === state.x && t.y === state.y)) count++;
  }
  const vague = rainActive(state) || state.turn <= state.scentLostUntil;
  if (!vague) return { count, vague: false, label: String(count) };
  const label = count === 0 ? 'none' : count === 1 ? 'faint' : 'strong';
  return { count: null, vague: true, label };
}

function finishTurn(s, events) {
  const total = s.parsed.truffles.length;
  const atHome = s.x === s.parsed.home.x && s.y === s.parsed.home.y;
  if (s.delivered >= total && atHome) {
    s.status = 'won';
    events.push({ type: 'won', turns: s.turn });
    return;
  }
  if (s.turn >= s.level.dusk) {
    s.status = 'lost';
    events.push({
      type: 'lost',
      undelivered: total - s.delivered,
      inBasket: s.basket,
      undug: total - popcount(s.dugMask),
    });
  }
}

export function popcount(n) {
  let c = 0;
  while (n) { n &= n - 1; c++; }
  return c;
}

// Apply one action. Returns { state, events, denied }.
// Denials are named and free (no turn spent, state unchanged
// apart from lastEvent). Actions:
//   {type:'step', dx, dy} | {type:'dig'} | {type:'wait'}
export function applyAction(state, action) {
  const events = [];
  if (state.status !== 'playing') {
    return { state, events, denied: 'The round is over — walk it anew (R).' };
  }
  const s = cloneState(state);

  if (action.type === 'step') {
    const { dx, dy } = action;
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      return { state, events, denied: 'One tile at a time — the hound sets the pace.' };
    }
    const nx = s.x + dx;
    const ny = s.y + dy;
    if (isWall(s, nx, ny)) {
      return { state, events, denied: 'An oak trunk bars the way.' };
    }
    if (s.level.rules.boar) {
      const b = boarPos(s);
      if (b && b.x === nx && b.y === ny) {
        return { state, events, denied: 'The boar holds that tile — go round.' };
      }
    }
    s.x = nx; s.y = ny; s.turn++;
    s.lastEvent = 'step';
    events.push({ type: 'step', x: nx, y: ny });
    // Home empties the basket.
    if (nx === s.parsed.home.x && ny === s.parsed.home.y && s.basket > 0) {
      s.delivered += s.basket;
      events.push({ type: 'delivered', count: s.basket, delivered: s.delivered });
      s.basket = 0;
      s.lastEvent = 'delivered';
    }
    // Boar scatter: stepping beside the boar (its position
    // after the turn ticks) loses the scent next turn.
    if (s.level.rules.boar) {
      const b = boarPos(s);
      if (b && Math.abs(b.x - s.x) <= 1 && Math.abs(b.y - s.y) <= 1) {
        s.scentLostUntil = s.turn + 1;
        events.push({ type: 'scatter', x: b.x, y: b.y });
        s.lastEvent = 'scatter';
      }
    }
    finishTurn(s, events);
    return { state: s, events, denied: null };
  }

  if (action.type === 'dig') {
    const key = s.x + ',' + s.y;
    if (s.x === s.parsed.home.x && s.y === s.parsed.home.y) {
      return { state, events, denied: 'No truffles under the cottage step.' };
    }
    if (s.basket >= capacity(s.level)) {
      return {
        state, events,
        denied: 'The basket is full — carry them home to the cottage first.',
      };
    }
    if (s.dugTiles.has(key)) {
      return { state, events, denied: 'That earth is already dug over.' };
    }
    s.turn++;
    s.dugTiles.add(key);
    const idx = truffleIndexAt(s, s.x, s.y);
    if (idx >= 0 && !(s.dugMask & (1 << idx))) {
      s.dugMask |= (1 << idx);
      s.basket++;
      s.lastEvent = 'truffle';
      events.push({ type: 'truffle', x: s.x, y: s.y, basket: s.basket });
    } else {
      s.lastEvent = 'empty';
      events.push({ type: 'empty', x: s.x, y: s.y });
    }
    finishTurn(s, events);
    return { state: s, events, denied: null };
  }

  if (action.type === 'wait') {
    s.turn++;
    s.lastEvent = 'wait';
    events.push({ type: 'wait' });
    finishTurn(s, events);
    return { state: s, events, denied: null };
  }

  return { state, events, denied: 'The hound tilts her head.' };
}

// Par is omniscient; a keeper reading scent needs deduction
// turns on top, so S sits a little above par.
export function rankFor(level, turns) {
  if (turns <= level.par + Math.ceil(level.par * 0.15)) return 'S';
  if (turns <= level.par + Math.ceil(level.par * 0.30)) return 'A';
  return 'B';
}

// BFS solver over pos / dug-mask / basket (+ system phase
// when depth rules bind), reusing the real sim per step.
// Omniscient by design: par is the shortest winning walk a
// keeper who knew the wood could make; dusk adds the
// deduction allowance on top. Returns { par, path } or null.
export function solve(level) {
  const start = createState(level);
  const phaseOf = (s) => {
    let p = 0;
    if (level.rules.rain) p = p * level.rainEvery + (s.turn % level.rainEvery);
    if (level.rules.boar) {
      p = p * level.boarPath.length + (s.turn % level.boarPath.length);
      p = p * 2 + (s.turn <= s.scentLostUntil ? 1 : 0);
    }
    return p;
  };
  const keyOf = (s) =>
    [s.x, s.y, s.dugMask, s.basket, phaseOf(s)].join('|');
  // Solver ignores dusk: search on a copy with dusk lifted.
  const lifted = { ...level, dusk: Number.MAX_SAFE_INTEGER };
  const startL = createState(lifted);
  const seen = new Map([[keyOf(startL), null]]);
  const queue = [startL];
  const actions = [
    { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: -1, dy: 0 },
    { type: 'step', dx: 0, dy: 1 }, { type: 'step', dx: 0, dy: -1 },
    { type: 'dig' },
  ];
  if (level.rules.rain || level.rules.boar) actions.push({ type: 'wait' });
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const a of actions) {
      // Digging bare earth never shortens a winning walk.
      if (a.type === 'dig') {
        const idx = truffleIndexAt(cur, cur.x, cur.y);
        if (idx < 0 || (cur.dugMask & (1 << idx))) continue;
      }
      const { state: next, denied } = applyAction(cur, a);
      if (denied) continue;
      const k = keyOf(next);
      if (seen.has(k)) continue;
      seen.set(k, { prev: keyOf(cur), action: a, state: next });
      if (next.status === 'won') {
        const path = [];
        let kk = k;
        while (seen.get(kk)) {
          path.unshift(seen.get(kk).action);
          kk = seen.get(kk).prev;
        }
        return { par: next.turn, path };
      }
      queue.push(next);
    }
  }
  return null;
}
