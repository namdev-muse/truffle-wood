// The Truffle Wood v0.4.0 — pure deterministic sim.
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
// Depth systems, bound here behind per-wood rules flags.
// Sealed through M3 (shown as "?" chips, tells drawn in the
// wood); UNSEALED at M4 (v0.4.0) one at a time — rain VII,
// the boar VIII, the shallow basket IX, all three combined
// X-XII. Chips go live per wood and name the rule:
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

export const VERSION = '0.4.0';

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
    n: 7, name: 'The Rain Hollow', place: 'Rain fronts over the scent pockets',
    basket: 3, par: 42, dusk: 57,
    hint: 'Rain fronts wash the scent vague for a few turns — settle a pocket while the count reads true, and dig from memory through the shower.',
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
    rules: { rain: true, boar: false, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2]],
  },
  {
    n: 8, name: "The Boar's Round", place: 'The boar walks its round',
    basket: 3, par: 65, dusk: 88,
    hint: 'The boar patrols the broad ride — its tile is barred, and stepping beside it scatters the hound. Cross behind it, not before it.',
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
    rules: { rain: false, boar: true, shallow: false },
    rainEvery: 8, rainTurns: 3,
    boarPath: [[3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [7, 4], [6, 4], [5, 4], [4, 4]],
  },
  {
    n: 9, name: 'The Long Carry', place: 'A shallow basket, a long carry',
    basket: 3, par: 90, dusk: 122,
    hint: 'The shallow basket holds two, not three — home trips come oftener. Dig on the way back, not on the way out.',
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
    rules: { rain: false, boar: false, shallow: true },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 4], [9, 3], [9, 2]],
  },
  {
    n: 10, name: 'The Storm Stand', place: 'Rain and boar over the stands',
    basket: 3, par: 81, dusk: 110,
    hint: 'Rain, the boar and the shallow basket together — clear each stand on one visit; the light will not pay for a second crossing.',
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
    rules: { rain: true, boar: true, shallow: true },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [8, 3], [7, 3], [6, 3]],
  },
  {
    n: 11, name: 'The Boarwood Deep', place: 'The deepest litter, boar-haunted',
    basket: 4, par: 83, dusk: 113,
    hint: 'Deep litter under rain and boar — work the far edge first and let every trip home gather on the way.',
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
    rules: { rain: true, boar: true, shallow: true },
    rainEvery: 7, rainTurns: 3,
    boarPath: [[3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [7, 4], [6, 4], [5, 4], [4, 4]],
  },
  {
    n: 12, name: 'The Last Light', place: 'Every rule, one failing light',
    basket: 4, par: 96, dusk: 130,
    hint: 'The last light over the whole wood — rain, boar and shallow basket: no pocket twice, no trip home empty-handed, no dig on a guess.',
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
    rules: { rain: true, boar: true, shallow: true },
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
  // The wood opens dry (exact scent first, taught at contact);
  // the front breaks for the last rainTurns of each cycle.
  return state.turn > 0 && (state.turn % rainEvery) >= rainEvery - rainTurns;
}

// Turns until the next front breaks (0 while it is falling),
// for the journal chip forecast. Null when rain does not bind.
export function rainIn(state) {
  if (!state.level.rules.rain) return null;
  if (rainActive(state)) return 0;
  const { rainEvery, rainTurns } = state.level;
  const phase = state.turn % rainEvery;
  return (rainEvery - rainTurns) - phase;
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

// BFS solver over pos / dug-mask / basket (+ boar phase when
// the boar binds), reusing the real sim per step. Rain and
// boar-scatter only blur the scent readout — they never change
// which moves are legal — so they add no solver phase; the
// boar's patrol position does (its tile is barred), so turn
// modulo the patrol length is part of the state key. Records
// are compact (parent index + action) so the combined woods
// XI/XII certify without holding every state object.
// Omniscient by design: par is the shortest winning walk a
// keeper who knew the wood could make; dusk adds the
// deduction allowance on top. Returns { par, path } or null.
export function solve(level) {
  // Solver ignores dusk: search on a copy with dusk lifted.
  const lifted = { ...level, dusk: Number.MAX_SAFE_INTEGER };
  const parsed = parseLevel(lifted);
  const phaseLen = level.rules.boar ? level.boarPath.length : 1;
  const keyOf = (x, y, mask, basket, turn) =>
    (((mask * 8 + basket) * phaseLen + (turn % phaseLen)) * 32 + y) * 32 + x;
  // Compact node store: parallel arrays, parent + action index.
  const actions = [
    { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: -1, dy: 0 },
    { type: 'step', dx: 0, dy: 1 }, { type: 'step', dx: 0, dy: -1 },
    { type: 'dig' },
  ];
  if (level.rules.boar) actions.push({ type: 'wait' });
  const xs = [parsed.home.x], ys = [parsed.home.y];
  const masks = [0], baskets = [0], turns = [0];
  const parents = [-1], via = [-1];
  const seen = new Set([keyOf(xs[0], ys[0], 0, 0, 0)]);
  let head = 0;
  while (head < xs.length) {
    const i = head++;
    // Rebuild the sim state for this node; delivered is
    // derivable (dug minus carried), dugTiles only ever holds
    // truffle tiles on a solver line, which the mask covers.
    const cur = {
      level: lifted, parsed,
      x: xs[i], y: ys[i], turn: turns[i],
      dugMask: masks[i], dugTiles: new Set(),
      basket: baskets[i],
      delivered: popcount(masks[i]) - baskets[i],
      status: 'playing', scentLostUntil: -1, lastEvent: 'step',
    };
    for (let ai = 0; ai < actions.length; ai++) {
      const a = actions[ai];
      // Digging bare earth never shortens a winning walk.
      if (a.type === 'dig') {
        const idx = truffleIndexAt(cur, cur.x, cur.y);
        if (idx < 0 || (cur.dugMask & (1 << idx))) continue;
      }
      const { state: next, denied } = applyAction(cur, a);
      if (denied) continue;
      const k = keyOf(next.x, next.y, next.dugMask, next.basket, next.turn);
      if (seen.has(k)) continue;
      seen.add(k);
      xs.push(next.x); ys.push(next.y);
      masks.push(next.dugMask); baskets.push(next.basket);
      turns.push(next.turn); parents.push(i); via.push(ai);
      if (next.status === 'won') {
        const path = [];
        for (let j = xs.length - 1; parents[j] >= 0; j = parents[j]) {
          path.unshift(actions[via[j]]);
        }
        return { par: next.turn, path };
      }
    }
  }
  return null;
}
