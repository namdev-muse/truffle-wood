# The Truffle Wood — devlog

## v1.0.0 — M6, release (2026-12-28)

Release-only bump from the playtested v0.5.0 build: no
gameplay, feel or UI code changes. Twelve solver-certified
woods, rain/boar/shallow-basket depth systems binding in
VII–XII, PEAK visual scorecard avg 2.5/3 with no category
below 2 (hero/world/lighting/UI 3). One-strategy bots lose
all twelve woods; greedy delivers only 3/10 in The Last
Light. Final live playthrough gates the v1.0.0 tag.

## v0.5.0 — M5, the PEAK pass (2026-12-28)

Graphics and menu max-out, no sim changes. **Framing:** the
board now fills the frame height on desktop (it sat at a
third of screen width at 1920), shifted right of a narrower
journal card; portrait fit re-derived so XII still fits.
Interior oaks grew tall trunks and tight canopies, south
border oaks lean out of the sightline — the keeper is no
longer lost under foliage. **Heroes:** keeper and hound
scaled up and authored further (lantern in hand with a warm
light pool that grows toward dusk, scarf tail, hat band,
brass buttons; cream chest/socks/tail-tip on the hound, heel
offset so she reads beside him, not behind). The boar is a
shade paler with a pale snout disc, eyes, dark bristle ridge
and flank band — it reads against shadow now. **World:** the
clearing sits on a raised earth-and-timber plinth in a mossy
apron (the old red litter apron swallowed the board), two
layered forest rings, low sun glow sinking as dusk deepens,
chimney smoke, woodpile and step stones at the cottage.
**Materials:** four leaf-litter variants with veins and
acorns so neighbouring tiles never repeat, speckled canopy
texture, woven basket texture, bark/thatch as before.
**Feedback:** a directionless scent pulse ring centred on
the keeper (reach and brightness are the count, never a
direction — still no oracle), bigger dig bursts, leaf-sprite
falling leaves (square points read as confetti), dusk
vignette. **Menu:** the journal cover sits left and the live
wood — keeper, hound, boar and all — plays beside it;
stitched inner border, ruled cover flourishes, card hover
lift. Scorecard on active-play captures: art 3, hero 3,
obstacles 2, rewards 2, world 3, materials 2, lighting 3,
VFX 2, UI 3, performance 2 — avg 2.5, none below 2 (M3
baseline was 1.8). The M6 gate now hinges on the final live
playthrough.

## v0.4.0 — M4, the depth rules unsealed (2026-12-28)

The three sealed rules now bind, taught one at a time.
**Rain fronts (VII, The Rain Hollow):** the wood opens dry so
exact scent is taught first, then a front breaks for the last
three turns of each cycle — scent drops to *none / faint /
strong*, rain streaks fall over the board, the journal chip
counts the front in (`Rain front · VII — in 5`, then
`— falling`), and the readout names the front breaking and
passing. **The boar (VIII, The Boar's Round):** it patrols
its round facing its next tile, churned discs telegraph the
path, its tile is barred by name, and stepping beside it
scatters the hound (scent vague a turn). **The shallow basket
(IX, The Long Carry):** capacity one less, chip naming what
it holds. From **X (The Storm Stand)** all three bind
together through XI and XII. Chips now have three states —
live (binds here), known (taught, resting here), sealed
(? until taught) — and each teaching wood's hint names its
rule in one line.

Pars re-certified with the systems binding. Rain and scatter
only blur the readout, so the solver carries boar phase
alone (the old rain×scatter phase key OOM'd on XI/XII; the
compact solver certifies XII in ~4s). The shallow basket is
the par-mover: IX 72→90, X 63→81, XI 73→83, XII 82→96, dusk
scaled at the established ~1.35× par (122/110/113/130);
VII 42/57 and VIII 65/88 stand. Sawtooth holds: VII rest <
VI < VIII < IX spike, X rest, XII climax.

**Ablation (tests/bot.js):** shallow par deltas above; the
boar cuts greedy delivery in VIII from 6/7 (boar off) to 3/7
with 18 scatters; rain blurs 21/57 greedy readings in VII
and 15/42 on the optimal line, and a keeper who waits for a
true count before digging pays +6 turns there (48 vs par 42). One-strategy bots still fail everywhere:
greedy delivers 3/6 VII, 3/7 VIII, 6/8 IX, 2/7 X, 0/9 XI,
3/10 XII; dig-everywhere, random (0/300) and no-input lose
at dusk in all twelve.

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
