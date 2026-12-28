// The Truffle Wood v1.0.0 — capture the README/doc screenshot
// set from the local build (menu, woods I-XII, dig sequence,
// win, dusk loss, size sweep).
import path from 'node:path';
import { launchGame, GAME_DIR } from './browser-harness.js';
import { LEVELS, solve } from '../physics.js';

const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');
const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const press = async (k, ms = 320) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

try {
  await game.goto('?unlock=1');
  await page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'menu-1280x720.png'));
  await page.locator('.wood-card').first().click();
  await page.waitForTimeout(800);
  await game.shot(path.join(SHOTS, 'wood1-1280x720.png'));
  // walk toward the first scent and dig (motion sequence)
  await press('ArrowRight'); await press('ArrowRight'); await press('ArrowDown');
  await page.keyboard.press('d');
  await page.waitForTimeout(150);
  await game.shot(path.join(SHOTS, 'dig-seq-1-1280x720.png'));
  await page.waitForTimeout(300);
  await game.shot(path.join(SHOTS, 'dig-seq-2-1280x720.png'));
  await page.waitForTimeout(500);
  await game.shot(path.join(SHOTS, 'wood1-mid-1280x720.png'));
  // win wood I on the solver line
  await page.evaluate((actions) => {
    window.__truffle.start(1);
    for (const a of actions) window.__truffle.act(a);
  }, solve(LEVELS[0]).path);
  await page.waitForTimeout(1300);
  await game.shot(path.join(SHOTS, 'win-1280x720.png'));
  await page.locator('#next-btn').click();
  await page.waitForTimeout(800);
  await game.shot(path.join(SHOTS, 'wood2-1280x720.png'));
  await press('ArrowRight'); await press('ArrowRight'); await press('ArrowDown');
  await game.shot(path.join(SHOTS, 'wood2-mid-1280x720.png'));
  await game.goto('?level=3');
  await page.waitForTimeout(800);
  await game.shot(path.join(SHOTS, 'wood3-1280x720.png'));
  await press('ArrowRight'); await press('ArrowRight'); await press('ArrowDown'); await press('ArrowRight');
  await game.shot(path.join(SHOTS, 'wood3-mid-1280x720.png'));
  for (const n of [4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    await game.goto('?level=' + n);
    await page.waitForTimeout(800);
    await game.shot(path.join(SHOTS, `wood${n}-1280x720.png`));
    await press('ArrowRight'); await press('ArrowRight'); await press('ArrowDown');
    await game.shot(path.join(SHOTS, `wood${n}-mid-1280x720.png`));
  }
  // M4 depth evidence: rain front falling in VII, boar scatter in VIII
  await game.goto('?level=7');
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    for (let i = 0; i < 5; i++) window.__truffle.act({ type: 'wait' });
  });
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'wood7-rain-1280x720.png'));
  await game.goto('?level=8');
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const path = [
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 1, dy: 0 },
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 0, dy: 1 },
      { type: 'step', dx: 1, dy: 0 }, { type: 'step', dx: 1, dy: 0 },
      { type: 'step', dx: 0, dy: 1 },
    ];
    for (const a of path) window.__truffle.act(a);
  });
  await page.waitForTimeout(700);
  await game.shot(path.join(SHOTS, 'wood8-boar-1280x720.png'));
  // dusk loss
  await page.evaluate(() => {
    window.__truffle.start(1);
    for (let i = 0; i < 45; i++) window.__truffle.act({ type: 'wait' });
  });
  await page.waitForTimeout(1300);
  await game.shot(path.join(SHOTS, 'dusk-loss-1280x720.png'));
  console.log('screenshots done, errors:', game.errors.length);
  if (game.errors.length) console.error(game.errors.join('\n'));
} finally {
  await game.close();
}

const portrait = await launchGame({ width: 1080, height: 2340 });
try {
  await portrait.goto('?unlock=1');
  await portrait.page.waitForTimeout(800);
  await portrait.shot(path.join(SHOTS, 'menu-1080x2340.png'));
  await portrait.page.locator('.wood-card').first().click({ force: true });
  await portrait.page.waitForTimeout(800);
  await portrait.shot(path.join(SHOTS, 'wood1-1080x2340.png'));
  await portrait.goto('?level=12');
  await portrait.page.waitForTimeout(800);
  await portrait.shot(path.join(SHOTS, 'wood12-1080x2340.png'));
} finally {
  await portrait.close();
}

const wide = await launchGame({ width: 2560, height: 1080 });
try {
  await wide.goto('?unlock=1');
  await wide.page.waitForTimeout(800);
  await wide.shot(path.join(SHOTS, 'menu-2560x1080.png'));
  await wide.goto('?level=2');
  await wide.page.waitForTimeout(800);
  await wide.shot(path.join(SHOTS, 'wood2-2560x1080.png'));
} finally {
  await wide.close();
}
