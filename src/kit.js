import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Shared materials. "night" goes from 0 to 1 and turns the windows on.
export const mats = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 }),
  glow: new THREE.MeshStandardMaterial({ vertexColors: true, color: '#3b5872', roughness: 0.18, metalness: 0.35, emissive: '#ffffff', emissiveIntensity: 0 }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
mats.glow.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor;');
};

const unit = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed(),
  plane: new THREE.PlaneGeometry(1, 1).toNonIndexed(),
  ball: new THREE.SphereGeometry(1, 20, 14).toNonIndexed(),
  blob: new THREE.IcosahedronGeometry(1, 1),
};
const col = new THREE.Color(), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
const compose = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.clone().setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// Collects many small shapes and turns them into a few meshes
export class Bag {
  constructor() { this.parts = {}; this.m = new THREE.Matrix4(); this.stack = []; }
  in(x, y, z, ry, fn, s = 1) { this.stack.push(this.m.clone()); this.m.multiply(compose(x, y, z, ry, s)); fn(this); this.m = this.stack.pop(); return this; }
  put(geo, local, c, kind = 'solid') {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(tmp.multiplyMatrices(this.m, local));
    const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(c);
    for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    (this.parts[kind] ??= []).push(g); return this;
  }
  box(x, y, z, w, h, d, c, kind, ry = 0, rx = 0, rz = 0) { return this.put(unit.box, compose(x, y, z, ry, w, h, d, rx, rz), c, kind); }
  cyl(x, y, z, r1, r2, h, c, kind, seg = 24, rx = 0, rz = 0) { return this.put(new THREE.CylinderGeometry(r1, r2, h, seg).translate(0, h / 2, 0), compose(x, y, z, 0, 1, 1, 1, rx, rz), c, kind); }
  ball(x, y, z, r, c, kind, sy = r, sz = r) { return this.put(unit.ball, compose(x, y, z, 0, r, sy, sz), c, kind); }
  blob(x, y, z, r, c, sy = r) { return this.put(unit.blob, compose(x, y, z, x * 7 + z, r, sy, r), c); }
  ring(x, y, z, r, t, c, kind, rx = 0, arc = Math.PI * 2, seg = 48) { return this.put(new THREE.TorusGeometry(r, t, 8, seg, arc), compose(x, y, z, 0, 1, 1, 1, rx), c, kind); }
  geo(g, x, y, z, c, kind, ry = 0, rx = 0, rz = 0) { return this.put(g, compose(x, y, z, ry, 1, 1, 1, rx, rz), c, kind); }
  // A wall of windows on the four sides of a box
  windows(x, y, z, w, h, d, cw = 0.42, ch = 0.5, lit = 0.6, rnd = Math.random) {
    const warm = ['#ffd68a', '#ffc266', '#ffe9bd', '#cfe4ff'];
    for (let s = 0; s < 4; s++) {
      const len = s % 2 ? d : w, off = (s % 2 ? w : d) / 2 + 0.012, nx = Math.max(1, Math.floor((len - 0.16) / cw)), ny = Math.max(1, Math.floor((h - 0.2) / ch));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const u = (i - (nx - 1) / 2) * ((len - 0.12) / nx), a = s * Math.PI / 2;
        this.put(unit.plane, compose(x + Math.sin(a) * off + Math.cos(a) * u, y + 0.15 + (j + 0.5) * ((h - 0.2) / ny), z + Math.cos(a) * off - Math.sin(a) * u, a, cw * 0.62, ch * 0.62, 1), rnd() < lit ? warm[Math.floor(rnd() * 4)] : '#0c1018', 'glow');
      }
    }
    return this;
  }
  sign(text, x, y, z, w, h, fg = '#ffffff', bg = '#17181c', ry = 0, rx = 0) { signs.push({ text, w, h, fg, bg, m: this.m.clone().multiply(compose(x, y, z, ry, w, h, 1, rx)) }); return this; }
  build(shadow = true) {
    const g = new THREE.Group();
    for (const [k, list] of Object.entries(this.parts)) {
      const mesh = new THREE.Mesh(mergeGeometries(list), mats[k]);
      mesh.castShadow = shadow && k !== 'glow' && k !== 'neon'; mesh.receiveShadow = k !== 'neon'; g.add(mesh);
    }
    return g;
  }
}
export const part = (parent, fn, shadow) => { const b = new Bag(); fn(b); const g = b.build(shadow); parent.add(g); return g; };

// All lettering in the city shares one texture
const signs = [];
export function buildSigns() {
  const S = 2048, cell = 104, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), geos = []; let cx = 0, cy = 0;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const s of signs) {
    const w = Math.min(S, Math.round(cell * s.w / s.h)); if (cx + w > S) { cx = 0; cy += cell + 2; }
    g.fillStyle = s.bg; g.fillRect(cx, cy, w, cell); g.fillStyle = s.fg;
    let f = 70; do { g.font = `800 ${f}px Overpass, Arial, sans-serif`; f -= 3; } while (g.measureText(s.text).width > w - 26 && f > 14);
    g.fillText(s.text, cx + w / 2, cy + cell / 2 + f * 0.09);
    const p = new THREE.PlaneGeometry(1, 1), uv = p.attributes.uv;
    for (let i = 0; i < 4; i++) uv.setXY(i, (cx + 1 + uv.getX(i) * (w - 2)) / S, 1 - (cy + 1 + (1 - uv.getY(i)) * (cell - 2)) / S);
    p.applyMatrix4(s.m); geos.push(p); cx += w + 2;
  }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  mats.sign = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.1, roughness: 0.6 });
  return new THREE.Mesh(mergeGeometries(geos), mats.sign);
}
// Repeatable random numbers so the city is the same on every visit
export const seeded = (a = 7) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
