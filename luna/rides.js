// ===== shared helpers, people, rides and stalls =====
const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GC = {};
const box = (w, h, d) => GC['b' + [w, h, d]] || (GC['b' + [w, h, d]] = new THREE.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 16) => GC['c' + [rt, rb, h, s]] || (GC['c' + [rt, rb, h, s]] = new THREE.CylinderGeometry(rt, rb, h, s));
const sph = (r, a = 16, b = 12) => GC['s' + [r, a, b]] || (GC['s' + [r, a, b]] = new THREE.SphereGeometry(r, a, b));
const MC = {};
function mat(c) { return MC[c] || (MC[c] = new THREE.MeshLambertMaterial({ color: c })); }
const BC = {};
function bmat(c) { return BC[c] || (BC[c] = new THREE.MeshBasicMaterial({ color: c })); }
const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const vcMat2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
function mk(geo, m, parent, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o); return o;
}
// colour faces of a geometry in slices around the Y axis
function striped(geo, colors, n) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    let cx = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += p.getX(i + k); cz += p.getZ(i + k); }
    let a = Math.atan2(cz, cx); if (a < 0) a += TAU;
    c.set(colors[Math.floor(a / TAU * n + 1e-4) % colors.length]);
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// colour faces in horizontal bands
function banded(geo, colors, h) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(); const p = g.attributes.position;
  const col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    c.set(colors[((Math.floor(cy / h) % colors.length) + colors.length) % colors.length]);
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r; col[(i + k) * 3 + 1] = c.g; col[(i + k) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const bulbGeo = new THREE.SphereGeometry(0.1, 6, 4);
const BULB = [0xfff3b0, 0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xff99c8];
function bulbs(parent, pts, colors = BULB) {
  const im = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), pts.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  pts.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m); c.set(colors[i % colors.length]); im.setColorAt(i, c); });
  parent.add(im); return im;
}
const ring = (r, y, n) => Array.from({ length: n }, (_, i) => V(Math.cos(i / n * TAU) * r, y, Math.sin(i / n * TAU) * r));
function slotAt(parent, x, y, z, ry = 0) {
  const s = new THREE.Object3D(); s.position.set(x, y, z); s.rotation.y = ry; s.userData.occ = null; parent.add(s); return s;
}
const faceY = (dx, dz) => Math.atan2(-dx, -dz); // rotation.y so that -z points along (dx,dz)
const _m4 = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
function orient(obj, fwd) { // obj -z along fwd, keeping up as close to world up as possible
  _z.copy(fwd).negate().normalize(); _x.crossVectors(UP, _z).normalize(); _y.crossVectors(_z, _x);
  _m4.makeBasis(_x, _y, _z); obj.quaternion.setFromRotationMatrix(_m4);
}
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  draw(x, w, h); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function signTex(lines, opt = {}) {
  const w = opt.w || 512, h = opt.h || 256;
  return canvasTex(w, h, (x) => {
    rr(x, 6, 6, w - 12, h - 12, 36); x.fillStyle = opt.bg || '#fffdf6'; x.fill();
    x.lineWidth = 12; x.strokeStyle = opt.border || '#e63946'; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
    const lh = h / (lines.length + 0.4);
    lines.forEach((l, i) => {
      x.font = (i === 0 ? 'bold ' : '') + Math.round(lh * (i === 0 ? 0.62 : 0.5)) + 'px Heebo, Arial';
      x.fillStyle = i === 0 ? (opt.fg || '#1d3557') : (opt.fg2 || '#e63946');
      x.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh);
    });
  });
}

// ===== people =====
const SKIN = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac, 0xf5d0b0];
const SHIRT = [0xe63946, 0x2a9d8f, 0xf4a261, 0x457b9d, 0x9b5de5, 0xf15bb5, 0x00bbf9, 0xfee440, 0x06d6a0, 0xff7f51];
const PANTS = [0x264653, 0x3d405b, 0x1d3557, 0x6d597a, 0x22223b, 0x8d6e63];
const HAIR = [0x2b1d0e, 0x4a2c17, 0x8b5a2b, 0xd4a056, 0x111111, 0xa0522d];
const hairGeo = new THREE.SphereGeometry(0.172, 10, 6, 0, TAU, 0, Math.PI / 2);
const eyeGeo = new THREE.BoxGeometry(0.035, 0.045, 0.02);
function makePerson(kid) {
  const g = new THREE.Group();
  const pc = pick(PANTS), lg = box(0.13, 0.5, 0.14);
  const p1 = new THREE.Group(), p2 = new THREE.Group(); p1.position.set(-0.08, 0.5, 0); p2.position.set(0.08, 0.5, 0); g.add(p1, p2);
  const a = mk(lg, pc, p1, 0, -0.25, 0), b = mk(lg, pc, p2, 0, -0.25, 0); a.castShadow = b.castShadow = false;
  const body = mk(cyl(0.16, 0.2, 0.52, 8), pick(SHIRT), g, 0, 0.76, 0);
  const head = mk(sph(0.16, 10, 8), pick(SKIN), g, 0, 1.17, 0); head.castShadow = false;
  const hair = mk(hairGeo, pick(HAIR), g, 0, 1.19, -0.01); hair.castShadow = false; hair.rotation.x = -0.25;
  const e1 = mk(eyeGeo, 0x111111, g, -0.06, 1.19, 0.155), e2 = mk(eyeGeo, 0x111111, g, 0.06, 1.19, 0.155); e1.castShadow = e2.castShadow = false;
  if (Math.random() < 0.3) { const bal = new THREE.Group(); g.add(bal); bal.position.set(0.22, 0.9, 0); mk(cyl(0.005, 0.005, 1.1, 3), 0xffffff, bal, 0, 0.55, 0); mk(sph(0.2, 10, 8), pick([0xff595e, 0xffca3a, 0x1982c4, 0xff99c8, 0x8ac926]), bal, 0, 1.25, 0); g.userData.balloon = bal; }
  g.scale.setScalar(kid ? 0.72 : 1);
  g.userData.p1 = p1; g.userData.p2 = p2;
  return g;
}
function sitPerson(m, sit) {
  m.userData.p1.rotation.x = m.userData.p2.rotation.x = sit ? -Math.PI / 2 : 0;
  if (m.userData.balloon) m.userData.balloon.visible = !sit;
}

// ===== rides: every builder returns {g, update(t,dt), slots}; front of a ride is local +z =====
function buildCarousel() {
  const g = new THREE.Group(), slots = [];
  mk(striped(cyl(6.3, 6.6, 0.6, 32), [0xffd166, 0xf4a261], 16), vcMat, g, 0, 0.3, 0);
  const rot = new THREE.Group(); rot.position.y = 0.6; g.add(rot);
  mk(striped(cyl(5.9, 5.9, 0.2, 32), [0xfff1d0, 0xf4a261], 16), vcMat, rot, 0, 0.1, 0);
  mk(striped(cyl(1, 1, 5, 16), [0xe63946, 0xffffff], 8), vcMat, rot, 0, 2.6, 0);
  mk(striped(new THREE.ConeGeometry(6.5, 2.4, 32), [0xe63946, 0xffffff], 16), vcMat, rot, 0, 6.3, 0);
  mk(striped(new THREE.CylinderGeometry(6.5, 6.5, 0.8, 32, 1, true), [0xffd166, 0x06d6a0, 0xf15bb5, 0x00bbf9], 32), vcMat2, rot, 0, 4.75, 0);
  mk(sph(0.4), 0xffc300, rot, 0, 7.7, 0);
  mk(cyl(0.04, 0.04, 1.2, 4), 0xffffff, rot, 0, 8.4, 0);
  const fl = mk(box(0.8, 0.5, 0.03), 0x1982c4, rot, 0.4, 8.75, 0);
  bulbs(rot, ring(6.55, 4.3, 40)); bulbs(rot, ring(3.4, 7.1, 16));
  const horses = []; const HC = [0xffffff, 0xf7e1c8, 0xffc8dd, 0xcdb4db, 0xa98467, 0xbde0fe];
  const ringDef = [[4.4, 8, 0], [2.6, 5, 0.3]];
  ringDef.forEach(([r, n, off]) => {
    for (let i = 0; i < n; i++) {
      const pv = new THREE.Group(); pv.rotation.y = i / n * TAU + off; rot.add(pv);
      mk(cyl(0.05, 0.05, 4.3, 6), 0xffc300, pv, r, 2.35, 0);
      const h = horse(pick(HC)); h.position.set(r, 1.7, 0); h.rotation.y = Math.PI; pv.add(h);
      h.userData.ph = Math.random() * 6; horses.push(h);
      slots.push(slotAt(h, 0, 0.32, 0, Math.PI));
    }
  });
  return { g, slots, update(t, dt) { rot.rotation.y += dt * 0.55; horses.forEach(h => h.position.y = 1.7 + Math.sin(t * 2.2 + h.userData.ph) * 0.35); fl.rotation.y = Math.sin(t * 3) * 0.3; } };
}
function horse(c) {
  const h = new THREE.Group(), mane = 0x6b3e26;
  mk(sph(0.5, 12, 8), c, h).scale.set(0.55, 0.6, 1.1);
  const n = mk(box(0.24, 0.6, 0.3), c, h, 0, 0.35, 0.48); n.rotation.x = 0.5;
  mk(box(0.26, 0.26, 0.55), c, h, 0, 0.64, 0.72);
  const m = mk(box(0.08, 0.55, 0.25), mane, h, 0, 0.42, 0.36); m.rotation.x = 0.5;
  [[-0.15, 0.35, -0.7], [0.15, 0.35, -0.7], [-0.15, -0.35, 0.5], [0.15, -0.35, 0.5]].forEach(([x, z, r]) => { const l = mk(box(0.1, 0.55, 0.1), c, h, x, -0.42, z); l.rotation.x = r; });
  mk(box(0.42, 0.08, 0.45), 0xd62828, h, 0, 0.3, 0);
  const t = mk(box(0.08, 0.45, 0.08), mane, h, 0, 0.05, -0.62); t.rotation.x = -0.6;
  return h;
}
function buildCups() {
  const g = new THREE.Group(), slots = [];
  mk(striped(cyl(7.1, 7.4, 0.4, 40), [0x9b5de5, 0xb388eb], 20), vcMat, g, 0, 0.2, 0);
  const plat = new THREE.Group(); plat.position.y = 0.4; g.add(plat);
  mk(striped(cyl(6.7, 6.7, 0.15, 40), [0xffffff, 0xf15bb5], 12), vcMat, plat, 0, 0.08, 0);
  const pot = mk(sph(1.2), 0xffffff, plat, 0, 1.1, 0); pot.scale.y = 0.85;
  mk(sph(0.45), 0xf15bb5, plat, 0, 2.05, 0); mk(sph(0.15), 0xffc300, plat, 0, 2.5, 0);
  const sp = mk(cyl(0.12, 0.25, 1.1, 8), 0xffffff, plat, 1.2, 1.3, 0); sp.rotation.z = -0.9;
  bulbs(g, ring(7.25, 0.45, 48));
  const prof = [[0, 0.05], [1.0, 0.05], [1.35, 0.35], [1.5, 0.9], [1.55, 1.25], [1.45, 1.25], [1.38, 0.95], [1.25, 0.45], [0.9, 0.22], [0, 0.22]].map(a => new THREE.Vector2(a[0], a[1]));
  const cupGeo = new THREE.LatheGeometry(prof, 28);
  const cups = [], CC = [0xff99c8, 0x4cc9f0, 0xffca3a, 0x80ed99, 0xcdb4db];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, pv = new THREE.Group(); pv.position.set(Math.cos(a) * 4, 0.15, Math.sin(a) * 4); plat.add(pv);
    mk(cyl(1.7, 1.7, 0.1, 24), 0xfff1d0, pv, 0, 0, 0);
    const cup = new THREE.Group(); pv.add(cup); cups.push(cup);
    const cm = new THREE.MeshLambertMaterial({ color: CC[i], side: THREE.DoubleSide });
    mk(cupGeo, cm, cup);
    const rim = mk(new THREE.TorusGeometry(1.5, 0.07, 6, 28), 0xffffff, cup, 0, 1.25, 0); rim.rotation.x = Math.PI / 2;
    const hd = mk(new THREE.TorusGeometry(0.35, 0.08, 6, 12, Math.PI), CC[i], cup, 1.55, 0.75, 0); hd.rotation.z = -Math.PI / 2;
    mk(cyl(0.25, 0.3, 0.6, 10), 0xffffff, cup, 0, 0.5, 0);
    for (let k = 0; k < 3; k++) { const b = k / 3 * TAU + 0.5; const x = Math.cos(b) * 0.88, z = Math.sin(b) * 0.88; slots.push(slotAt(cup, x, 0.3, z, faceY(-x, -z))); }
    cup.userData.dir = i % 2 ? 1 : -1;
  }
  return { g, slots, update(t, dt) { plat.rotation.y += dt * 0.45; cups.forEach((c, i) => c.rotation.y += dt * c.userData.dir * (1.4 + Math.sin(t * 0.7 + i) * 0.8)); } };
}
function buildSwing() {
  const g = new THREE.Group(), slots = [];
  mk(striped(cyl(3, 3.4, 0.6, 24), [0x00bbf9, 0xffffff], 12), vcMat, g, 0, 0.3, 0);
  mk(striped(cyl(0.6, 0.8, 8, 16), [0xfee440, 0x00bbf9], 8), vcMat, g, 0, 4.4, 0);
  const rot = new THREE.Group(); rot.position.y = 8.6; g.add(rot);
  mk(striped(new THREE.ConeGeometry(5.6, 1.9, 32), [0xf15bb5, 0xffffff], 16), vcMat, rot, 0, 0.95, 0);
  mk(striped(new THREE.CylinderGeometry(5.6, 5.6, 0.6, 32, 1, true), [0xfee440, 0x00bbf9], 16), vcMat2, rot, 0, -0.3, 0);
  mk(sph(0.35), 0xffc300, rot, 0, 2.1, 0);
  bulbs(rot, ring(5.65, -0.65, 40));
  const hinges = [];
  for (let i = 0; i < 16; i++) {
    const arm = new THREE.Group(); arm.rotation.y = i / 16 * TAU; rot.add(arm);
    const h = new THREE.Group(); h.position.set(5, -0.4, 0); arm.add(h); hinges.push(h);
    mk(cyl(0.02, 0.02, 3.6, 3), 0xdddddd, h, 0, -1.8, 0.2).castShadow = false;
    mk(cyl(0.02, 0.02, 3.6, 3), 0xdddddd, h, 0, -1.8, -0.2).castShadow = false;
    const c = pick([0xe63946, 0x1982c4, 0x8ac926, 0xffca3a, 0x9b5de5]);
    mk(box(0.55, 0.08, 0.55), c, h, 0, -3.6, 0); mk(box(0.55, 0.55, 0.06), c, h, 0, -3.35, 0.27);
    slots.push(slotAt(h, 0, -3.55, 0));
  }
  let sp = 1.3;
  return { g, slots, update(t, dt) { rot.rotation.y += dt * sp; rot.rotation.x = Math.sin(t * 0.5) * 0.12; const a = 0.62 + Math.sin(t * 1.3) * 0.05; hinges.forEach(h => h.rotation.z = a); } };
}
function buildShip() {
  const g = new THREE.Group(), slots = [];
  mk(box(13, 0.4, 6), 0x8d99ae, g, 0, 0.2, 0);
  const lh = Math.hypot(5.4, 10.2), la = Math.atan2(5.4, 10.2);
  [-2, 2].forEach(z => [-1, 1].forEach(x => { const l = mk(cyl(0.22, 0.28, lh, 8), 0x6c757d, g, x * 2.7, 5.1, z); l.rotation.z = x * la; }));
  const ax = mk(cyl(0.3, 0.3, 4.6, 10), 0xadb5bd, g, 0, 10.2, 0); ax.rotation.x = Math.PI / 2;
  const ship = new THREE.Group(); ship.position.y = 10.2; g.add(ship);
  [-1.5, 1.5].forEach(z => mk(box(0.3, 6.6, 0.3), 0x495057, ship, 0, -3.3, z));
  const sh = new THREE.Shape(); sh.moveTo(-5.4, 1.2); sh.quadraticCurveTo(-4.2, -1.3, 0, -1.4); sh.quadraticCurveTo(4.2, -1.3, 5.4, 1.2); sh.lineTo(-5.4, 1.2);
  const hg = new THREE.ExtrudeGeometry(sh, { depth: 2.9, bevelEnabled: false }); hg.translate(0, 0, -1.45);
  const hull = new THREE.Group(); hull.position.y = -7.4; ship.add(hull);
  mk(hg, 0x8b4513, hull);
  [-1.5, 1.5].forEach(z => mk(box(10.6, 0.5, 0.18), 0xffc300, hull, 0, 1.45, z));
  mk(box(10, 0.15, 2.7), 0xdeb887, hull, 0, 1.25, 0);
  mk(cyl(0.12, 0.12, 5, 6), 0x5c3a1e, hull, 0, 3.4, 0);
  const sail = mk(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), hull, 0, 3.6, 0.05);
  const ft = signTex(['☠️'], { w: 128, h: 96, bg: '#111', border: '#111', fg: '#fff' });
  mk(new THREE.PlaneGeometry(1, 0.7), new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide }), hull, 0.5, 6.3, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mk(sph(0.22, 8, 6), 0xffc300, hull, -4 + (i % 6) * 1.6, 0.5, i < 6 ? 1.47 : -1.47); }
  [-4.2, -2.8, -1.4, 1.4, 2.8, 4.2].forEach(x => {
    mk(box(0.4, 0.4, 2.4), 0xa0522d, hull, x, 1.5, 0);
    [-0.6, 0.6].forEach(z => slots.push(slotAt(hull, x, 1.72, z, x > 0 ? Math.PI / 2 : -Math.PI / 2)));
  });
  slots.sort((a, b) => b.position.x - a.position.x); // slot 0 at the very end of the ship
  return { g, slots, update(t) { ship.rotation.z = Math.sin(t * 1.05) * 0.95; sail.rotation.y = Math.sin(t * 2) * 0.1; } };
}
function buildBumper() {
  const g = new THREE.Group(), slots = [];
  const ft = canvasTex(256, 256, (x) => { x.fillStyle = '#3a3f55'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#4b516b'; x.lineWidth = 4; for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } });
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(4, 3);
  mk(new THREE.BoxGeometry(15, 0.3, 12), new THREE.MeshLambertMaterial({ map: ft }), g, 0, 0.15, 0);
  [[0, 6, 15.4, 0.4], [0, -6, 15.4, 0.4], [7.5, 0, 0.4, 12], [-7.5, 0, 0.4, 12]].forEach(([x, z, w, d]) => mk(box(w, 0.6, d), 0x222222, g, x, 0.6, z));
  [[-7.4, -5.9], [7.4, -5.9], [-7.4, 5.9], [7.4, 5.9]].forEach(([x, z]) => mk(striped(cyl(0.18, 0.18, 5, 8), [0xe63946, 0xffffff], 4), vcMat, g, x, 2.8, z));
  const band = (w, d, x, z) => mk(box(w, 0.7, d), 0xfee440, g, x, 5.3, z);
  band(15, 0.25, 0, 6); band(15, 0.25, 0, -6); band(0.25, 12, 7.5, 0); band(0.25, 12, -7.5, 0);
  for (let i = -6; i <= 6; i += 2) mk(box(0.1, 0.1, 12), 0x888888, g, i, 5.6, 0).castShadow = false;
  const bp = []; for (let i = -7; i <= 7; i += 0.7) { bp.push(V(i, 5.3, 6.15), V(i, 5.3, -6.15)); } for (let i = -5.6; i <= 5.6; i += 0.7) { bp.push(V(7.65, 5.3, i), V(-7.65, 5.3, i)); }
  bulbs(g, bp);
  const cars = [], CC = [0xe63946, 0x1982c4, 0x8ac926, 0xffca3a, 0x9b5de5, 0xff7f51, 0x00bbf9];
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group(); g.add(c);
    mk(box(1.1, 0.38, 1.5), CC[i], c, 0, 0.55, 0);
    const bm = mk(new THREE.TorusGeometry(0.75, 0.13, 6, 18), 0x222222, c, 0, 0.42, 0); bm.rotation.x = Math.PI / 2; bm.scale.set(0.85, 1.1, 1);
    mk(box(0.9, 0.5, 0.15), CC[i], c, 0, 0.95, 0.5);
    const hood = mk(box(0.9, 0.3, 0.5), 0xffffff, c, 0, 0.8, -0.5); hood.rotation.x = 0.4;
    mk(cyl(0.03, 0.03, 4.4, 4), 0x999999, c, 0, 2.9, 0.6).castShadow = false;
    c.userData = { x: rnd(-5, 5), z: rnd(-4, 4), a: rnd(0, TAU), v: rnd(1.8, 2.8), turn: 0 };
    slots.push(slotAt(c, 0, 0.72, 0.1)); cars.push(c);
  }
  return {
    g, slots, update(t, dt) {
      cars.forEach(c => {
        const u = c.userData; u.turn += (Math.random() - 0.5) * dt * 6; u.turn *= 0.98; u.a += u.turn * dt;
        u.x += -Math.sin(u.a) * u.v * dt; u.z += -Math.cos(u.a) * u.v * dt;
        if (Math.abs(u.x) > 6.4) { u.x = Math.sign(u.x) * 6.4; u.a = -u.a; }
        if (Math.abs(u.z) > 4.9) { u.z = Math.sign(u.z) * 4.9; u.a = Math.PI - u.a; }
      });
      for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i].userData, b = cars[j].userData, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d < 1.7 && d > 0.001) { const p = (1.7 - d) / 2; a.x -= dx / d * p; a.z -= dz / d * p; b.x += dx / d * p; b.z += dz / d * p; a.a += rnd(1, 2.5); b.a -= rnd(1, 2.5); }
      }
      cars.forEach(c => { c.position.set(c.userData.x, 0, c.userData.z); c.rotation.y = c.userData.a; });
    }
  };
}
function buildWheel() {
  const g = new THREE.Group(), slots = [], R = 6.6, HY = 8.4;
  mk(box(9, 0.4, 4.4), 0x6c757d, g, 0, 0.2, 0);
  const lh = Math.hypot(3.8, HY), la = Math.atan2(3.8, HY);
  [-1.4, 1.4].forEach(z => [-1, 1].forEach(x => { const l = mk(cyl(0.18, 0.24, lh, 8), 0xdee2e6, g, x * 1.9, HY / 2, z); l.rotation.z = x * la; }));
  const wheel = new THREE.Group(); wheel.position.y = HY; g.add(wheel);
  const hub = mk(cyl(0.55, 0.55, 2.4, 14), 0xffc300, wheel); hub.rotation.x = Math.PI / 2;
  [-0.9, 0.9].forEach(z => {
    mk(new THREE.TorusGeometry(R, 0.13, 8, 72), 0xe63946, wheel, 0, 0, z);
    mk(new THREE.TorusGeometry(R * 0.55, 0.08, 6, 48), 0xffffff, wheel, 0, 0, z);
    for (let i = 0; i < 16; i++) { const s = new THREE.Group(); s.rotation.z = i / 16 * TAU; s.position.z = z; wheel.add(s); mk(box(0.08, R, 0.08), 0xffffff, s, 0, R / 2, 0); }
    bulbs(wheel, Array.from({ length: 72 }, (_, i) => V(Math.cos(i / 72 * TAU) * (R + 0.2), Math.sin(i / 72 * TAU) * (R + 0.2), z)));
    bulbs(wheel, Array.from({ length: 16 }, (_, i) => V(Math.cos(i / 16 * TAU) * R * 0.75, Math.sin(i / 16 * TAU) * R * 0.75, z)));
  });
  const pivots = [], GCOL = [0xe63946, 0x1982c4, 0x8ac926, 0xffca3a, 0x9b5de5, 0xff7f51, 0x00bbf9, 0xf15bb5, 0x06d6a0, 0xfee440];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU - Math.PI / 2, pv = new THREE.Group(); pv.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(pv); pivots.push(pv);
    const bar = mk(cyl(0.06, 0.06, 1.9, 6), 0xaaaaaa, pv); bar.rotation.x = Math.PI / 2;
    const cab = new THREE.Group(); cab.position.y = -1.25; pv.add(cab);
    mk(cyl(0.05, 0.05, 1.0, 4), 0xaaaaaa, pv, 0, -0.5, 0);
    mk(cyl(0.8, 0.7, 0.6, 14), GCOL[i], cab, 0, -0.3, 0);
    mk(new THREE.ConeGeometry(0.95, 0.5, 14), GCOL[i], cab, 0, 0.95, 0);
    [[0.6, 0.3], [-0.6, 0.3], [0.6, -0.3], [-0.6, -0.3]].forEach(([x, z]) => mk(cyl(0.03, 0.03, 1.1, 4), 0xffffff, cab, x, 0.2, z * 1.2));
    [-0.3, 0.3].forEach(x => slots.push(slotAt(cab, x, -0.05, 0, Math.PI)));
  }
  return { g, slots, update(t, dt) { wheel.rotation.z += dt * 0.16; pivots.forEach(p => p.rotation.z = -wheel.rotation.z); } };
}
function buildDrop() {
  const g = new THREE.Group(), slots = [], H = 24;
  mk(striped(cyl(3.2, 3.6, 0.6, 24), [0x264653, 0x2a9d8f], 12), vcMat, g, 0, 0.3, 0);
  const tg = banded(new THREE.BoxGeometry(1.4, H, 1.4, 1, 24, 1), [0xe63946, 0xffffff], 2); tg.translate(0, H / 2, 0);
  mk(tg, vcMat, g, 0, 0, 0);
  mk(box(2.4, 1, 2.4), 0x1d3557, g, 0, H + 0.5, 0);
  mk(new THREE.ConeGeometry(1.4, 2, 4), 0xffc300, g, 0, H + 2, 0).rotation.y = Math.PI / 4;
  const beacon = mk(sph(0.3), bmat(0xff2222), g, 0, H + 3.1, 0);
  const bp = []; for (let y = 1; y < H; y += 0.8) { bp.push(V(0.75, y, 0), V(-0.75, y, 0), V(0, y, 0.75), V(0, y, -0.75)); } bulbs(g, bp);
  const car = new THREE.Group(); g.add(car);
  mk(new THREE.TorusGeometry(2.0, 0.25, 8, 28), 0xfee440, car, 0, 0, 0).rotation.x = Math.PI / 2;
  mk(box(1.8, 0.5, 1.8), 0x333333, car, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const pv = new THREE.Group(); pv.rotation.y = i / 8 * TAU; car.add(pv);
    mk(box(0.6, 0.1, 0.55), 0x1982c4, pv, 0, 0, -2.0); mk(box(0.6, 0.9, 0.1), 0x1982c4, pv, 0, 0.45, -1.75);
    mk(box(0.12, 0.6, 0.12), 0xffc300, pv, 0.28, 0.4, -2.1); mk(box(0.12, 0.6, 0.12), 0xffc300, pv, -0.28, 0.4, -2.1);
    slots.push(slotAt(pv, 0, 0.06, -2.0));
  }
  return {
    g, slots, update(t) {
      const p = t % 15; let y;
      if (p < 6) { const k = p / 6; y = 1 + 19 * k * k * (3 - 2 * k); }
      else if (p < 8) y = 20;
      else if (p < 9.2) { const q = p - 8; y = 20 - 0.5 * 15 * q * q; }
      else if (p < 11) { const k = (p - 9.2) / 1.8, y0 = 20 - 0.5 * 15 * 1.44; y = y0 + (1 - y0) * (1 - (1 - k) * (1 - k)); }
      else y = 1;
      car.position.y = y; beacon.visible = (t * 2 | 0) % 2 === 0;
    }
  };
}
function buildCoaster() {
  const g = new THREE.Group(), slots = [];
  const P = [[-5, 0.9, 6.8], [-1, 0.9, 7.3], [2.5, 1.7, 7.1], [5.6, 4.6, 6.2], [7.2, 8.2, 4], [7.5, 8.6, 1.2], [6.8, 3.2, -2.6], [4.8, 1.3, -6], [1.4, 3.6, -7.3], [-2, 5.2, -7], [-5, 2.3, -6.1], [-7.3, 1.5, -3], [-7.2, 4, 0.6], [-6.8, 1.9, 4.4]].map(a => V(...a));
  const curve = new THREE.CatmullRomCurve3(P, true, 'centripetal'); curve.arcLengthDivisions = 1200;
  const N = 400, pts = curve.getSpacedPoints(N); pts.pop(); const L = curve.getLength();
  pts.forEach(p => p.y = Math.max(p.y, 0.8));
  const T = [], S = [], U = [];
  for (let i = 0; i < N; i++) { const t = pts[(i + 1) % N].clone().sub(pts[(i - 1 + N) % N]).normalize(); const s = new THREE.Vector3().crossVectors(UP, t).normalize(); T.push(t); S.push(s); U.push(new THREE.Vector3().crossVectors(t, s)); }
  const rA = [], rB = [], sp = [];
  for (let i = 0; i < N; i++) { rA.push(pts[i].clone().addScaledVector(S[i], 0.42)); rB.push(pts[i].clone().addScaledVector(S[i], -0.42)); sp.push(pts[i].clone().addScaledVector(U[i], -0.3)); }
  const tube = (a, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, true), N * 2, r, 6, true);
  mk(tube(rA, 0.08), 0xe63946, g); mk(tube(rB, 0.08), 0xe63946, g); mk(tube(sp, 0.15), 0xffb703, g);
  const ties = new THREE.InstancedMesh(box(1.0, 0.07, 0.16), mat(0x495057), N / 2); const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i += 2) { m4.makeBasis(S[i], U[i], T[i]); m4.setPosition(pts[i].clone().addScaledVector(U[i], -0.1)); ties.setMatrixAt(i / 2, m4); }
  ties.castShadow = true; g.add(ties);
  const sup = []; for (let i = 0; i < N; i += 7) if (pts[i].y > 1.1) sup.push(i);
  const sm = new THREE.InstancedMesh(cyl(0.1, 0.13, 1, 6), mat(0xf1f1f1), sup.length);
  sup.forEach((i, k) => { const h = pts[i].y - 0.35; m4.makeScale(1, h, 1); m4.setPosition(pts[i].x, h / 2, pts[i].z); sm.setMatrixAt(k, m4); });
  sm.castShadow = true; g.add(sm);
  const near = v => { let b = 0, bd = 1e9; pts.forEach((p, i) => { const d = p.distanceToSquared(v); if (d < bd) { bd = d; b = i; } }); return b; };
  const i0 = near(P[0]), i1 = near(P[1]); let iTop = 0; pts.forEach((p, i) => { if (p.y > pts[iTop].y) iTop = i; });
  const yTop = pts[iTop].y;
  // station
  const im = Math.round((i0 + i1) / 2) % N, st = new THREE.Group(); st.position.copy(pts[im]).addScaledVector(S[im], 1.35); st.position.y = 0; st.rotation.y = Math.atan2(T[im].x, T[im].z); g.add(st);
  mk(box(1.6, 0.6, 5), 0xdeb887, st, 0, 0.3, 0);
  [[-0.7, -2.3], [0.7, -2.3], [-0.7, 2.3], [0.7, 2.3]].forEach(([x, z]) => mk(cyl(0.08, 0.08, 2.6, 6), 0xffffff, st, x - 0.6, 1.6, z));
  mk(box(3, 0.15, 5.4), 0xe63946, st, -0.6, 2.95, 0);
  const inRange = (i, a, b) => a <= b ? (i >= a && i <= b) : (i >= a || i <= b);
  const cars = [];
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Group(); g.add(c); cars.push(c);
    mk(box(1.0, 0.45, 1.35), k ? 0x1982c4 : 0xe63946, c, 0, 0.1, 0);
    mk(box(1.0, 0.5, 0.12), 0xffc300, c, 0, 0.45, 0.62);
    if (!k) { const n = mk(box(0.9, 0.35, 0.5), 0xffc300, c, 0, 0.15, -0.85); n.rotation.x = -0.4; }
    [-0.24, 0.24].forEach(x => slots.push(slotAt(c, x, 0.32, k ? 0.25 : 0.3)));
  }
  let s = pts.length ? 0 : 0, v = 2.5; const sp0 = L * i0 / N; s = sp0;
  const tmp = new THREE.Vector3(), tt = new THREE.Vector3();
  return {
    g, slots, update(t, dt) {
      const i = Math.floor(s / L * N) % N;
      let tgt;
      if (inRange(i, i0, iTop)) tgt = 2.6; else tgt = Math.sqrt(2.6 * 2.6 + 2 * 7.5 * Math.max(0, yTop - pts[i].y));
      const ie = (i0 - 25 + N) % N; if (inRange(i, ie, i0)) tgt = Math.min(tgt, 3.2);
      v += (tgt - v) * Math.min(1, dt * 3); s = (s + v * dt) % L;
      cars.forEach((c, k) => {
        const u = ((s - k * 1.55) % L + L) % L / L;
        curve.getPointAt(u, tmp); curve.getTangentAt(u, tt);
        tmp.y = Math.max(tmp.y, 0.8); c.position.copy(tmp); c.position.y += 0.32; orient(c, tt);
      });
    }
  };
}

const RIDES = [
  { id: 'carousel', name: 'קרוסלת סוסים', em: '🎠', price: 150, ticket: 5, dur: 12, popH: 9, b: buildCarousel, desc: 'סוסים קופצים שמסתובבים לצלילי מוזיקה. המתקן הראשון של כל פארק!' },
  { id: 'cups', name: 'ספלי התה', em: '☕', price: 450, ticket: 8, dur: 11, popH: 4, b: buildCups, desc: 'ספלים ענקיים שמסתחררים על צלחת מסתובבת.' },
  { id: 'swing', name: 'הכיסאות המעופפים', em: '🪂', price: 1000, ticket: 12, dur: 12, popH: 11, b: buildSwing, desc: 'כיסאות שעפים באוויר מסביב למגדל.' },
  { id: 'ship', name: 'ספינת הפיראטים', em: '🏴‍☠️', price: 2000, ticket: 16, dur: 12, popH: 13, b: buildShip, desc: 'ספינה ענקית שמתנדנדת עד השמיים. אחורה... וקדימה!' },
  { id: 'bumper', name: 'מכוניות מתנגשות', em: '🚗', price: 3500, ticket: 20, dur: 14, popH: 7, b: buildBumper, desc: 'נוהגים, מתנגשים וצוחקים!' },
  { id: 'wheel', name: 'הגלגל הענק', em: '🎡', price: 6000, ticket: 25, dur: 18, popH: 17, b: buildWheel, desc: 'רואים מלמעלה את כל הפארק, הים והאיים.' },
  { id: 'drop', name: 'מגדל הנפילה', em: '🗼', price: 9500, ticket: 32, dur: 15, popH: 27, b: buildDrop, desc: 'עולים לאט לאט לגובה 20 מטר... ונופלים!' },
  { id: 'coaster', name: 'רכבת ההרים', em: '🎢', price: 15000, ticket: 45, dur: 18, popH: 11, b: buildCoaster, desc: 'המתקן הכי מהיר בפארק: עלייה, צלילה ופניות חדות.' },
];

// ===== food stalls =====
function buildStall(id) {
  const g = new THREE.Group();
  const col = { ice: 0xff99c8, pop: 0xe63946, candy: 0x9b5de5, drink: 0x1982c4 }[id];
  mk(box(2.4, 1.1, 1.3), 0xffffff, g, 0, 0.55, 0);
  mk(box(2.5, 0.12, 1.5), col, g, 0, 1.15, 0.05);
  [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.55], [1.1, 0.55]].forEach(([x, z]) => mk(cyl(0.05, 0.05, 1.3, 5), 0xdddddd, g, x, 1.8, z));
  const aw = canvasTex(128, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#' + col.toString(16).padStart(6, '0'); x.fillRect(i * 16, 0, 16, 32); } });
  const a = mk(new THREE.BoxGeometry(2.8, 0.08, 1.7), new THREE.MeshLambertMaterial({ map: aw }), g, 0, 2.5, 0.1); a.rotation.x = 0.18;
  const top = new THREE.Group(); top.position.y = 2.75; g.add(top);
  if (id === 'ice') { const c = mk(new THREE.ConeGeometry(0.3, 0.8, 10), 0xd4a056, top, 0, 0.4, 0); c.rotation.x = Math.PI; mk(sph(0.32), 0xff99c8, top, 0, 0.9, 0); mk(sph(0.28), 0xfff1d0, top, 0, 1.3, 0); mk(sph(0.08), 0xe63946, top, 0, 1.62, 0); }
  if (id === 'pop') { mk(striped(cyl(0.4, 0.3, 0.8, 12), [0xe63946, 0xffffff], 6), vcMat, top, 0, 0.4, 0); for (let i = 0; i < 9; i++) mk(sph(0.14, 6, 5), 0xfff3b0, top, rnd(-0.3, 0.3), 0.85 + rnd(0, 0.25), rnd(-0.3, 0.3)); }
  if (id === 'candy') { mk(cyl(0.04, 0.04, 0.9, 5), 0xffffff, top, 0, 0.45, 0); mk(sph(0.5, 12, 10), 0xff99c8, top, 0, 1.1, 0); }
  if (id === 'drink') { mk(cyl(0.35, 0.28, 0.8, 12), 0x00bbf9, top, 0, 0.4, 0); mk(cyl(0.37, 0.37, 0.08, 12), 0xffffff, top, 0, 0.82, 0); const st = mk(cyl(0.04, 0.04, 0.7, 5), 0xe63946, top, 0.1, 1.1, 0); st.rotation.z = -0.3; }
  return g;
}
const STALLS = [
  { id: 'ice', name: 'דוכן גלידה', em: '🍦', price: 200, earn: 3 },
  { id: 'drink', name: 'שתייה קרה', em: '🥤', price: 280, earn: 4 },
  { id: 'pop', name: 'פופקורן', em: '🍿', price: 360, earn: 5 },
  { id: 'candy', name: 'שערות סבתא', em: '🍭', price: 450, earn: 6 },
];
