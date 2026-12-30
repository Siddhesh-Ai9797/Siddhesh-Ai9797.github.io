import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Bag, part, mats, seeded } from './kit.js';

export const TRACK = 18.9, SHORE = 40, SPOT = 27.6;
export const STOPS = 11, STEP = Math.PI * 2 / STOPS;
export const angle = i => i === 0 ? Math.PI / 2 : Math.PI * 0.4 - (i - 1) * STEP; // stop 0 is the opening view
export const facing = a => Math.PI / 2 - a;
const TAU = Math.PI * 2, rnd = seeded(11), pick = l => l[Math.floor(rnd() * l.length)];
const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, r);
const brick = ['#a8503a', '#b9654a', '#8f4334', '#c98a63', '#d9b38c', '#7d3b32'], stone = ['#d8d2c4', '#bfc4c8', '#e6ddcc', '#a9b2b8', '#8d9aa5'];
const dyn = () => new THREE.MeshStandardMaterial({ roughness: 0.6 });

export function buildTown() {
  const world = new THREE.Group(), fixed = new Bag(), tick = [], hits = [], api = {};
  const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];

  // A station: static pieces go in the shared bag, moving pieces in their own group
  const station = (i, w, h, fn) => {
    const a = angle(i), [x, z] = polar(a, SPOT), live = new THREE.Group();
    live.position.set(x, 0, z); live.rotation.y = facing(a); world.add(live);
    fixed.in(x, 0, z, facing(a), b => { b.box(0, 0, 0.6, w + 1.6, 0.12, 8.6, '#cfc6b4'); fn(b, live); });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, 7), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = h / 2; hit.userData.stop = i; live.add(hit); hits.push(hit);
  };

  // ---------- Ground ----------
  // Nothing fixed may go below the water line at -0.75, or its mirror copy would rise above it
  fixed.cyl(0, -0.74, 0, SHORE + 0.6, SHORE - 0.2, 0.74, '#e2c58c', 'solid', 96);
  fixed.cyl(0, -0.02, 0, SHORE - 0.7, SHORE - 0.7, 0.05, '#5da03f', 'solid', 96);
  fixed.cyl(0, 0.0, 0, 35.2, 35.2, 0.05, '#3f454e', 'solid', 96);
  fixed.cyl(0, 0.01, 0, 32.6, 32.6, 0.06, '#79b04f', 'solid', 96);
  fixed.cyl(0, 0.02, 0, 22.4, 22.4, 0.07, '#d9cfba', 'solid', 96); fixed.cyl(0, 0.03, 0, 17, 17, 0.075, '#3f454e', 'solid', 96);
  fixed.cyl(0, 0.03, 0, 15.8, 15.8, 0.09, '#cbc4b4', 'solid', 96);
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, [x, z] = polar(a, 33.9); fixed.box(x, 0.05, z, 1.1, 0.012, 0.09, '#f3e9c8', 'solid', facing(a)); }

  // ---------- Elevated track ----------
  const steel = '#5b4a45';
  for (const r of [20.05, 19.35, 18.45, 17.75]) fixed.ring(0, 2.93, 0, r, 0.05, '#b8bcc2', 'metal', Math.PI / 2, TAU, 160);
  for (const r of [20.45, 17.35]) { fixed.ring(0, 2.6, 0, r, 0.13, steel, 'solid', Math.PI / 2, TAU, 160); fixed.ring(0, 3.15, 0, r, 0.03, steel, 'solid', Math.PI / 2, TAU, 160); }
  for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, [x, z] = polar(a, 18.9); fixed.box(x, 2.74, z, 0.36, 0.1, 3.3, '#6e5540', 'solid', facing(a)); }
  for (let i = 0; i < 40; i++) {
    const a = (i + 0.5) / 40 * TAU;
    for (const r of [20.35, 17.45]) { const [x, z] = polar(a, r); fixed.box(x, 0, z, 0.2, 2.6, 0.2, steel, 'solid', facing(a)); }
    const [x, z] = polar(a, 18.9); fixed.box(x, 2.4, z, 0.18, 0.26, 3.1, steel, 'solid', facing(a));
  }

  // ---------- Downtown ----------
  const tower = (x, z, w, d, h, c, lit = 0.55, ry = 0) => fixed.in(x, 0, z, ry, b => {
    b.box(0, 0, 0, w, h, d, c); b.windows(0, 0.5, 0, w, h - 0.7, d, 0.44, 0.52, lit, rnd);
    b.box(0, h, 0, w * 0.94, 0.16, d * 0.94, '#8b8f94'); b.box(w * 0.15, h, 0, w * 0.35, 0.55, d * 0.35, '#70757b');
  });
  // The tall stepped black tower with two antennas
  fixed.in(-2.6, 0, -1.6, 0.3, b => {
    const c = '#23272e'; [[-1, -1, 14], [0, -1, 18.5], [1, -1, 12], [-1, 0, 17], [0, 0, 21], [1, 0, 18.5], [-1, 1, 12], [0, 1, 17], [1, 1, 14]]
      .forEach(([x, z, h]) => { b.box(x * 1.35, 0, z * 1.35, 1.33, h, 1.33, c); b.windows(x * 1.35, 0.5, z * 1.35, 1.33, h - 0.8, 1.33, 0.4, 0.5, 0.5, rnd); });
    for (const x of [-0.35, 0.35]) { b.cyl(x, 21, 0, 0.05, 0.1, 4.2, '#e9ecef', 'metal', 8); b.ball(x, 25.2, 0, 0.13, '#ff4a3a', 'neon'); }
  });
  // The tapered tower with crossed braces
  fixed.in(5.4, 0, -3.4, -0.25, b => {
    const H = 16.5, g = new THREE.CylinderGeometry(1.5, 2.45, H, 4).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); b.geo(g, 0, H / 2, 0, '#2d3038');
    for (let s = 0; s < 4; s++) b.in(0, 0, 0, s * Math.PI / 2, f => {
      for (let k = 0; k < 5; k++) {
        const y = k * 3.3, at = v => 1.74 - v / H * 0.67, w0 = at(y), w1 = at(y + 3.3), zz = (w0 + w1) / 2 + 0.03, len = Math.hypot(w0 + w1, 3.3), rz = Math.atan2(w0 + w1, 3.3);
        for (const d of [1, -1]) f.box(-d * -w0, y, zz + 0.02, 0.13, len, 0.08, '#4a4f5a', 'solid', 0, -0.04, d * rz);
        for (let r = 0; r < 6; r++) for (let q = 0; q < 6; q++) { const yy = y + 0.3 + r * 0.52, ww = at(yy); if (rnd() < 0.55) f.box((q - 2.5) / 6 * ww * 1.8, yy, ww + 0.005, 0.24, 0.26, 0.03, rnd() < 0.8 ? '#ffd68a' : '#cfe4ff', 'glow'); }
      }
    });
    for (const x of [-0.5, 0.5]) { b.cyl(x, H, 0, 0.04, 0.09, 3.4, '#f1f3f5', 'metal', 8); b.ball(x, H + 3.4, 0, 0.11, '#ff4a3a', 'neon'); }
  });
  // The twin round towers
  for (const [x, z] of [[0.6, 7.6], [3.4, 6.6]]) fixed.in(x, 0, z, 0, b => {
    b.cyl(0, 0, 0, 0.75, 0.75, 9.4, '#c9c0ae');
    for (let k = 0; k < 17; k++) { const y = 0.7 + k * 0.5; b.cyl(0, y, 0, 1.18, 1.18, 0.13, '#e8dfcd', 'solid', 20); if (k > 5) for (let q = 0; q < 12; q++) if (rnd() < 0.6) b.ball(Math.cos(q / 12 * TAU) * 0.8, y + 0.3, Math.sin(q / 12 * TAU) * 0.8, 0.11, '#ffd68a', 'glow'); }
    b.cyl(0, 9.4, 0, 0.55, 0.55, 0.8, '#c9c0ae');
  });
  // The wavy tower
  fixed.in(-7.4, 0, 2.2, 0.2, b => { for (let k = 0; k < 30; k++) { const y = k * 0.46; b.box(Math.sin(k * 0.55) * 0.18, y, Math.cos(k * 0.4) * 0.16, 2.9 + Math.sin(k * 0.8) * 0.25, 0.1, 2.3 + Math.cos(k * 0.7) * 0.25, '#f2f4f5'); } b.box(0, 0, 0, 2.4, 13.6, 1.8, '#7fb0c4'); b.windows(0, 0, 0, 2.4, 13.6, 1.8, 0.4, 0.46, 0.5, rnd); });
  [[-6.2, -6.6, 2.4, 2.4, 11, '#c9b79a'], [1.2, -7.6, 2.6, 2.2, 13, '#7d8fa0'], [9.6, 1.2, 2.4, 2.8, 10.5, '#b7694c'], [6.4, 2, 2, 2, 12.5, '#8fa7b5'], [-11, -2.4, 2.4, 2.4, 9, '#a8503a'],
    [-4.2, 6.9, 2.4, 2.2, 7.6, '#d8c7a4'], [9.8, -5.6, 2.3, 2.3, 9.6, '#cfd4d6'], [2.6, 1.8, 2, 2, 9.2, '#d9b38c'], [-9.4, 7.6, 2.2, 2.2, 6, '#8f4334'], [7.4, 9.3, 2.4, 2.4, 6.6, '#c98a63'], [-2, 12, 2.4, 2, 4.8, '#b9654a'],
    [-7.4, -11, 2.4, 2.4, 6.4, '#bfc4c8'], [4.6, -11.8, 2.6, 2.2, 7.2, '#a8503a'], [-1.6, -12.2, 2.2, 2.2, 8.4, '#d8d2c4'], [12.6, 5.2, 2.2, 2.2, 5.6, '#d9b38c'], [13.4, -1.6, 2.2, 2.4, 7, '#8d9aa5'], [-13.4, 3.4, 2.2, 2.2, 5, '#c98a63'], [-12.2, -7.4, 2.2, 2.2, 6.8, '#e6ddcc'], [11, -10, 2.2, 2.2, 5.2, '#8f4334'], [-5.8, 13.6, 2, 2, 3.6, '#7d8fa0']]
    .forEach(([x, z, w, d, h, c]) => tower(x, z, w, d, h, c, 0.55, Math.atan2(x, z) * 0.12));
  // The mirrored bean in the plaza
  const bean = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.04, color: '#f4f7fa' }));
  bean.scale.set(1.7, 0.95, 1); bean.position.set(0.6, 1.05, 14); bean.castShadow = true; world.add(bean);

  // Low blocks with rooftop water tanks fill the gaps between stations
  for (let i = 0; i < STOPS; i++) {
    const a = angle(1) + STEP / 2 - i * STEP;
    [[-0.06, 27.8], [0.0, 24.4], [0.06, 27.4]].forEach(([o, r], k) => {
      if (i === 0 || (i === 8 && k === 0) || (i === 9 && k !== 1) || (i === 10 && k === 2)) return; // keep the opening view and the wide stops clear
      const [x, z] = polar(a + o, r), h = 1.6 + rnd() * 2.3, w = 1.9 + rnd() * 0.5;
      fixed.in(x, 0, z, facing(a + o), b => {
        const c = pick(brick.concat(stone)); b.box(0, 0, 0, w, h, 2, c); b.windows(0, 0.3, 0, w, h - 0.4, 2, 0.46, 0.6, 0.6, rnd); b.box(0, h, 0, w + 0.14, 0.14, 2.14, '#efe6d3');
        if (rnd() < 0.55) { for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(p * 0.26, h, q * 0.26, 0.07, 0.75, 0.07, '#4a3b34'); b.cyl(0, h + 0.7, 0, 0.44, 0.44, 0.75, '#9a6b48', 'solid', 14); b.cyl(0, h + 1.45, 0, 0.02, 0.5, 0.35, '#5f4636', 'solid', 14); }
      });
    });
  }
  // Trees and street lamps
  for (let i = 0; i < 190; i++) {
    const a = rnd() * TAU, r = 35.8 + rnd() * 3, [x, z] = polar(a, r), s = 0.42 + rnd() * 0.38;
    if (Math.abs(a - angle(11) - TAU) < 0.1) continue;
    fixed.cyl(x, 0, z, 0.07, 0.1, 0.7, '#6b4a32', 'solid', 6); const c = pick(['#4f9a3a', '#6bb043', '#3d8440', '#f0a030', '#8cc04a']);
    fixed.blob(x, 0.7 + s * 0.7, z, s, c, s * 1.15); fixed.blob(x + s * 0.5, 0.6 + s * 0.5, z + s * 0.3, s * 0.65, c);
  }
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * TAU, [x, z] = polar(a, 35.5); fixed.cyl(x, 0, z, 0.035, 0.05, 1.5, '#2f353c', 'solid', 6); fixed.ball(x, 1.55, z, 0.13, '#ffdf9e', 'glow'); }

  // ---------- 1 Medhaxis: a data centre with 24 floors and 8 fans ----------
  station(1, 8.4, 11, (b, live) => {
    b.box(0, 0, 0, 8, 1.5, 6, '#e9edf0'); b.windows(0, 0.1, 0, 8, 1.2, 6, 0.55, 1, 0.8, rnd); b.box(0, 1.5, 0, 8.2, 0.16, 6.2, '#4a1a6b');
    b.sign('MEDHAXIS', 0, 2.05, 3.05, 4.6, 0.72, '#ffffff', '#6a2c9c');
    for (let k = 0; k <= 24; k++) b.box(0, 1.66 + k * 0.36, -0.6, 4, 0.07, 4, '#f4f6f8');
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x * 1.93, 1.66, z * 1.93 - 0.6, 0.12, 8.7, 0.12, '#c4ccd4', 'metal');
    b.cyl(0, 10.3, -0.6, 0.04, 0.08, 1.6, '#dfe4e8', 'metal', 8); b.ball(0, 11.95, -0.6, 0.14, '#ff4a3a', 'neon');
    const floors = new THREE.InstancedMesh(new THREE.BoxGeometry(3.7, 0.27, 3.7), new THREE.MeshBasicMaterial(), 24), m = new THREE.Matrix4(), c = new THREE.Color();
    for (let k = 0; k < 24; k++) floors.setMatrixAt(k, m.makeTranslation(0, 1.66 + k * 0.36 + 0.215, -0.6)); live.add(floors);
    const fans = [];
    for (let k = 0; k < 8; k++) { const x = (k < 4 ? -1 : 1) * 3, z = -2.1 + (k % 4) * 1.35; b.cyl(x, 1.66, z, 0.6, 0.6, 0.35, '#3a4048', 'solid', 24); b.ring(x, 2.02, z, 0.58, 0.05, '#c4ccd4', 'metal', Math.PI / 2, TAU, 24); const f = part(live, p => { for (let v = 0; v < 5; v++) p.in(0, 0, 0, v * TAU / 5, w => w.box(0.27, 0, 0, 0.46, 0.04, 0.2, '#aeb9c4', 'metal', 0, 0.35)); }); f.position.set(x, 1.98, z); fans.push(f); }
    api.search = true; const on = new THREE.Color('#ffc94d'), off = new THREE.Color('#2a2140'), hot = new THREE.Color('#ffffff'); let level = 19;
    tick.push((t, dt) => {
      fans.forEach(f => { f.rotation.y -= dt * 9; }); level += ((api.search ? 0.81 : 0.62) * 24 - level) * Math.min(1, dt * 4);
      for (let k = 0; k < 24; k++) { const p = Math.max(0, 1 - Math.abs(k - (t * 10) % 34) / 3); c.copy(off).lerp(on, THREE.MathUtils.clamp(level - k, 0, 1)).lerp(hot, p * 0.8); floors.setColorAt(k, c); }
      floors.instanceColor.needsUpdate = true;
    });
  });

  // ---------- 2 NutriScan AI: a market where food rides through a scanner ----------
  const foods = [
    p => { p.geo(new THREE.LatheGeometry([[0, 0.12], [0.3, 0], [0.55, 0.12], [0.72, 0.5], [0.68, 0.9], [0.4, 1.1], [0.12, 1.02], [0, 0.92]].map(v => new THREE.Vector2(...v)), 28), 0, 0, 0, '#e0342b'); p.cyl(0, 0.92, 0, 0.04, 0.05, 0.45, '#6b3f22', 'solid', 6, 0, -0.2); p.ball(0.25, 1.28, 0, 0.24, '#7cc142', 'solid', 0.06, 0.12); },
    p => { p.cyl(0, 0, 0, 0.72, 0.62, 0.26, '#d9964a'); p.cyl(0, 0.26, 0, 0.76, 0.76, 0.1, '#6fb04a'); p.cyl(0, 0.36, 0, 0.72, 0.72, 0.2, '#6b3a22'); p.box(0, 0.55, 0, 1.12, 0.06, 1.12, '#ffc53d', 'solid', 0.5); p.ball(0, 0.6, 0, 0.73, '#e0a050', 'solid', 0.48, 0.73); for (let i = 0; i < 9; i++) p.ball(Math.cos(i * 2.4) * 0.1 * Math.sqrt(i) * 1.5, 1.04 - i * 0.012, Math.sin(i * 2.4) * 0.1 * Math.sqrt(i) * 1.5, 0.045, '#fff2d0'); },
    p => { p.ring(0, 0.3, 0, 0.46, 0.28, '#dca25a', 'solid', Math.PI / 2); p.ring(0, 0.39, 0, 0.46, 0.25, '#ff8fb8', 'solid', Math.PI / 2); for (let i = 0; i < 18; i++) p.box(Math.cos(i * 2.1) * (0.36 + i % 3 * 0.1), 0.6, Math.sin(i * 2.1) * (0.36 + i % 3 * 0.1), 0.13, 0.05, 0.05, ['#fff', '#ffd23f', '#58b7ff'][i % 3], 'solid', i); },
    p => { p.ball(0, 0.62, 0, 0.62, '#ff9526'); p.ball(0.12, 1.24, 0, 0.2, '#5c9c3a', 'solid', 0.04, 0.12); },
    p => { p.geo(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), 0, 0.88, 0, '#3f9b45'); p.geo(new THREE.CylinderGeometry(0.74, 0.74, 0.33, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), 0, 0.9, 0, '#ff5a5f'); },
  ];
  station(2, 9, 7, (b, live) => {
    b.box(0, 0, -1.4, 8, 2.8, 3.6, '#f1e4c8'); b.box(0, 2.8, -1.4, 8.3, 0.2, 3.9, '#2c7a55');
    for (let i = 0; i < 12; i++) b.box(-3.85 + i * 0.7, 2.25, 0.95, 0.7, 0.08, 1.5, i % 2 ? '#ffffff' : '#2fa36b', 'solid', 0, 0.42);
    for (let i = 0; i < 4; i++) b.box(-3 + i * 2, 0.5, 0.42, 1.5, 1.35, 0.06, '#ffd68a', 'glow');
    for (let i = 0; i < 5; i++) { b.box(-3.2 + i * 1.6, 0.12, 0.95, 1.3, 0.42, 0.6, '#a3764a'); for (let k = 0; k < 8; k++) b.ball(-3.65 + i * 1.6 + (k % 4) * 0.3, 0.6, 0.82 + Math.floor(k / 4) * 0.27, 0.16, ['#e0342b', '#ff9526', '#7cc142', '#ffd23f', '#8e4bb0'][i]); }
    b.sign('NUTRISCAN MARKET', 0, 3.4, 0.45, 5.6, 0.74, '#ffffff', '#1f7a50'); b.box(0, 3, 0.36, 5.8, 0.86, 0.1, '#e9f5ec');
    b.box(0, 0.12, 2.9, 9, 0.75, 1.5, '#4b545e'); b.box(0, 0.87, 2.9, 9, 0.08, 1.3, '#23282e'); for (let i = 0; i < 15; i++) b.cyl(-4.3 + i * 0.614, 0.5, 3.6, 0.13, 0.13, 0.08, '#c4ccd4', 'metal', 12, Math.PI / 2);
    for (const x of [-1, 1]) b.box(x * 0.32, 0.12, 2.9 + x * 0, 0.02, 0.01, 0.01, '#fff');
    for (const z of [2.0, 3.8]) b.box(0, 0.12, z, 0.9, 2.9, 0.22, '#f4f6f8'); b.box(0, 3.02, 2.9, 0.9, 0.3, 2.02, '#f4f6f8');
    const big = part(live, foods[0]); big.scale.setScalar(1.9); big.position.set(2.2, 3, -1.6);
    const items = Array.from({ length: 6 }, (_, i) => { const g = part(live, foods[i % 5]); g.scale.setScalar(0.92); return g; });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.95), new THREE.MeshBasicMaterial({ color: '#5dffa8', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); beam.rotation.y = Math.PI / 2; beam.position.set(0, 1.98, 2.9); live.add(beam);
    const lamp = part(live, p => p.box(0, 3.33, 2.9, 0.5, 0.18, 0.5, '#5dffa8', 'neon'));
    tick.push(t => { big.rotation.y = t * 0.6; let near = 9; items.forEach((g, i) => { const x = ((t * 0.9 + i * 1.5) % 9) - 4.5; g.position.set(x, 0.95, 2.9); g.rotation.y = i + t * 0.3; near = Math.min(near, Math.abs(x)); }); beam.material.opacity = 0.18 + Math.max(0, 1 - near * 1.6) * 0.65; lamp.visible = near < 0.55; });
  });

  // ---------- 3 QueryCraft: database tanks fed by glass pipes ----------
  station(3, 9.4, 8, (b, live) => {
    const tanks = [[-3.1, -0.9, 1.45, 3], [0.2, -1.6, 1.8, 4], [3.4, -0.9, 1.35, 3]], glow = [];
    tanks.forEach(([x, z, r, n], i) => {
      for (let k = 0; k < n; k++) { const y = 0.12 + k * 1.5; b.cyl(x, y, z, r, r, 1.16, ['#f5e9ec', '#e8637f', '#f5e9ec', '#e8637f'][(k + i) % 4], 'solid', 40); b.cyl(x, y + 1.16, z, r * 0.86, r * 0.86, 0.34, '#3a2430', 'solid', 32); for (let q = 0; q < 3; q++) b.ball(x - 0.42 + q * 0.22, y + 0.72, z + r * 0.965, 0.07, ['#7dffb0', '#ffd23f', '#7dffb0'][q], 'neon'); }
      const g = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); g.position.set(x, 0, z); live.add(g); glow.push(g);
    });
    b.sign('QUERYCRAFT', 0.2, 6.95, -0.4, 4.4, 0.8, '#ffffff', '#b02a55'); for (const x of [-1.6, 2]) b.box(x, 6, -0.5, 0.1, 0.9, 0.1, '#4a3b34');
    b.box(0.2, 0.12, 2.9, 2.2, 1.0, 1.1, '#2e3440'); b.box(0.2, 1.1, 2.75, 1.7, 1.05, 0.12, '#1a1e26'); b.box(0.2, 1.18, 2.82, 1.54, 0.88, 0.02, '#8dffc0', 'neon'); for (let i = 0; i < 4; i++) b.box(-0.2 + (i % 2) * 0.1, 1.3 + i * 0.18, 2.835, 0.5 + (i % 3) * 0.2, 0.06, 0.01, '#14583a', 'neon');
    const paths = tanks.map(([x, z, r]) => new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 1, 2.4), new THREE.Vector3(0.2 + (x - 0.2) * 0.4, 0.35, 2), new THREE.Vector3(x, 0.4, z + r + 0.6), new THREE.Vector3(x, 1.2, z + r)]));
    const glass = new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2, depthWrite: false }); paths.forEach(p => live.add(new THREE.Mesh(new THREE.TubeGeometry(p, 30, 0.16, 10), glass)));
    const drops = paths.map(() => Array.from({ length: 4 }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); live.add(s); return s; }));
    api.tank = -1;
    tick.push(t => { tanks.forEach(([, , , n], i) => { const sel = api.tank < 0 || api.tank === i, k = Math.floor(t * 1.6 + i) % n; glow[i].position.y = 0.12 + k * 1.5 + 1.33; glow[i].material.color.set(sel ? '#ffd23f' : '#6a3a48'); drops[i].forEach((d, j) => { let u = (t * 0.45 + j / 4) % 1; if (j % 2) u = 1 - u; d.visible = sel; d.material.color.set(j % 2 ? '#7dffb0' : '#ffd23f'); paths[i].getPoint(u, d.position); }); }); });
  });

  // ---------- 4 RFQ to Quote: a post office that reads and stamps requests ----------
  station(4, 9, 7, (b, live) => {
    b.box(0, 0.12, -1.4, 8, 0.4, 4.2, '#d6cdb9'); b.box(0, 0.5, -1.7, 7.4, 3, 3.2, '#e9e0cc'); b.windows(0, 0.7, -1.7, 7.4, 2.4, 3.2, 0.9, 1.6, 0.8, rnd);
    for (let i = 0; i < 6; i++) { b.cyl(-3.2 + i * 1.28, 0.5, 0.35, 0.2, 0.24, 2.9, '#fbf6ea', 'solid', 16); b.box(-3.2 + i * 1.28, 3.35, 0.35, 0.56, 0.12, 0.56, '#fbf6ea'); }
    b.box(0, 3.45, -1.1, 7.9, 0.66, 4, '#f5eedd'); b.sign('RFQ TO QUOTE', 0, 3.79, 0.92, 4.6, 0.56, '#ffffff', '#0b5273');
    const roof = new THREE.CylinderGeometry(0.001, 4.75, 1.5, 4, 1).rotateY(Math.PI / 4); b.in(0, 4.1, -1.1, 0, r => r.put(roof, new THREE.Matrix4().makeScale(1.18, 1, 0.6).setPosition(0, 0.75, 0), '#3f7f8c')); b.cyl(0, 5.4, -1.1, 0.04, 0.05, 1.9, '#dfe4e8', 'metal', 8); b.box(0.5, 6.7, -1.1, 0.95, 0.55, 0.04, '#e0463a');
    b.box(0, 0.12, 2.9, 9, 0.7, 1.7, '#3e5866'); b.box(0, 0.82, 2.9, 9, 0.08, 1.5, '#20282e');
    for (const x of [-0.62, 0.62]) b.box(x, 0.12, 2.0, 0.16, 3.1, 0.16, '#e0463a'); b.box(0, 3.1, 2.4, 1.5, 0.3, 1.1, '#e0463a');
    const ram = part(live, p => { p.cyl(0, 0.35, 0, 0.12, 0.12, 1.6, '#c4ccd4', 'metal', 12); p.cyl(0, 0, 0, 0.42, 0.42, 0.35, '#8a2b22', 'solid', 24); });
    const pages = Array.from({ length: 5 }, () => { const g = new THREE.Group(); part(g, p => { p.box(0, 0, 0, 1.0, 0.04, 1.25, '#ffffff'); for (let i = 0; i < 5; i++) p.box(-0.08, 0.04, -0.42 + i * 0.19, 0.66 - (i % 2) * 0.16, 0.012, 0.06, i ? '#93a4b1' : '#0b5273'); }); g.tick = part(g, p => { p.cyl(0.25, 0.045, 0.36, 0.2, 0.2, 0.02, '#1fa870', 'solid', 20); }); live.add(g); return g; });
    tick.push(t => { let hit = 0; pages.forEach((g, i) => { const u = (t * 0.32 + i / 5) % 1, step = Math.floor(u * 5), f = u * 5 - step, x = -4.5 + (step + THREE.MathUtils.smoothstep(f, 0.55, 1)) * 1.8 + 0.9; g.position.set(x, 0.92, 2.9); g.tick.visible = x > 0.05 || (step === 2 && f > 0.25); if (step === 2 && f < 0.55) hit = Math.sin(Math.min(1, f / 0.5) * Math.PI); }); ram.position.set(0, 1.0 + (1 - hit) * 1.05, 2.9); });
  });

  // ---------- 5 Steam recommender: an arcade with a giant controller ----------
  station(5, 8.6, 9.5, (b, live) => {
    b.box(0, 0.12, -0.8, 7.4, 3.3, 4.6, '#27306f'); b.box(0, 3.4, -0.8, 7.7, 0.2, 4.9, '#151a45'); b.sign('ARCADE', 0, 2.75, 1.56, 3.6, 0.85, '#ffffff', '#e0463a');
    for (let i = 0; i < 5; i++) { const x = -2.9 + i * 1.45; b.box(x, 0.12, 1.6, 1.1, 1.75, 0.1, '#0f1330'); b.box(x, 0.95, 1.67, 0.84, 0.66, 0.02, ['#58d7ff', '#ffd23f', '#ff6b9d', '#7dffb0', '#ff8a4c'][i], 'neon'); b.box(x, 0.45, 1.75, 0.84, 0.14, 0.24, '#e9edf0', 'solid', 0, 0.3); }
    for (let i = 0; i < 26; i++) b.ball(-3.75 + i * 0.3, 3.5, 1.68, 0.075, i % 2 ? '#ffd23f' : '#ff6b9d', 'neon');
    const pad = part(live, p => {
      const w = '#f2f3f8'; p.geo(box(3.6, 1.7, 0.95, 0.45), 0, 0, 0, w); for (const s of [-1, 1]) { p.geo(new THREE.CapsuleGeometry(0.62, 1.4, 8, 20), s * 1.85, -0.55, 0, w, 'solid', 0, 0, s * 0.42); p.ball(s * 1.75, 0.25, 0, 0.82, w, 'solid', 0.8, 0.56); p.geo(box(0.95, 0.3, 0.55, 0.12), s * 1.65, 0.98, -0.1, '#8b93b8'); p.cyl(s * 0.72, -0.35, 0.42, 0.36, 0.36, 0.22, '#2b3350', 'solid', 24, Math.PI / 2); p.ball(s * 0.72, -0.35, 0.72, 0.33, '#3c466b', 'solid', 0.33, 0.14); }
      p.box(-1.7, 0.05, 0.6, 0.2, 0.62, 0.12, '#2b3350'); p.box(-1.7, 0.26, 0.6, 0.62, 0.2, 0.12, '#2b3350');
    }); pad.position.set(0, 5.3, 0.2);
    const keys = ['#ffd23f', '#ff5a4a', '#33c47f', '#3d8bff'].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: c })); m.position.set(1.7 + Math.cos(i * Math.PI / 2) * 0.32, 0.32 + Math.sin(i * Math.PI / 2) * 0.32, 0.55); pad.add(m); return m; });
    // Players and games as a graph, with links that light up
    const nodes = Array.from({ length: 13 }, (_, i) => { const a = i / 13 * TAU; return new THREE.Vector3(Math.cos(a) * (3.4 + (i % 3) * 0.35), 5.5 + Math.sin(a) * (2.3 + (i % 2) * 0.5), -1.2); });
    nodes.forEach((n, i) => { const m = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.17, 14, 10) : new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshBasicMaterial({ color: i % 2 ? '#58d7ff' : '#ffd23f' })); m.position.copy(n); live.add(m); });
    const links = []; nodes.forEach((n, i) => [1, 4].forEach(k => { const o = nodes[(i + k) % 13], d = o.clone().sub(n), m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, d.length(), 5), new THREE.MeshBasicMaterial({ transparent: true, color: '#9fb2ff' })); m.position.copy(n).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); live.add(m); links.push(m); }));
    tick.push(t => { pad.rotation.set(-0.12 + Math.sin(t * 0.9) * 0.08, Math.sin(t * 0.6) * 0.35, 0); pad.position.y = 5.3 + Math.sin(t * 1.3) * 0.15; keys.forEach((k, i) => { k.position.z = 0.55 - (Math.floor(t * 3) % 4 === i ? 0.1 : 0); }); links.forEach((l, i) => { l.material.opacity = 0.18 + 0.82 * Math.pow(Math.max(0, Math.sin(t * 1.7 - i * 0.9)), 6); }); });
  });

  // ---------- 6 Diffusion: a billboard that paints itself out of noise ----------
  station(6, 9.6, 9, (b, live) => {
    b.box(0, 0.12, -1.2, 7.6, 2.5, 4, '#a8503a'); b.windows(0, 0.4, -1.2, 7.6, 1.9, 4, 0.95, 1.3, 0.75, rnd); b.box(0, 2.6, -1.2, 7.9, 0.2, 4.3, '#efe0c8'); b.sign('DIFFUSION STUDIO', 0, 2.35, 0.86, 4.4, 0.5, '#ffffff', '#7a2e12');
    for (const x of [-3.4, -1.2, 1.2, 3.4]) { b.box(x, 2.8, -0.5, 0.14, 1, 0.14, '#3a4048'); b.box(x, 2.8, -1.9, 0.12, 4.4, 0.12, '#3a4048', 'solid', 0, 0.33); }
    b.box(0, 3.6, -0.55, 9.3, 5.7, 0.24, '#2b3036'); b.box(0, 3.5, 0, 9.4, 0.12, 0.8, '#5b6570'); for (let i = 0; i < 5; i++) { b.box(-3.6 + i * 1.8, 3.55, 0.75, 0.05, 0.05, 0.8, '#3a4048'); b.ball(-3.6 + i * 1.8, 3.62, 1.1, 0.13, '#fff0c9', 'glow'); }
    const W = 60, H = 36, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    let s = g.createLinearGradient(0, 0, 0, 24); s.addColorStop(0, '#2f4d9a'); s.addColorStop(0.55, '#ef7e6a'); s.addColorStop(1, '#ffd27a'); g.fillStyle = s; g.fillRect(0, 0, W, 25); g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(43, 17, 5, 0, 7); g.fill();
    s = g.createLinearGradient(0, 24, 0, 36); s.addColorStop(0, '#e98a63'); s.addColorStop(1, '#1f3f7d'); g.fillStyle = s; g.fillRect(0, 24, W, 12); g.fillStyle = '#ffe2a0'; [[39, 26, 9], [41, 29, 6], [38, 32, 8]].forEach(r => g.fillRect(r[0], r[1], r[2], 1));
    g.fillStyle = '#33365f'; [[2, 14, 4], [7, 10, 3], [11, 16, 5], [17, 12, 3]].forEach(([x, y, w]) => g.fillRect(x, y, w, 25 - y));
    const tri = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(v => g.lineTo(...v)); g.fill(); }; g.fillStyle = '#4a2a1c'; g.fillRect(28, 5, 1, 21); tri('#ffffff', [30, 6], [40, 25], [30, 25]); tri('#ff5a3d', [27, 8], [27, 25], [18, 25]); tri('#6b2f1c', [16, 26], [41, 26], [37, 32], [20, 32]);
    const d = g.getImageData(0, 0, W, H).data, N = W * H, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.142, 0.142, 0.12), new THREE.MeshBasicMaterial(), N), m = new THREE.Matrix4(), c = new THREE.Color(), base = [], noise = [];
    for (let i = 0; i < N; i++) { base.push(new THREE.Color().setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace)); noise.push(new THREE.Color(rnd(), rnd(), rnd()), rnd()); }
    mesh.position.set(0, 6.45, -0.36); live.add(mesh); api.clean = null; let shown = -1;
    tick.push(t => {
      const cyc = (t * 0.1) % 1, v = api.clean ?? (cyc < 0.5 ? cyc / 0.5 : cyc < 0.88 ? 1 : 1 - (cyc - 0.88) / 0.12); if (Math.abs(v - shown) < 0.002) return; shown = v; const n = Math.pow(1 - v, 0.8);
      for (let i = 0; i < N; i++) { const z = noise[i * 2 + 1]; mesh.setMatrixAt(i, m.makeTranslation((i % W - (W - 1) / 2) * 0.148, ((H - 1) / 2 - Math.floor(i / W)) * 0.148, z * n * 1.5)); mesh.setColorAt(i, c.copy(base[i]).lerp(noise[i * 2], n)); }
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    });
  });

  // ---------- 7 More projects: a street of three shops ----------
  station(7, 11, 6, b => {
    [['VOICEOVER', '#d9563f'], ['LOOK BUY', '#e8b23a'], ['FRAUD', '#3f8f6b']].forEach(([n, c], i) => {
      const x = -3 + i * 3, h = 4.3 + [0.4, 0, 0.9][i]; b.box(x, 0.12, 0, 2.9, h, 3.4, c); b.windows(x, 2.05, 0, 2.9, h - 2.2, 3.4, 0.62, 0.85, 0.8, rnd);
      b.box(x, 0.3, 1.72, 2.4, 1.1, 0.05, '#ffd68a', 'glow'); b.sign(n, x, 1.76, 1.77, 2.6, 0.5, '#ffffff', '#1d2127');
      if (i % 3 === 0) { b.geo(new THREE.CylinderGeometry(0.001, 1.06, 0.9, 4).rotateY(Math.PI / 4).scale(1.95, 1.2, 2.25), x, h + 0.66, 0, '#4b3a3f'); b.box(x, h + 0.12, 0, 2.9, 0.02, 3.4, '#4b3a3f'); } else if (i % 3 === 1) { b.box(x, h + 0.12, 0, 3, 0.2, 3.5, '#f5eedd'); b.box(x, h + 0.3, 1.3, 1.6, 0.45, 0.3, '#f5eedd'); } else { b.box(x, h + 0.12, 0, 3, 0.18, 3.5, '#efe6d3'); b.cyl(x, h + 0.3, -0.3, 0.38, 0.38, 0.7, '#9a6b48', 'solid', 14); b.cyl(x, h + 1, -0.3, 0.02, 0.44, 0.3, '#5f4636', 'solid', 14); }
      b.cyl(x + 1.2, 0.12, 2.7, 0.06, 0.08, 0.7, '#6b4a32', 'solid', 6); b.blob(x + 1.2, 1.05, 2.7, 0.36, '#6f9f49');
    });
  });

  // ---------- 8 Work: the CNC factory ----------
  station(8, 9.4, 8, (b, live) => {
    b.box(0, 0.12, -1.2, 8.6, 3, 4, '#c26a45'); b.sign('FACTORY FLOOR', -1.7, 2.6, 0.83, 4.2, 0.6, '#ffffff', '#0f4a52');
    for (let i = 0; i < 4; i++) { const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.15, 0), new THREE.Vector2(0, 1.3)]), g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false }); b.geo(g, -4.3 + i * 2.15, 3.12, -3.2, '#d8d2c4'); b.box(-4.31 + i * 2.15, 3.3, -1.2, 0.03, 0.95, 3.6, '#ffd68a', 'glow'); }
    for (const x of [2.6, 3.7]) { b.cyl(x, 0, -2.6, 0.34, 0.46, 7.4, '#a8503a', 'solid', 20); b.cyl(x, 6.6, -2.6, 0.37, 0.38, 0.4, '#f3e9d8', 'solid', 20); }
    const gear = (r, n, c) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i - 0.5) / (n * 4) * TAU, q = i % 4 < 2 ? r + 0.13 : r - 0.13; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); s.holes.push(new THREE.Path().absarc(0, 0, r * 0.38, 0, TAU)); return part(live, p => p.geo(new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), 0, 0, 0, c, 'metal')); };
    const g1 = gear(1.05, 14, '#ffc53d'), g2 = gear(0.6, 8, '#e9edf0'); g1.position.set(2.1, 1.75, 0.95); g2.position.set(3.72, 2.1, 0.95);
    b.box(-0.6, 0.12, 2.8, 5.4, 0.8, 2, '#39464f'); b.box(-0.6, 0.92, 2.8, 5, 0.07, 1.7, '#cfd6db', 'metal'); for (const z of [1.85, 3.75]) b.box(-0.6, 0.92, z, 5.4, 0.3, 0.14, '#ffc53d');
    const bridge = part(live, p => { p.box(0, 1.2, 2.8, 0.36, 0.5, 2.2, '#e9edf0'); for (const z of [1.85, 3.75]) p.box(0, 0.95, z, 0.36, 0.5, 0.2, '#e9edf0'); });
    const head = part(live, p => { p.box(0, 0.5, 0, 0.44, 0.75, 0.44, '#e0463a'); p.cyl(0, 0.25, 0, 0.14, 0.05, 0.28, '#c4ccd4', 'metal', 12); }), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4), new THREE.MeshBasicMaterial({ color: '#ff8a5c' })); live.add(beam);
    const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffe08a' }), 26); live.add(sparks); sparks.frustumCulled = false;
    const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#eef0f2', transparent: true, opacity: 0.75, roughness: 1 }), 18); puffs.frustumCulled = false; live.add(puffs); const m = new THREE.Matrix4();
    tick.push(t => {
      g1.rotation.z = t * 0.7; g2.rotation.z = -t * 0.7 * 14 / 8 + 0.2; const x = -0.6 + Math.sin(t * 0.7) * 2.1, z = 2.8 + Math.sin(t * 1.4) * 0.6; bridge.position.x = x; head.position.set(x, 1.12, z); beam.position.set(x, 1.2, z);
      for (let i = 0; i < 26; i++) { const u = (t * 2.2 + i * 0.137) % 1, a = i * 2.4; sparks.setMatrixAt(i, m.makeScale(1 - u, 1 - u, 1 - u).setPosition(x + Math.cos(a) * u * 0.9, 1 + u * 1.5 - u * u * 1.6, z + Math.sin(a) * u * 0.9)); } sparks.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 18; i++) { const u = (t * 0.1 + i / 18) % 1, s = 0.15 + u * 0.85; puffs.setMatrixAt(i, m.makeScale(s * (1 - u * u * 0.7), s * (1 - u * u * 0.7), s * (1 - u * u * 0.7)).setPosition((i % 2 ? 2.6 : 3.7) - u * u * 3, 7.2 + u * 4.6, -2.6 + Math.sin(i * 3) * u * 0.5)); } puffs.instanceMatrix.needsUpdate = true;
    });
  });

  // ---------- 9 Education: DePaul Center in Chicago and Terna Engineering College ----------
  station(9, 14, 8, (b, live) => {
    // DePaul Center: cream terra cotta, tall arches, green awnings, a deep cornice and flags
    b.in(-3.75, 0.12, -0.4, 0, d => {
      const cream = '#efe5cc', trim = '#fbf4e2', shade = '#d8caa8', W = 6, D = 3.6, base = 2.05, floors = 8, fh = 0.6, top = base + 0.3 + floors * fh;
      const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 14 }); };
      d.box(0, 0, 0, W, top, D, cream);
      for (let s = 0; s < 4; s++) {
        const len = s % 2 ? D : W, out = (s % 2 ? W : D) / 2, bays = s % 2 ? 4 : 7, step = (len - 0.2) / bays;
        d.in(0, 0, 0, s * Math.PI / 2, f => {
          for (let i = 0; i <= bays; i++) { const x = (i - bays / 2) * step; f.box(x, base + 0.3, out, 0.17, floors * fh, 0.1, trim); f.box(x, 0, out, 0.24, 0.3, 0.12, shade); if (i % 2) f.cyl(x, 1.5, out + 0.02, 0.09, 0.09, 0.05, shade, 'solid', 14, Math.PI / 2); }
          for (let i = 0; i < bays; i++) {
            const x = (i - (bays - 1) / 2) * step, w = step * 0.74;
            f.geo(arch(w + 0.12, 1.88), x, 0, out + 0.005, trim); f.geo(arch(w, 1.8), x, 0, out + 0.03, i % 3 ? '#b87430' : '#8f5a28', 'glow');
            f.box(x, 0.92, out + 0.05, w, 0.07, 0.04, '#3a2f2c'); f.box(x, 0.95, out + 0.05, 0.04, 0.8, 0.04, '#3a2f2c');
            f.box(x, 0.62, out + 0.17, w + 0.04, 0.34, 0.04, '#1f7a5f', 'solid', 0, 0.85);
            for (let k = 0; k < floors; k++) { const y = base + 0.42 + k * fh; f.box(x, y, out + 0.005, w, 0.38, 0.02, rnd() < 0.6 ? pick(['#ffd68a', '#ffc266', '#ffe9bd', '#cfe4ff']) : '#0c1018', 'glow'); for (const m of [-0.25, 0.25]) f.box(x + m * w, y, out + 0.02, 0.03, 0.38, 0.02, '#3a2f2c'); f.box(x, y - 0.05, out + 0.03, w + 0.04, 0.04, 0.06, trim); }
          }
          for (let i = 0; i < len / 0.17; i++) f.box((i + 0.5) * 0.17 - len / 2, top + 0.02, out + 0.12, 0.08, 0.13, 0.14, shade);
        });
      }
      d.box(0, base, 0, W + 0.22, 0.14, D + 0.22, trim); d.box(0, base + 0.14, 0, W + 0.12, 0.12, D + 0.12, shade);
      d.box(0, top, 0, W + 0.16, 0.14, D + 0.16, trim); d.box(0, top + 0.14, 0, W + 0.62, 0.13, D + 0.62, trim); d.box(0, top + 0.27, 0, W + 0.4, 0.1, D + 0.4, shade); d.box(0, top + 0.37, 0, W - 0.2, 0.06, D - 0.2, '#8b8f94');
      d.box(-1.4, top + 0.4, -0.5, 1.5, 0.6, 1.2, '#cbbf9f'); d.box(1.6, top + 0.4, -0.4, 0.9, 0.4, 0.9, '#9aa4ad');
      d.box(0, top + 0.44, 1.52, 4.7, 0.72, 0.1, '#0b4f9e'); for (const x of [-2, 0, 2]) d.box(x, top + 0.38, 1.35, 0.07, 0.6, 0.07, '#2f353c'); d.sign('DEPAUL UNIVERSITY', 0, top + 0.8, 1.58, 4.6, 0.62, '#ffffff', '#0b4f9e');
      // Flags over the pavement, moving a little in the wind
      const flags = [-2.45, -0.82, 0.82, 2.45].map((x, i) => {
        d.cyl(x, 1.55, 1.82, 0.025, 0.03, 1.15, '#3a2f2c', 'solid', 8, 0.95);
        const g = part(live, p => p.box(0, -1.05, 0, 0.62, 1.05, 0.03, ['#e0283a', '#1767c4', '#f5b52e', '#1767c4'][i])); g.position.set(x - 3.75, 2.28, 1.9); return g;
      });
      tick.push(t => flags.forEach((g, i) => { g.rotation.set(Math.sin(t * 1.3 + i) * 0.14, 0.35 + Math.sin(t * 0.9 + i * 1.4) * 0.3, 0.04); }));
    });

    // Terna Engineering College: white stepped wings, a glass centre and a teal dome
    b.in(3.65, 0.12, -0.5, 0, d => {
      const white = '#f7f6f1', trim = '#e3e0d6', glass = () => rnd() < 0.7 ? pick(['#ffd68a', '#ffe9bd', '#cfe4ff']) : '#0c1018';
      const win = (x, y, z, w = 0.36, h = 0.36) => { d.box(x, y, z, w, h, 0.02, glass(), 'glow'); d.box(x, y - 0.05, z, w + 0.1, 0.05, 0.08, trim); d.box(x, y, z + 0.012, 0.025, h, 0.012, '#6b7480'); };
      const block = (x, w, h, z, dep) => { d.box(x, 0, z, w, h, dep, white); d.box(x, h, z, w + 0.12, 0.1, dep + 0.12, trim); return z + dep / 2 + 0.01; };
      let f = block(0, 1.95, 4.75, 0.1, 2.9);
      for (const s of [-1, 1]) {
        d.box(s * 0.42, 0, f, 0.17, 4.95, 0.12, white); d.box(s * 0.42, 4.95, f, 0.25, 0.08, 0.2, trim);
        for (const y of [1.55, 2.5, 3.5]) win(s * 0.73, y, f, 0.28, 0.42);
        const z1 = block(s * 1.6, 1.3, 3.55, -0.3, 2.5); for (const y of [0.6, 1.6, 2.65]) for (const x of [1.25, 1.72]) win(s * x, y, z1, 0.3);
        const z2 = block(s * 2.05, 0.62, 2.85, 0, 2.5); for (const y of [0.55, 1.35, 2.1]) win(s * 2.05, y, z2, 0.34, 0.42);
        const z3 = block(s * 2.85, 1.3, 2.75, -0.2, 2.4); for (const y of [0.5, 1.3, 2.05]) win(s * 3.16, y, z3, 0.38);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) d.cyl(s * (2.5 + i * 0.13), 0.45 + j * 0.24, z3, 0.045, 0.045, 0.02, '#8a8f94', 'solid', 8, Math.PI / 2);
        block(s * 2.1, 0.85, 4.35, -0.95, 1); win(s * 2.1, 3.7, -0.44, 0.3, 0.3);
        for (const y of [0.6, 1.5, 2.2]) for (const z of [-0.9, 0.1]) d.box(s * 3.505, y, z, 0.02, 0.36, 0.4, glass(), 'glow');
      }
      for (let k = 0; k < 3; k++) { d.box(0, 1.35 + k * 0.76, f, 0.64, 0.56, 0.03, '#7fc4e8', 'glow'); for (const x of [-0.11, 0.11]) d.box(x, 1.35 + k * 0.76, f + 0.02, 0.025, 0.56, 0.02, '#51606e'); }
      const cap = new THREE.Shape(); cap.moveTo(-0.32, 0); cap.lineTo(-0.32, 0.34); cap.quadraticCurveTo(0, 0.68, 0.32, 0.34); cap.lineTo(0.32, 0); d.geo(new THREE.ExtrudeGeometry(cap, { depth: 0.03, bevelEnabled: false }), 0, 3.66, f - 0.01, '#7fc4e8', 'glow');
      // Dome on a ring of small columns
      const dome = '#2f9aa3'; d.cyl(0, 4.85, 0.3, 0.62, 0.68, 0.14, trim); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; d.cyl(Math.cos(a) * 0.5, 4.99, 0.3 + Math.sin(a) * 0.5, 0.045, 0.045, 0.4, white, 'solid', 8); } d.cyl(0, 4.99, 0.3, 0.36, 0.36, 0.4, '#ffe9bd', 'glow');
      d.cyl(0, 5.39, 0.3, 0.68, 0.68, 0.1, '#bfe3e3'); d.geo(new THREE.SphereGeometry(0.62, 28, 14, 0, TAU, 0, Math.PI / 2), 0, 5.48, 0.3, dome); for (let i = 0; i < 6; i++) d.geo(new THREE.TorusGeometry(0.625, 0.018, 6, 28, Math.PI), 0, 5.48, 0.3, '#7cc7cb', 'solid', i * Math.PI / 6); d.cyl(0, 6.08, 0.3, 0.05, 0.16, 0.16, dome); d.cyl(0, 6.2, 0.3, 0.01, 0.035, 0.42, '#f0c75a', 'metal', 8);
      // Porch
      for (const s of [-1, 1]) d.box(s * 0.95, 0, 1.95, 0.26, 0.95, 0.8, white); const porch = new THREE.Shape(); porch.moveTo(-1.08, 0.5); porch.lineTo(-1.08, 0); porch.lineTo(-0.82, 0); porch.quadraticCurveTo(0, 0.42, 0.82, 0); porch.lineTo(1.08, 0); porch.lineTo(1.08, 0.5); d.geo(new THREE.ExtrudeGeometry(porch, { depth: 0.8, bevelEnabled: false }), 0, 0.72, 1.55, white); d.box(0, 0, 1.6, 1.5, 0.75, 0.04, '#ffd68a', 'glow');
      d.box(0, 1.22, 1.95, 4.3, 0.54, 0.86, white); d.sign('TERNA ENGINEERING COLLEGE', 0, 1.49, 2.39, 4.2, 0.48, '#1c2430', '#f7f6f1');
      // Railings with a black and yellow kerb
      for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) d.box(s * (1.45 + i * 1.05), 0, 3.05, 0.17, 0.62, 0.17, trim); for (let i = 0; i < 18; i++) d.box(s * (1.55 + i * 0.115), 0.05, 3.05, 0.018, 0.48, 0.018, '#59616b'); for (const y of [0.12, 0.46]) d.box(s * 2.5, y, 3.05, 2.1, 0.025, 0.025, '#59616b'); }
      for (let i = 0; i < 20; i++) d.box((i - 9.5) * 0.36, 0, 3.75, 0.36, 0.14, 0.22, i % 2 ? '#1d2127' : '#ffc61a');
    });
    // Floodlights, so the stone keeps its colour after sunset
    const flood = [[-3.4, '#ffe2b0', -3.75, 3.6], [3.9, '#fff4e2', 3.65, 2.6]].map(([x, c, tx, ty]) => { const l = new THREE.SpotLight(c, 0, 26, 0.62, 0.7, 1.2); l.position.set(x, 3.2, 12.5); l.target.position.set(tx, ty, 0); live.add(l, l.target); return l; });
    tick.push((t, dt, night) => flood.forEach(l => { l.intensity = Math.max(0, night - 0.2) * 33; }));
    // Mechatronics: a robot arm in the front yard
    const orange = '#ff7a1a', dark = '#2b3038', arm = new THREE.Group(); arm.position.set(6.75, 0.12, 1.75); live.add(arm);
    b.cyl(6.75, 0.12, 1.75, 0.5, 0.56, 0.16, '#8d949c'); b.box(5.8, 0.12, 2, 0.5, 0.3, 0.5, '#8d949c');
    const turn = part(arm, p => { p.cyl(0, 0.16, 0, 0.3, 0.36, 0.34, orange); p.box(0, 0.45, 0, 0.36, 0.34, 0.3, orange); }), upper = part(turn, p => { p.box(0, 0, 0, 0.22, 1.05, 0.24, orange); p.cyl(0, 0, -0.2, 0.19, 0.19, 0.4, dark, 'solid', 18, Math.PI / 2); }), fore = part(upper, p => { p.box(0, 0, 0, 0.17, 0.85, 0.19, orange); p.cyl(0, 0, -0.17, 0.16, 0.16, 0.34, dark, 'solid', 18, Math.PI / 2); }), hand = part(fore, p => { p.cyl(0, 0, 0, 0.09, 0.09, 0.12, dark); for (const s of [-1, 1]) p.box(s * 0.09, 0.1, 0, 0.045, 0.22, 0.1, '#dfe5ea', 'metal'); p.box(0, 0.2, 0, 0.16, 0.16, 0.16, '#3fb6ff', 'neon'); });
    upper.position.y = 0.68; fore.position.y = 1.05; hand.position.y = 0.85;
    tick.push(t => { turn.rotation.y = Math.sin(t * 0.5) * 0.55; upper.rotation.z = 0.35 + Math.sin(t * 0.8) * 0.22; fore.rotation.z = 1.25 + Math.sin(t * 0.8 + 1) * 0.35; hand.rotation.z = 0.7 + Math.sin(t * 0.8 + 2) * 0.3; });
  });

  // ---------- 10 Skills: a freight yard, one container for each skill ----------
  const yard = [['#d9563f', ['Python', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'XGBoost', 'Hugging Face', 'Vision']], ['#e0a52e', ['Fine tuning', 'RAG', 'LangChain', 'LangGraph', 'AI agents', 'Evaluation', 'Guardrails']], ['#2f9468', ['Docker', 'Kubernetes', 'Airflow', 'MLflow', 'vLLM', 'ONNX', 'pytest']], ['#3274b8', ['SQL', 'PySpark', 'Pandas', 'PostgreSQL', 'DynamoDB', 'FAISS', 'ChromaDB']], ['#6d4fa3', ['AWS', 'GCP', 'Modal', 'FastAPI', 'Next.js', 'React', 'TypeScript']]];
  station(10, 11, 9, (b, live) => {
    const crate = (p, x, y, z, c) => { p.box(x, y, z, 2.02, 0.84, 1.5, c); for (let k = 0; k < 9; k++) p.box(x - 0.88 + k * 0.22, y + 0.05, z, 0.05, 0.74, 1.56, c); };
    yard.forEach(([c, list], i) => list.forEach((n, k) => { const x = -4.24 + i * 2.12, y = 0.12 + k * 0.87; crate(b, x, y, 0, c); b.sign(n, x, y + 0.42, 0.8, 1.8, 0.5, i === 1 ? '#2b1d00' : '#ffffff', c); }));
    for (const x of [-5.6, 5.6]) { for (const z of [-1.4, 2.6]) b.box(x, 0.12, z, 0.26, 7.8, 0.26, '#f0b429'); b.box(x, 7.7, 0.6, 0.34, 0.34, 4.4, '#f0b429'); } b.box(0, 7.9, 1.4, 11.8, 0.42, 0.42, '#f0b429'); b.box(0, 7.9, -0.2, 11.8, 0.42, 0.42, '#f0b429');
    const lift = part(live, p => { p.box(0, 7.75, 0.6, 1.1, 0.4, 2.2, '#2f353c'); }), load = part(live, p => { crate(p, 0, 0, 0, '#f4f6f8'); for (const [x, z] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]]) p.box(x, 0.84, z, 0.03, 6, 0.03, '#2f353c'); });
    tick.push(t => { const x = Math.sin(t * 0.35) * 4.2; lift.position.x = x; load.position.set(x, 0.3 + (Math.sin(t * 0.7) + 1) * 0.35, 2.75); });
  });

  // ---------- 11 Contact: the pier, a wheel and a lighthouse ----------
  station(11, 8, 6, b => { b.box(0, 0.12, 0, 6.4, 2.2, 3.4, '#e9e0cc'); b.windows(0, 0.3, 0, 6.4, 1.9, 3.4, 0.8, 1.4, 0.95, rnd); for (const x of [-3.2, 3.2]) { b.box(x, 0.12, 0.6, 1.3, 3.8, 1.3, '#b9654a'); b.geo(new THREE.CylinderGeometry(0.001, 1, 1.1, 4).rotateY(Math.PI / 4), x, 4.45, 0.6, '#3f7f8c'); } b.sign('PIER', 0, 2.75, 1.74, 2.4, 0.7, '#ffffff', '#b3321a'); });
  const pa = angle(11), pf = facing(pa), pier = new THREE.Group(), [px, pz] = polar(pa, 0); pier.rotation.y = pf; world.add(pier);
  fixed.in(0, 0, 0, pf, b => {
    b.box(0, -0.25, 46.5, 7, 0.32, 21, '#a9825a'); for (let i = 0; i < 26; i++) b.box(0, 0.07, 36.6 + i * 0.8, 7, 0.02, 0.06, '#7d5c3e'); for (let i = 0; i < 8; i++) for (const x of [-3.2, 3.2]) { b.cyl(x, -0.74, 37.5 + i * 2.7, 0.16, 0.16, 0.64, '#5f4636', 'solid', 8); b.cyl(x, 0.05, 37.5 + i * 2.7, 0.03, 0.04, 1.1, '#2f353c', 'solid', 6); b.ball(x, 1.2, 37.5 + i * 2.7, 0.13, '#ffdf9e', 'glow'); }
    b.cyl(0, 0.05, 54.6, 0.95, 1.35, 5.2, '#fbf6ea', 'solid', 28); b.cyl(0, 1.6, 54.6, 1.18, 1.27, 1.1, '#d9412f', 'solid', 28); b.cyl(0, 3.6, 54.6, 1.06, 1.13, 0.9, '#d9412f', 'solid', 28); b.cyl(0, 5.25, 54.6, 1.25, 1.25, 0.14, '#2f353c'); b.cyl(0, 5.39, 54.6, 0.6, 0.6, 0.95, '#fff0c0', 'neon'); b.cyl(0, 6.34, 54.6, 0.05, 0.85, 0.7, '#d9412f');
    for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(k * 1.05, 0.05, 45 + s * 0.75, 0.2, 5.5, 0.2, '#e9edf0', 'solid', 0, 0, k * 0.2);
    for (const [z, c] of [[39.4, '#e0a52e'], [49.6, '#3274b8']]) { b.box(-2, 0.05, z, 1.8, 1.1, 1.4, '#f5eedd'); b.geo(new THREE.CylinderGeometry(0.001, 1.4, 0.8, 4).rotateY(Math.PI / 4), -2, 1.55, z, c); b.box(-1.08, 0.4, z, 0.03, 0.5, 0.9, '#ffd68a', 'glow'); }
  });
  const makeWheel = () => { const w = new THREE.Group(), spin = part(w, p => { for (const z of [-0.45, 0.45]) { p.ring(0, 0, z, 4.3, 0.08, '#ffffff', 'metal'); p.ring(0, 0, z, 3.3, 0.04, '#ffffff', 'metal'); for (let i = 0; i < 16; i++) p.in(0, 0, z, 0, q => q.box(0, 0, 0, 0.05, 4.3, 0.05, '#e9edf0', 'solid', 0, 0, i / 16 * TAU)); } for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; p.ball(Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0.56, 0.085, ['#ffd23f', '#ff6b5c', '#7ad7ff'][i % 3], 'neon'); } p.cyl(0, 0, -0.6, 0.35, 0.35, 1.2, '#e0463a', 'solid', 20, Math.PI / 2); }); const cabs = Array.from({ length: 16 }, (_, i) => { const g = part(w, p => { p.geo(box(0.62, 0.62, 0.8, 0.12), 0, -0.45, 0, ['#e0463a', '#ffc53d', '#3d8bd6', '#33a673'][i % 4]); p.box(0, -0.55, 0.41, 0.42, 0.26, 0.01, '#ffe9bd', 'glow'); }); return g; }); w.turn = t => { spin.rotation.z = t; cabs.forEach((g, i) => { const a = i / 16 * TAU + t; g.position.set(Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0); }); }; w.position.set(0, 5.6, 45); return w; };
  const wheel = makeWheel(); pier.add(wheel);
  const cone = new THREE.ConeGeometry(2.4, 30, 28, 14, true).translate(0, -15, 0), cp = cone.attributes.position, fade = new Float32Array(cp.count * 3);
  for (let i = 0; i < cp.count; i++) fade.fill(Math.pow(1 + cp.getY(i) / 30, 1.8), i * 3, i * 3 + 3);
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3)); cone.rotateX(-Math.PI / 2);
  const ray = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: '#fff0b8', vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); ray.position.set(0, 5.85, 54.6); pier.add(ray);
  const pierHit = new THREE.Mesh(new THREE.BoxGeometry(9, 11, 22), new THREE.MeshBasicMaterial({ visible: false })); pierHit.position.set(0, 5, 46); pierHit.userData.stop = 11; pier.add(pierHit); hits.push(pierHit);

  // ---------- Trains ----------
  const car = (stripe) => p => { p.geo(box(3.2, 1.15, 1.3, 0.16), 0, 0.72, 0, '#dfe5ea', 'metal'); p.box(0, 0.42, 0, 3.22, 0.16, 1.32, stripe); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) p.box(-1.25 + i * 0.5, 0.74, s * 0.655, 0.36, 0.36, 0.01, '#fff0c9', 'glow'); p.box(s * 1.605, 0.72, 0, 0.01, 0.4, 0.8, '#fff0c9', 'glow'); p.box(s * 1, 0, 0, 0.7, 0.2, 1, '#2f353c'); } p.box(0, 1.29, 0, 2.2, 0.12, 0.7, '#9aa4ad'); };
  const train = (r, stripe, n) => { const cars = Array.from({ length: n }, () => part(world, car(stripe))); return a => cars.forEach((c, i) => { const q = a + i * 3.42 / r; c.position.set(Math.cos(q) * r, 2.98, Math.sin(q) * r); c.rotation.y = facing(q); }); };
  api.ride = train(19.7, '#e0463a', 4); const other = train(18.1, '#2f7fd0', 3); tick.push(t => other(t * 0.13));

  // ---------- Cars, boats, clouds ----------
  const autos = Array.from({ length: 22 }, (_, i) => { const g = part(world, p => { const c = pick(['#e0463a', '#f4f6f8', '#3274b8', '#ffc53d', '#2f353c', '#5f9147']); p.geo(box(0.95, 0.28, 0.46, 0.07), 0, 0.24, 0, c); p.geo(box(0.5, 0.24, 0.4, 0.07), -0.05, 0.46, 0, '#26323d'); p.box(0.48, 0.2, 0, 0.02, 0.08, 0.38, '#fff3c9', 'glow'); p.box(-0.48, 0.2, 0, 0.02, 0.08, 0.38, '#ff4a3a', 'glow'); }); return { g, d: i % 2 ? 1 : -1, a: i / 22 * TAU, v: 0.05 + rnd() * 0.015 }; });
  tick.push(t => autos.forEach(o => { const a = o.a + (o.d > 0 ? 0.055 : -0.055) * t, r = o.d > 0 ? 34.5 : 33.3; o.g.position.set(Math.cos(a) * r, 0.05, Math.sin(a) * r); o.g.rotation.y = facing(a) + (o.d > 0 ? Math.PI : 0); }));
  const boats = [[47, 0.6, '#ff6b4a'], [52, 2.6, '#ffffff'], [49, 3.7, '#ffd23f'], [56, 4.9, '#ffffff'], [50, 5.6, '#58b7ff'], [60, 1.15, '#ffffff'], [58, 0.15, '#ff9ec4']].map(([r, a, c]) => { const g = part(world, p => { p.geo(box(1.7, 0.4, 0.62, 0.16), 0, 0.1, 0, '#f4f6f8'); p.box(0, 0.24, 0, 1.4, 0.08, 0.46, '#a9825a'); p.cyl(0.1, 0.2, 0, 0.03, 0.04, 2.6, '#5f4636', 'solid', 6); const s = (l, h) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(l, 0), new THREE.Vector2(0, h)]), { depth: 0.03, bevelEnabled: false }); p.geo(s(-0.95, 2.1), 0.04, 0.5, 0, c); p.geo(s(0.72, 1.8), 0.16, 0.5, 0, '#fbf6ea'); p.ball(0.1, 2.85, 0, 0.06, '#fff0c9', 'glow'); }); return { g, r, a }; });
  tick.push(t => boats.forEach((o, i) => { const a = o.a - t * 0.006 * (1 + i % 3); o.g.position.set(Math.cos(a) * o.r, -0.78 + Math.sin(t * 1.1 + i) * 0.05, Math.sin(a) * o.r); o.g.rotation.set(Math.sin(t * 0.9 + i) * 0.05, facing(a), Math.sin(t * 0.7 + i) * 0.04); }));
  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 1 });
  const clouds = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), cloudMat); const r = 1.1 + rnd() * 1.1; s.scale.set(r * 1.25, r * 0.72, r); s.position.set((k - 2) * 1.5, rnd() * 0.6, rnd() * 1.2); g.add(s); } world.add(g); return { g, a: i / 9 * TAU, r: 6 + rnd() * 16, y: 25 + rnd() * 5 }; });
  api.cloudMat = cloudMat; tick.push(t => clouds.forEach(o => { const a = o.a + t * 0.008; o.g.position.set(Math.cos(a) * o.r, o.y, Math.sin(a) * o.r); o.g.rotation.y = facing(a); }));

  const solid = fixed.build(); world.add(solid);
  // A flipped copy under the water makes the reflection
  const mirror = new THREE.Group(); mirror.scale.y = -1; mirror.position.y = -1.5; const copy = solid.clone(); copy.traverse(o => { o.castShadow = o.receiveShadow = false; }); mirror.add(copy);
  const ph = new THREE.Group(); ph.rotation.y = pf; const wheel2 = makeWheel(); wheel2.traverse(o => { o.castShadow = false; }); ph.add(wheel2); mirror.add(ph); world.add(mirror);
  tick.push((t, dt, night) => { wheel.turn(t * 0.12); wheel2.turn(t * 0.12); ray.rotation.y = t * 0.5; ray.material.opacity = night * 0.3; ray.visible = night > 0.05; });
  return { world, tick, hits, api };
}
