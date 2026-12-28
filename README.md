# The Truffle Wood

A 3D autumn-wood scent puzzle. Walk the oak litter with keeper
and hound at golden dusk, read the hound's scent — how many
truffles lie in the tiles beside you, never which one — dig
where the count falls away, and carry every truffle home to
the cottage before the light goes.

**Play:** https://namdev-muse.github.io/truffle-wood/ — v1.0.0, twelve woods.

![The field journal over the live wood](docs/screenshots/menu-1280x720.png)

## How to play

One verb: **walk the wood**.

- **Step** with the arrow keys (or W/A/S), the compass, or a
  click on a neighbouring tile. One tile per turn.
- **Scent.** Truffles lie hidden under the leaf litter. The
  hound's count tells you how many undug truffles are in the
  eight tiles beside you — never which tile. Read two counts
  against each other and the wood narrows; when the count
  falls to zero under your boots, you may be standing on one.
- **Dig** with **D**, Space, the Dig button, or a click on your
  own tile. Digging spends a turn: a truffle goes in the
  basket, bare earth is named and the turn is gone.
- **Basket & cottage.** The basket holds fewer than the wood
  hides, so trips home are part of the route. Arriving at the
  cottage empties the basket into the store.
- **Dusk.** Bring every truffle home before the turn limit;
  the light fails as dusk nears. Rank **S/A/B** is graded on
  turns against par, the solver's shortest winning walk.
- Refusals are named and free: an oak trunk, a far click, a
  dig with a full basket, earth already dug over.
- **R** walks the wood anew, **P** pauses, **M** mutes,
  **.** waits a turn. Settings cover sound, volume, reduce
  shake and reduce flashing.

All twelve woods are open, sawtooth-paced with a rest beat
before each spike: The Cottage Clearing, Russet Hollow, The
Old Oak Stand, The Fern Ride (rest), The Two Rides, The Deep
Stand, The Rain Hollow (rest), The Boar's Round, The Long
Carry, The Storm Stand (rest), The Boarwood Deep and The
Last Light (ten truffles, par 96, dusk 130).

From Wood VII, three deeper rules join the walk, taught one
at a time and combined from X:

- **Rain fronts (VII).** Every few turns a front breaks over
  the wood for three turns and the scent drops to a vague
  word — *none, faint, strong*. The journal chip counts the
  front in, rain streaks fall over the board while it lasts,
  and digging through a shower means digging from memory.
- **The boar (VIII).** It patrols a fixed round, churned
  discs marking its path. Its tile cannot be entered, and
  stepping beside it scatters the hound — scent vague for a
  turn. Cross behind it, not before it.
- **The shallow basket (IX).** The basket holds one less, so
  the carry home comes oftener and dig order matters more:
  dig on the way back, not on the way out.

![Wood I, first scent](docs/screenshots/wood1-1280x720.png)
![Wood VI, The Deep Stand](docs/screenshots/wood6-1280x720.png)
![Wood VII, rain front falling](docs/screenshots/wood7-rain-1280x720.png)
![Wood VIII, the boar's round](docs/screenshots/wood8-boar-1280x720.png)
![Wood XII, The Last Light](docs/screenshots/wood12-1280x720.png)
![Digging where the scent falls away](docs/screenshots/wood1-mid-1280x720.png)

## Design notes

- **Deterministic sim.** Walking, scent, digging, basket,
  dusk, denials and ranks are pure in `physics.js` — no DOM,
  no randomness. A BFS solver over position / dug-mask /
  basket (reusing the real sim per step) certifies par for
  every wood; dusk is par plus a deduction allowance.
- **No oracle.** The journal shows scent, basket and dusk —
  never the truffles, never the route.
- **Bots must fail.** Greedy scent-chasing, dig-everywhere,
  random walks (0/300) and no-input all fail at dusk in
  `tests/bot.js`; only triangulation and route planning win.
- **PEAK pass (v0.5.0).** Board-filling desktop framing,
  authored keeper/hound/boar, four litter variants, moss
  apron and diorama plinth, lantern light, a directionless
  scent pulse ring, and the journal menu beside the live
  wood. Visual scorecard avg 2.5/3, no category below 2.
- **Depth, unsealed (v0.4.0).** Rain, boar and shallow basket
  bind from VII / VIII / IX and combine X–XII. Ablation in
  `tests/bot.js`: the shallow basket raises solver par by
  +18/+18/+10/+14 in IX–XII; the boar cuts the greedy bot's
  Wood VIII delivery from 6/7 to 3/7 (18 hound scatters);
  rain blurs 21 of 57 readings on the greedy line through
  VII and taxes a keeper who waits for a true count. The
  solver carries boar phase only — rain and scatter blur the
  readout, never the legal moves.

## Tech

Vanilla JavaScript + Three.js 0.160.0 (pinned CDN import map,
no build step), static files on GitHub Pages. ACES tone
mapping, soft shadows, fog for depth, procedural canvas
textures (four leaf-litter variants, moss floor, speckled
canopy, bark, thatch, basket weave), a raised diorama board
in a layered forest, the keeper's lantern and a directionless
scent pulse ring, pooled particles, falling leaves, Web
Audio synth sound. Desktop-first; portrait and ultrawide
layouts are size-swept in tests.

## Tests

```sh
npm test              # smoke + bot gates + tail check
npm run render-check  # headless Chromium: menu, play, win, loss, sizes
npm run screenshots   # refresh docs/screenshots
npm run serve         # local play on :8994
```

## License

MIT — see [LICENSE](LICENSE).
