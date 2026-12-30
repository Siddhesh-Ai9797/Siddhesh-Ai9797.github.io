import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildTown, angle, facing, STOPS, STEP } from './town.js';
import { mats, buildSigns } from './kit.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, canvas = $('#scene'), sections = $$('main section'), stops = $$('#line a');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const { clamp, lerp } = THREE.MathUtils, ease = t => t * t * (3 - 2 * t);

// ---------- Page controls that work with or without 3D ----------
const quick = $('#quick'); $$('[data-quick]').forEach(b => b.addEventListener('click', () => quick.showModal()));
quick.addEventListener('click', e => { if (e.target === quick || e.target.closest('a[href^="#"]')) quick.close(); });
let api = {};
const group = (sel, fn) => { const l = $$(sel); l.forEach((b, i) => b.addEventListener('click', () => { l.forEach(o => o.setAttribute('aria-pressed', o === b)); fn(i); })); };
group('[data-search]', i => { api.search = i === 1; $('#facts').textContent = i ? '81% of facts correct. 19 of the 24 floors are lit.' : '62% of facts correct. 15 of the 24 floors are lit.'; });
const SQL = ["SELECT month, SUM(total) FROM orders\nGROUP BY month ORDER BY month;", "SELECT name, SUM(total) AS spent FROM customers\nJOIN orders USING (customer_id)\nGROUP BY name ORDER BY spent DESC LIMIT 5;", "SELECT product FROM stock\nWHERE quantity < reorder_level;"];
group('[data-ask]', i => { api.tank = i; $('#sql').textContent = SQL[i]; });
$('#clean').addEventListener('input', e => { api.clean = e.target.value / 100; });

function start() {
  const phone = () => innerWidth <= 860;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: phone(), powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 1, 600);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog('#fff', 60, 200);

  const town = buildTown(); scene.add(town.world, buildSigns()); Object.assign(town.api, { search: api.search ?? true, tank: api.tank ?? -1, clean: api.clean ?? null }); api = town.api;
  const hemi = new THREE.HemisphereLight('#ffffff', '#8d8a6a', 1), sun = new THREE.DirectionalLight('#ffffff', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone() ? 1024 : 2048); sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.0004; scene.add(hemi, sun, sun.target);

  // Light through the day. Each row: moment, sky, horizon, water, sun colour, sun strength, sun height, fill, night
  const C = c => new THREE.Color(c);
  const day = [
    [0.00, '#4c93ea', '#ffe3c8', '#2f9fc4', '#ffdcae', 3.1, 0.5, 0.95, 0.05],
    [0.14, '#4a97e6', '#d3ebf8', '#1f94c6', '#fff0d6', 3.2, 0.85, 1.15, 0.0],
    [0.42, '#4d93dd', '#dcebf0', '#1f8cc0', '#ffedcc', 3.1, 0.8, 1.1, 0.0],
    [0.60, '#5f8bd0', '#ffcf96', '#3f8bb0', '#ffb869', 3.2, 0.42, 0.9, 0.25],
    [0.79, '#38417f', '#f08e72', '#4c5f8f', '#ff8a5a', 2.4, 0.27, 0.65, 0.7],
    [0.90, '#161d4a', '#5a5590', '#25356b', '#a9b4ff', 0.9, 0.6, 0.42, 1.0],
    [1.00, '#070c26', '#27407a', '#13244f', '#a9c0ff', 0.75, 0.7, 0.34, 1.0],
  ].map(r => [r[0], C(r[1]), C(r[2]), C(r[3]), C(r[4]), ...r.slice(5)]);
  const now = { top: C('#000'), hor: C('#000'), sea: C('#000'), sun: C('#000'), power: 0, high: 0, fill: 0, night: 0 };
  const light = u => { let i = 0; while (i < day.length - 2 && u > day[i + 1][0]) i++; const a = day[i], b = day[i + 1], f = ease(clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); ['top', 'hor', 'sea', 'sun'].forEach((k, j) => now[k].copy(a[j + 1]).lerp(b[j + 1], f)); ['power', 'high', 'fill', 'night'].forEach((k, j) => { now[k] = lerp(a[j + 5], b[j + 5], f); }); };

  const uni = { top: { value: now.top }, hor: { value: now.hor }, sea: { value: now.sea }, glow: { value: now.sun }, dir: { value: new THREE.Vector3() }, night: { value: 0 }, time: { value: 0 }, eye: { value: camera.position } };
  const tail = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,glow,dir;uniform float night;
      float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.5,y),.62));float s=max(dot(n,dir),0.);
      c+=glow*(pow(s,900.)*4.*(1.-night*.6)+pow(s,14.)*.16*(1.-night));vec3 g=floor(n*150.);float st=step(.9972,h(g));vec3 f=fract(n*150.)-.5;c+=st*smoothstep(.3,.0,length(f))*night*smoothstep(.04,.3,y)*1.2;
      gl_FragColor=vec4(c,1.);${tail}}` }));
  scene.add(sky);
  const sea = new THREE.Mesh(new THREE.RingGeometry(38, 420, 128, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: uni,
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform vec3 top,hor,sea,glow,dir,eye;uniform float time,night;
      void main(){vec2 p=w.xz;float r=length(p);vec2 g=vec2(0.);float a=.5,f=.55;for(int i=0;i<5;i++){float t=float(i)*2.4;vec2 k=vec2(cos(t),sin(t));g+=k*cos(dot(p,k)*f+time*(.7+float(i)*.25))*a;f*=1.75;a*=.62;}
      vec3 v=eye-w;float dist=length(v);v/=dist;vec3 n=normalize(vec3(g.x*.1,1.,g.y*.1));float fr=pow(1.-max(dot(v,n),0.),3.);
      vec3 c=mix(sea,mix(hor,top,.35),clamp(fr*.9+.06,0.,1.));float sp=pow(max(dot(reflect(-dir,n),v),0.),140.);c+=glow*sp*(1.3-night*.5);
      float foam=smoothstep(41.6,40.4,r+sin(atan(p.y,p.x)*46.+time)*.22+g.x*.3);c=mix(c,mix(vec3(1.),sea,night*.75),foam*.55);
      float far=smoothstep(90.,330.,dist);c=mix(c,hor,far);gl_FragColor=vec4(c,mix(.80,1.,max(far,foam)));${tail}}` }));
  sea.position.y = -0.75; scene.add(sea);
  const bed = new THREE.Mesh(new THREE.RingGeometry(38, 420, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false })); bed.position.y = -30; scene.add(bed);

  // Camera stops: how far out, how high, what it looks at, and how far to one side
  const view = [
    { r: 100, y: 23, tr: 0, ty: 7.5, o: 0 }, { r: 57, y: 12, tr: 27, ty: 5.4, o: 0.2 }, { r: 52, y: 9.5, tr: 28.5, ty: 2.9, o: -0.16 }, { r: 54, y: 10.5, tr: 28, ty: 3.6, o: 0.17 }, { r: 52, y: 10, tr: 28.5, ty: 3.1, o: -0.15 },
    { r: 55, y: 9.5, tr: 28, ty: 4.3, o: 0.16 }, { r: 57, y: 9.5, tr: 28, ty: 4.8, o: -0.1 }, { r: 54, y: 9, tr: 28, ty: 3.2, o: 0.16 }, { r: 53, y: 10.5, tr: 28.5, ty: 3.3, o: -0.16 }, { r: 60, y: 8.5, tr: 28, ty: 3.9, o: 0.07, wide: 1.3 }, { r: 58, y: 9, tr: 28, ty: 4.3, o: 0.12 }, { r: 84, y: 7.5, tr: 38, ty: 5.2, o: 0.27 }];
  let composer, bloom, W = 0, H = 0, bounds = [], quality = 1;
  const measure = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; const ratio = Math.min(devicePixelRatio, phone() ? 1.6 : 1.75) * quality;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H;
    if (!phone() && quality > 0.6) { if (!composer) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 1); composer.addPass(bloom); composer.addPass(new OutputPass()); } composer.setPixelRatio(ratio); composer.setSize(W, H); } else composer = null;
    bounds = sections.slice(1).map(s => s.getBoundingClientRect().top + scrollY);
  };
  new ResizeObserver(measure).observe($('main')); addEventListener('resize', measure); measure();
  const goal = () => { const h = innerHeight, m = scrollY + h * (phone() ? 0.72 : 0.5), win = h * (phone() ? 0.75 : 0.95); return bounds.reduce((s, b) => s + clamp((m - b + win / 2) / win, 0, 1), 0); };

  // Land with the whole card in view, or its top if it is taller than the window
  const go = (sec, how = calm.matches ? 'instant' : 'smooth') => {
    const card = sec.querySelector('.card'), box = (phone() || !card ? sec : card).getBoundingClientRect();
    const top = sec === sections[0] ? 0 : box.top + scrollY - (phone() ? 0 : Math.max(24, (innerHeight - box.height) / 2));
    if (how === 'measure') return clamp(top, 0, root.scrollHeight - innerHeight);
    scrollTo({ top, behavior: how });
  };

  // The ride that drives itself: travel to a stop, wait long enough to read the card, move on
  const pill = $('#ride'), auto = { on: false, stop: 0, phase: '', t: 0, from: 0, to: 0, wait: 0, y: 0 };
  const travel = i => { Object.assign(auto, { on: true, stop: i, phase: 'travel', t: 0, from: scrollY, y: scrollY, to: go(sections[i], 'measure') }); showPill(); };
  const showPill = () => { pill.hidden = false; pill.classList.toggle('paused', !auto.on); pill.lastElementChild.textContent = auto.on ? 'Pause ride' : 'Continue ride'; };
  const pause = () => { if (auto.on) { auto.on = false; showPill(); } };
  const ride = () => { const i = Math.round(goal()); if (i < STOPS) travel(i + 1); };
  const drive = dt => {
    if (!auto.on) { if (!pill.hidden && goal() > STOPS - 0.3) pill.hidden = true; return; }
    if (Math.abs(scrollY - auto.y) > 4) return pause(); // someone moved the page
    auto.t += dt; let f;
    if (auto.phase === 'travel') {
      f = Math.min(1, auto.t / 3.6); auto.y = lerp(auto.from, auto.to, ease(f));
      if (f === 1) {
        if (auto.stop === STOPS) { auto.on = false; pill.hidden = true; }
        const card = sections[auto.stop].querySelector('.card'), words = card.innerText.split(/\s+/).length, over = Math.max(0, card.getBoundingClientRect().bottom + (phone() ? 84 : 24) - innerHeight);
        Object.assign(auto, { phase: 'read', t: 0, from: auto.to, to: Math.min(auto.to + over, root.scrollHeight - innerHeight), wait: clamp(4 + words * 0.14, 7, 17) });
      }
    } else {
      f = Math.min(1, auto.t / auto.wait); auto.y = lerp(auto.from, auto.to, ease(clamp((f - 0.3) / 0.55, 0, 1))); // slide down cards that are taller than the screen
      if (f === 1) return travel(auto.stop + 1);
    }
    pill.style.setProperty('--f', auto.phase === 'read' ? f : 0);
    scrollTo({ top: auto.y, behavior: 'instant' });
  };
  pill.addEventListener('click', () => auto.on ? pause() : ride());
  const mine = e => e.target.closest?.('#ride');
  for (const n of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(n, e => { if (!mine(e) && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) pause(); }, { passive: true, capture: true });
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-ride]') && !calm.matches) { e.preventDefault(); return travel(1); }
    const id = e.target.closest?.('a[href^="#"]')?.hash.slice(1), sec = id && sections.find(x => x.id === id);
    if (!sec || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, '', '#' + id); go(sec);
  });
  const jump = how => { const sec = sections.find(x => x.id === location.hash.slice(1)); if (sec) go(sec, how); };
  addEventListener('popstate', () => jump('instant')); addEventListener('load', () => jump('instant'));

  // Looking around, and clicking a building to go there
  let drag = null, look = 0, lookY = 0, mx = 0, my = 0; const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), tag = $('#tag');
  const find = e => { pt.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(pt, camera); return ray.intersectObjects(town.hits)[0]?.object.userData.stop; };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (drag) { look = clamp(look + (e.clientX - drag.x) * 0.0032, -0.9, 0.9); if (e.pointerType === 'mouse') lookY = clamp(lookY + (e.clientY - drag.y) * 0.05, -6, 14); drag.x = e.clientX; drag.y = e.clientY; tag.hidden = true; return; }
    const i = find(e); canvas.style.cursor = i ? 'pointer' : 'grab'; tag.hidden = !i || i === Math.round(s); if (!tag.hidden) { tag.textContent = stops[i].textContent; tag.style.transform = `translate(${Math.min(e.clientX + 14, W - 200)}px,${e.clientY + 16}px)`; }
  });
  canvas.addEventListener('pointerup', e => { const tap = drag && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6; drag = null; if (tap) { const i = find(e); if (i) go(sections[i]); } });
  canvas.addEventListener('pointercancel', () => { drag = null; }); canvas.addEventListener('pointerleave', () => { tag.hidden = true; }); addEventListener('scroll', () => { tag.hidden = true; }, { passive: true });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  let s = goal(), last = performance.now(), time = 40, here = -1, slow = 0, frames = 0, intro = calm.matches || scrollY > 50 ? 1 : 0;
  const target = new THREE.Vector3(), tint = new THREE.Color();
  const frame = t => {
    const raw = (t - last) / 1000, dt = Math.min(raw, 0.05); last = t; if (!calm.matches) time += dt;
    // Drop detail on slow machines
    if (++frames > 60 && !document.hidden && raw < 0.5) { slow = lerp(slow, raw, 0.03); if (slow > 0.05 && quality > 0.5) { quality -= 0.25; slow = 0; frames = 0; measure(); } }
    drive(dt); const to = goal(); s = calm.matches ? Math.round(to) : lerp(s, to, 1 - Math.exp(-dt * 4.5)); if (Math.abs(s - to) < 0.0004) s = to;
    intro = Math.min(1, intro + dt / 3.2);
    const k = Math.min(Math.floor(s), STOPS - 1), f = s - k, e = ease(f), a = view[k], b = view[k + 1], tall = W / H < 1, far = tall ? 1.42 : Math.max(1, 1.5 / (W / H)) , inn = 1 - Math.pow(1 - intro, 3), wide = tall ? lerp(a.wide || 1, b.wide || 1, e) : 1;
    if (!drag) { look *= Math.exp(-dt * 0.9); lookY *= Math.exp(-dt * 0.9); }

    const A0 = angle(k), A1 = k === 0 ? angle(1) : angle(k) - STEP, mid = lerp(A0, A1, e), rise = Math.sin(Math.PI * f), tr = lerp(a.tr, b.tr, e);
    const R = (lerp(a.r, b.r, e) - tr) * far * wide * (1 + rise * 0.16) + tr + (1 - inn) * 34, th = mid + lerp(a.o, b.o, e) - look - mx * 0.05 + (1 - inn) * 0.7 + Math.sin(time * 0.13) * 0.012;
    camera.position.set(Math.cos(th) * R, Math.max(1.5, lerp(a.y, b.y, e) * (tall ? 1.3 : 1) + rise * 4 + lookY - my * 1.4 + (1 - inn) * 22), Math.sin(th) * R);
    target.set(Math.cos(mid) * tr, lerp(a.ty, b.ty, e) + rise * 0.8, Math.sin(mid) * tr); camera.lookAt(target);
    // Slide the picture so the building sits beside the text, or above it on phones
    const small = phone(); camera.setViewOffset(W, H, small ? 0 : -W * lerp(k ? 0.17 : 0.1, 0.17, e), small ? H * lerp(k ? 0.24 : -0.2, 0.24, e) : -H * lerp(k ? 0 : 0.1, 0, e), W, H);

    light(s / STOPS); const n = now.night, az = th + 0.75;
    uni.night.value = n; uni.time.value = time; uni.dir.value.set(Math.cos(az), now.high, Math.sin(az)).normalize();
    const size = lerp(k ? 25 : 46, 25, e), sc = sun.shadow.camera; sun.target.position.copy(target).multiplyScalar(lerp(k ? 0.86 : 0, 0.86, e)); sun.target.position.y = 0; sun.position.copy(sun.target.position).addScaledVector(uni.dir.value, 90);
    if (Math.abs(sc.right - size) > 0.05) { sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.near = 10; sc.far = 170; sc.updateProjectionMatrix(); }
    sun.color.copy(now.sun); sun.intensity = now.power; hemi.intensity = now.fill * 1.5; hemi.color.copy(now.top).lerp(tint.set('#ffffff'), 0.55); hemi.groundColor.copy(now.hor).multiplyScalar(0.55);
    scene.environmentIntensity = lerp(0.42, 0.13, n); scene.fog.color.copy(now.hor); scene.fog.near = R * 0.9 + 14; scene.fog.far = R + 240; bed.material.color.copy(now.sea).multiplyScalar(0.7);
    mats.glow.emissiveIntensity = n * 1.5; mats.neon.color.setScalar(lerp(0.95, 1.6, n)); mats.sign.emissiveIntensity = lerp(0.1, 0.7, n);
    renderer.toneMappingExposure = lerp(0.88, 1.05, n); api.cloudMat.emissiveIntensity = 0.34 * (1 - n);

    for (const go of town.tick) go(time, dt, n);
    api.ride(mid - lerp(k ? 0.62 : 0.3, 0.62, e) - (1 - inn) * -0.9);
    if (bloom) { bloom.strength = lerp(0.05, 0.42, n); bloom.threshold = lerp(1.05, 0.85, n); }
    if (composer) composer.render(dt); else renderer.render(scene, camera);

    const at = Math.round(to); if (at !== here) { here = at; stops.forEach((l, i) => { if (i === at) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }); }
    root.style.setProperty('--s', (s / STOPS).toFixed(4)); root.classList.toggle('dark', n > 0.55);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); root.classList.add('ready');
}
const go = () => { try { start(); } catch (err) { console.error(err); root.classList.add('flat'); } };
// Sign lettering needs the font, but never wait long for it
Promise.race([document.fonts.load('800 70px Overpass'), new Promise(r => setTimeout(r, 1500))]).then(go, go);
