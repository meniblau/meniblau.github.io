// ===== Luna park: world, economy, visitors, camera, UI =====
const $ = s => document.querySelector(s);
const mobile = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfeaff, 180, 700);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 2000);

// ---------- lights & sky
const hemi = new THREE.HemisphereLight(0xe6f4ff, 0x5d8a3a, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.85); sun.position.set(45, 80, 35); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 220 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x3d9bff) }, bottom: { value: new THREE.Color(0xcfeaff) } },
  vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,bottom;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);gl_FragColor=vec4(mix(bottom,top,pow(h,.55)),1.);}'
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), skyMat); scene.add(sky);
const starGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 600; i++) { const th = Math.random() * TAU, ph = Math.random() * 1.3; a.push(Math.cos(th) * Math.cos(ph) * 850, Math.sin(ph) * 850 + 30, Math.sin(th) * Math.cos(ph) * 850); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);

// ---------- sea
const waterMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uDeep: { value: new THREE.Color(0x1769c9) }, uShallow: { value: new THREE.Color(0x3fd2e0) }, uHor: { value: new THREE.Color(0xcfeaff) }, uDark: { value: 0 } },
  vertexShader: `uniform float uT;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);
   w.y+=sin(w.x*.08+uT*1.2)*.22+sin(w.z*.11+uT*.9)*.18+sin((w.x+w.z)*.23+uT*2.1)*.07;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform float uT,uDark;uniform vec3 uDeep,uShallow,uHor;varying vec3 vW;void main(){float r=length(vW.xz);
   vec3 c=mix(uDeep,uShallow,smoothstep(135.,94.,r));
   float f=smoothstep(97.5,93.5,r)*(.55+.45*sin(r*2.2-uT*3.));c=mix(c,vec3(1.),f*.75);
   float sp=pow(max(0.,sin(vW.x*.6+uT*1.3)*sin(vW.z*.5-uT*1.1)),30.)*.9;c+=sp*(1.-uDark);
   c*=1.-uDark*.65;float d=length(vW.xz-cameraPosition.xz);c=mix(c,uHor,smoothstep(250.,850.,d));gl_FragColor=vec4(c,1.);}`
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200, 200, 200), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = -0.4; scene.add(water);

// ---------- island
const sandT = canvasTex(256, 256, (x) => { x.fillStyle = '#f2d9a0'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < .5 ? '#e8c986' : '#fbe8bd'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
sandT.wrapS = sandT.wrapT = THREE.RepeatWrapping; sandT.repeat.set(12, 12);
const sand = mk(new THREE.CylinderGeometry(93, 101, 1.6, 96), new THREE.MeshLambertMaterial({ map: sandT }), scene, 0, -0.85, 0); sand.castShadow = false;
const grassT = canvasTex(256, 256, (x) => { x.fillStyle = '#7ccf5a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1600; i++) { x.fillStyle = ['#6fc24f', '#89d968', '#74c853', '#94de72'][i % 4]; x.fillRect(Math.random() * 256, Math.random() * 256, 3, 5); } });
grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(30, 30);
const grass = mk(new THREE.CylinderGeometry(85, 87, 0.4, 96), new THREE.MeshLambertMaterial({ map: grassT }), scene, 0, -0.2, 0); grass.castShadow = false;
// distant islands & mountains
for (let i = 0; i < 14; i++) {
  const a = i / 14 * TAU + rnd(-0.1, 0.1), d = rnd(380, 520);
  const h = mk(sph(1, 20, 12), pick([0x6fbf4a, 0x5aa83c, 0x7fcd58]), scene, Math.cos(a) * d, -2, Math.sin(a) * d); h.scale.set(rnd(50, 110), rnd(18, 40), rnd(40, 70)); h.castShadow = false;
  if (i % 2) { const m = mk(new THREE.ConeGeometry(1, 1, 7), 0x8fb5d6, scene, Math.cos(a + 0.12) * (d + 120), 0, Math.sin(a + 0.12) * (d + 120)); m.scale.set(rnd(60, 100), rnd(70, 130), rnd(60, 100)); m.position.y = m.scale.y / 2 - 5; m.castShadow = false; }
}
// clouds
const clouds = [];
for (let i = 0; i < 16; i++) {
  const c = new THREE.Group(); const n = 4 + (Math.random() * 4 | 0);
  for (let k = 0; k < n; k++) { const s = mk(sph(rnd(5, 9), 12, 8), 0xffffff, c, k * 6 - n * 3, rnd(-1, 2), rnd(-3, 3)); s.castShadow = false; s.scale.y = 0.65; }
  c.position.set(rnd(-450, 450), rnd(70, 120), rnd(-450, 300)); scene.add(c); clouds.push(c);
}
// sail boats
const boats = [];
for (let i = 0; i < 3; i++) {
  const b = new THREE.Group(); mk(box(6, 1.2, 2), 0x8b4513, b, 0, 0, 0); mk(box(6.4, 0.3, 2.2), 0xffffff, b, 0, 0.6, 0); mk(cyl(0.12, 0.12, 8, 6), 0xffffff, b, 0, 4.5, 0);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0.1, 0, 8.3, 0.1, 3.5, 1, 0.1], 3)); sg.computeVertexNormals();
  mk(sg, new THREE.MeshLambertMaterial({ color: pick([0xffc300, 0xffffff, 0xe63946]), side: THREE.DoubleSide }), b);
  b.userData = { r: 150 + i * 45, a: rnd(0, TAU), s: rnd(0.012, 0.025) * (i % 2 ? 1 : -1) }; scene.add(b); boats.push(b);
}

// ---------- park layout
const ROWS = [26, 6, -14, -34], GATE_Z = 40, PIER_END = 106;
const tileT = canvasTex(128, 512, (x) => { const C = ['#ff8fab', '#ffd166', '#06d6a0', '#4cc9f0', '#b388eb', '#ff9f68']; x.fillStyle = '#d9c7a3'; x.fillRect(0, 0, 128, 512); for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) { x.fillStyle = C[(r + c * 2) % C.length]; x.fillRect(c * 32 + 2, r * 32 + 2, 28, 28); } });
tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(1, 6);
const stoneT = canvasTex(128, 128, (x) => { x.fillStyle = '#cbb68e'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e4d3b0'; for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) x.fillRect(c * 32 + (r % 2) * 16 + 2, r * 16 + 2, 28, 12); });
stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping;
function flat(w, d, tex, rx, ry, x, z, y = 0.02) { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); const m = mk(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }), scene, x, y, z); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; }
flat(6, 88, stoneT, 2, 44, 0, -3, 0.02);
flat(3.2, 86, tileT, 1, 6, 0, -3, 0.035);
ROWS.forEach(z => { flat(6, 3, stoneT, 3, 1.5, -3.5, z, 0.025); flat(6, 3, stoneT, 3, 1.5, 3.5, z, 0.025); });
flat(16, 10, stoneT, 8, 5, 0, GATE_Z + 5, 0.03);
flat(5, 48, stoneT, 2, 24, 0, GATE_Z + 34, 0.03);
// pier
const pier = new THREE.Group(); scene.add(pier);
mk(box(5, 0.3, 18), 0xb07a4a, pier, 0, -0.1, 97);
for (let z = 89; z <= 106; z += 3) [-2.4, 2.4].forEach(x => { mk(cyl(0.18, 0.18, 2.5, 6), 0x7a5230, pier, x, -0.9, z); mk(cyl(0.1, 0.1, 1, 6), 0x7a5230, pier, x, 0.5, z); });
[-2.4, 2.4].forEach(x => mk(box(0.12, 0.12, 18), 0x7a5230, pier, x, 0.95, 97));
const ferry = new THREE.Group(); scene.add(ferry); ferry.position.set(5.5, -0.2, 104);
mk(box(4, 1.5, 9), 0xffffff, ferry, 0, 0, 0); mk(box(4.2, 0.4, 9.2), 0x1982c4, ferry, 0, -0.5, 0); mk(box(3, 1.6, 4), 0xfee440, ferry, 0, 1.5, -1); mk(cyl(0.4, 0.4, 1.5, 8), 0xe63946, ferry, 0, 2.8, -1);
// fence
{
  const posts = []; const add = (x, z) => posts.push([x, z]);
  for (let z = -46; z <= GATE_Z; z += 2) { add(-27, z); add(27, z); }
  for (let x = -27; x <= 27; x += 2) { add(x, -46); if (Math.abs(x) > 5) add(x, GATE_Z); }
  const im = new THREE.InstancedMesh(box(0.25, 1.4, 0.25), mat(0xffffff), posts.length); const m = new THREE.Matrix4();
  posts.forEach(([x, z], i) => { m.makeTranslation(x, 0.7, z); im.setMatrixAt(i, m); }); im.castShadow = true; scene.add(im);
  [[-27, -3, 0.12, 86], [27, -3, 0.12, 86], [0, -46, 54, 0.12], [-16, GATE_Z, 22, 0.12], [16, GATE_Z, 22, 0.12]].forEach(([x, z, w, d]) => { mk(box(w, 0.12, d), 0xffffff, scene, x, 1.2, z); mk(box(w, 0.12, d), 0xffffff, scene, x, 0.6, z); });
}
// gate
const gate = new THREE.Group(); gate.position.z = GATE_Z; scene.add(gate);
[-4.6, 4.6].forEach(x => {
  mk(banded(new THREE.CylinderGeometry(1, 1, 7, 16, 7), [0xe63946, 0xffffff], 1), vcMat, gate, x, 3.5, 0);
  mk(new THREE.ConeGeometry(1.4, 2.6, 16), 0x7b2cbf, gate, x, 8.3, 0); mk(sph(0.25), 0xffc300, gate, x, 9.7, 0);
  mk(cyl(0.04, 0.04, 1.4, 4), 0xffffff, gate, x, 10.3, 0); mk(box(0.9, 0.5, 0.04), 0x1982c4, gate, x + 0.45, 10.7, 0);
});
mk(box(10.4, 1.6, 0.8), 0x7b2cbf, gate, 0, 6.6, 0);
{
  const t = signTex(['לונה פארק', 'ילד שעשועים'], { w: 1024, h: 256, bg: '#fff6e0', border: '#ffc300' });
  const sm = new THREE.MeshBasicMaterial({ map: t });
  const f = mk(new THREE.PlaneGeometry(8.6, 2.1), sm, gate, 0, 6.6, 0.42); f.castShadow = false;
  const bk = mk(new THREE.PlaneGeometry(8.6, 2.1), sm, gate, 0, 6.6, -0.42); bk.rotation.y = Math.PI; bk.castShadow = false;
  bulbs(gate, Array.from({ length: 26 }, (_, i) => V(-5 + i * 0.4, 7.5, 0.45)));
}
mk(box(1.6, 2.2, 1.6), 0xffd166, gate, 7.2, 1.1, 2); mk(new THREE.ConeGeometry(1.4, 1, 4), 0xe63946, gate, 7.2, 2.7, 2).rotation.y = Math.PI / 4;
// lamps
const lampHeads = [];
[36, 21, 11, 1, -9, -19, -29, -39, 46, 56, 66, 76].forEach(z => [-3.4, 3.4].forEach(x => { mk(cyl(0.08, 0.1, 3.4, 6), 0x2b2d42, scene, x, 1.7, z); lampHeads.push(V(x, 3.5, z)); mk(box(0.4, 0.15, 0.4), 0x2b2d42, scene, x, 3.8, z); }));
const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
{ const im = new THREE.InstancedMesh(sph(0.25, 10, 8), lampMat, lampHeads.length); const m = new THREE.Matrix4(); lampHeads.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m); }); scene.add(im); }
// benches & bins & flowers
function bench(x, z, ry) { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; scene.add(b); mk(box(1.6, 0.1, 0.5), 0xa0522d, b, 0, 0.5, 0); mk(box(1.6, 0.4, 0.08), 0xa0522d, b, 0, 0.8, -0.22); mk(box(0.1, 0.5, 0.5), 0x2b2d42, b, -0.7, 0.25, 0); mk(box(0.1, 0.5, 0.5), 0x2b2d42, b, 0.7, 0.25, 0); }
[31, -24, 41.5].forEach((z, i) => { bench(-4.2, z + (i == 2 ? 3 : 0), Math.PI / 2); bench(4.2, z + (i == 2 ? 3 : 0), -Math.PI / 2); });
function flowers(x, z, w, d) { mk(box(w, 0.3, d), 0x8b5a2b, scene, x, 0.15, z); const n = Math.round(w * d * 3); const im = new THREE.InstancedMesh(sph(0.16, 6, 4), new THREE.MeshLambertMaterial(), n); const m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { m.makeTranslation(x + rnd(-w / 2 + .2, w / 2 - .2), 0.4, z + rnd(-d / 2 + .2, d / 2 - .2)); im.setMatrixAt(i, m); c.set(pick([0xff595e, 0xffca3a, 0xff99c8, 0xb388eb, 0xffffff])); im.setColorAt(i, c); } scene.add(im); }
flowers(-6.5, GATE_Z + 4, 2.5, 5); flowers(6.5, GATE_Z + 4, 2.5, 5); flowers(-3.8, GATE_Z + 20, 1.4, 8); flowers(3.8, GATE_Z + 20, 1.4, 8);
// trees (instanced)
{
  const spots = [];
  for (let z = -42; z <= 36; z += 6) { spots.push([-25.6, z + rnd(-1, 1)]); spots.push([25.6, z + rnd(-1, 1)]); }
  let tries = 0; while (spots.length < 150 && tries++ < 4000) { const a = Math.random() * TAU, r = rnd(30, 82), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 30 && z < 44 && z > -50) continue; if (Math.abs(x) < 6 && z > 38) continue; spots.push([x, z]); }
  const trunk = new THREE.InstancedMesh(cyl(0.22, 0.3, 1.6, 6), mat(0x8b5a2b), spots.length);
  const fol = new THREE.InstancedMesh(sph(1, 10, 8), new THREE.MeshLambertMaterial(), spots.length * 3);
  const m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  spots.forEach(([x, z], i) => {
    const s = rnd(0.8, 1.4); m.compose(ps.set(x, 0.8 * s, z), q, sc.set(s, s, s)); trunk.setMatrixAt(i, m);
    for (let k = 0; k < 3; k++) { const r = (k ? 0.75 : 1.05) * s; m.compose(ps.set(x + (k ? rnd(-0.7, 0.7) * s : 0), (1.9 + k * 0.5) * s, z + (k ? rnd(-0.7, 0.7) * s : 0)), q, sc.set(r, r * 0.95, r)); fol.setMatrixAt(i * 3 + k, m); c.set(pick([0x3fa34d, 0x52b45e, 0x2d8a3e, 0x67c76f])); fol.setColorAt(i * 3 + k, c); }
  });
  trunk.castShadow = fol.castShadow = true; fol.receiveShadow = true; scene.add(trunk, fol);
}

// ---------- state
let money = 150, day = 1, dayT = 0.05, exp = 0, rode = 0, totalEarned = 0, speed = 1, T = 0, completed = false;
const lots = []; ROWS.forEach((z, r) => [-1, 1].forEach(side => lots.push({ idx: lots.length, row: r, side, x: side * 15, z, ride: null, level: 1, earned: 0, queue: [], obj: null })));
const STALL_SPOTS = [[-4.7, 16.2], [4.7, 16.2], [-4.7, -3.9], [4.7, -3.9]];
const stalls = STALL_SPOTS.map(([x, z], i) => ({ idx: i, x, z, type: null, level: 1, earned: 0, timer: rnd(2, 5), g: null }));
const EXP_COST = [1500, 6000];
const LVL_MULT = [1, 1.5, 2.2];
const rideDef = id => RIDES.find(r => r.id === id);
const stallDef = id => STALLS.find(s => s.id === id);
const unlocked = L => L.row < 2 + exp;
const builtLots = () => lots.filter(l => l.ride);

// ---------- lot visuals
const padT = canvasTex(256, 256, (x) => { x.fillStyle = '#efe2c4'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#ddcba5'; x.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } });
padT.wrapS = padT.wrapT = THREE.RepeatWrapping; padT.repeat.set(4, 4);
const padMat = new THREE.MeshLambertMaterial({ map: padT, color: 0xd9cdb2 });
const lockMat = new THREE.MeshLambertMaterial({ color: 0x5f9e45 });
const plusTex = canvasTex(256, 256, (x) => { x.beginPath(); x.arc(128, 110, 92, 0, TAU); x.fillStyle = '#2fa84f'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.fillRect(118, 60, 20, 100); x.fillRect(78, 100, 100, 20); x.font = 'bold 40px Heebo, Arial'; x.textAlign = 'center'; x.direction = 'rtl'; x.lineWidth = 8; x.strokeStyle = '#1d3557'; x.strokeText('בונים כאן', 128, 236); x.fillText('בונים כאן', 128, 236); });
const plusMat = new THREE.SpriteMaterial({ map: plusTex, depthTest: true });
const clickables = [];
function makeLot(L) {
  L.g = new THREE.Group(); L.g.position.set(L.x, 0, L.z); L.g.rotation.y = L.side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(L.g);
  L.g.userData.pick = { k: 'lot', L };
  L.pad = mk(new THREE.PlaneGeometry(17.6, 17.6), padMat, L.g, 0, 0.04, 0); L.pad.rotation.x = -Math.PI / 2; L.pad.castShadow = false;
  L.deco = new THREE.Group(); L.g.add(L.deco); clickables.push(L.g);
}
function clearGroup(g) { while (g.children.length) g.remove(g.children[0]); }
function refreshLot(L) {
  clearGroup(L.deco);
  if (!unlocked(L)) {
    L.pad.material = lockMat;
    const t = signTex(['🔒 להרחבת הפארק', '🪙 ' + EXP_COST[L.row - 2].toLocaleString('he-IL')], { w: 512, h: 240, border: '#7b2cbf' });
    const s = new THREE.Group(); s.position.set(0, 0, 6); L.deco.add(s);
    mk(cyl(0.1, 0.1, 2.2, 6), 0x8b5a2b, s, -1.3, 1.1, 0); mk(cyl(0.1, 0.1, 2.2, 6), 0x8b5a2b, s, 1.3, 1.1, 0);
    mk(new THREE.PlaneGeometry(3.6, 1.7), new THREE.MeshBasicMaterial({ map: t }), s, 0, 2.6, 0.12);
    mk(box(3.7, 1.8, 0.2), 0x8b5a2b, s, 0, 2.6, 0);
    return;
  }
  L.pad.material = padMat;
  if (!L.ride) {
    const sp = new THREE.Sprite(plusMat); sp.scale.set(4.5, 4.5, 1); sp.position.y = 3.5; sp.userData.bob = true; L.deco.add(sp);
    const brd = new THREE.InstancedMesh(box(0.9, 0.08, 0.3), mat(0xffffff), 64); const m = new THREE.Matrix4(); let k = 0;
    for (let i = 0; i < 16; i++) { const p = -7.5 + i; m.makeTranslation(p, 0.07, 8.4); brd.setMatrixAt(k++, m); m.makeTranslation(p, 0.07, -8.4); brd.setMatrixAt(k++, m); m.makeRotationY(Math.PI / 2).setPosition(8.4, 0.07, p); brd.setMatrixAt(k++, m); m.makeRotationY(Math.PI / 2).setPosition(-8.4, 0.07, p); brd.setMatrixAt(k++, m); }
    L.deco.add(brd);
    return;
  }
  const d = rideDef(L.ride);
  const t = signTex([d.em + ' ' + d.name, '⭐'.repeat(L.level) + '☆'.repeat(3 - L.level) + '  🪙' + ticket(L)], { w: 512, h: 220, border: '#ffc300' });
  const s = new THREE.Group(); s.position.set(-6.2, 0, 8.4); L.deco.add(s);
  mk(cyl(0.08, 0.08, 2, 6), 0x2b2d42, s, -1.4, 1, 0); mk(cyl(0.08, 0.08, 2, 6), 0x2b2d42, s, 1.4, 1, 0);
  mk(new THREE.PlaneGeometry(3.4, 1.46), new THREE.MeshBasicMaterial({ map: t }), s, 0, 2.3, 0.07);
  mk(box(3.5, 1.55, 0.1), 0x2b2d42, s, 0, 2.3, 0);
}
const ticket = L => Math.round(rideDef(L.ride).ticket * LVL_MULT[L.level - 1]);
function placeRide(L, anim) {
  const d = rideDef(L.ride); const o = d.b(); L.obj = o; L.g.add(o.g);
  o.slots.forEach(s => s.userData.occ = null);
  o.g.traverse(m => { if (m.isMesh && m.material && m.material.map === undefined) { } });
  if (anim) { o.g.scale.setScalar(0.01); o.grow = 0; }
  refreshLot(L);
}
// stalls
const stallPlusTex = canvasTex(128, 128, (x) => { x.beginPath(); x.arc(64, 64, 56, 0, TAU); x.fillStyle = '#ff9f1c'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#fff'; x.stroke(); x.font = '58px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍦', 64, 68); });
function makeStall(S) {
  S.g = new THREE.Group(); S.g.position.set(S.x, 0, S.z); S.g.rotation.y = S.x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(S.g);
  S.g.userData.pick = { k: 'stall', S }; clickables.push(S.g); refreshStall(S);
}
function refreshStall(S) {
  clearGroup(S.g);
  if (!S.type) { const p = mk(cyl(1.2, 1.2, 0.08, 20), 0xf3e9d2, S.g, 0, 0.05, 0); p.castShadow = false; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: stallPlusTex })); sp.scale.set(1.6, 1.6, 1); sp.position.y = 1.6; sp.userData.bob = true; S.g.add(sp); return; }
  S.g.add(buildStall(S.type));
}

// ---------- particles / coins
const pops = [], texCache = {};
function popTex(txt) {
  return texCache[txt] || (texCache[txt] = canvasTex(256, 96, (x) => { x.font = 'bold 60px Heebo, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#5a3d00'; x.strokeText(txt, 128, 50); x.fillStyle = '#ffd60a'; x.fillText(txt, 128, 50); }));
}
function coinPop(x, y, z, amount) {
  if (pops.length > 40) return;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: popTex('+' + amount + '🪙'), transparent: true, depthWrite: false }));
  s.position.set(x, y, z); s.scale.set(3, 1.1, 1); scene.add(s); pops.push({ s, t: 0 });
}
const bursts = [];
function burst(p, n, colors, spd, grav, life, size, add) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), vel = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) { P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; const d = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(spd * rnd(0.5, 1)); if (!add) d.y = Math.abs(d.y) + spd * 0.5; vel.push(d); c.set(pick(colors)); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const m = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const pts = new THREE.Points(geo, m); scene.add(pts); bursts.push({ pts, vel, t: 0, life, grav });
}
const FW = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0xff99c8, 0xffffff, 0xb388eb];
function firework() { const p = V(rnd(-30, 30), rnd(30, 48), rnd(-40, 20)); burst(p, 120, [pick(FW), pick(FW)], 14, 4, 2.2, 0.9, true); sfxBoom(); }

// ---------- audio
let AC = null, master = null, muted = localStorage.getItem('lunaMute') === '1', lastCoin = 0;
function initAudio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(AC.destination); musicLoop(); } catch (e) { } }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f, t0, d, type = 'sine', v = 0.15) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.05); }
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function sfxCoin() { if (!AC || muted) return; const n = AC.currentTime; if (n - lastCoin < 0.15) return; lastCoin = n; tone(1318, n, 0.1, 'square', 0.04); tone(1976, n + 0.05, 0.18, 'square', 0.04); }
function sfxBuild() { if (!AC || muted) return; const n = AC.currentTime;[60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(mf(m), n + i * 0.07, 0.3, 'triangle', 0.12)); }
function sfxClick() { if (!AC || muted) return; tone(880, AC.currentTime, 0.06, 'sine', 0.08); }
function sfxBoom() { if (!AC || muted) return; const n = AC.currentTime, len = AC.sampleRate * 0.8, b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0.35; s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(n); }
const MEL = [76, 79, 76, 74, 71, 74, 76, 79, 84, 81, 77, 81, 79, 76, 72, 74, 77, 71, 72, 76, 79, 84, 0, 0];
const BASS = [48, 43, 48, 41, 48, 43, 48, 48], CH = { 48: [60, 64, 67], 43: [59, 62, 67], 41: [60, 65, 69] };
let beat = 0, nextBeat = 0;
function musicLoop() {
  setInterval(() => {
    if (!AC || muted) { if (AC) nextBeat = AC.currentTime + 0.1; return; }
    if (nextBeat < AC.currentTime) nextBeat = AC.currentTime + 0.05;
    while (nextBeat < AC.currentTime + 0.3) {
      const b = beat % 24, bar = Math.floor(b / 3), bt = 0.42;
      if (MEL[b]) tone(mf(MEL[b]), nextBeat, bt * 0.9, 'triangle', 0.035);
      if (b % 3 === 0) tone(mf(BASS[bar]), nextBeat, bt * 0.9, 'sine', 0.06);
      else CH[BASS[bar]].forEach(m => tone(mf(m), nextBeat, bt * 0.5, 'sine', 0.014));
      nextBeat += bt; beat++;
    }
  }, 100);
}

// ---------- visitors
const visitors = []; let spawnT = 0;
function spawnVisitor() {
  const m = makePerson(Math.random() < 0.4), lane = rnd(-1.3, 1.3);
  m.position.set(lane * 0.8, 0.06, PIER_END - 1); scene.add(m);
  visitors.push({ m, lane, state: 'arrive', path: [V(lane, 0, GATE_Z + 1.5)], speed: rnd(2.6, 3.4), ph: Math.random() * 6, acts: Math.floor(rnd(3, 7)), lot: null, at: null, timer: 0, slot: null });
}
function lerpAng(a, b, t) { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; }
function walk(v, dt) {
  const p = v.m.position, tg = v.path[0]; if (!tg) return true;
  const dx = tg.x - p.x, dz = tg.z - p.z, d = Math.hypot(dx, dz), st = v.speed * (p.z > GATE_Z + 3 ? 1.6 : 1) * dt;
  if (d <= st) { p.x = tg.x; p.z = tg.z; v.path.shift(); } else { p.x += dx / d * st; p.z += dz / d * st; }
  if (d > 0.05) v.m.rotation.y = lerpAng(v.m.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
  v.ph += dt * v.speed * 3.2; const sw = Math.sin(v.ph) * 0.55; v.m.userData.p1.rotation.x = sw; v.m.userData.p2.rotation.x = -sw;
  p.y = 0.06 + Math.abs(Math.sin(v.ph)) * 0.04;
  return v.path.length === 0;
}
function stand(v) { v.m.userData.p1.rotation.x = v.m.userData.p2.rotation.x = 0; }
function leaveLotPath(v) { if (v.at !== null) { const L = lots[v.at]; v.path.push(V(L.side * 2.6, 0, L.z + rnd(-1, 1))); v.at = null; } }
function queueSpot(L, i) { return V(L.side * 6.7, 0, L.z + 1.4 + Math.min(i, 8) * 0.8); }
function decide(v) {
  const p = v.m.position;
  if (v.acts <= 0) { v.state = 'leave'; v.path = []; leaveLotPath(v); v.path.push(V(v.lane, 0, GATE_Z + 1), V(v.lane * 0.8, 0, PIER_END - 1)); return; }
  const b = builtLots();
  if (!b.length || Math.random() < 0.12) {
    v.path = []; leaveLotPath(v); const zs = ROWS.slice(0, 2 + exp);
    v.path.push(V(v.lane + rnd(-0.5, 0.5), 0, rnd(zs[zs.length - 1] - 6, 36))); v.state = 'wander'; v.timer = rnd(2, 5); return;
  }
  let tot = 0; const w = b.map(L => { const x = (L === v.lastLot ? 0.15 : 1) / (1 + L.queue.length * 0.6); tot += x; return x; });
  let r = Math.random() * tot, L = b[0]; for (let i = 0; i < b.length; i++) { r -= w[i]; if (r <= 0) { L = b[i]; break; } }
  v.path = []; leaveLotPath(v);
  v.path.push(V(v.lane, 0, L.z + rnd(-1, 1)), V(L.side * 4, 0, L.z + rnd(-0.6, 0.6)), V(L.side * 6.7, 0, L.z + 1.2));
  v.lot = L; v.state = 'toQueue';
}
function updateVisitors(dt) {
  for (let i = visitors.length - 1; i >= 0; i--) {
    const v = visitors[i];
    switch (v.state) {
      case 'arrive': if (walk(v, dt)) { earn(3, 0, 5.5, GATE_Z); v.state = 'decide'; } break;
      case 'decide': decide(v); break;
      case 'wander': if (walk(v, dt)) { stand(v); v.timer -= dt; if (v.timer <= 0) { v.acts--; v.state = 'decide'; } } break;
      case 'toQueue': if (walk(v, dt)) { if (!v.lot.ride) { v.state = 'decide'; break; } v.lot.queue.push(v); v.state = 'queue'; } break;
      case 'queue': {
        const L = v.lot, qi = L.queue.indexOf(v), sp = queueSpot(L, qi);
        v.path = [sp]; const arrived = walk(v, dt); if (arrived) { stand(v); v.m.rotation.y = lerpAng(v.m.rotation.y, Math.atan2(0, -1), 0.2); }
        if (qi === 0 && arrived && L.obj) {
          const slot = L.obj.slots.find((s, k) => k > 0 && !s.userData.occ);
          if (slot) {
            L.queue.shift(); slot.userData.occ = v; v.slot = slot; v.state = 'ride'; v.timer = rideDef(L.ride).dur * rnd(0.9, 1.2);
            slot.add(v.m); v.m.position.set(0, -0.5 * v.m.scale.x, 0); v.m.rotation.set(0, Math.PI, 0); sitPerson(v.m, true);
            const t = ticket(L); L.earned += t; earn(t, L.x, rideDef(L.ride).popH, L.z);
          }
        }
        break;
      }
      case 'ride': v.timer -= dt; if (v.timer <= 0) {
        const L = v.lot; v.slot.userData.occ = null; v.slot = null; scene.add(v.m); sitPerson(v.m, false);
        v.m.position.set(L.side * 7.2, 0.06, L.z - 1.5); v.m.rotation.set(0, L.side > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
        v.at = L.idx; v.lastLot = L; v.lot = null; v.acts--; v.state = 'decide';
      } break;
      case 'leave': if (walk(v, dt)) { scene.remove(v.m); visitors.splice(i, 1); } break;
    }
  }
}

// ---------- economy
function earn(n, x, y, z) { money += n; totalEarned += n; coinPop(x, y, z, n); sfxCoin(); }
function happiness() { const r = builtLots().length, s = stalls.filter(s => s.type).length; let q = 0; builtLots().forEach(L => q += L.queue.length); return Math.max(10, Math.min(100, 40 + r * 6.5 + s * 4 + exp * 3 - q * 0.6)); }
function targetVisitors() { const r = builtLots().length, s = stalls.filter(s => s.type).length; return Math.min(80, Math.round((5 + r * 6 + s * 2) * (0.6 + happiness() / 250))); }
function spend(n) { if (money < n) return false; money -= n; save(); const c = $('#moneyChip'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); return true; }

// ---------- UI
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').classList.add('open'); }
function closeSheet() { $('#sheet').classList.remove('open'); }
$('#sheet').addEventListener('pointerdown', e => { if (e.target.id === 'sheet') closeSheet(); });
const fmt = n => Math.floor(n).toLocaleString('he-IL');
let sheetCtx = null;
function lotSheet(L) {
  sheetCtx = { k: 'lot', L };
  if (!unlocked(L)) { const c = EXP_COST[L.row - 2], prev = L.row - 2 > exp; openSheet(`<h2>🗺️ הגדלת הפארק</h2><p class="sub">פותחים עוד שני מגרשים לבניית מתקנים חדשים.</p>${prev ? '<p>קודם צריך לפתוח את ההרחבה הקודמת.</p>' : ''}<div class="big"><button class="buy gold" ${prev || money < c ? 'disabled' : ''} onclick="expand()">פותחים ב־🪙 ${fmt(c)}</button></div>`); return; }
  if (!L.ride) {
    const used = new Set(builtLots().map(l => l.ride));
    openSheet(`<h2>🏗️ איזה מתקן לבנות כאן?</h2><p class="sub">יש לכם 🪙 ${fmt(money)}. כל מתקן מביא עוד מבקרים, וכל מבקר משלם כרטיס כשהוא עולה.</p><div class="list">` +
      RIDES.map(d => { const b = used.has(d.id); return `<div class="item ${b ? 'done' : ''}"><div class="em">${d.em}</div><b>${d.name}</b><small>${d.desc}</small><div class="row"><span>🎟️ כרטיס ${d.ticket}</span><span>⏱️ ${d.dur} שנ׳</span></div>${b ? '<button class="buy" disabled>✔ כבר בנוי בפארק</button>' : `<button class="buy" ${money < d.price ? 'disabled' : ''} onclick="buyRide(${L.idx},'${d.id}')">🪙 ${fmt(d.price)}</button>`}</div>`; }).join('') + '</div>'); return;
  }
  const d = rideDef(L.ride), up = L.level < 3 ? Math.round(d.price * (L.level === 1 ? 0.6 : 1.2)) : 0, riders = L.obj.slots.filter(s => s.userData.occ).length;
  openSheet(`<h2>${d.em} ${d.name}</h2><p class="sub">${d.desc}</p><div class="stats"><span>${'⭐'.repeat(L.level)}${'☆'.repeat(3 - L.level)} רמה ${L.level}</span><span>🎟️ כרטיס ${ticket(L)}</span><span>🧍 עכשיו ${riders}</span><span>⏳ בתור ${L.queue.length}</span><span>💰 הרוויח ${fmt(L.earned)}</span></div>
  <div class="big"><button class="buy blue" onclick="rideOn(${L.idx})">🎢 עולים על המתקן!</button>${up ? `<button class="buy gold" ${money < up ? 'disabled' : ''} onclick="upgrade(${L.idx})">⬆️ שדרוג (כרטיס ${Math.round(d.ticket * LVL_MULT[L.level])}) · 🪙 ${fmt(up)}</button>` : '<button class="buy" disabled>⭐ רמה מקסימלית</button>'}</div>`);
}
function stallSheet(S) {
  sheetCtx = { k: 'stall', S };
  if (!S.type) { const used = new Set(stalls.map(s => s.type)); openSheet(`<h2>🍦 דוכן אוכל</h2><p class="sub">דוכנים מרוויחים מכל המבקרים שמסתובבים בפארק, וגם משמחים אותם.</p><div class="list">` + STALLS.map(d => { const b = used.has(d.id); return `<div class="item ${b ? 'done' : ''}"><div class="em">${d.em}</div><b>${d.name}</b><div class="row"><span>💰 עד ${d.earn} כל כמה שניות</span></div>${b ? '<button class="buy" disabled>✔ כבר יש</button>' : `<button class="buy" ${money < d.price ? 'disabled' : ''} onclick="buyStall(${S.idx},'${d.id}')">🪙 ${fmt(d.price)}</button>`}</div>`; }).join('') + '</div>'); return; }
  const d = stallDef(S.type), up = S.level < 3 ? d.price * S.level : 0;
  openSheet(`<h2>${d.em} ${d.name}</h2><div class="stats"><span>${'⭐'.repeat(S.level)} רמה ${S.level}</span><span>💰 הרוויח ${fmt(S.earned)}</span></div><div class="big">${up ? `<button class="buy gold" ${money < up ? 'disabled' : ''} onclick="upgradeStall(${S.idx})">⬆️ שדרוג · 🪙 ${fmt(up)}</button>` : '<button class="buy" disabled>⭐ רמה מקסימלית</button>'}</div>`);
}
function buyRide(i, id) {
  const L = lots[i], d = rideDef(id); if (!unlocked(L) || L.ride || builtLots().some(l => l.ride === id) || !spend(d.price)) return;
  L.ride = id; L.level = 1; L.earned = 0; placeRide(L, true); closeSheet(); sfxBuild();
  burst(V(L.x, 2, L.z), 160, FW, 9, 9, 2, 0.45, false); toast(`🎉 נבנה: ${d.em} ${d.name}!`);
  flyTo(L.x, L.z, d.id === 'drop' ? 60 : 42); save();
  if (builtLots().length === RIDES.length) setTimeout(win, 2500);
}
function upgrade(i) { const L = lots[i], d = rideDef(L.ride), c = Math.round(d.price * (L.level === 1 ? 0.6 : 1.2)); if (L.level >= 3 || !spend(c)) return; L.level++; refreshLot(L); sfxBuild(); burst(V(L.x, 3, L.z), 100, [0xffd60a, 0xffffff], 7, 8, 1.6, 0.4, false); lotSheet(L); }
function buyStall(i, id) { const S = stalls[i], d = stallDef(id); if (S.type || stalls.some(s => s.type === id) || !spend(d.price)) return; S.type = id; S.level = 1; refreshStall(S); closeSheet(); sfxBuild(); burst(V(S.x, 1.5, S.z), 80, FW, 6, 9, 1.5, 0.35, false); toast(`${d.em} ${d.name} נפתח!`); save(); }
function upgradeStall(i) { const S = stalls[i], c = stallDef(S.type).price * S.level; if (S.level >= 3 || !spend(c)) return; S.level++; sfxBuild(); stallSheet(S); }
function expand() { if (exp >= 2 || !spend(EXP_COST[exp])) return; exp++; lots.forEach(refreshLot); closeSheet(); sfxBuild(); toast('🗺️ הפארק גדל! יש מקום לעוד מתקנים'); const z = ROWS[exp + 1]; burst(V(-15, 2, z), 100, FW, 8, 9, 2, 0.45, false); burst(V(15, 2, z), 100, FW, 8, 9, 2, 0.45, false); flyTo(0, z, 70); save(); }
let toastT = 0; function toast(s) { const t = $('#toast'); t.innerHTML = s; t.classList.add('on'); toastT = 2.6; }
function win() { if (completed) return; completed = true; try { localStorage.setItem('lunaDone', '1'); } catch (e) { } save(); for (let i = 0; i < 14; i++) setTimeout(firework, i * 350); openSheet(`<h2>🏆 כל הכבוד!</h2><p class="sub">בניתם את כל שמונת המתקנים. הלונה פארק שלכם מושלם!</p><p>אפשר להמשיך לשדרג, לפתוח דוכנים ולנסוע בכל המתקנים.</p><div class="big"><button class="buy" onclick="closeSheet()">🎢 ממשיכים לשחק</button></div>`); }
$('#bMenu').onclick = () => { sfxClick(); openSheet(`<h2>☰ תפריט</h2><div class="stats"><span>📅 יום ${day}</span><span>💰 הרווחתם בסך הכול ${fmt(totalEarned)}</span><span>🎢 נסעתם ${rode} פעמים</span></div><div class="big"><button class="buy blue" onclick="closeSheet()">▶ חזרה לפארק</button><button class="buy" style="background:linear-gradient(#ff8a8a,#e63946);box-shadow:0 3px 0 #a01c26" onclick="if(confirm('למחוק את הפארק ולהתחיל מההתחלה?')){localStorage.removeItem('lunaPark');location.reload()}">🗑️ התחלה מחדש</button></div>`); };
function setSpeed(s) { speed = s; ['bPause', 'b1', 'b3'].forEach((id, i) => $('#' + id).classList.toggle('on', [0, 1, 3][i] === s)); }
$('#bPause').onclick = () => setSpeed(0); $('#b1').onclick = () => setSpeed(1); $('#b3').onclick = () => setSpeed(3);
function setMute(m) { muted = m; localStorage.setItem('lunaMute', m ? '1' : '0'); $('#bMute').textContent = m ? '🔇' : '🔊'; if (master) master.gain.value = m ? 0 : 0.5; }
$('#bMute').onclick = () => { initAudio(); setMute(!muted); }; setMute(muted);

// ---------- camera
const cam = { tx: 0, ty: 0, tz: -2, dist: 95, yaw: 0, pitch: 0.82 };
let camAnim = null, riding = null;
function applyCam() { const asp = Math.min(1, camera.aspect), D = cam.dist / Math.pow(asp, 0.75), cp = Math.cos(cam.pitch); camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * D, cam.ty + Math.sin(cam.pitch) * D, cam.tz + Math.cos(cam.yaw) * cp * D); camera.lookAt(cam.tx, cam.ty, cam.tz); }
function flyTo(x, z, dist, pitch) { camAnim = { from: { ...cam }, to: { ...cam, tx: x, tz: z, ty: 0, dist: dist || cam.dist, pitch: pitch || Math.max(cam.pitch, 0.55), yaw: x > 0 ? 0.6 : x < 0 ? -0.6 : cam.yaw }, t: 0, dur: 1.4 }; }
const pointers = new Map(); let down = null, pinch = null;
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  initAudio(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, pan: e.button === 2 || e.shiftKey };
  else { if (down) down.moved = true; const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; }
});
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1 && down) {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
    if (riding) { riding.yaw = Math.max(-2.8, Math.min(2.8, riding.yaw + dx * 0.006)); riding.pitch = Math.max(-1.2, Math.min(1.2, riding.pitch + dy * 0.005)); return; }
    camAnim = null;
    if (down.pan) panBy(dx, dy); else { cam.yaw -= dx * 0.006; cam.pitch = Math.max(0.12, Math.min(1.45, cam.pitch + dy * 0.004)); }
  } else if (pointers.size === 2 && pinch && !riding) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    camAnim = null; cam.dist = Math.max(10, Math.min(170, cam.dist * pinch.d / Math.max(1, d))); panBy(mx - pinch.mx, my - pinch.my);
    pinch = { d, mx, my };
  }
});
function endPtr(e) {
  if (pointers.size === 1 && down && !down.moved && performance.now() - down.t < 600) onTap(e.clientX, e.clientY);
  pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; if (!pointers.size) down = null;
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); down = null; pinch = null; });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (riding) return; camAnim = null; cam.dist = Math.max(10, Math.min(170, cam.dist * (1 + Math.sign(e.deltaY) * Math.min(0.15, Math.abs(e.deltaY) * 0.0015)))); }, { passive: false });
function panBy(dx, dy) { const k = cam.dist * 0.0018, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); cam.tx += (-dx * cy - dy * sy) * k; cam.tz += (dx * sy - dy * cy) * k; cam.tx = Math.max(-60, Math.min(60, cam.tx)); cam.tz = Math.max(-70, Math.min(100, cam.tz)); }
const keys = {}; addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === 'Escape') { if (riding) exitRide(); else closeSheet(); } }); addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function onTap(x, y) {
  if (riding) return;
  mv.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(mv, camera);
  const hits = ray.intersectObjects(clickables, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.pick) o = o.parent; if (o) { sfxClick(); const pk = o.userData.pick; pk.k === 'lot' ? lotSheet(pk.L) : stallSheet(pk.S); return; } }
}

// ---------- riding
const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = new THREE.Vector3();
function rideOn(i) {
  const L = lots[i]; if (!L.obj) return; closeSheet();
  riding = { L, yaw: 0, pitch: L.ride === 'wheel' || L.ride === 'drop' ? 0.1 : 0, saved: { ...cam } };
  camera.fov = 75; camera.updateProjectionMatrix();
  $('#rideName').textContent = rideDef(L.ride).em + ' ' + rideDef(L.ride).name; $('#rideHud').classList.add('on'); $('#top').style.display = 'none'; $('#hint').style.opacity = 0;
  rode++; save(); if (speed === 0) setSpeed(1);
}
function exitRide() { if (!riding) return; Object.assign(cam, riding.saved); riding = null; camera.fov = 50; camera.updateProjectionMatrix(); $('#rideHud').classList.remove('on'); $('#top').style.display = ''; }
$('#bExit').onclick = exitRide;
function rideCam() {
  const s = riding.L.obj.slots[0]; s.updateWorldMatrix(true, false);
  camera.position.copy(s.localToWorld(_v.set(0, 0.62, 0)));
  s.getWorldQuaternion(_q); _e.set(riding.pitch, riding.yaw, 0); camera.quaternion.copy(_q).multiply(new THREE.Quaternion().setFromEuler(_e));
}

// ---------- day cycle
const C_DAY_T = new THREE.Color(0x3d9bff), C_DAY_B = new THREE.Color(0xcfeaff), C_SET_T = new THREE.Color(0x5b4bb7), C_SET_B = new THREE.Color(0xffa36c), C_NIG_T = new THREE.Color(0x070f33), C_NIG_B = new THREE.Color(0x1e2f66);
const DAY_LEN = 300; let lastFw = 0, fwOn = false;
function updateDay(dt) {
  dayT += dt / DAY_LEN;
  if (dayT >= 1) { dayT = 0; day++; const f = $('#fade'); f.textContent = '🌅 יום ' + day; f.style.opacity = 1; setTimeout(() => f.style.opacity = 0, 1200); save(); }
  const h = 8 + dayT * 16;
  const night = h < 18.5 ? 0 : Math.min(1, (h - 18.5) / 2.2), set = Math.max(0, 1 - Math.abs(h - 19) / 1.6);
  skyMat.uniforms.top.value.copy(C_DAY_T).lerp(C_SET_T, set * 0.8).lerp(C_NIG_T, night);
  skyMat.uniforms.bottom.value.copy(C_DAY_B).lerp(C_SET_B, set * 0.85).lerp(C_NIG_B, night);
  scene.fog.color.copy(skyMat.uniforms.bottom.value); waterMat.uniforms.uHor.value.copy(skyMat.uniforms.bottom.value); waterMat.uniforms.uDark.value = night * 0.8;
  const a = (h - 6) / 15 * Math.PI; sun.position.set(Math.cos(a) * 70, Math.max(12, Math.sin(a) * 90), 40);
  sun.intensity = 0.9 * (1 - night) + 0.12; sun.color.setRGB(1, 1 - set * 0.3, 1 - set * 0.5);
  hemi.intensity = 0.7 - night * 0.38; hemi.color.setRGB(0.9 - night * 0.45, 0.95 - night * 0.4, 1);
  stars.material.opacity = night;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
  $('#clock').textContent = (night > 0.5 ? '🌙' : set > 0.3 ? '🌇' : '☀️') + ' יום ' + day + ' · ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  fwOn = h > 21 && h < 23.5 && builtLots().length >= 2;
}

// ---------- hints
let hintTimer = 0;
function updateHint() {
  const b = builtLots().length, el = $('#hint'); let s = '';
  const next = RIDES.find(d => !builtLots().some(l => l.ride === d.id)), free = lots.some(l => unlocked(l) && !l.ride);
  if (!b) s = money >= 150 ? '👆 לחצו על מגרש ריק עם ה־➕ ובנו את המתקן הראשון!' : '⏳ מחכים למבקרים הראשונים...';
  else if (!rode) s = '🎢 לחצו על המתקן שבניתם ובחרו "עולים על המתקן" כדי לנסוע בעצמכם!';
  else if (next && !free && exp < 2) s = money >= EXP_COST[exp] ? '🗺️ אין מקום! לחצו על שלט ה־🔒 כדי להגדיל את הפארק' : `🗺️ אוספים 🪙 ${fmt(EXP_COST[exp])} כדי להגדיל את הפארק`;
  else if (next && money >= next.price) s = `✨ יש לכם מספיק כסף ל${next.em} ${next.name}! לחצו על מגרש ריק`;
  else if (next) s = `🎯 המתקן הבא: ${next.em} ${next.name} ב־🪙 ${fmt(next.price)}`;
  else if (stalls.some(s => !s.type)) s = '🍦 לחצו על העיגולים הכתומים ליד השביל כדי לפתוח דוכני אוכל';
  else s = '🏆 הפארק מושלם! עלו על המתקנים ושדרגו אותם';
  el.textContent = s; el.style.opacity = riding || $('#sheet').classList.contains('open') ? 0 : 1;
}

// ---------- save / load
function save() { try { localStorage.setItem('lunaPark', JSON.stringify({ money: Math.floor(money), day, dayT, exp, rode, totalEarned: Math.floor(totalEarned), completed, lots: lots.map(l => l.ride ? [l.ride, l.level, Math.floor(l.earned)] : 0), stalls: stalls.map(s => s.type ? [s.type, s.level, Math.floor(s.earned)] : 0) })); } catch (e) { } }
let saved = null; try { saved = JSON.parse(localStorage.getItem('lunaPark')); } catch (e) { }
if (saved) { ({ money, day, dayT, exp, rode, totalEarned } = Object.assign({ money: 150, day: 1, dayT: 0.05, exp: 0, rode: 0, totalEarned: 0 }, saved)); completed = !!saved.completed; (saved.lots || []).forEach((d, i) => { if (d && lots[i]) { lots[i].ride = d[0]; lots[i].level = d[1]; lots[i].earned = d[2]; } }); (saved.stalls || []).forEach((d, i) => { if (d && stalls[i]) { stalls[i].type = d[0]; stalls[i].level = d[1]; stalls[i].earned = d[2]; } }); }
lots.forEach(L => { makeLot(L); if (L.ride) placeRide(L, false); else refreshLot(L); });
stalls.forEach(makeStall);
// some visitors already inside when continuing
if (saved) for (let i = 0; i < Math.min(25, targetVisitors()); i++) { spawnVisitor(); const v = visitors[visitors.length - 1]; v.m.position.set(v.lane, 0.06, rnd(-10, 34)); v.state = 'decide'; }

// ---------- intro
{
  const has = saved && builtLots().length;
  $('#introBtns').innerHTML = has ? `<button class="buy" id="go">ממשיכים לבנות ▶</button><button class="buy blue" id="fresh">משחק חדש</button>` : `<button class="buy" id="go">יאללה, בונים! ▶</button>`;
  $('#go').onclick = () => { initAudio(); $('#intro').style.display = 'none'; camAnim = { from: { ...cam }, to: { ...cam, dist: has ? 80 : 70, pitch: 0.8, yaw: 0, tz: has ? -4 : 12 }, t: 0, dur: 2.6 }; };
  if (has) $('#fresh').onclick = () => { if (confirm('למחוק את הפארק ולהתחיל מההתחלה?')) { localStorage.removeItem('lunaPark'); location.reload(); } };
  Object.assign(cam, { dist: 170, pitch: 0.22, yaw: 0.5, tz: 30 });
}

// ---------- main loop
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
let last = performance.now(), saveT = 0, uiT = 0;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function loop(now) {
  requestAnimationFrame(loop);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; const dt = rdt * speed; T += dt;
  waterMat.uniforms.uT.value += rdt;
  clouds.forEach(c => { c.position.x += rdt * 2; if (c.position.x > 500) c.position.x = -500; });
  boats.forEach(b => { const u = b.userData; u.a += u.s * rdt; b.position.set(Math.cos(u.a) * u.r, -0.2 + Math.sin(T * 1.5 + u.r) * 0.15, Math.sin(u.a) * u.r); b.rotation.y = -u.a + (u.s > 0 ? Math.PI : 0); });
  ferry.position.y = -0.2 + Math.sin(now / 900) * 0.12; ferry.rotation.z = Math.sin(now / 1300) * 0.02;
  if (dt > 0) {
    updateDay(dt);
    spawnT -= dt; if (spawnT <= 0 && visitors.length < targetVisitors()) { spawnVisitor(); spawnT = 3 / (1 + builtLots().length * 0.35); }
    updateVisitors(dt);
    lots.forEach(L => { if (L.obj) { L.obj.update(T, dt); if (L.obj.grow !== undefined) { L.obj.grow = Math.min(1, L.obj.grow + rdt * 1.2); const k = L.obj.grow, s = 1 + Math.sin(k * Math.PI) * 0.15 * (1 - k); L.obj.g.scale.setScalar(Math.max(0.01, ease(k) * s)); if (k >= 1) delete L.obj.grow; } } });
    stalls.forEach(S => { if (!S.type) return; S.timer -= dt; if (S.timer <= 0) { S.timer = rnd(3, 6); const n = visitors.length; if (n > 2) { const e = Math.max(1, Math.round(stallDef(S.type).earn * S.level * Math.min(1, n / 20))); S.earned += e; earn(e, S.x, 3.8, S.z); } } });
    if (fwOn && T - lastFw > 1.2) { lastFw = T; firework(); }
  }
  lots.concat(stalls).forEach(o => { const g = o.deco || o.g; g && g.children.forEach(c => { if (c.userData.bob) c.position.y = (o.deco ? 3.5 : 1.6) + Math.sin(now / 400 + o.idx) * 0.3; }); });
  for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += rdt; p.s.position.y += rdt * 2.2; p.s.material.opacity = 1 - Math.max(0, p.t - 0.6) / 0.6; if (p.t > 1.2) { scene.remove(p.s); p.s.material.dispose(); pops.splice(i, 1); } }
  for (let i = bursts.length - 1; i >= 0; i--) { const b = bursts[i]; b.t += rdt; const P = b.pts.geometry.attributes.position; b.vel.forEach((v, k) => { v.y -= b.grav * rdt; v.multiplyScalar(1 - rdt * 0.8); P.array[k * 3] += v.x * rdt; P.array[k * 3 + 1] += v.y * rdt; P.array[k * 3 + 2] += v.z * rdt; }); P.needsUpdate = true; b.pts.material.opacity = 1 - b.t / b.life; if (b.t > b.life) { scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); } }
  if (toastT > 0) { toastT -= rdt; if (toastT <= 0) $('#toast').classList.remove('on'); }
  if (riding) rideCam();
  else {
    if (camAnim) { camAnim.t += rdt; const k = ease(Math.min(1, camAnim.t / camAnim.dur)); for (const key of ['tx', 'ty', 'tz', 'dist', 'yaw', 'pitch']) cam[key] = camAnim.from[key] + (camAnim.to[key] - camAnim.from[key]) * k; if (k >= 1) camAnim = null; }
    const kp = rdt * 30; if (keys['arrowleft'] || keys['a']) panBy(kp * 8, 0); if (keys['arrowright'] || keys['d']) panBy(-kp * 8, 0); if (keys['arrowup'] || keys['w']) panBy(0, kp * 8); if (keys['arrowdown'] || keys['s']) panBy(0, -kp * 8);
    applyCam();
  }
  sky.position.copy(camera.position); stars.position.copy(camera.position);
  uiT -= rdt; if (uiT <= 0) { uiT = 0.25; $('#money').textContent = fmt(money); $('#vis').textContent = visitors.length; $('#happy').style.width = happiness() + '%'; $('#ridesN').textContent = builtLots().length + '/' + RIDES.length; hintTimer++; if (hintTimer % 4 === 0) updateHint(); }
  saveT += rdt; if (saveT > 4) { saveT = 0; save(); }
  renderer.render(scene, camera);
}
updateDay(0); updateHint(); applyCam(); requestAnimationFrame(loop);
