# The Truffle Wood — devlog

## v0.1.0 — M1 core, three woods (2026-12-27)

Game #71, the first 3D game of its loop, built locally by the
chain from The Lamplighter's Round finale; deployment and the
live FUN playtest belong to the sprint's first milestone run.

**The verb:** walk the wood. Keeper and hound cross a grid of
autumn leaf litter between oaks; truffles lie hidden, and the
hound's scent count reports how many undug truffles sit in
the eight neighbouring tiles — never which one. Digging (D)
spends a turn, the basket holds fewer than the wood hides,
the cottage empties it on arrival, and dusk is a turn limit
with the light visibly failing.

**Woods I–III**, solver-certified (BFS over pos/dug-mask/
basket reusing the real sim): The Cottage Clearing (3
truffles, basket 2, par 23, dusk 40), Russet Hollow (5,
basket 2, par 45, dusk 60), The Old Oak Stand (6, basket 3,
par 46, dusk 62). Par is omniscient; dusk adds the deduction
allowance, and rank S sits a little above par for the same
reason.

**Bot gates:** greedy scent-chasing (sweep + dig-on-scent-drop,
no triangulation), dig-everywhere, random (0/300 per wood)
and no-input all lose at dusk in every wood. The scent count
rewards reading two counts against each other, not chasing
the nearest number.

**Depth systems, sealed:** rain front (scent drops to vague
for a few turns), the boar (patrol, blocked tile, stepping
beside it scatters the hound) and the shallow basket
(capacity −1) are bound in `physics.js` behind per-wood
rules flags and smoke-tested, shown in the journal as "?"
chips with tells drawn in the wood (cloud bank, boar at its
wallow, spare basket on the cottage step). Unsealing is
planned for VII / VIII / IX, combined X–XII.

**Identity:** golden-dusk oak wood — moss green, russet and
amber litter, bark brown; a cream field journal with stitched
leather tabs over the live animated wood; keeper (hat, scarf,
spade, back basket that fills) and hound (sniff, tail beat
scaled by scent) authored from primitives; cottage with lit
window, falling leaves, dig dirt bursts, scent puffs. Zero
neon, no stock UI.

**Tests at M1:** smoke (sim, denials, solver, depth systems),
bot gates, tail check, headless render check (menu, play,
win, dusk loss, portrait + ultrawide sweeps) and a screenshot
set — all local; live verification pending deploy.
