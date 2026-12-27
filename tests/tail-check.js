// The Truffle Wood v0.5.0 — tail check: shipped files,
// version strings, identity hygiene.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  PASS ' + name); }
  else { failed++; console.error('  FAIL ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

for (const f of ['index.html', 'style.css', 'game.js', 'physics.js', 'README.md',
  'docs/DEVLOG.md', 'favicon.svg', 'LICENSE', 'package.json']) {
  check(`ships ${f}`, fs.existsSync(path.join(ROOT, f)));
}
const pkg = JSON.parse(read('package.json'));
check('package version 0.5.0', pkg.version === '0.5.0', pkg.version);
check('package name truffle-wood', pkg.name === 'truffle-wood');
const index = read('index.html');
check('style cache-bust 0.5.0', index.includes('style.css?v=0.5.0'));
check('game cache-bust 0.5.0', index.includes('game.js?v=0.5.0'));
check('three pinned 0.160.0', index.includes('three@0.160.0'));
check('title present', index.includes('The Truffle Wood'));
check('menu chips live (4 live, 0 sealed)',
  (index.match(/chip live/g) || []).length === 4 &&
  !(index.match(/chip sealed/g) || []).length);
check('how-to names the three rules',
  index.includes('Rain fronts') && index.includes('The boar') &&
  index.includes('shallow basket'));
check('HUD rule chips rendered per wood by game.js',
  index.includes('<div id="rule-chips"></div>'));
check('dig/wait/compass controls shipped',
  index.includes('dig-btn') && index.includes('wait-btn') &&
  index.includes('compass') && index.includes('scent-count'));
check('settings wired in markup',
  index.includes('set-sound') && index.includes('set-volume') &&
  index.includes('set-shake') && index.includes('set-flash'));
check('no version number on player screens', !/0\.\d\.0/.test(index.replace(/\?v=0\.\d\.0/g, '')));
const game = read('game.js');
check('game.js header version 0.5.0', game.includes('Truffle Wood v0.5.0'));
check('physics import cache-bust 0.5.0', game.includes('physics.js?v=0.5.0'));
check('test hook window.__truffle', game.includes('window.__truffle'));
check('ACES tone mapping', game.includes('ACESFilmicToneMapping'));
check('shadows on', game.includes('shadowMap.enabled = true'));
check('DPR capped at 2 (desktop-first)', game.includes('Math.min(devicePixelRatio, 2)'));
check('context-lost handled', game.includes('webglcontextlost'));
check('deep links supported', game.includes("params.get('level')") &&
  game.includes("params.get('unlock')"));
check('M5 litter variants + moss apron shipped',
  game.includes('litterTexes') && game.includes('mossTex'));
check('M5 scent pulse ring is directionless (centred on keeper)',
  game.includes('scentRing') && game.includes('ring.position.set(keeperPos.x'));
check('M5 lantern + rim light shipped',
  game.includes('lanternGlow') && game.includes('rim'));
const physics = read('physics.js');
check('physics header version 0.5.0', physics.includes('Truffle Wood v0.5.0'));
check('physics VERSION 0.5.0', physics.includes("VERSION = '0.5.0'"));
check('sim has no DOM', !physics.includes('document.') && !physics.includes('window.'));
check('sim has no Math.random', !physics.includes('Math.random'));
check('depth systems bound in sim',
  physics.includes('rules.rain') && physics.includes('rules.boar') &&
  physics.includes('rules.shallow'));
check('systems unsealed at M4 (live rules in woods VII-XII)',
  (physics.match(/rules: \{[^}]*true/g) || []).length === 6);
const css = read('style.css');
check('style header version 0.5.0', css.includes('Truffle Wood v0.5.0'));
check('no neon palette words in player files',
  !/neon/i.test(index + css));
console.log(`tail-check: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
