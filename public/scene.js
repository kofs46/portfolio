// The 3D world: night city, then a study where every object is a section.
// Units are metres. Desk stands at the back wall, the window looks out on the city.
window.World = function (canvas, onReady) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.2;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const S = new T.Scene(), C = new T.PerspectiveCamera(42, 1, .05, 420);
  const col = h => new T.Color(h).convertSRGBToLinear();
  S.background = col('#081539'); S.fog = new T.FogExp2(col('#0a1b4a').getHex(), .013);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mat = (c, r = .75, o = {}) => new T.MeshStandardMaterial({ color: col(c), roughness: r, ...o });
  const glow = (c, k = 1) => new T.MeshBasicMaterial({ color: col(c).multiplyScalar(k), toneMapped: false });

  // Helpers
  const add = (g, m, x, y, z, p = S, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
  const rb = (w, h, d, r = .012) => { // box with soft edges, centred
    r = Math.min(r, w / 2.1, h / 2.1, d / 2.1); const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b);
    const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3 });
    g.translate(0, 0, -(d / 2 - r)); return g;
  };
  const cyl = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  const F = '"Inter Tight",Inter,Arial,sans-serif';
  const label = (w, h, pw, draw, x, y, z, p, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex(pw, Math.round(pw * h / w), draw), roughness: .8, ...o })); m.position.set(x, y, z); m.receiveShadow = true; p.add(m); return m; };

  // Materials
  const woodTex = (a, b) => { const t = tex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { c.strokeStyle = b; c.globalAlpha = .05 + rnd() * .16; c.lineWidth = .6 + rnd() * 2.6; const y = rnd() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + rnd() * 14 - 7, w * .6, y + rnd() * 14 - 7, w, y); c.stroke(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  const oak = new T.MeshStandardMaterial({ map: woodTex('#c99560', '#7a4a22'), roughness: .55 }), oakD = mat('#8d5a33', .6);
  const white = mat('#f3f1ec', .6), ink = mat('#141a26', .5), blue = mat('#1450c8', .5), coral = mat('#e2562f', .6), brass = mat('#c79a45', .3, { metalness: .8 }), paper = mat('#f7f5ef', .9), sky = mat('#6ea8f7', .5);

  // City
  const GY = -15;
  {
    const wt = tex(512, 512, (c, w) => { c.fillStyle = '#060d22'; c.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const q = rnd(); c.fillStyle = q > .72 ? '#ffbe5c' : q > .62 ? '#ffe2a6' : q > .57 ? '#7fb4ff' : '#0b1737'; c.globalAlpha = q > .57 ? .4 + rnd() * .6 : 1; c.fillRect(i * 32 + 8, j * 32 + 7, 15, 17); } });
    wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.encoding = T.sRGBEncoding;
    const pos = [], uv = [], nor = [], idx = [], tanks = [];
    const box = (x, z, w, h, d) => {
      const y0 = GY, y1 = GY + h, u0 = Math.floor(rnd() * 16) / 16, k = 1 / (16 * 1.55);
      const f = (p, n, uw, vh) => { const b = pos.length / 3; p.forEach(q => { pos.push(...q); nor.push(...n); }); const U = Math.round(uw * k * 16) / 16, W = Math.round(vh * k * 16) / 16; uv.push(u0, 0, u0 + U, 0, u0 + U, W, u0, W); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
      f([[a, y0, e], [b, y0, e], [b, y1, e], [a, y1, e]], [0, 0, 1], w, h); f([[b, y0, c], [a, y0, c], [a, y1, c], [b, y1, c]], [0, 0, -1], w, h);
      f([[b, y0, e], [b, y0, c], [b, y1, c], [b, y1, e]], [1, 0, 0], d, h); f([[a, y0, c], [a, y0, e], [a, y1, e], [a, y1, c]], [-1, 0, 0], d, h);
      f([[a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c]], [0, 1, 0], 0, 0);
      if (rnd() > .45) tanks.push([x + (rnd() - .5) * w * .5, y1, z + (rnd() - .5) * d * .5]);
    };
    for (let gx = -11; gx <= 11; gx++) for (let gz = -6; gz <= 13; gz++) {
      const x = gx * 9.5 + (rnd() - .5) * 2.4, z = gz * 9 + (rnd() - .5) * 2;
      if (Math.abs(x) < 7.6 && z > -6) continue;                       // the avenue that leads to the study
      const far = Math.hypot(x, z - 20) / 110; box(x, z, 5.5 + rnd() * 2.4, 7 + rnd() * 11 + far * 12 * rnd(), 5.2 + rnd() * 2.2);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    S.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: col('#3458b0'), emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 2.6, roughness: .9 })));
    const tm = new T.InstancedMesh(cyl(.65, .65, 1.3, 12), mat('#22397a', .8), tanks.length), M4 = new T.Matrix4();
    tanks.forEach((t, i) => tm.setMatrixAt(i, M4.makeTranslation(t[0], t[1] + .65, t[2]))); S.add(tm);
    add(new T.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), mat('#0a1536', 1), 0, GY, 20, S, false);
    // street lights along the avenue
    const sl = new T.InstancedMesh(new T.SphereGeometry(.17, 8, 6), glow('#ffc873', 1.6), 56);
    for (let i = 0; i < 56; i++) sl.setMatrixAt(i, M4.makeTranslation(i % 2 ? 5.6 : -5.6, GY + 4.4, 6 + (i >> 1) * 4.4)); S.add(sl);
    add(new T.PlaneGeometry(10, 130).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: tex(128, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#0a1536'); q.addColorStop(.12, '#6d5330'); q.addColorStop(.5, '#1b2650'); q.addColorStop(.88, '#6d5330'); q.addColorStop(1, '#0a1536'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#c9d6f2'; for (let i = 0; i < 26; i++) c.fillRect(w / 2 - 1, i * 20, 2, 10); }) }), 0, GY + .03, 70, S, false);
    const st = []; for (let i = 0; i < 900; i++) { const a = rnd() * 6.283, e = .06 + rnd() * 1.1; st.push(200 * Math.cos(a) * Math.cos(e), 200 * Math.sin(e), 200 * Math.sin(a) * Math.cos(e)); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(st, 3)); S.add(new T.Points(sg, new T.PointsMaterial({ color: 0xcfe0ff, size: 1.5, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 })));
  }
  { // sky dome with a warm glow on the horizon
    const m = new T.Mesh(new T.SphereGeometry(230, 32, 24), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, toneMapped: false, map: tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#050d28'); q.addColorStop(.36, '#0c2260'); q.addColorStop(.47, '#2f4f9e'); q.addColorStop(.505, '#d08a5c'); q.addColorStop(.53, '#12235a'); q.addColorStop(1, '#081539'); c.fillStyle = q; c.fillRect(0, 0, w, h); }) })); m.renderOrder = -1; m.position.y = GY + 4; S.add(m); }
  const cars = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ size: .6, vertexColors: true, toneMapped: false })), carN = 70;
  { const p = new Float32Array(carN * 3), c = []; for (let i = 0; i < carN; i++) { const r = i % 2; p.set([(r ? 1 : -1) * (1.2 + (i % 4 > 1 ? 1.8 : 0)), GY + .5, 8 + rnd() * 120], i * 3); c.push(...(r ? [1, .93, .75] : [1, .16, .1])); } cars.geometry.setAttribute('position', new T.BufferAttribute(p, 3)); cars.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3)); cars.frustumCulled = false; S.add(cars); }

  // Building that holds the study. The window is a real opening in the front wall.
  const Z = 4.4, W = 3.3, H = 3.15, wall = mat('#123f9c', .9), wallS = mat('#0e3482', .9), out = mat('#3c5fb4', .9);
  const winW = 3.9, y0 = .72, y1 = 2.62;
  const front = (x, y, w, h) => add(new T.BoxGeometry(w, h, .22), [wallS, wallS, wallS, wallS, out, wallS], x, y, Z + .11, S, false);
  front(0, (y0 + GY) / 2, 9.4, y0 - GY); front(0, (y1 + 6) / 2, 9.4, 6 - y1);
  for (const s of [-1, 1]) { front(s * (winW / 2 + 4.7) / 2, (y0 + y1) / 2, 4.7 - winW / 2, y1 - y0); add(new T.BoxGeometry(.1, 6 - GY, 8), out, s * 4.66, (6 + GY) / 2, Z - 4, S, false); }
  add(new T.BoxGeometry(9.4, .1, 8), out, 0, 6, Z - 4, S, false);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const lit = rnd() > .35; add(new T.PlaneGeometry(1.7, 1.3), lit ? glow(rnd() > .3 ? '#d99a45' : '#5b83c9', .6) : mat('#0b1a40', .3), s * 2.2, -1.6 - i * 2.05, Z + .23, S, false); }
  const fr = mat('#e9eef7', .5); // window frame and sill
  for (const [x, y, w, h] of [[0, y1, winW + .12, .07], [-winW / 2, (y0 + y1) / 2, .07, y1 - y0], [winW / 2, (y0 + y1) / 2, .07, y1 - y0]]) add(rb(w, h, .3, .01), fr, x, y, Z + .08);
  add(rb(winW + .3, .06, .62, .015), oak, 0, y0, Z - .14);
  // Room shell
  const floorT = tex(1024, 1024, (c, w) => { for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { const o = (i % 2) * 200; c.fillStyle = ['#b9794a', '#ad6e41', '#c28454', '#b5764a'][(i * 3 + j + 4) % 4]; c.fillRect(j * 420 + o, i * 128, 418, 126); } });
  floorT.wrapS = floorT.wrapT = T.RepeatWrapping; floorT.repeat.set(2, 2);
  add(new T.PlaneGeometry(2 * W, Z + 2).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: floorT, roughness: .62 }), 0, 0, (Z - 2) / 2, S, false);
  add(new T.PlaneGeometry(2 * W, H), wall, 0, H / 2, -2, S, false);
  add(new T.PlaneGeometry(Z + 2, H).rotateY(Math.PI / 2), wallS, -W, H / 2, (Z - 2) / 2, S, false); add(new T.PlaneGeometry(Z + 2, H).rotateY(-Math.PI / 2), wallS, W, H / 2, (Z - 2) / 2, S, false);
  add(new T.PlaneGeometry(2 * W, Z + 2).rotateX(Math.PI / 2), mat('#dfe6f3', 1), 0, H, (Z - 2) / 2, S, false);
  add(rb(2 * W, .11, .03, .006), white, 0, .055, -1.985);
  label(3.4, 2.1, 1024, (c, w, h) => { c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, w, h); const q = ['#e2562f', '#0a4fd0', '#6ea8f7']; for (let i = 0; i < 9; i++) { c.fillStyle = q[i % 3]; c.fillRect(40 + i * 106, 40, 62, h - 80); } }, 0, .012, .75, S, { roughness: 1 }).rotation.x = -Math.PI / 2;

  // Lights
  S.add(new T.HemisphereLight(col('#cfe0ff'), col('#8a6044'), .85));
  const key = new T.SpotLight(col('#ffe2b8'), 3.3, 9, .95, .6, 2); key.position.set(1.1, 3.05, 1.5); key.target.position.set(-.1, .4, -1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = .5; key.shadow.camera.far = 8; key.shadow.bias = -.0006; key.shadow.normalBias = .012; key.shadow.radius = 5; S.add(key, key.target);
  const wLight = new T.PointLight(col('#ffd9a0'), .75, 6, 2); wLight.position.set(-.6, 2.6, 2.7); S.add(wLight);

  // Desk
  const DY = .78, desk = new T.Group(); S.add(desk);
  add(rb(4.1, .06, 1.02, .02), oak, 0, DY - .03, -1.36, desk);
  for (const s of [-1, 1]) { add(rb(.62, .66, .86, .015), white, s * 1.66, .39, -1.4, desk); for (let i = 0; i < 3; i++) { add(rb(.55, .185, .03, .008), oak, s * 1.66, .17 + i * .215, -.965, desk); add(rb(.13, .014, .02, .005), brass, s * 1.66, .17 + i * .215, -.942, desk); } }
  // Portrait on the wall
  const pic = new T.TextureLoader().load('portrait.jpg', () => { dirty = true; }); pic.encoding = T.sRGBEncoding;
  add(rb(.8, .97, .05, .012), white, 0, 1.98, -1.97); add(new T.PlaneGeometry(.68, .85), new T.MeshStandardMaterial({ map: pic, roughness: .7 }), 0, 1.98, -1.942, S, false);

  // Research: 400 beads, one per patient
  const TX = -1.28, TZ = -1.3, tray = new T.Group(); tray.position.set(TX, DY, TZ); S.add(tray);
  add(rb(1.12, .03, .84, .014), ink, 0, .015, 0, tray);
  for (const [x, z, w, d] of [[0, -.41, 1.12, .022], [0, .41, 1.12, .022], [-.55, 0, .022, .84], [.55, 0, .022, .84]]) add(rb(w, .05, d, .009), oakD, x, .035, z, tray);
  const G = [[-.29, -.16, 135, '#3f7dff'], [.24, -.02, 190, '#a9ccff'], [-.25, .215, 75, '#ff5a2b']], st = .0163;
  const beads = new T.InstancedMesh(new T.SphereGeometry(.0112, 14, 10), new T.MeshStandardMaterial({ roughness: .28 }), 400), A = [], B = [];
  { let k = 0; G.forEach(([x, z, n, c]) => { for (let i = 0; i < n; i++, k++) { const r = st * Math.sqrt(i + .5) * .82, a = i * 2.39996, q = (k * 163) % 400; B.push([x + r * Math.cos(a), .042, z + r * Math.sin(a)]); A.push([(q % 20 - 9.5) * .034, .042, (Math.floor(q / 20) - 9.5) * .034]); beads.setColorAt(k, col(c)); } }); }
  beads.castShadow = true; tray.add(beads);
  const names = [['Favorable', '135', -.29, .055], ['Fairly Favorable', '190', .24, .235], ['Non-Favorable', '75', -.25, .35]].map(([t, n, x, z]) => { const m = label(.34, .042, 512, (c, w, h) => { c.fillStyle = '#fff'; c.font = '600 42px ' + F; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t + '  ' + n, w / 2, h / 2); }, x, .032, z, tray, { transparent: true }); m.rotation.x = -Math.PI / 2; m.material.opacity = 0; return m; });
  const m4 = new T.Matrix4(), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  let bt = -1; const sort = t => { if (Math.abs(t - bt) < .0005) return; bt = t; for (let i = 0; i < 400; i++) { const u = ease(cl(t * 1.6 - ((i * 37) % 400) / 400 * .6)), a = A[i], b = B[i]; m4.makeTranslation(a[0] + (b[0] - a[0]) * u, a[1] + Math.sin(u * Math.PI) * .13, a[2] + (b[2] - a[2]) * u); beads.setMatrixAt(i, m4); } beads.instanceMatrix.needsUpdate = true; names.forEach(n => n.material.opacity = cl(t * 5 - 4)); R.shadowMap.needsUpdate = true; };

  // Dataset: archive box with survey sheets and a padlock
  const box = new T.Group(); box.position.set(1.42, DY, -1.42); box.rotation.y = -.16; S.add(box);
  add(rb(.52, .012, .4, .004), oakD, 0, .006, 0, box); for (const [x, z, w, d] of [[0, .2, .52, .014], [0, -.2, .52, .014], [-.253, 0, .014, .4], [.253, 0, .014, .4]]) add(rb(w, .27, d, .005), blue, x, .135, z, box);
  for (let i = 0; i < 15; i++) { const s = add(rb(.45, .3 + rnd() * .012, .006, .002), i % 5 == 2 ? sky : i % 5 == 4 ? coral : paper, (rnd() - .5) * .02, .165, -.16 + i * .0225, box); s.rotation.x = -.07; }
  label(.3, .15, 720, (c, w, h) => { c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#141a26'; c.font = '800 170px ' + F; c.fillText('400', 40, 178); c.font = '600 58px ' + F; c.fillText('survey responses', 42, 280); }, -.03, .14, .2085, box);
  { const l = new T.Group(); l.position.set(.19, .075, .222); box.add(l); add(rb(.066, .056, .026, .008), brass, 0, 0, 0, l); const a = add(new T.TorusGeometry(.021, .0055, 10, 24, Math.PI), mat('#c9ced8', .25, { metalness: .9 }), 0, .028, 0, l); a.castShadow = true; }

  // Projects: laptop with the profile tool and a fan of NFC cards
  const lap = new T.Group(); lap.position.set(.02, DY, -1.42); S.add(lap); const alu = mat('#c9ced8', .35, { metalness: .6 });
  add(rb(.56, .018, .38, .008), alu, 0, .012, .04, lap);
  label(.49, .17, 980, (c, w, h) => { c.fillStyle = '#aeb5c2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2130'; for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) c.fillRect(8 + k * 69.5, 6 + r * 67, 61, 58); }, 0, .0222, -.02, lap).rotation.x = -Math.PI / 2;
  const lid = new T.Group(); lid.position.set(0, .02, -.15); lid.rotation.x = -.22; lap.add(lid); add(rb(.56, .37, .014, .007), alu, 0, .185, 0, lid);
  { const t = tex(1080, 700, (c, w, h) => { c.fillStyle = '#f4f7fc'; c.fillRect(0, 0, w, h); c.fillStyle = '#0a4fd0'; c.fillRect(0, 0, w, 104); c.fillStyle = '#fff'; c.font = '800 46px ' + F; c.fillText('HRQoL profile tool', 44, 68); c.font = '600 32px ' + F; c.textAlign = 'right'; c.fillText('Bangla / English', w - 44, 66); c.textAlign = 'left'; c.fillStyle = '#141a26'; c.font = '800 50px ' + F; c.fillText('Your closest profile', 44, 204); c.font = '600 32px ' + F; [['Favorable', '#0a4fd0'], ['Fairly Favorable', '#6ea8f7'], ['Non-Favorable', '#e2562f']].forEach(([n, k], i) => { const x = 44 + i * 338; c.fillStyle = '#fff'; c.fillRect(x, 250, 316, 180); c.fillStyle = k; c.beginPath(); c.arc(x + 52, 318, 24, 0, 7); c.fill(); c.fillStyle = '#141a26'; c.fillText(n, x + 28, 400); }); c.font = '600 34px ' + F; c.fillText('The reasons', 44, 510); [.8, .58, .36].forEach((v, i) => { c.fillStyle = '#dbe5f5'; c.fillRect(44, 536 + i * 46, w - 88, 26); c.fillStyle = '#0a4fd0'; c.fillRect(44, 536 + i * 46, (w - 88) * v, 26); }); });
    const m = new T.Mesh(new T.PlaneGeometry(.525, .336), new T.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(0, .187, .0085); lid.add(m); }
  [['#0a4fd0', '#fff'], ['#141a26', '#fff'], ['#e2562f', '#fff']].forEach(([b, f], i) => { const g = new T.Group(); g.position.set(.43 + i * .045, DY + .003 + i * .0035, -1.17 - i * .012); g.rotation.y = .34 - i * .34; S.add(g); add(rb(.168, .0035, .112, .0015), mat(b, .35), 0, 0, 0, g); label(.16, .104, 640, (c, w, h) => { c.fillStyle = b; c.fillRect(0, 0, w, h); c.fillStyle = f; c.font = '800 66px ' + F; c.fillText('CardCraft', 40, h - 100); c.font = '600 40px ' + F; c.fillText('Studio BD', 42, h - 44); c.strokeStyle = f; c.lineWidth = 9; c.lineCap = 'round'; for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(w - 130, 90, 22 * k, -.8, .8); c.stroke(); } }, 0, .0024, 0, g, { roughness: .35 }).rotation.x = -Math.PI / 2; });

  // Book: From Source To Machine
  { const g = new T.Group(); g.position.set(.88, DY + .152, -1.46); g.rotation.set(-.13, -.12, 0); S.add(g);
    const dark = mat('#05080d', .45); add(rb(.21, .3, .006, .002), dark, 0, 0, .021, g); add(rb(.21, .3, .006, .002), dark, 0, 0, -.021, g); add(rb(.007, .3, .046, .002), dark, -.103, 0, 0, g); add(rb(.198, .288, .036, .002), paper, .001, 0, 0, g);
    label(.206, .296, 720, (c, w, h) => { c.fillStyle = '#04070b'; c.fillRect(0, 0, w, h); c.save(); c.rotate(-.7); for (let i = 0; i < 46; i++) { c.fillStyle = ['#0a7f9e', '#12b4d8', '#075a72'][i % 3]; c.globalAlpha = .28 + rnd() * .5; c.fillRect(-420 + rnd() * 560, 60 + rnd() * 330, 60 + rnd() * 150, 24); } c.restore(); c.globalAlpha = 1; c.fillStyle = '#19c3e6'; c.textAlign = 'center'; c.font = '800 88px ' + F; c.fillText('From Source', w / 2, h * .53); c.fillText('To Machine', w / 2, h * .53 + 94); c.font = '600 36px ' + F; c.fillText('The Art of Compiler Design', w / 2, h * .53 + 168); c.fillText('Team CodeX', w / 2, h * .92); }, 0, 0, .0246, g, { roughness: .4 });
    add(rb(.12, .05, .1, .006), oakD, .88, DY + .025, -1.56); }
  // KofsLedger on a tablet, and the mosque animation as a framed picture
  { const g = new T.Group(); g.position.set(-.44, DY + .006, -1.12); g.rotation.y = .2; S.add(g); add(rb(.2, .01, .27, .004), ink, 0, 0, 0, g);
    label(.184, .252, 520, (c, w, h) => { c.fillStyle = '#0d1424'; c.fillRect(0, 0, w, h); c.strokeStyle = '#19c3e6'; c.lineWidth = 26; c.beginPath(); c.moveTo(w / 2 + 44, h * .2); c.lineTo(w / 2 - 40, h * .3); c.lineTo(w / 2 + 44, h * .4); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '800 72px ' + F; c.fillText('KOFS Ledger', w / 2, h * .58); c.font = '600 32px ' + F; c.fillStyle = '#aebccb'; c.fillText('Finance and projects', w / 2, h * .66); c.fillStyle = '#19c3e6'; c.fillRect(70, h * .76, w - 140, 74); }, 0, .0056, 0, g, { roughness: .3 }).rotation.x = -Math.PI / 2; }
  add(rb(.62, .43, .03, .008), white, 1.2, 1.86, -1.975);
  label(.56, .37, 840, (c, w, h) => { c.fillStyle = '#0d1a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) c.fillRect(rnd() * w, rnd() * h * .5, 4, 4); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(w * .82, 95, 40, 0, 7); c.fill(); c.fillStyle = '#2f8a3c'; c.fillRect(0, h * .72, w, h); c.fillStyle = '#39425a'; c.fillRect(0, h * .85, w, h * .15); c.fillStyle = '#e8ddc2'; c.fillRect(w * .32, h * .48, w * .36, h * .26); for (const x of [.25, .71]) { c.fillStyle = '#e8ddc2'; c.fillRect(w * x, h * .3, w * .04, h * .44); c.fillStyle = '#d9a63c'; c.beginPath(); c.arc(w * (x + .02), h * .3, w * .026, Math.PI, 0); c.fill(); } c.fillStyle = '#d9a63c'; c.beginPath(); c.arc(w / 2, h * .48, w * .12, Math.PI, 0); c.fill(); c.fillStyle = '#ffd873'; for (const x of [.38, .47, .56]) { c.beginPath(); c.arc(w * (x + .03), h * .6, w * .03, Math.PI, 0); c.fill(); c.fillRect(w * x, h * .6, w * .06, h * .14); } c.fillStyle = '#e2562f'; c.fillRect(w * .1, h * .87, 110, 36); }, 1.2, 1.86, -1.955, S);

  // Desk lamp
  { const l = new T.Group(); l.position.set(-.52, DY, -1.66); S.add(l); add(cyl(.085, .095, .02), coral, 0, .01, 0, l); const a = add(cyl(.009, .009, .4, 12), brass, .05, .2, 0, l); a.rotation.z = -.26; const b = add(cyl(.009, .009, .3, 12), brass, .02, .46, .05, l); b.rotation.set(.5, 0, .9); const h = add(new T.CylinderGeometry(.035, .1, .13, 32, 1, true), mat('#e2562f', .5, { side: T.DoubleSide }), -.1, .53, .12, l); h.rotation.set(.25, 0, -.2); add(new T.SphereGeometry(.034, 16, 12), glow('#ffe3a8', 1.5), -.105, .5, .127, l, false); const p = new T.PointLight(col('#ffca80'), 1.3, 1.5, 2); p.position.set(-.11, .43, .16); l.add(p); }

  // Skills: bookshelf, one skill on every spine
  const SX = -2.72, shelf = new T.Group(); shelf.position.set(SX, 0, -1.76); S.add(shelf);
  for (const x of [-.52, .52]) add(rb(.035, 2.35, .4, .006), oak, x, 1.175, 0, shelf); for (let i = 0; i < 6; i++) add(rb(1.04, .03, .4, .006), oak, 0, .05 + i * .456, 0, shelf); add(new T.PlaneGeometry(1.04, 2.3), oakD, 0, 1.17, -.19, shelf, false);
  [['Jupyter', 'Google Colab', 'Kaggle', 'GitHub', 'Cloudflare', 'Vercel'], ['Survey data', 'Ethics', 'EQ-5D-5L', 'Academic writing'], ['Chi-square', 'Ordinal regression', 'Correspondence', 'SPSS'], ['Python', 'pandas', 'scikit-learn', 'SHAP', 'Clustering', 'Stability testing']].forEach((row, r) => { let x = -.47; const cs = ['#0a4fd0', '#e2562f', '#f3f1ec', '#141a26', '#6ea8f7', '#e9b44c']; row.forEach((t, i) => { const w = .072 + rnd() * .022, h = .31 + rnd() * .075, k = cs[(i + r * 2) % 6], y = .066 + r * .456; add(rb(w - .003, h, .27, .006), mat(k, .7), x + w / 2, y + h / 2, .03, shelf); const s = label(h * .92, w * .72, 640, (c, W2, H2) => { c.fillStyle = k; c.fillRect(0, 0, W2, H2); c.fillStyle = /f3f|6ea|e9b/.test(k) ? '#141a26' : '#fff'; let z = H2 * .62; do { c.font = '700 ' + (z -= 2) + 'px ' + F; } while (c.measureText(t).width > W2 * .94); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(t, W2 / 2, H2 / 2 + 3); }, x + w / 2, y + h / 2, .1665, shelf); s.rotation.z = Math.PI / 2; x += w + .004; }); let n = 0; while (x < .4) { const w = .04 + rnd() * .03, h = .25 + rnd() * .1; if (x + w > .49) break; add(rb(w - .003, h, .25, .005), [sky, white, blue, coral, ink][(n++ + r) % 5], x + w / 2, .066 + r * .456 + h / 2, .02, shelf); x += w + .003; } });
  add(cyl(.075, .055, .13), white, -.24, 1.955, .03, shelf); for (let i = 0; i < 9; i++) { const f = add(new T.SphereGeometry(.05, 10, 8), mat('#3c8a56', .8), -.24 + Math.cos(i * 2.4) * .06, 2.07 + (i % 3) * .035, .03 + Math.sin(i * 2.4) * .06, shelf); f.scale.set(.7, 1.25, .5); f.rotation.set(i, i * 2, 0); }

  // Education: graduation cap on books, on a round table
  const ed = new T.Group(); ed.position.set(2.66, 0, -.95); S.add(ed);
  add(cyl(.42, .42, .035, 48), oak, 0, .72, 0, ed); add(cyl(.035, .035, .7, 16), ink, 0, .36, 0, ed); add(cyl(.24, .27, .03, 40), ink, 0, .015, 0, ed);
  [[.42, .06, .3, blue, .1], [.38, .05, .28, white, -.12], [.34, .055, .26, coral, .2]].reduce((y, [w, h, d, m, r]) => { add(rb(w, h, d, .008), m, 0, y + h / 2, 0, ed).rotation.y = r; const p = add(rb(w - .02, h - .02, .01, .002), paper, 0, y + h / 2, 0, ed); p.rotation.y = r; p.translateZ(d / 2); return y + h; }, .738);
  { const c = new T.Group(); c.position.set(0, .905, 0); c.rotation.set(.06, .5, -.05); ed.add(c); add(cyl(.105, .115, .085, 40), ink, 0, .042, 0, c); add(rb(.33, .014, .33, .005), ink, 0, .092, 0, c); add(cyl(.013, .013, .012, 16), brass, 0, .105, 0, c); const s = add(rb(.155, .004, .008, .001), brass, .077, .103, 0, c); add(cyl(.003, .003, .1, 8), brass, .16, .055, 0, c); add(cyl(.007, .014, .06, 14), brass, .16, -.015, 0, c); }

  // Contact: window sill with an envelope, a phone and tea, city outside
  const sill = new T.Group(); sill.position.set(0, y0 + .03, Z - .2); sill.rotation.y = Math.PI; S.add(sill);
  { const e = new T.Group(); e.position.set(0, .012, .06); e.rotation.set(0, -.12, 0); sill.add(e); add(rb(.36, .014, .23, .003), paper, 0, 0, 0, e); label(.355, .225, 720, (c, w, h) => { c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c3bca9'; c.lineWidth = 5; c.beginPath(); c.moveTo(4, 4); c.lineTo(w / 2, h * .56); c.lineTo(w - 4, 4); c.stroke(); c.fillStyle = '#e2562f'; c.beginPath(); c.arc(w / 2, h * .56, 36, 0, 7); c.fill(); }, 0, .0085, 0, e).rotation.x = -Math.PI / 2; }
  { const c = new T.Group(); c.position.set(-.5, 0, .02); sill.add(c); add(cyl(.085, .06, .012, 40), white, 0, .006, 0, c); add(cyl(.05, .035, .075, 40), white, 0, .05, 0, c); add(new T.CircleGeometry(.045, 32).rotateX(-Math.PI / 2), mat('#8a4a1e', .2), 0, .0885, 0, c, false); add(new T.TorusGeometry(.024, .006, 10, 24), white, .058, .052, 0, c); }
  { const p = add(rb(.085, .01, .175, .004), ink, .44, .006, .07, sill); p.rotation.y = .3; }
  // Chair and floor plant
  { const c = new T.Group(); c.position.set(.15, 0, .05); c.rotation.y = 2.75; S.add(c); add(rb(.5, .07, .48, .03), coral, 0, .47, 0, c); add(rb(.48, .42, .05, .024), coral, 0, .78, -.23, c).rotation.x = -.12; for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .19], [.2, .19]]) add(cyl(.016, .012, .45, 12), oakD, x, .225, z, c); }
  { const p = new T.Group(); p.position.set(2.85, 0, -1.72); S.add(p); add(cyl(.19, .14, .34), white, 0, .17, 0, p); for (let i = 0; i < 13; i++) { const a = i * 2.4, l = .6 + (i % 4) * .14, s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.1, l * .5, 0, l); s.quadraticCurveTo(-.1, l * .5, 0, 0); const f = add(new T.ShapeGeometry(s, 8), mat(i % 2 ? '#2f7d4c' : '#3f9a5f', .7, { side: T.DoubleSide }), Math.cos(a) * .05, .33, Math.sin(a) * .05, p); f.rotation.set(.25 + (i % 3) * .16, a, 0, 'YXZ'); } }

  // Camera shots: position, look-at point, sideways shift (desktop), zoom-out factor (phone)
  const shots = [
    [V(9, 13, 66), V(0, -2.5, 10), -.17], [V(1.4, 2.6, 14.5), V(0, 1.5, 0), -.22],
    [V(.1, 1.72, 3.15), V(0, 1.28, -2), 0],
    [V(TX + .02, 2.1, -.38), V(TX, DY, TZ + .03), .2], [V(1.28, 1.42, -.32), V(1.4, .9, -1.42), .2],
    [V(.84, 1.18, -.66), V(.88, .93, -1.46), .2], [V(.22, 1.52, -.16), V(.1, .86, -1.36), .19], [V(SX + .45, 1.36, 1.25), V(SX, 1.12, -1.7), .2],
    [V(2.12, 1.4, .2), V(2.64, .88, -.95), .2], [V(.15, 1.62, 2.35), V(0, 1.12, 4.6), .2]
  ].map(([p, l, o]) => { const q = new T.PerspectiveCamera(); q.position.copy(p); q.lookAt(l); return { p, l, o, q: q.quaternion.clone(), d: p.distanceTo(l) }; });
  let w = 1, h = 1, dirty = true;
  const size = () => { w = innerWidth; h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, w < 760 ? 1.5 : 1.75)); R.setSize(w, h, false); C.aspect = w / h; dirty = true; };
  addEventListener('resize', size); size();
  const tmp = V(0, 0, 0), smooth = t => t * t * (3 - 2 * t);
  const api = {
    shots: shots.length, camera: C,
    invalidate() { dirty = true; },
    // k: position along the shots, b: how far the beads are sorted, mx/my: pointer, time: seconds
    draw(k, b, mx, my, time) {
      k = cl(k, 0, shots.length - 1); const i = Math.min(shots.length - 2, Math.floor(k)), t = smooth(k - i), a = shots[i], c = shots[i + 1], phone = w < 760;
      C.position.lerpVectors(a.p, c.p, t); C.quaternion.slerpQuaternions ? C.quaternion.slerpQuaternions(a.q, c.q, t) : T.Quaternion.slerp(a.q, c.q, C.quaternion, t);
      const d = a.d + (c.d - a.d) * t, inside = cl(k - 1);
      if (i >= 2) C.position.y += Math.sin(t * Math.PI) * .16;
      tmp.set(mx * .035 * d * inside, -my * .025 * d * inside, phone && i >= 2 ? d * .3 : 0).applyQuaternion(C.quaternion); C.position.add(tmp);
      const o = a.o + (c.o - a.o) * t; C.fov = phone ? 56 : 42;
      C.setViewOffset(w, h, phone ? 0 : o * w, phone ? h * .17 * (k > 2 ? cl(k - 2) : 0) : -h * (.03 + .065 * cl(k - 2)), w, h);
      sort(b);
      if (k < 2.2 || k > 8.2) { const P = cars.geometry.attributes.position; for (let j = 0; j < carN; j++) { const z = P.getZ(j) + (j % 2 ? -.09 : .07); P.setZ(j, z < 6 ? 128 : z > 128 ? 6 : z); } P.needsUpdate = true; }
      cars.visible = k < 2.2 || k > 8.2; R.render(S, C); dirty = false;
    },
    get dirty() { return dirty; },
    screen(v) { tmp.copy(v).project(C); return [(tmp.x + 1) / 2 * w, (1 - tmp.y) / 2 * h, tmp.z]; },
    spots: { research: V(TX, DY + .2, TZ), dataset: V(1.42, DY + .45, -1.42), book: V(.88, DY + .38, -1.46), projects: V(.02, DY + .5, -1.5), skills: V(SX + .12, 1.62, -1.5), timeline: V(2.6, 1.22, -.95) }
  };
  R.shadowMap.needsUpdate = true; onReady && onReady(api); return api;
};
