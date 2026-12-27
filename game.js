// The Truffle Wood v0.5.0 — 3D autumn-wood scent puzzle.
// Three.js 0.160.0, vanilla, no build step. The sim lives in
// physics.js (pure, deterministic); this file renders the
// golden-dusk oak wood, the keeper and hound, and the
// field-journal UI, and turns discrete taps into sim actions.
import * as THREE from 'three';
import {
  VERSION, LEVELS, ROMAN, createState, applyAction, scent,
  capacity, rankFor, boarPos, rainActive, rainIn,
} from './physics.js?v=0.5.0';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const unlockAll = params.get('unlock') === '1';

// ---------- save ----------
const SAVE_KEY = 'truffle-wood-save-v1';
let save = { unlocked: 3, ranks: {}, settings: { sound: true, volume: 70, shake: false, flash: false } };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* fresh journal */ }
save.unlocked = Math.max(3, save.unlocked || 3);
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

// ---------- audio (Web Audio synth, no assets) ----------
let audioCtx = null;
function audio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { return null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type = 'sine', gain = 0.16, slide = 0) {
  if (!save.settings.sound) return;
  const ctx = audio(); if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  const vol = gain * (save.settings.volume / 100);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function rustle(dur = 0.12, gain = 0.1, freq = 900) {
  if (!save.settings.sound) return;
  const ctx = audio(); if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.value = gain * (save.settings.volume / 100);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}
const sfx = {
  tick: () => tone(660, 0.05, 'triangle', 0.05),
  step: () => rustle(0.1, 0.07, 700 + Math.random() * 300),
  dig: () => { rustle(0.22, 0.16, 380); tone(90, 0.18, 'sine', 0.14, -30); },
  empty: () => { rustle(0.18, 0.1, 500); tone(160, 0.16, 'triangle', 0.08, -50); },
  truffle: () => { tone(880, 0.14, 'sine', 0.14); setTimeout(() => tone(1318, 0.22, 'sine', 0.13), 90); },
  delivered: () => { tone(587, 0.16, 'triangle', 0.13); setTimeout(() => tone(880, 0.24, 'triangle', 0.13), 110); },
  denied: () => tone(196, 0.16, 'triangle', 0.1, -40),
  rain: () => { rustle(0.7, 0.12, 1600); },
  scatter: () => { rustle(0.3, 0.18, 300); tone(130, 0.3, 'sawtooth', 0.06, 60); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.14), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.12), i * 180)),
};

// ---------- renderer / scene ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe8b877);
scene.fog = new THREE.Fog(0xe0a869, 26, 62);

const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140);
let camTarget = new THREE.Vector3(0, 0, 0);
let camDist = 17;
let trauma = 0;
function addTrauma(n) {
  if (save.settings.shake) n *= 0.25;
  trauma = Math.min(1, trauma + n);
}

const hemi = new THREE.HemisphereLight(0xffe3b3, 0x4c5a38, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc98a, 2.1);
sun.position.set(-14, 18, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
sun.shadow.bias = -0.0006;
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9db8d8, 0.35);
fill.position.set(12, 10, -10);
scene.add(fill);
// low amber rim from behind the back oaks, so keeper, hound
// and boar separate from the litter in a still frame
const rim = new THREE.DirectionalLight(0xffb45e, 0.85);
rim.position.set(-6, 5, -14);
scene.add(rim);
const cottageGlow = new THREE.PointLight(0xffb45e, 12, 9, 1.8);
scene.add(cottageGlow);
// the keeper's lantern: a small warm pool that follows him
// and matters more as dusk deepens
const lanternGlow = new THREE.PointLight(0xffc46b, 3.5, 5.5, 1.9);
scene.add(lanternGlow);

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let paused = false;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); paused = true; });
canvas.addEventListener('webglcontextrestored', () => { paused = false; });

// ---------- materials / textures ----------
function canvasTexture(draw, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// Four litter variants so neighbouring tiles never repeat the
// same leaf pattern (M3 scorecard: materials 1). Each variant
// leans a different way: russet, amber, moss-flecked, deep.
function makeLitter(base, cols, flecks) {
  return canvasTexture((g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < flecks; i++) {
      g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.save();
      g.translate(rnd() * s, rnd() * s);
      g.rotate(rnd() * Math.PI);
      g.beginPath();
      g.ellipse(0, 0, 3 + rnd() * 7, 2 + rnd() * 4, 0, 0, Math.PI * 2);
      g.fill();
      // leaf vein
      g.strokeStyle = 'rgba(46,32,18,0.35)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke();
      g.restore();
    }
    // acorns and pale flecks
    for (let i = 0; i < 26; i++) {
      g.fillStyle = rnd() > 0.5 ? '#c9a86b' : '#e8dcc0';
      g.beginPath();
      g.ellipse(rnd() * s, rnd() * s, 2.2, 3.2, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
}
const litterTexes = [
  makeLitter('#6d5a33', ['#8a6a35', '#a44a24', '#c47a2e', '#7e5a2c', '#b85c2e'], 900),
  makeLitter('#715631', ['#b87a34', '#c47a2e', '#a44a24', '#8a6a35', '#d98e32'], 820),
  makeLitter('#655a34', ['#6d6a38', '#7a7a3a', '#a44a24', '#8a6a35', '#5c6238'], 860),
  makeLitter('#5e4630', ['#7e5a2c', '#8a4a28', '#6d5a33', '#b85c2e', '#54402a'], 940),
];
const litterTex = litterTexes[0];
// Mossy woodland floor for the apron beyond the board: muted
// green-brown so the played litter reads as the lit clearing.
const mossTex = canvasTexture((g, s) => {
  g.fillStyle = '#4a5230'; g.fillRect(0, 0, s, s);
  const cols = ['#556038', '#3f4c2a', '#5c6238', '#6d5a33', '#7a5a30', '#46522e'];
  for (let i = 0; i < 1100; i++) {
    g.fillStyle = cols[Math.floor(rnd() * cols.length)];
    g.save();
    g.translate(rnd() * s, rnd() * s);
    g.rotate(rnd() * Math.PI);
    g.beginPath();
    g.ellipse(0, 0, 4 + rnd() * 9, 2.5 + rnd() * 5, 0, 0, Math.PI * 2);
    g.fill(); g.restore();
  }
  for (let i = 0; i < 240; i++) { // russet leaf drift on the moss
    g.fillStyle = ['#a44a24', '#c47a2e', '#8a5a2c'][Math.floor(rnd() * 3)];
    g.save();
    g.translate(rnd() * s, rnd() * s);
    g.rotate(rnd() * Math.PI);
    g.beginPath();
    g.ellipse(0, 0, 3 + rnd() * 6, 2 + rnd() * 3.5, 0, 0, Math.PI * 2);
    g.fill(); g.restore();
  }
});
// Speckled leaf-cluster texture multiplied into canopy colours
// so the blobs read as foliage, not flat facets.
const canopyTex = canvasTexture((g, s) => {
  g.fillStyle = '#cbb89a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) {
    const v = 120 + Math.floor(rnd() * 135);
    g.fillStyle = `rgb(${v},${Math.floor(v * 0.88)},${Math.floor(v * 0.66)})`;
    g.save();
    g.translate(rnd() * s, rnd() * s);
    g.rotate(rnd() * Math.PI);
    g.beginPath();
    g.ellipse(0, 0, 3 + rnd() * 6, 2 + rnd() * 4, 0, 0, Math.PI * 2);
    g.fill(); g.restore();
  }
});
// Woven basket / coat cloth
const weaveTex = canvasTexture((g, s) => {
  g.fillStyle = '#a8843f'; g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 16) {
    for (let x = 0; x < s; x += 16) {
      g.fillStyle = ((x + y) / 16) % 2 ? '#966f31' : '#b8934a';
      g.fillRect(x, y, 15, 15);
    }
  }
  g.strokeStyle = 'rgba(70,48,20,0.5)';
  for (let i = 0; i <= s; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
  }
});
// Soft round leaf sprite for falling leaves (square points
// read as confetti pixels in stills)
const leafSprite = canvasTexture((g, s) => {
  g.clearRect(0, 0, s, s);
  g.translate(s / 2, s / 2);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(0, 0, s * 0.34, s * 0.2, 0.6, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(120,80,40,0.8)';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(-s * 0.3, s * 0.18); g.lineTo(s * 0.3, -s * 0.18); g.stroke();
}, 64);
// Radial warm glow sprite (window, lantern, low sun)
const glowTex = canvasTexture((g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(255,214,150,0.95)');
  grad.addColorStop(0.4, 'rgba(255,178,92,0.45)');
  grad.addColorStop(1, 'rgba(255,160,70,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
}, 128);
function glowSprite(scale, opacity = 0.85) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  sp.scale.setScalar(scale);
  return sp;
}
const barkTex = canvasTexture((g, s) => {
  g.fillStyle = '#5a4030'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 130; i++) {
    g.strokeStyle = rnd() > 0.5 ? '#4a3222' : '#6d5138';
    g.lineWidth = 1 + rnd() * 3;
    const x = rnd() * s;
    g.beginPath(); g.moveTo(x, 0);
    g.bezierCurveTo(x + rnd() * 14 - 7, s * 0.33, x + rnd() * 14 - 7, s * 0.66, x, s);
    g.stroke();
  }
});
const thatchTex = canvasTexture((g, s) => {
  g.fillStyle = '#8a6a35'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = ['#75582a', '#9c7c40', '#6d4f24'][Math.floor(rnd() * 3)];
    g.lineWidth = 1.4;
    const x = rnd() * s, y = rnd() * s;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 - rnd() * 6, y + 12 + rnd() * 16); g.stroke();
  }
});

const MAT = {
  trunk: new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.95 }),
  canopyA: new THREE.MeshStandardMaterial({ color: 0xc46a36, map: canopyTex, roughness: 0.9, flatShading: true }),
  canopyB: new THREE.MeshStandardMaterial({ color: 0xd98e32, map: canopyTex, roughness: 0.9, flatShading: true }),
  canopyC: new THREE.MeshStandardMaterial({ color: 0x9c8a34, map: canopyTex, roughness: 0.9, flatShading: true }),
  canopyD: new THREE.MeshStandardMaterial({ color: 0x6d7a40, map: canopyTex, roughness: 0.9, flatShading: true }),
  earth: new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 1 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 0.95, flatShading: true }),
  cottageWall: new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 }),
  thatch: new THREE.MeshStandardMaterial({ map: thatchTex, roughness: 1 }),
  timber: new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.9 }),
  window: new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff9a3c, emissiveIntensity: 1.6 }),
  coat: new THREE.MeshStandardMaterial({ color: 0x55703e, roughness: 0.85 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xd9a678, roughness: 0.7 }),
  hat: new THREE.MeshStandardMaterial({ color: 0x6d4a28, roughness: 0.9 }),
  scarf: new THREE.MeshStandardMaterial({ color: 0xa44a24, roughness: 0.9 }),
  basket: new THREE.MeshStandardMaterial({ map: weaveTex, roughness: 0.95, side: THREE.DoubleSide }),
  truffle: new THREE.MeshStandardMaterial({ color: 0x2e2018, roughness: 0.65, flatShading: true }),
  hound: new THREE.MeshStandardMaterial({ color: 0xc9a06b, roughness: 0.9 }),
  houndDark: new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 0.9 }),
  boar: new THREE.MeshStandardMaterial({ color: 0x8a6f52, roughness: 1, flatShading: true }),
  boarDark: new THREE.MeshStandardMaterial({ color: 0x4f3d2c, roughness: 1, flatShading: true }),
  cloud: new THREE.MeshStandardMaterial({ color: 0x5e6470, roughness: 1, flatShading: true }),
};
const CANOPIES = [MAT.canopyA, MAT.canopyB, MAT.canopyC, MAT.canopyD];

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

// ---------- world building ----------
let world = null;       // group rebuilt per wood
let tileMeshes = [];
let dugGroup = null;
let keeper = null, hound = null, boarMesh = null;
let basketTruffles = [];
let hoverRing = null;
let level = LEVELS[0];
let state = createState(level);
let keeperPos = new THREE.Vector3();
let houndPos = new THREE.Vector3();
let keeperFacing = 0;

const tileToWorld = (x, y) => new THREE.Vector3(
  x - (state.parsed.w - 1) / 2, 0, y - (state.parsed.h - 1) / 2);

function buildTree(scale = 1, canopyScale = 1, trunkScale = 1) {
  const g = new THREE.Group();
  const trunkH = 1.12 * scale * trunkScale;
  const trunk = mesh(new THREE.CylinderGeometry(0.16 * scale, 0.3 * scale, trunkH, 7), MAT.trunk, 0, trunkH / 2, 0);
  trunk.rotation.z = (rnd() - 0.5) * 0.16;
  trunk.rotation.x = (rnd() - 0.5) * 0.1;
  g.add(trunk);
  // roots
  for (let i = 0; i < 4; i++) {
    const root = mesh(new THREE.ConeGeometry(0.11 * scale, 0.55 * scale, 5), MAT.trunk,
      Math.cos(i * 1.7) * 0.3 * scale, 0.1, Math.sin(i * 1.7) * 0.3 * scale);
    root.rotation.set(Math.sin(i * 1.7) * 1.1, 0, -Math.cos(i * 1.7) * 1.1);
    g.add(root);
  }
  // two branch stubs reaching into the canopy
  for (const sx of [-1, 1]) {
    const branch = mesh(new THREE.CylinderGeometry(0.05 * scale, 0.09 * scale, 0.72 * scale, 6),
      MAT.trunk, sx * 0.24 * scale, trunkH + 0.14 * scale, 0);
    branch.rotation.z = sx * -0.85;
    g.add(branch);
  }
  const mat = CANOPIES[Math.floor(rnd() * CANOPIES.length)];
  const blobs = 4 + Math.floor(rnd() * 2);
  for (let i = 0; i < blobs; i++) {
    const r = (0.56 - i * 0.07) * scale * canopyScale;
    const blob = mesh(new THREE.IcosahedronGeometry(r, 1),
      i === 0 ? mat : CANOPIES[Math.floor(rnd() * CANOPIES.length)],
      (rnd() - 0.5) * 0.55 * scale * canopyScale,
      trunkH + 0.36 * scale + i * 0.27 * scale,
      (rnd() - 0.5) * 0.55 * scale * canopyScale);
    blob.scale.y = 0.82;
    blob.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    g.add(blob);
  }
  return g;
}

function buildCottage() {
  const g = new THREE.Group();
  const walls = mesh(new THREE.BoxGeometry(1.5, 0.95, 1.25), MAT.cottageWall, 0, 0.48, 0);
  g.add(walls);
  const roof = mesh(new THREE.ConeGeometry(1.25, 0.85, 4), MAT.thatch, 0, 1.38, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 1, 0.95);
  g.add(roof);
  const chimney = mesh(new THREE.BoxGeometry(0.24, 0.55, 0.24), MAT.stone, 0.42, 1.55, -0.2);
  g.add(chimney);
  // timber framing
  for (const x of [-0.72, 0, 0.72]) g.add(mesh(new THREE.BoxGeometry(0.09, 0.95, 0.05), MAT.timber, x, 0.48, 0.64));
  g.add(mesh(new THREE.BoxGeometry(1.52, 0.09, 0.05), MAT.timber, 0, 0.92, 0.64));
  const door = mesh(new THREE.BoxGeometry(0.34, 0.62, 0.05), MAT.timber, -0.36, 0.32, 0.64);
  g.add(door);
  const win = mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), MAT.window, 0.36, 0.55, 0.64, false);
  g.add(win);
  g.add(mesh(new THREE.BoxGeometry(0.04, 0.34, 0.06), MAT.timber, 0.36, 0.55, 0.65, false));
  g.add(mesh(new THREE.BoxGeometry(0.36, 0.04, 0.06), MAT.timber, 0.36, 0.55, 0.65, false));
  // shallow-basket tell: a small spare basket on the step,
  // beside a full-size one so the shortfall reads at a glance
  const spare = mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.2, 9, 1, true), MAT.basket, 0.62, 0.1, 0.78);
  g.add(spare);
  const spareRim = mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 14), MAT.timber, 0.62, 0.2, 0.78);
  spareRim.rotation.x = Math.PI / 2;
  g.add(spareRim);
  const full = mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.36, 10, 1, true), MAT.basket, 0.14, 0.18, 0.88);
  g.add(full);
  const fullRim = mesh(new THREE.TorusGeometry(0.27, 0.032, 6, 16), MAT.timber, 0.14, 0.36, 0.88);
  fullRim.rotation.x = Math.PI / 2;
  g.add(fullRim);
  // window glow, woodpile, doorstep stones
  const winGlow = glowSprite(0.85, 0.55);
  winGlow.position.set(0.36, 0.55, 0.78);
  g.add(winGlow);
  g.userData.winGlow = winGlow;
  for (let i = 0; i < 6; i++) {
    const log = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.62, 8), MAT.trunk,
      -0.95 + (i % 3) * 0.2, 0.1 + Math.floor(i / 3) * 0.17, 0.35);
    log.rotation.x = Math.PI / 2;
    g.add(log);
  }
  for (let i = 0; i < 3; i++) {
    const stepStone = mesh(new THREE.CylinderGeometry(0.16 - i * 0.02, 0.19 - i * 0.02, 0.05, 9),
      new THREE.MeshStandardMaterial({ color: 0x6d6458, roughness: 1, flatShading: true }), -0.36 + i * 0.08, 0.03, 0.85 + i * 0.34, false);
    g.add(stepStone);
  }
  return g;
}

function buildKeeper() {
  const g = new THREE.Group();
  const coat = mesh(new THREE.CylinderGeometry(0.21, 0.34, 0.78, 10), MAT.coat, 0, 0.42, 0);
  g.add(coat);
  const belt = mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 10), MAT.timber, 0, 0.52, 0);
  g.add(belt);
  const head = mesh(new THREE.SphereGeometry(0.19, 14, 12), MAT.skin, 0, 0.99, 0);
  g.add(head);
  const beard = mesh(new THREE.ConeGeometry(0.14, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x8a8278, roughness: 1 }), 0, 0.84, 0.1);
  beard.rotation.x = 0.35;
  g.add(beard);
  const scarf = mesh(new THREE.TorusGeometry(0.16, 0.07, 8, 14), MAT.scarf, 0, 0.85, 0);
  scarf.rotation.x = Math.PI / 2;
  g.add(scarf);
  const brim = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 14), MAT.hat, 0, 1.13, 0);
  g.add(brim);
  const crown = mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.24, 12), MAT.hat, 0, 1.26, 0);
  g.add(crown);
  // arms; right holds the digging spade
  const armL = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 7), MAT.coat, -0.3, 0.58, 0.05);
  armL.rotation.z = 0.5; g.add(armL);
  const armR = mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.5, 7), MAT.coat, 0.3, 0.58, 0.08);
  armR.rotation.z = -0.55; armR.rotation.x = -0.3; g.add(armR);
  const spade = new THREE.Group();
  spade.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 6), MAT.timber, 0, 0, 0));
  const blade = mesh(new THREE.ConeGeometry(0.11, 0.3, 6), MAT.stone, 0, -0.44, 0);
  blade.rotation.x = Math.PI; blade.scale.z = 0.35;
  spade.add(blade);
  spade.position.set(0.46, 0.52, 0.18);
  spade.rotation.z = -0.35;
  g.add(spade);
  g.userData.spade = spade;
  // basket on the back, truffles appear as they are dug
  const basket = mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.34, 10, 1, true), MAT.basket, 0, 0.62, -0.34);
  g.add(basket);
  const rim = mesh(new THREE.TorusGeometry(0.26, 0.035, 7, 16), MAT.timber, 0, 0.79, -0.34);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  basketTruffles = [];
  for (let i = 0; i < 4; i++) {
    const t = mesh(new THREE.IcosahedronGeometry(0.11, 0), MAT.truffle,
      (i % 2 - 0.5) * 0.2, 0.82, -0.34 + (Math.floor(i / 2) - 0.5) * 0.18);
    t.visible = false;
    g.add(t);
    basketTruffles.push(t);
  }
  // scarf tail down the chest, hat band, coat buttons
  const scarfTail = mesh(new THREE.BoxGeometry(0.13, 0.42, 0.05), MAT.scarf, 0.1, 0.62, 0.27);
  scarfTail.rotation.x = 0.12;
  g.add(scarfTail);
  const hatBand = mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.07, 12), MAT.scarf, 0, 1.18, 0);
  g.add(hatBand);
  for (let i = 0; i < 3; i++) {
    g.add(mesh(new THREE.SphereGeometry(0.032, 8, 7),
      new THREE.MeshStandardMaterial({ color: 0xd9b36b, roughness: 0.4, metalness: 0.5 }),
      -0.07, 0.72 - i * 0.13, 0.3 - i * 0.02, false));
  }
  g.add(mesh(new THREE.SphereGeometry(0.05, 8, 7), MAT.skin, 0, 0.97, 0.19, false)); // nose
  // lantern in the left hand — the warm point that reads at dusk
  const lantern = new THREE.Group();
  lantern.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 8), MAT.timber, 0, 0.1, 0));
  const lampGlass = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 8), MAT.window, 0, 0, 0, false);
  lantern.add(lampGlass);
  lantern.add(mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 8), MAT.timber, 0, -0.1, 0));
  const handle = mesh(new THREE.TorusGeometry(0.07, 0.014, 5, 10, Math.PI), MAT.timber, 0, 0.12, 0);
  lantern.add(handle);
  lantern.position.set(-0.47, 0.34, 0.16);
  g.add(lantern);
  g.userData.lantern = lantern;
  // boots
  g.add(mesh(new THREE.BoxGeometry(0.13, 0.1, 0.24), MAT.timber, -0.13, 0.05, 0.05));
  g.add(mesh(new THREE.BoxGeometry(0.13, 0.1, 0.24), MAT.timber, 0.13, 0.05, 0.05));
  return g;
}

function buildHound() {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.3, 14, 11), MAT.hound, 0, 0.38, 0);
  body.scale.set(0.78, 0.72, 1.25);
  g.add(body);
  const saddle = mesh(new THREE.SphereGeometry(0.27, 12, 9), MAT.houndDark, 0, 0.46, -0.08);
  saddle.scale.set(0.72, 0.55, 1.0);
  g.add(saddle);
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0.42);
  const skull = mesh(new THREE.SphereGeometry(0.19, 13, 11), MAT.hound, 0, 0, 0);
  skull.scale.set(0.85, 0.8, 1.0);
  head.add(skull);
  const snout = mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.26, 8), MAT.houndDark, 0, -0.05, 0.22);
  snout.rotation.x = Math.PI / 2 - 0.25;
  head.add(snout);
  head.add(mesh(new THREE.SphereGeometry(0.045, 8, 7),
    new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.5 }), 0, -0.01, 0.36, false));
  for (const sx of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.09, 0.34, 7), MAT.houndDark, sx * 0.16, -0.08, -0.02);
    ear.rotation.z = sx * 0.5;
    ear.scale.z = 0.45;
    head.add(ear);
    head.add(mesh(new THREE.SphereGeometry(0.032, 8, 7),
      new THREE.MeshStandardMaterial({ color: 0x241a12 }), sx * 0.09, 0.05, 0.15, false));
  }
  g.add(head);
  g.userData.head = head;
  for (const [lx, lz] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.26], [0.14, -0.26]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.34, 7), MAT.hound, lx, 0.17, lz));
  }
  const tail = mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.42, 7), MAT.houndDark, 0, 0.52, -0.46);
  tail.rotation.x = -0.9;
  g.add(tail);
  g.userData.tail = tail;
  const collar = mesh(new THREE.TorusGeometry(0.17, 0.04, 7, 14), MAT.scarf, 0, 0.5, 0.34);
  collar.rotation.x = Math.PI / 2 - 0.4;
  g.add(collar);
  // cream chest and socks so the hound reads against litter
  const chest = mesh(new THREE.SphereGeometry(0.2, 11, 9),
    new THREE.MeshStandardMaterial({ color: 0xf0e2c8, roughness: 0.9 }), 0, 0.34, 0.3);
  chest.scale.set(0.75, 0.85, 0.7);
  g.add(chest);
  for (const [lx, lz] of [[-0.14, 0.24], [0.14, 0.24], [-0.14, -0.26], [0.14, -0.26]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.052, 0.05, 0.12, 7),
      new THREE.MeshStandardMaterial({ color: 0xf0e2c8, roughness: 0.9 }), lx, 0.06, lz));
  }
  const tailTip = mesh(new THREE.SphereGeometry(0.06, 8, 7),
    new THREE.MeshStandardMaterial({ color: 0xf0e2c8, roughness: 0.9 }), 0, 0.68, -0.58);
  g.add(tailTip);
  return g;
}

function buildBoar() {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(0.42, 12, 10), MAT.boar, 0, 0.42, 0);
  body.scale.set(0.85, 0.8, 1.3);
  g.add(body);
  const head = mesh(new THREE.ConeGeometry(0.3, 0.55, 9), MAT.boar, 0, 0.38, 0.62);
  head.rotation.x = Math.PI / 2 + 0.25;
  g.add(head);
  for (const sx of [-1, 1]) {
    const tusk = mesh(new THREE.ConeGeometry(0.04, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 }), sx * 0.17, 0.3, 0.78);
    tusk.rotation.x = -0.5; tusk.rotation.z = sx * -0.4;
    g.add(tusk);
    const ear = mesh(new THREE.ConeGeometry(0.09, 0.2, 6), MAT.boar, sx * 0.2, 0.72, 0.42);
    g.add(ear);
  }
  for (const [lx, lz] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.34], [0.2, -0.34]]) {
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.34, 7), MAT.boar, lx, 0.17, lz));
  }
  // bristle ridge, dark with pale tips
  for (let i = 0; i < 7; i++) {
    const bristle = mesh(new THREE.ConeGeometry(0.075, 0.3, 5), MAT.boarDark, 0, 0.8, 0.38 - i * 0.15);
    bristle.rotation.x = -0.35;
    g.add(bristle);
  }
  // pale snout disc, eyes, flank band — the boar must read
  // against shadow at a glance (M4 playtest caveat)
  const snout = mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xc9a08a, roughness: 0.8 }), 0, 0.3, 0.86);
  snout.rotation.x = Math.PI / 2 + 0.25;
  g.add(snout);
  for (const sx of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(0.04, 8, 7),
      new THREE.MeshStandardMaterial({ color: 0x1c120a }), sx * 0.17, 0.52, 0.66, false));
    g.add(mesh(new THREE.SphereGeometry(0.028, 7, 6),
      new THREE.MeshStandardMaterial({ color: 0x4f3d2c }), sx * 0.06, 0.3, 0.93, false));
  }
  const flank = mesh(new THREE.TorusGeometry(0.37, 0.05, 7, 18), MAT.boarDark, 0, 0.42, 0.05);
  flank.scale.set(0.92, 1, 1);
  g.add(flank);
  const tail = mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.4, 6), MAT.boarDark, 0, 0.55, -0.58);
  tail.rotation.x = 0.7;
  g.add(tail);
  return g;
}

// ---------- particles (pooled) ----------
const particles = [];
function spawnParticles(pos, color, count, speed = 1.6, size = 0.07, life = 0.8, up = 2.2, grav = 5.5) {
  for (let i = 0; i < count; i++) {
    let p = particles.find((q) => !q.active);
    if (!p) {
      if (particles.length > 260) return;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }));
      m.castShadow = false;
      scene.add(m);
      p = { mesh: m, vel: new THREE.Vector3(), active: false, life: 0, maxLife: 1 };
      particles.push(p);
    }
    p.active = true;
    p.life = 0;
    p.maxLife = life * (0.6 + Math.random() * 0.7);
    p.mesh.visible = true;
    p.mesh.material.color.set(color);
    p.mesh.scale.setScalar(size * (0.6 + Math.random() * 0.9));
    p.mesh.position.copy(pos);
    p.grav = grav;
    p.vel.set((Math.random() - 0.5) * speed, up * (0.5 + Math.random() * 0.8),
      (Math.random() - 0.5) * speed);
    p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
  }
}
function updateParticles(dt) {
  for (const p of particles) {
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) { p.active = false; p.mesh.visible = false; continue; }
    p.vel.y -= (p.grav ?? 5.5) * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    if (p.mesh.position.y < 0.04) { p.mesh.position.y = 0.04; p.vel.y *= -0.3; }
    p.mesh.rotation.x += dt * 4;
    p.mesh.rotation.z += dt * 3;
  }
}

// falling leaves (ambient, always drifting)
let leafPoints = null;
function buildLeaves(w, h) {
  const N = 220;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * (w + 14);
    pos[i * 3 + 1] = Math.random() * 7;
    pos[i * 3 + 2] = (Math.random() - 0.5) * (h + 12);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xe8a84a, size: 0.22, transparent: true, opacity: 0.9,
    depthWrite: false, map: leafSprite, alphaTest: 0.08,
  });
  leafPoints = new THREE.Points(geo, mat);
  return leafPoints;
}

function buildWorld() {
  if (world) {
    scene.remove(world);
    world.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  seed = 1000 + level.n * 137;
  world = new THREE.Group();
  tileMeshes = [];
  const { w, h, walls, home } = state.parsed;

  // far ground apron: mossy floor, muted so the clearing pops
  const apron = mesh(new THREE.CircleGeometry(36, 40),
    new THREE.MeshStandardMaterial({ roughness: 1, color: 0xcfc4a8 }), 0, -0.14, 0, false);
  apron.rotation.x = -Math.PI / 2;
  apron.material.map = mossTex.clone();
  apron.material.map.repeat.set(22, 22);
  apron.material.map.needsUpdate = true;
  world.add(apron);

  // board plinth: the clearing sits as a raised earth-and-
  // timber diorama slab, edges catching the low sun
  const plinth = mesh(new THREE.BoxGeometry(w + 0.55, 0.3, h + 0.55),
    new THREE.MeshStandardMaterial({ map: barkTex, color: 0x9a7a58, roughness: 1 }),
    0, -0.19, 0, false);
  world.add(plinth);
  const plinthLip = mesh(new THREE.BoxGeometry(w + 0.8, 0.12, h + 0.8),
    MAT.timber, 0, -0.32, 0, false);
  world.add(plinthLip);

  // litter tiles: variant texture + tint per tile, earth sides
  const tileGeo = new THREE.BoxGeometry(0.97, 0.1, 0.97);
  const tileSide = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1 });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = tileToWorld(x, y);
      const tint = 1.03 + rnd() * 0.15;
      const top = new THREE.MeshStandardMaterial({
        map: litterTexes[Math.floor(rnd() * litterTexes.length)], roughness: 1,
        color: new THREE.Color(tint, tint * (0.95 + rnd() * 0.07), tint * 0.9),
      });
      const tile = mesh(tileGeo, [tileSide, tileSide, top, tileSide, tileSide, tileSide], p.x, 0, p.z, false);
      tile.rotation.y = Math.floor(rnd() * 4) * Math.PI / 2;
      tile.userData = { x, y };
      world.add(tile);
      tileMeshes.push(tile);
      // scattered stones / fern tufts / mushrooms (dressing, never a tell)
      const roll = rnd();
      if (!walls.has(x + ',' + y) && !(x === home.x && y === home.y)) {
        if (roll < 0.1) {
          const stone = mesh(new THREE.IcosahedronGeometry(0.09 + rnd() * 0.08, 0), MAT.stone,
            p.x + (rnd() - 0.5) * 0.6, 0.07, p.z + (rnd() - 0.5) * 0.6);
          stone.scale.y = 0.6;
          world.add(stone);
        } else if (roll < 0.2) {
          for (let i = 0; i < 3; i++) {
            const shroom = new THREE.Group();
            shroom.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6),
              new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 }), 0, 0.06, 0));
            const cap = mesh(new THREE.ConeGeometry(0.09, 0.09, 9),
              new THREE.MeshStandardMaterial({ color: 0xa44a24, roughness: 0.8 }), 0, 0.15, 0);
            shroom.add(cap);
            shroom.position.set(p.x + (rnd() - 0.5) * 0.7, 0.04, p.z + (rnd() - 0.5) * 0.7);
            world.add(shroom);
          }
        } else if (roll < 0.34) {
          for (let i = 0; i < 4; i++) {
            const frond = mesh(new THREE.ConeGeometry(0.05, 0.42, 5), MAT.canopyD,
              p.x + (rnd() - 0.5) * 0.55, 0.2, p.z + (rnd() - 0.5) * 0.55);
            frond.rotation.set((rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8);
            world.add(frond);
          }
        }
      }
    }
  }

  // oaks on wall tiles. Interior oaks: tall trunk, tight
  // canopy so the tiles around them stay readable. South
  // border oaks lean out of the sightline and shrink, so the
  // front row never hides the keeper (M4 occlusion caveat).
  for (const key of walls) {
    const [x, y] = key.split(',').map(Number);
    const p = tileToWorld(x, y);
    const border = x === 0 || y === 0 || x === w - 1 || y === h - 1;
    const south = y === h - 1;
    const tree = border
      ? buildTree((south ? 0.74 : 0.95) + rnd() * 0.24, south ? 0.8 : 0.95, south ? 0.9 : 1.1)
      : buildTree(0.8 + rnd() * 0.18, 0.7, 1.45);
    tree.position.set(
      p.x + (rnd() - 0.5) * 0.18 + (x === 0 ? -0.22 : x === w - 1 ? 0.22 : 0),
      0.02,
      p.z + (rnd() - 0.5) * 0.18 + (south ? 0.38 : y === 0 ? -0.3 : 0));
    tree.rotation.y = rnd() * Math.PI * 2;
    world.add(tree);
  }
  // surrounding forest: two layered rings, tall silhouettes
  // behind, nearer trees at the flanks, south sightline open
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2 + rnd() * 0.1;
    const far = i % 2 === 0;
    const dist = Math.max(w, h) * (far ? 0.95 : 0.78) + (far ? 7.5 : 3.6) + rnd() * 5;
    const rx = Math.cos(angle) * dist;
    const rz = Math.sin(angle) * dist * 0.8;
    if (rz > h / 2 + 1.2 && Math.abs(rx) < w / 2 + 4.5) continue;
    const tree = buildTree((far ? 1.7 : 1.3) + rnd() * 0.8, 1.05, 1.25);
    tree.position.set(rx, -0.08, rz);
    tree.rotation.y = rnd() * Math.PI * 2;
    world.add(tree);
  }
  // low sun glow behind the back oaks + drifting motes
  const sunGlow = glowSprite(15, 0.55);
  sunGlow.position.set(-w * 0.55, 5.2, -h / 2 - 11);
  world.add(sunGlow);
  world.userData.sunGlow = sunGlow;

  // cottage beside the home tile, window lit
  const homeP = tileToWorld(home.x, home.y);
  const cottage = buildCottage();
  cottage.scale.setScalar(1.02);
  cottage.position.set(homeP.x - 0.8, 0.04, homeP.z - 0.9);
  cottage.rotation.y = 0.5;
  world.add(cottage);
  world.userData.cottage = cottage;
  cottageGlow.position.set(homeP.x - 0.2, 0.8, homeP.z - 0.1);
  // home marker ring
  const ring = mesh(new THREE.RingGeometry(0.34, 0.44, 28),
    new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
    homeP.x, 0.07, homeP.z, false);
  ring.rotation.x = -Math.PI / 2;
  world.add(ring);
  world.userData.homeRing = ring;

  // rain tell: a dark cloud bank waiting at the back of the
  // wood, nearer, lower and heavier the deeper the wood —
  // by VI it hangs over the back oaks with rain streaks under it
  const near = Math.min(1, (level.n - 1) / 5);
  const cloudMat = MAT.cloud.clone();
  cloudMat.color = new THREE.Color(0x5e6470).lerp(new THREE.Color(0x49505e), near);
  const clouds = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const puff = mesh(new THREE.IcosahedronGeometry((1.1 + rnd() * 0.9) * (1 + near * 0.3), 1), cloudMat,
      -w / 2 + i * (w / 5) + (rnd() - 0.5), 6.4 - near * 0.7 + rnd() * 0.7,
      -h / 2 - 4.5 + near * 2.3 - rnd() * 2, false);
    puff.scale.y = 0.55;
    clouds.add(puff);
  }
  if (level.n >= 4) {
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0x8fa3b8, transparent: true, opacity: 0.16 + near * 0.22,
    });
    for (let i = 0; i < 26; i++) {
      const streak = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.5 + rnd(), 4),
        streakMat, -w / 2 + rnd() * w, 4.4 - near + rnd() * 0.6,
        -h / 2 - 2.2 + near * 1.4 - rnd() * 1.6, false);
      streak.rotation.z = 0.18;
      clouds.add(streak);
    }
  }
  world.add(clouds);
  world.userData.clouds = clouds;

  // M4 rain front: streaks over the board itself, shown only
  // while the front is actually falling (scent vague); the
  // cloud bank above is the standing tell, this is the event.
  const rainGroup = new THREE.Group();
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xaec6da, transparent: true, opacity: 0.5,
  });
  for (let i = 0; i < 130; i++) {
    const drop = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.55 + rnd() * 0.5, 4),
      rainMat, (rnd() - 0.5) * w, 0.6 + rnd() * 4.6, (rnd() - 0.5) * h, false);
    drop.rotation.z = 0.16;
    rainGroup.add(drop);
  }
  rainGroup.visible = false;
  world.add(rainGroup);
  world.userData.rain = rainGroup;

  // M4 boar round telegraph: churned discs along the patrol
  // path so the keeper can read the round before crossing it.
  if (level.rules.boar) {
    const seenTiles = new Set();
    for (const [bx, by] of level.boarPath) {
      const k = bx + ',' + by;
      if (seenTiles.has(k)) continue;
      seenTiles.add(k);
      const pp = tileToWorld(bx, by);
      const disc = mesh(new THREE.CircleGeometry(0.3, 16),
        new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 1, transparent: true, opacity: 0.55 }),
        pp.x, 0.052, pp.z, false);
      disc.rotation.x = -Math.PI / 2;
      world.add(disc);
    }
  }

  // boar: grazing at its wallow (I-VII) / patrolling its round (VIII+)
  boarMesh = buildBoar();
  const bp = boarPos(state) || { x: home.x, y: home.y };
  const bpw = tileToWorld(bp.x, bp.y);
  boarMesh.position.set(bpw.x, 0.04, bpw.z);
  boarMesh.rotation.y = -0.7;
  world.add(boarMesh);
  // the wallow: churned dark earth and bracken where the boar
  // roots — plainer the deeper the wood
  const wallow = mesh(new THREE.CircleGeometry(0.52, 20), MAT.earth, bpw.x, 0.055, bpw.z, false);
  wallow.rotation.x = -Math.PI / 2;
  world.add(wallow);
  for (let i = 0; i < 7; i++) {
    const clod = mesh(new THREE.IcosahedronGeometry(0.07 + rnd() * 0.07, 0), MAT.earth,
      bpw.x + (rnd() - 0.5) * 0.95, 0.07, bpw.z + (rnd() - 0.5) * 0.95);
    clod.scale.y = 0.55;
    world.add(clod);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.5;
    const frond = mesh(new THREE.ConeGeometry(0.06, 0.5, 5), MAT.canopyD,
      bpw.x + Math.cos(a) * 0.62, 0.22, bpw.z + Math.sin(a) * 0.62);
    frond.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    world.add(frond);
  }

  dugGroup = new THREE.Group();
  world.add(dugGroup);

  keeper = buildKeeper();
  keeper.scale.setScalar(1.46);
  world.add(keeper);
  hound = buildHound();
  hound.scale.setScalar(1.34);
  world.add(hound);
  boarMesh.scale.setScalar(1.14);
  // scent pulse ring: centred on the keeper, strength reads
  // as ring size/brightness — never a direction (no oracle)
  const scentRing = mesh(new THREE.RingGeometry(0.42, 0.57, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    0, 0.09, 0, false);
  scentRing.rotation.x = -Math.PI / 2;
  world.add(scentRing);
  world.userData.scentRing = scentRing;

  hoverRing = mesh(new THREE.RingGeometry(0.36, 0.47, 4),
    new THREE.MeshBasicMaterial({ color: 0xffe9bb, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    0, 0.08, 0, false);
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.rotation.z = Math.PI / 4;
  hoverRing.visible = false;
  world.add(hoverRing);

  world.add(buildLeaves(w, h));
  scene.add(world);

  keeperPos.copy(tileToWorld(state.x, state.y));
  houndPos.copy(keeperPos).add(new THREE.Vector3(-0.55, 0, 0.45));
  // M5 framing: the board fills the frame height on desktop
  // (was ~1/3 of screen width at 1920), shifted right of the
  // journal card. Portrait fit factor still pulls back.
  camTarget.set(-1.05, 0, 0.3);
  camDist = Math.max(w * 0.92, h * 1.18) + 3.4;
  syncActors(1);
}

function markDug(x, y, found) {
  const p = tileToWorld(x, y);
  const disc = mesh(new THREE.CircleGeometry(0.4, 18), MAT.earth, p.x, 0.062, p.z, false);
  disc.rotation.x = -Math.PI / 2;
  dugGroup.add(disc);
  for (let i = 0; i < 5; i++) {
    const mound = mesh(new THREE.IcosahedronGeometry(0.09 + Math.random() * 0.07, 0), MAT.earth,
      p.x + (Math.random() - 0.5) * 0.65, 0.08, p.z + (Math.random() - 0.5) * 0.65);
    mound.scale.y = 0.55;
    dugGroup.add(mound);
  }
  if (found) {
    const t = mesh(new THREE.IcosahedronGeometry(0.16, 0), MAT.truffle, p.x, 0.2, p.z);
    dugGroup.add(t);
    setTimeout(() => { dugGroup.remove(t); }, 900);
  }
}

function syncActors(snap = 0) {
  if (!keeper) return;
  keeper.position.copy(keeperPos);
  keeper.rotation.y = keeperFacing;
  hound.position.copy(houndPos);
  const toKeeper = Math.atan2(keeperPos.x - houndPos.x, keeperPos.z - houndPos.z);
  hound.rotation.y = toKeeper;
  basketTruffles.forEach((t, i) => { t.visible = i < state.basket; });
  if (boarMesh && level.rules.boar) {
    const bp = boarPos(state);
    if (bp) {
      const p = tileToWorld(bp.x, bp.y);
      boarMesh.position.lerp(new THREE.Vector3(p.x, 0.04, p.z), snap ? 1 : 0.12);
      const path = level.boarPath;
      const [nx, ny] = path[(state.turn + 1) % path.length];
      if (nx !== bp.x || ny !== bp.y) {
        boarMesh.rotation.y = Math.atan2(nx - bp.x, ny - bp.y);
      }
    }
  }
  if (world?.userData.rain) {
    world.userData.rain.visible = level.rules.rain && rainActive(state);
  }
}

// ---------- dusk light ----------
const SKY_DAY = new THREE.Color(0xe8b877);
const SKY_DUSK = new THREE.Color(0x4a4470);
const FOG_DAY = new THREE.Color(0xe0a869);
const FOG_DUSK = new THREE.Color(0x3d3a5c);
function updateDusk() {
  const t = Math.min(1, state.turn / level.dusk);
  scene.background.copy(SKY_DAY).lerp(SKY_DUSK, t * 0.85);
  scene.fog.color.copy(FOG_DAY).lerp(FOG_DUSK, t * 0.85);
  sun.intensity = 2.1 - t * 1.25;
  sun.color.setHex(0xffc98a).lerp(new THREE.Color(0xff8a5c), t);
  hemi.intensity = 0.95 - t * 0.35;
  cottageGlow.intensity = 7 + t * 12;
  lanternGlow.intensity = 3 + t * 7;
  rim.intensity = 0.85 - t * 0.45;
  if (world?.userData.sunGlow) {
    world.userData.sunGlow.material.opacity = 0.55 - t * 0.38;
    world.userData.sunGlow.position.y = 5.2 - t * 2.6;
  }
  if (world?.userData.cottage?.userData.winGlow) {
    world.userData.cottage.userData.winGlow.material.opacity = 0.5 + t * 0.35;
  }
  $('dusk-fill').style.width = `${Math.max(0, 100 - t * 100)}%`;
}

// ---------- UI ----------
let screen = 'menu'; // menu | playing | pause | end
let bannerTimer = null;
function showBanner(text, ms = 1600) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('hidden');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add('hidden'), ms);
}
function floater(text, worldPos) {
  const v = worldPos.clone().project(camera);
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function pips(el, total, on, cls) {
  el.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const s = document.createElement('span');
    s.className = 'pip' + (i < on ? ' ' + cls : '');
    el.appendChild(s);
  }
}

function refreshHUD(readout) {
  $('wood-name').textContent = level.name;
  $('wood-sub').textContent = `${level.place} · Wood ${ROMAN[level.n - 1]}`;
  $('turn-count').textContent = `${state.turn} / ${level.dusk}`;
  $('turn-sub').textContent = `turns · par ${level.par}`;
  $('hint').textContent = level.hint;
  const sc = scent(state);
  $('scent-count').textContent = sc.vague
    ? `${sc.label} scent`
    : `${sc.count} nearby`;
  pips($('scent-pips'), 4, sc.vague ? (sc.label === 'strong' ? 3 : sc.label === 'faint' ? 1 : 0) : Math.min(4, sc.count), 'scent-on');
  pips($('basket-pips'), capacity(level), state.basket, 'on');
  const total = state.parsed.truffles.length;
  $('delivered-label').textContent = `${state.delivered} of ${total} home`;
  const chips = $('rule-chips');
  chips.innerHTML = '';
  // Chip states: live (binds in this wood), known (taught in
  // an earlier wood, resting here), sealed (? until taught).
  let rainNote = '';
  if (level.rules.rain) {
    rainNote = rainActive(state) ? ' — falling' : ` — in ${rainIn(state)}`;
  }
  const rules = [
    ['Rain front', 'VII', 7, level.rules.rain, rainNote],
    ['The boar', 'VIII', 8, level.rules.boar, ''],
    ['Shallow basket', 'IX', 9, level.rules.shallow,
      level.rules.shallow ? ` — holds ${capacity(level)}` : ''],
  ];
  for (const [name, roman, taughtAt, live, note] of rules) {
    const c = document.createElement('span');
    const known = level.n >= taughtAt;
    c.className = 'chip' + (live ? ' live' : known ? ' known' : ' sealed');
    c.textContent = known ? `${name} · ${roman}${note}` : `? · ${roman}`;
    chips.appendChild(c);
  }
  if (readout) $('readout').textContent = readout;
  updateDusk();
}

function buildCards() {
  const wrap = $('wood-cards');
  wrap.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const lv = LEVELS[i];
    const btn = document.createElement('button');
    btn.className = 'wood-card';
    const open = lv && (unlockAll || i < save.unlocked);
    btn.disabled = !open;
    const rank = lv ? save.ranks[lv.n] : null;
    btn.innerHTML =
      `<span class="roman">${ROMAN[i]}</span>` +
      `<span class="wname">${lv ? lv.name : 'not yet walked'}</span>` +
      `<span class="wrank">${rank ? 'Rank ' + rank : open ? '·' : '✦'}</span>`;
    if (open) {
      btn.addEventListener('click', () => { sfx.tick(); startWood(lv.n); });
    }
    wrap.appendChild(btn);
  }
}

function show(id) {
  for (const o of ['menu', 'how', 'settings', 'pause', 'end']) {
    $(o).classList.toggle('hidden', o !== id);
  }
  if (!id) for (const o of ['menu', 'how', 'settings', 'pause', 'end']) $(o).classList.add('hidden');
}

function startWood(n) {
  level = LEVELS.find((l) => l.n === n) || LEVELS[0];
  state = createState(level);
  buildWorld();
  screen = 'playing';
  $('hud').classList.remove('hidden');
  show(null);
  refreshHUD('The hound lifts her nose. Walk, and read the scent.');
  showBanner(`Wood ${ROMAN[level.n - 1]} — ${level.name}`);
  $('dig-btn').focus({ preventScroll: true });
}

function toMenu() {
  screen = 'menu';
  $('hud').classList.add('hidden');
  buildCards();
  show('menu');
  // menu backdrop: the current wood, keeper idling by the cottage
  refreshHUD();
}

function endWood() {
  screen = 'end';
  const total = state.parsed.truffles.length;
  if (state.status === 'won') {
    const rank = rankFor(level, state.turn);
    const prev = save.ranks[level.n];
    const order = { S: 3, A: 2, B: 1 };
    if (!prev || order[rank] > order[prev]) save.ranks[level.n] = rank;
    save.unlocked = Math.max(save.unlocked, Math.min(12, level.n + 1));
    persist();
    $('rank-seal').textContent = rank;
    $('rank-seal').classList.remove('lost');
    $('end-title').textContent = 'Every truffle home';
    $('end-text').textContent =
      `${total} truffles in the cottage store, ${state.turn} turns ` +
      `against a par of ${level.par} and dusk at ${level.dusk}. ` +
      `The hound gets the good supper tonight. Rank ${rank}.`;
    $('next-btn').style.display = LEVELS.some((l) => l.n === level.n + 1) ? '' : 'none';
    sfx.win();
    spawnParticles(keeperPos.clone().add(new THREE.Vector3(0, 1.4, 0)),
      0xd98e32, save.settings.flash ? 14 : 42, 2.4, 0.08, 1.1, 2.6);
  } else {
    $('rank-seal').textContent = '☾';
    $('rank-seal').classList.add('lost');
    $('end-title').textContent = 'Dusk takes the wood';
    const missing = total - state.delivered;
    $('end-text').textContent =
      `The light goes with ${missing} truffle${missing === 1 ? '' : 's'} ` +
      `still out — ${state.basket} in the basket, ` +
      `${total - state.delivered - state.basket} under the litter. ` +
      `Walk it anew (R); the scent will read clearer.`;
    $('next-btn').style.display = 'none';
    sfx.lose();
  }
  show('end');
  $('next-btn').focus({ preventScroll: true });
}

// ---------- actions ----------
let digAnim = 0;
function doAction(action) {
  if (screen !== 'playing') return { denied: 'not playing' };
  const prevScent = scent(state).count;
  const prevRain = rainActive(state);
  const { state: next, events, denied } = applyAction(state, action);
  if (denied) {
    sfx.denied();
    refreshHUD(denied);
    addTrauma(0.08);
    return { denied };
  }
  state = next;
  let readout = null;
  for (const e of events) {
    if (e.type === 'step') {
      sfx.step();
      keeperFacing = Math.atan2(action.dx, action.dy);
      const p = tileToWorld(state.x, state.y);
      spawnParticles(p.clone().add(new THREE.Vector3(0, 0.12, 0)),
        0xb85c2e, 5, 0.9, 0.05, 0.55, 1.1);
    } else if (e.type === 'truffle') {
      sfx.dig(); setTimeout(() => sfx.truffle(), 140);
      digAnim = 1;
      markDug(e.x, e.y, true);
      const p = tileToWorld(e.x, e.y);
      spawnParticles(p.clone().add(new THREE.Vector3(0, 0.25, 0)), 0x4a3220, 34, 2.0, 0.09, 0.85, 2.7);
      spawnParticles(p.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xd98e32, 18, 1.3, 0.065, 1.0, 2.0);
      spawnParticles(p.clone().add(new THREE.Vector3(0, 0.15, 0)), 0xb85c2e, 14, 2.6, 0.06, 0.6, 1.2);
      floater('Truffle!', p.clone().add(new THREE.Vector3(0, 1.3, 0)));
      addTrauma(0.16);
      readout = state.basket >= capacity(level)
        ? 'A truffle — and the basket is full. Home to the cottage.'
        : 'A truffle, dark and earthy. Into the basket.';
    } else if (e.type === 'empty') {
      sfx.empty();
      digAnim = 1;
      markDug(e.x, e.y, false);
      const p = tileToWorld(e.x, e.y);
      spawnParticles(p.clone().add(new THREE.Vector3(0, 0.2, 0)), 0x5c4630, 16, 1.3, 0.07, 0.7, 1.9);
      floater('bare earth', p.clone().add(new THREE.Vector3(0, 1.1, 0)));
      addTrauma(0.1);
      readout = 'Bare earth and root hairs. The hound sneezes, apologetic.';
    } else if (e.type === 'delivered') {
      sfx.delivered();
      floater(`${e.count} home`, keeperPos.clone().add(new THREE.Vector3(0, 1.5, 0)));
      readout = `${e.count} truffle${e.count === 1 ? '' : 's'} into the cottage store. Basket empty, light ${level.dusk - state.turn} turns deep.`;
    } else if (e.type === 'scatter') {
      sfx.scatter();
      addTrauma(0.34);
      readout = 'The boar bursts from the bracken — the hound scatters, scent lost a turn!';
    } else if (e.type === 'wait') {
      readout = 'You wait, listening to the wood settle.';
    }
  }
  // Rain transitions outrank the plain wait/step readout (but
  // never a dig, delivery or scatter announcement).
  const plainReadout = !readout || readout.startsWith('You wait');
  if (plainReadout && level.rules.rain && rainActive(state) && !prevRain) {
    readout = 'The rain front breaks over the wood — the scent reads vague.';
    sfx.rain();
  } else if (plainReadout && level.rules.rain && !rainActive(state) && prevRain) {
    readout = 'The rain passes. The hound shakes off and reads true again.';
  }
  if (!readout) {
    const sc = scent(state);
    if (sc.vague) readout = 'Rain on the litter — the scent reads vague.';
    else if (sc.count === 0 && prevScent > 0) readout = 'The scent falls away under your boots. Dig here?';
    else if (sc.count > 0) readout = `The hound's tail beats: ${sc.count} beside you.`;
    else readout = 'No scent here. The litter keeps its counsel.';
  }
  refreshHUD(readout);
  if (state.status !== 'playing') {
    setTimeout(endWood, 750);
  }
  return { denied: null, events };
}

const step = (dx, dy) => doAction({ type: 'step', dx, dy });

// ---------- input ----------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (screen === 'menu') {
    if (k === 'enter' || k === ' ') { e.preventDefault(); startWood(Math.min(save.unlocked, LEVELS.length)); }
    return;
  }
  if (screen === 'end') {
    if (k === 'r') startWood(level.n);
    if (k === 'enter' && state.status === 'won' && LEVELS.some((l) => l.n === level.n + 1)) startWood(level.n + 1);
    if (k === 'escape') toMenu();
    return;
  }
  if (k === 'm') { toggleMute(); return; }
  if (screen === 'pause') {
    if (k === 'p' || k === 'escape' || k === 'enter') resume();
    return;
  }
  if (screen !== 'playing') return;
  const dirs = {
    w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1],
    a: [-1, 0], arrowleft: [-1, 0], d: null, arrowright: [1, 0],
  };
  if (k === 'd' || k === ' ' || k === 'enter') { e.preventDefault(); doAction({ type: 'dig' }); }
  else if (k in dirs && dirs[k]) { e.preventDefault(); step(dirs[k][0], dirs[k][1]); }
  else if (k === '.') doAction({ type: 'wait' });
  else if (k === 'r') startWood(level.n);
  else if (k === 'p') pauseGame();
  else if (k === 'escape') toMenu();
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function pickTile(e) {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(tileMeshes);
  return hits.length ? hits[0].object.userData : null;
}
canvas.addEventListener('pointermove', (e) => {
  if (screen !== 'playing') { if (hoverRing) hoverRing.visible = false; return; }
  const t = pickTile(e);
  if (!t) { hoverRing.visible = false; return; }
  const p = tileToWorld(t.x, t.y);
  hoverRing.position.set(p.x, 0.08, p.z);
  hoverRing.visible = true;
  const near = Math.abs(t.x - state.x) + Math.abs(t.y - state.y) <= 1;
  hoverRing.material.color.setHex(near ? 0xffe9bb : 0xa44a24);
});
canvas.addEventListener('pointerdown', (e) => {
  if (screen !== 'playing') return;
  const t = pickTile(e);
  if (!t) return;
  const dx = t.x - state.x;
  const dy = t.y - state.y;
  if (dx === 0 && dy === 0) doAction({ type: 'dig' });
  else if (Math.abs(dx) + Math.abs(dy) === 1) step(dx, dy);
  else {
    sfx.denied();
    refreshHUD('Too far for one step — walk tile by tile, as the hound does.');
  }
});

function pauseGame() {
  if (screen !== 'playing') return;
  screen = 'pause';
  show('pause');
  $('resume-btn').focus({ preventScroll: true });
}
function resume() {
  screen = 'playing';
  show(null);
}
function toggleMute() {
  save.settings.sound = !save.settings.sound;
  persist();
  syncSettings();
  refreshHUD(save.settings.sound ? 'Birdsong returns.' : 'The wood goes quiet.');
}

$('play-btn').addEventListener('click', () => { sfx.tick(); startWood(Math.min(save.unlocked, LEVELS.length)); });
$('how-btn').addEventListener('click', () => { sfx.tick(); show('how'); });
$('settings-btn').addEventListener('click', () => { sfx.tick(); show('settings'); });
document.querySelectorAll('.close-btn').forEach((b) =>
  b.addEventListener('click', () => { sfx.tick(); show(screen === 'menu' ? 'menu' : null); }));
$('dig-btn').addEventListener('click', () => doAction({ type: 'dig' }));
$('wait-btn').addEventListener('click', () => doAction({ type: 'wait' }));
$('restart-btn').addEventListener('click', () => startWood(level.n));
$('pause-btn').addEventListener('click', pauseGame);
$('mute-btn').addEventListener('click', toggleMute);
$('menu-btn').addEventListener('click', toMenu);
document.querySelectorAll('.step-btn').forEach((b) =>
  b.addEventListener('click', () => {
    const [dx, dy] = b.dataset.step.split(',').map(Number);
    step(dx, dy);
  }));
$('resume-btn').addEventListener('click', resume);
$('pause-restart-btn').addEventListener('click', () => startWood(level.n));
$('pause-menu-btn').addEventListener('click', toMenu);
$('next-btn').addEventListener('click', () => startWood(level.n + 1));
$('end-retry-btn').addEventListener('click', () => startWood(level.n));
$('end-menu-btn').addEventListener('click', toMenu);

function syncSettings() {
  $('set-sound').checked = save.settings.sound;
  $('set-volume').value = save.settings.volume;
  $('set-shake').checked = save.settings.shake;
  $('set-flash').checked = save.settings.flash;
  $('mute-btn').textContent = save.settings.sound ? 'Snd' : 'Mut';
}
for (const [id, key, parse] of [
  ['set-sound', 'sound', (el) => el.checked],
  ['set-volume', 'volume', (el) => Number(el.value)],
  ['set-shake', 'shake', (el) => el.checked],
  ['set-flash', 'flash', (el) => el.checked],
]) {
  $(id).addEventListener('change', (e) => {
    save.settings[key] = parse(e.target);
    persist();
    syncSettings();
    sfx.tick();
  });
}
syncSettings();

// ---------- main loop ----------
const clock = new THREE.Clock();
let elapsed = 0;
let scentPuffTimer = 0;
let smokeTimer = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!paused) {
    elapsed += dt;
    // keeper glides to its tile; hound trots at heel
    const target = tileToWorld(state.x, state.y);
    keeperPos.lerp(target, 1 - Math.pow(0.0001, dt));
    const heel = keeperPos.clone().add(new THREE.Vector3(
      -Math.sin(keeperFacing) * 0.55 + Math.cos(keeperFacing) * 0.58, 0, -Math.cos(keeperFacing) * 0.55 - Math.sin(keeperFacing) * 0.58));
    houndPos.lerp(heel, 1 - Math.pow(0.001, dt));
    syncActors();
    // idle life: keeper breath, hound sniff + tail, boar graze, clouds drift
    if (keeper) {
      keeper.position.y = Math.abs(Math.sin(elapsed * 2.1)) * 0.03;
      if (digAnim > 0) {
        digAnim = Math.max(0, digAnim - dt * 2.4);
        const swing = Math.sin((1 - digAnim) * Math.PI);
        keeper.rotation.x = swing * 0.32;
        keeper.userData.spade.rotation.x = -swing * 0.9;
      } else {
        keeper.rotation.x = 0;
        keeper.userData.spade.rotation.x = 0;
      }
    }
    if (hound) {
      const sc = screen === 'playing' ? scent(state) : { count: 0, vague: false };
      const excitement = sc.vague ? 0.4 : Math.min(1, (sc.count || 0) / 3);
      hound.userData.head.rotation.x = 0.35 + Math.sin(elapsed * (3 + excitement * 6)) * 0.14;
      hound.userData.tail.rotation.z = Math.sin(elapsed * (4 + excitement * 11)) * (0.25 + excitement * 0.5);
      hound.position.y = Math.abs(Math.sin(elapsed * 3.2)) * 0.02;
      scentPuffTimer -= dt;
      if (screen === 'playing' && excitement > 0 && scentPuffTimer <= 0) {
        scentPuffTimer = 0.55 - excitement * 0.35;
        spawnParticles(houndPos.clone().add(new THREE.Vector3(0, 0.55, 0)),
          0xffe9bb, 2, 0.35, 0.045, 0.7, 0.55);
      }
    }
    if (boarMesh) {
      boarMesh.rotation.x = Math.sin(elapsed * 0.9) * 0.06;
      if (level.rules.boar) syncActors();
    }
    if (world?.userData.clouds) {
      world.userData.clouds.position.x = Math.sin(elapsed * 0.05) * 1.6;
    }
    if (world?.userData.rain?.visible) {
      for (const drop of world.userData.rain.children) {
        drop.position.y -= dt * 6.5;
        drop.position.x += dt * 1.05;
        if (drop.position.y < 0.1) drop.position.y = 4.4 + Math.random() * 1.2;
      }
    }
    if (world?.userData.homeRing) {
      const s = 1 + Math.sin(elapsed * 2.4) * 0.12;
      world.userData.homeRing.scale.set(s, s, 1);
    }
    lanternGlow.position.copy(keeperPos).add(new THREE.Vector3(-0.5, 0.75, 0.3));
    // scent pulse: expanding ring whose reach/brightness is
    // the count the hound reads — centred, directionless
    if (world?.userData.scentRing) {
      const ring = world.userData.scentRing;
      const sc = screen === 'playing' ? scent(state) : { count: 0, vague: false };
      const strength = sc.vague
        ? (sc.label === 'strong' ? 0.75 : sc.label === 'faint' ? 0.3 : 0)
        : Math.min(1, (sc.count || 0) / 3);
      const phase = (elapsed * 0.55) % 1;
      const reach = 0.7 + strength * 1.5;
      ring.position.set(keeperPos.x, 0.09, keeperPos.z);
      ring.scale.setScalar(0.5 + phase * reach);
      ring.material.opacity = strength * (1 - phase) * 0.8;
    }
    // chimney smoke, a slow grey thread
    smokeTimer -= dt;
    if (smokeTimer <= 0 && world?.userData.cottage) {
      smokeTimer = 0.5;
      const cp = world.userData.cottage.position;
      spawnParticles(new THREE.Vector3(cp.x + 0.45, 2.15, cp.z - 0.25),
        0x8f887c, 1, 0.1, 0.085, 2.4, 0.5, -0.22);
    }
    if (leafPoints) {
      const pos = leafPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * (0.35 + (i % 5) * 0.07);
        if (y < 0.05) y = 6.5 + Math.random();
        pos.setY(i, y);
        pos.setX(i, pos.getX(i) + Math.sin(elapsed * 1.3 + i) * dt * 0.35);
      }
      pos.needsUpdate = true;
    }
    updateParticles(dt);
    // camera: gentle menu sway, trauma shake in play
    trauma = Math.max(0, trauma - dt * 1.6);
    const shake = trauma * trauma * 0.35;
    const sway = screen === 'menu' ? Math.sin(elapsed * 0.16) * 1.6 : 0;
    // Portrait/narrow windows pull back so the whole wood fits
    // the width (M3 size sweep: XII cropped at 1080x2340), and
    // the journal-clearing offset only applies on wide screens.
    const aspect = camera.aspect;
    const fit = aspect >= 1.25 ? 1
      : Math.min(2.35, 1 + (1.25 - aspect) * 1.6);
    scene.fog.near = 24 * fit;
    scene.fog.far = 58 * fit;
    // menu: pull back and slide the wood right of the journal
    // cover so the live scene is the backdrop, not a sliver
    const menuFraming = screen === 'menu' && aspect >= 1.25;
    const dist = camDist * fit * (menuFraming ? 1.42 : 1);
    const tx = aspect < 1 ? 0 : camTarget.x - (menuFraming ? 3.9 : 0.3);
    camera.position.set(
      tx + sway + (Math.random() - 0.5) * shake,
      dist * 0.88 + (Math.random() - 0.5) * shake,
      camTarget.z + dist * 0.62);
    camera.lookAt(tx, 0, camTarget.z - 0.4);
  }
  renderer.render(scene, camera);
}

// ---------- boot ----------
buildWorld();
buildCards();
const startLevel = Number(params.get('level'));
if (startLevel >= 1 && startLevel <= LEVELS.length) {
  startWood(startLevel);
} else {
  toMenu();
}
animate();

// Test / playtest hook (not in player-facing UI).
window.__truffle = {
  version: VERSION,
  levels: LEVELS,
  screen: () => screen,
  state: () => ({
    level: level.n, x: state.x, y: state.y, turn: state.turn,
    basket: state.basket, delivered: state.delivered,
    status: state.status, scent: scent(state),
    total: state.parsed.truffles.length,
    rules: level.rules, rain: rainActive(state),
    boar: level.rules.boar ? boarPos(state) : null,
    capacity: capacity(level),
  }),
  start: (n) => startWood(n),
  act: (a) => doAction(a),
  readout: () => $('readout').textContent,
};
