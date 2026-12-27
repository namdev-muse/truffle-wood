# The Truffle Wood — devlog

## v0.3.0 — M3, twelve woods (2026-12-28)

The full journal is open. Woods VII–XII join, sawtooth-paced
(rest beat before each spike) and laid out for the sealed
depth rules they will teach: **The Rain Hollow** (rest —
6 truffles in scent pockets, basket 3, par 42, dusk 57),
**The Boar's Round** (a broad patrol ride across the wood;
7, basket 3, par 65, dusk 88), **The Long Carry** (far
litter, long trips home; 8, basket 3, par 72, dusk 97),
**The Storm Stand** (rest — walls within walls; 7, basket 3,
par 63, dusk 85), **The Boarwood Deep** (9, basket 4,
par 73, dusk 99) and **The Last Light** (climax — 10
truffles, basket 4, par 82, dusk 111). Boar patrols in the
new woods step tile-to-tile (ping-pong rounds, no teleport)
and never sit on a truffle. The Rain Hollow's first layout
let the greedy scent-chaser win at turn 55; its truffles were
re-pocketed so scent-drop digging fails there too.

All twelve woods are solver-certified; greedy scent-chasing,
dig-everywhere, random (0/300) and no-input bots lose at dusk
in every wood (greedy closest in VI at 6/7, VIII/X at 6/7,
XII at 8/10). Depth rules stay sealed — unsealing is M4
(rain VII, boar VIII, shallow basket IX, combined X–XII),
which will re-certify par/dusk with the systems binding. A
baseline visual scorecard was scored on active-play captures
this milestone; the known gaps (board small in frame, keeper
under canopies, repeated litter texture, dark/small boar)
are the M5 PEAK pass list.

## v0.2.0 — M2, six woods (2026-12-28)

Woods IV–VI join the journal, sawtooth-paced after the Old
Oak Stand spike: **The Fern Ride** (rest — 5 truffles,
basket 3, par 37, dusk 52), **The Two Rides** (build — an
oak wall splits the wood, choose a ride and commit; 7,
basket 3, par 53, dusk 70) and **The Deep Stand** (spike —
settle the far scent first and dig your way home; 7,
basket 3, par 59, dusk 80). All solver-certified; greedy
scent-chasing, dig-everywhere, random (0/300) and no-input
bots lose at dusk in every wood, greedy reaching 6/7 in VI.

The sealed depth tells are plainer: the rain cloud bank
hangs nearer, lower and darker the deeper the wood, with
rain streaks under it from IV on; the boar roots in a
churned wallow ringed with bracken; a full-size basket now
stands beside the shallow spare on the cottage step. Also
fixed: the sealed boar's wallow tile sat exactly on a hidden
truffle in Woods I–III — a tell must never be an oracle, and
a smoke check now guards it. The journal's basket row reads
"In basket" against "X of N home". The Three.js import map
moved from jsdelivr to unpkg (same pinned 0.160.0): jsdelivr
bot-walls this network (403 challenge page), which left the
live menu card-less with dead buttons in the playtest
browser; unpkg serves the module cleanly.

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
