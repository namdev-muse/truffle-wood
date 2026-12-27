# The Truffle Wood

A 3D autumn-wood scent puzzle. Walk the oak litter with keeper
and hound at golden dusk, read the hound's scent — how many
truffles lie in the tiles beside you, never which one — dig
where the count falls away, and carry every truffle home to
the cottage before the light goes.

**Play:** https://namdev-muse.github.io/truffle-wood/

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

All twelve woods are open in v0.3.0, sawtooth-paced with a
rest beat before each spike: The Cottage Clearing, Russet
Hollow, The Old Oak Stand, The Fern Ride (rest), The Two
Rides, The Deep Stand, The Rain Hollow (rest), The Boar's
Round, The Long Carry, The Storm Stand (rest), The Boarwood
Deep and The Last Light (ten truffles, par 82, dusk 111).
The journal's sealed chips (VII, VIII, IX, X–XII) mark deeper
rules whose tells are already in the wood and plainer the
deeper you walk: a rain-dark cloud bank hanging nearer over
the back oaks, a boar at its churned wallow, a shallow spare
basket beside a full-size one on the cottage step. The new
woods are laid out for those rules — scent pockets in the
Rain Hollow, a broad patrol ride in the Boar's Round, far
litter and long carries in the Long Carry — but the rules
themselves stay sealed until they are taught one at a time.

![Wood I, first scent](docs/screenshots/wood1-1280x720.png)
![Wood VI, The Deep Stand](docs/screenshots/wood6-1280x720.png)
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
- **Depth, sealed.** Rain fronts (scent turns vague), the
  boar (patrol, blocked tile, scattered hound) and the
  shallow basket are bound in the sim and smoke-tested, but
  sealed in the UI through M3. They unseal one at a time later in
  the sprint (VII / VIII / IX, combined X–XII).

## Tech

Vanilla JavaScript + Three.js 0.160.0 (pinned CDN import map,
no build step), static files on GitHub Pages. ACES tone
mapping, soft shadows, fog for depth, procedural canvas
textures (leaf litter, bark, thatch), pooled particles,
falling leaves, Web Audio synth sound. Desktop-first;
portrait and ultrawide layouts are size-swept in tests.

## Tests

```sh
npm test              # smoke + bot gates + tail check
npm run render-check  # headless Chromium: menu, play, win, loss, sizes
npm run screenshots   # refresh docs/screenshots
npm run serve         # local play on :8994
```

## License

MIT — see [LICENSE](LICENSE).
