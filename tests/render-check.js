// The Truffle Wood v1.0.0 — headless render + interaction check.
// Menu renders over the live wood, a wood starts, keys walk and
// dig, denials name themselves, pause/settings work, solver
// path wins through the public hook, dusk loss shows, and no
// console errors appear at desktop or portrait sizes.
import path from 'node:path';
import { launchGame, GAME_DIR, makeChecker } from './browser-harness.js';
import { LEVELS, solve } from '../physics.js';

const { check, summary } = makeChecker('render-check');
const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');

const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
try {
  await game.goto('?unlock=1');
  check('menu visible', await page.locator('#menu').isVisible());
  check('title treatment', (await page.locator('.title').textContent()).includes('Truffle Wood'));
  check('12 wood cards', await page.locator('.wood-card').count() === 12);
  check('12 woods open with unlock, none locked',
    await page.locator('.wood-card:not(:disabled)').count() === 12 &&
    await page.locator('.wood-card:disabled').count() === 0);
  check('live chips in menu', await page.locator('#menu-chips .chip.live').count() === 4);
  check('hook version 1.0.0',
    await page.evaluate(() => window.__truffle.version) === '1.0.0');
  await game.shot(path.join(SHOTS, 'menu-1280x720.png'));

  // settings round-trip
  await page.locator('#settings-btn').click();
  await page.waitForTimeout(350);
  check('settings opens', await page.locator('#settings').isVisible());
  check('settings controls present',
    await page.locator('#set-sound').count() === 1 &&
    await page.locator('#set-volume').count() === 1 &&
    await page.locator('#set-shake').count() === 1 &&
    await page.locator('#set-flash').count() === 1);
  await page.locator('#settings .close-btn').click();
  await page.waitForTimeout(300);

  // start wood I by card
  await page.locator('.wood-card').first().click();
  await page.waitForTimeout(700);
  check('HUD visible in play', await page.locator('#hud').isVisible());
  check('journal names wood I',
    (await page.locator('#wood-name').textContent()).includes('Cottage Clearing'));
  check('sealed rule chips in HUD',
    await page.locator('#rule-chips .chip.sealed').count() === 3);
  let st = await page.evaluate(() => window.__truffle.state());
  check('starts at cottage turn 0', st.turn === 0 && st.status === 'playing', JSON.stringify(st));
  await game.shot(path.join(SHOTS, 'wood1-1280x720.png'));

  // keyboard walk east (arrow), then dig with D
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(350);
  st = await page.evaluate(() => window.__truffle.state());
  check('arrow key walks a tile (turn 1)', st.turn === 1, JSON.stringify(st));
  await page.keyboard.press('d');
  await page.waitForTimeout(450);
  st = await page.evaluate(() => window.__truffle.state());
  check('D digs (turn 2)', st.turn === 2, JSON.stringify(st));
  check('readout names the dig result',
    /bare earth|truffle/i.test(await page.evaluate(() => window.__truffle.readout())));
  await game.shot(path.join(SHOTS, 'wood1-mid-1280x720.png'));

  // denial: walk west twice into the border oaks / cottage wall side
  await page.evaluate(() => window.__truffle.start(1));
  await page.waitForTimeout(400);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  st = await page.evaluate(() => window.__truffle.state());
  check('oak denial is free (turn still 0)', st.turn === 0, JSON.stringify(st));
  check('oak denial named',
    /oak trunk/i.test(await page.evaluate(() => window.__truffle.readout())));

  // pause / resume
  await page.keyboard.press('p');
  await page.waitForTimeout(350);
  check('pause overlay', await page.locator('#pause').isVisible());
  await page.locator('#resume-btn').click();
  await page.waitForTimeout(300);
  check('resume hides pause', !(await page.locator('#pause').isVisible()));

  // solver path wins wood I through the public action hook
  const path1 = solve(LEVELS[0]).path;
  await page.evaluate((actions) => {
    window.__truffle.start(1);
    for (const a of actions) window.__truffle.act(a);
  }, path1);
  await page.waitForTimeout(1200);
  st = await page.evaluate(() => window.__truffle.state());
  check('solver path wins wood I at par', st.status === 'won' && st.turn === LEVELS[0].par,
    JSON.stringify(st));
  check('end overlay with rank seal', await page.locator('#end').isVisible() &&
    /S|A|B/.test(await page.locator('#rank-seal').textContent()));
  await game.shot(path.join(SHOTS, 'win-1280x720.png'));

  // next wood button
  await page.locator('#next-btn').click();
  await page.waitForTimeout(600);
  st = await page.evaluate(() => window.__truffle.state());
  check('next wood starts wood II', st.level === 2 && st.status === 'playing', JSON.stringify(st));
  await game.shot(path.join(SHOTS, 'wood2-1280x720.png'));

  // dusk loss: wait out wood II
  await page.evaluate(() => {
    for (let i = 0; i < 70; i++) window.__truffle.act({ type: 'wait' });
  });
  await page.waitForTimeout(1200);
  st = await page.evaluate(() => window.__truffle.state());
  check('waiting loses at dusk', st.status === 'lost' && st.turn === LEVELS[1].dusk,
    JSON.stringify(st));
  check('loss names the shortfall',
    /still out/.test(await page.locator('#end-text').textContent()));
  await game.shot(path.join(SHOTS, 'dusk-loss-1280x720.png'));

  // deep links to woods III and VI (M2 spike)
  await game.goto('?level=3');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('deep link ?level=3 starts wood III', st.level === 3 && st.total === 6,
    JSON.stringify(st));
  await game.shot(path.join(SHOTS, 'wood3-1280x720.png'));
  await game.goto('?level=6');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('deep link ?level=6 starts wood VI, 7 truffles',
    st.level === 6 && st.total === 7 && st.status === 'playing',
    JSON.stringify(st));
  check('wood VI journal names The Deep Stand',
    (await page.locator('#wood-name').textContent()).includes('Deep Stand'));
  await game.shot(path.join(SHOTS, 'wood6-1280x720.png'));

  // deep links to the new woods VII and XII (M3 climax)
  await game.goto('?level=7');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('deep link ?level=7 starts wood VII, 6 truffles',
    st.level === 7 && st.total === 6 && st.status === 'playing',
    JSON.stringify(st));
  await game.shot(path.join(SHOTS, 'wood7-1280x720.png'));
  await game.goto('?level=12');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('deep link ?level=12 starts wood XII, 10 truffles',
    st.level === 12 && st.total === 10 && st.status === 'playing',
    JSON.stringify(st));
  check('wood XII journal names The Last Light',
    (await page.locator('#wood-name').textContent()).includes('Last Light'));
  await game.shot(path.join(SHOTS, 'wood12-1280x720.png'));

  // ---- M4: depth systems unsealed ----
  // VII rain: chip live with forecast, front breaks at turn 5,
  // scent drops to a vague word, readout names the front.
  await game.goto('?level=7');
  await page.waitForTimeout(700);
  check('wood VII rain chip live, boar/shallow sealed',
    await page.locator('#rule-chips .chip.live').count() === 1 &&
    await page.locator('#rule-chips .chip.sealed').count() === 2);
  check('rain chip forecasts the front',
    /Rain front · VII — in 5/.test(await page.locator('#rule-chips').textContent()));
  st = await page.evaluate(() => window.__truffle.state());
  check('wood VII opens dry with exact scent',
    st.rain === false && st.scent.vague === false, JSON.stringify(st));
  await page.evaluate(() => {
    for (let i = 0; i < 5; i++) window.__truffle.act({ type: 'wait' });
  });
  await page.waitForTimeout(500);
  st = await page.evaluate(() => window.__truffle.state());
  check('rain front falls at turn 5, scent vague',
    st.turn === 5 && st.rain === true && st.scent.vague === true &&
    st.scent.count === null, JSON.stringify(st));
  check('readout names the rain front',
    /rain front breaks/i.test(await page.evaluate(() => window.__truffle.readout())));
  check('scent readout shows a vague word',
    /scent/.test(await page.locator('#scent-count').textContent()));
  await game.shot(path.join(SHOTS, 'wood7-rain-1280x720.png'));
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) window.__truffle.act({ type: 'wait' });
  });
  await page.waitForTimeout(400);
  st = await page.evaluate(() => window.__truffle.state());
  check('rain passes, scent exact again',
    st.turn === 8 && st.rain === false && st.scent.vague === false, JSON.stringify(st));

  // VIII boar: chip live, patrol moves, stepping beside it
  // scatters the hound (scent vague).
  await game.goto('?level=8');
  await page.waitForTimeout(700);
  check('wood VIII boar chip live, rain known, shallow sealed',
    await page.locator('#rule-chips .chip.live').count() === 1 &&
    await page.locator('#rule-chips .chip.known').count() === 1 &&
    await page.locator('#rule-chips .chip.sealed').count() === 1);
  st = await page.evaluate(() => window.__truffle.state());
  check('boar on its round at turn 0', st.boar && st.boar.x === 3 && st.boar.y === 4,
    JSON.stringify(st.boar));
  await page.evaluate(() => {
    const path = [
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 1, dy: 0 },
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 0, dy: 1 },
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 1, dy: 0 },
      { type: 'step', dx: 0, dy: 1 },
    ];
    for (const a of path) window.__truffle.act(a);
  });
  await page.waitForTimeout(600);
  st = await page.evaluate(() => window.__truffle.state());
  check('stepping beside the boar scatters the hound',
    st.turn === 7 && st.scent.vague === true, JSON.stringify(st));
  check('readout names the scatter',
    /boar bursts/i.test(await page.evaluate(() => window.__truffle.readout())));
  await game.shot(path.join(SHOTS, 'wood8-boar-1280x720.png'));

  // IX shallow basket: capacity 2, chip live, earlier rules known.
  await game.goto('?level=9');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('wood IX shallow basket holds 2', st.capacity === 2, JSON.stringify(st));
  check('wood IX chips: shallow live, rain/boar known',
    await page.locator('#rule-chips .chip.live').count() === 1 &&
    await page.locator('#rule-chips .chip.known').count() === 2);
  check('shallow chip names its capacity',
    /Shallow basket · IX — holds 2/.test(await page.locator('#rule-chips').textContent()));

  // XII combined: all three live, basket holds 3.
  await game.goto('?level=12');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => window.__truffle.state());
  check('wood XII all rules bind, basket holds 3',
    st.rules.rain && st.rules.boar && st.rules.shallow && st.capacity === 3,
    JSON.stringify(st));
  check('wood XII all chips live',
    await page.locator('#rule-chips .chip.live').count() === 3);

  check('no console errors (desktop)', game.errors.length === 0, game.errors.join(' | '));
} finally {
  await game.close();
}

// portrait size sweep
const portrait = await launchGame({ width: 1080, height: 2340 });
try {
  await portrait.goto('?unlock=1');
  await portrait.page.waitForTimeout(600);
  check('portrait menu visible', await portrait.page.locator('#menu').isVisible());
  await portrait.shot(path.join(SHOTS, 'menu-1080x2340.png'));
  await portrait.page.locator('.wood-card').first().click({ force: true });
  await portrait.page.waitForTimeout(700);
  check('portrait HUD visible', await portrait.page.locator('#hud').isVisible());
  await portrait.shot(path.join(SHOTS, 'wood1-1080x2340.png'));
  check('no console errors (portrait)', portrait.errors.length === 0,
    portrait.errors.join(' | '));
} finally {
  await portrait.close();
}

// ultrawide size sweep
const wide = await launchGame({ width: 2560, height: 1080 });
try {
  await wide.goto('?level=2');
  await wide.page.waitForTimeout(700);
  check('ultrawide HUD visible', await wide.page.locator('#hud').isVisible());
  await wide.shot(path.join(SHOTS, 'wood2-2560x1080.png'));
  check('no console errors (ultrawide)', wide.errors.length === 0, wide.errors.join(' | '));
} finally {
  await wide.close();
}

process.exit(summary() ? 1 : 0);
