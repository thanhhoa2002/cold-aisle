'use strict';
/* Khung nhìn 3D (three.js). Tải động từ CDN qua import map; lỗi thì UI quay về bản vẽ 2D. */
const R3 = { ok: false, failed: false };
const RH = 3.0, UH = 2.76 / 42;
async function init3d(host) {
  let THREE, OrbitControls;
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('three/addons/controls/OrbitControls.js'));
    var { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  } catch (e) { console.warn('three.js không tải được', e); R3.failed = true; return false; }
  const T3 = THREE; R3.T3 = T3;
  const renderer = new T3.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
  renderer.toneMapping = T3.ACESFilmicToneMapping; renderer.outputColorSpace = T3.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new T3.Scene(); scene.background = new T3.Color(0x0a0d12);
  const pmrem = new T3.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.fog = new T3.Fog(0x0a0d12, 34, 80);
  const cam = new T3.PerspectiveCamera(42, 1.5, 0.1, 200); cam.position.set(7, 15, 22);
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.target.set(7, 0, 5); ctl.maxPolarAngle = 1.38; ctl.minDistance = 4; ctl.maxDistance = 48; ctl.enableDamping = true;
  ctl.mouseButtons = { LEFT: null, MIDDLE: T3.MOUSE.PAN, RIGHT: T3.MOUSE.ROTATE };
  ctl.touches = { ONE: null, TWO: T3.TOUCH.DOLLY_ROTATE };
  ctl.listenToKeyEvents(window); ctl.keyPanSpeed = 14;

  const hemi = new T3.HemisphereLight(0xc4dcff, 0x1a1e26, 0.6); scene.add(hemi);
  const sun = new T3.DirectionalLight(0xffffff, 1.5); sun.position.set(6, 22, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
  sun.target.position.set(12, 0, 8); scene.add(sun, sun.target);
  const alarm = new T3.PointLight(0xff2a2a, 0, 40); alarm.position.set(7, 6, 5); scene.add(alarm);

  // ---- vật liệu & hình khối dùng chung
  const tex = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tileTex = tex(g => { g.fillStyle = '#3a414c'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#23282f'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); });
  const perfTex = tex(g => { g.fillStyle = '#3f4a57'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#111820'; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { g.beginPath(); g.arc(6 + a * 7.4, 6 + b * 7.4, 2.2, 0, 7); g.fill(); } g.strokeStyle = '#23282f'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); });
  const grateTex = tex(g => { g.fillStyle = '#45515e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#0d1319'; for (let a = 0; a < 10; a++) g.fillRect(5, 5 + a * 5.6, 54, 3); g.strokeStyle = '#23282f'; g.lineWidth = 3; g.strokeRect(1, 1, 62, 62); });
  const M = {
    solid: new T3.MeshStandardMaterial({ map: tileTex, roughness: 0.85 }), perf: new T3.MeshStandardMaterial({ map: perfTex, roughness: 0.7, metalness: 0.2 }),
    grate: new T3.MeshStandardMaterial({ map: grateTex, roughness: 0.6, metalness: 0.3 }), locked: new T3.MeshStandardMaterial({ color: 0x101318, roughness: 1 }),
    rack: new T3.MeshStandardMaterial({ color: 0x2a313c, roughness: 0.45, metalness: 0.55 }), rackColo: new T3.MeshStandardMaterial({ color: 0x2c2338, roughness: 0.55, metalness: 0.6 }),
    hole: new T3.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.9 }), blank: new T3.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.8, metalness: 0.3 }),
    u1: new T3.MeshStandardMaterial({ color: 0x8c96a3, roughness: 0.45, metalness: 0.7 }), u2: new T3.MeshStandardMaterial({ color: 0x6d7886, roughness: 0.45, metalness: 0.7 }),
    u4: new T3.MeshStandardMaterial({ color: 0x4e5866, roughness: 0.45, metalness: 0.7 }), tor: new T3.MeshStandardMaterial({ color: 0x2f3a4a, roughness: 0.5, metalness: 0.6 }),
    colo: new T3.MeshStandardMaterial({ color: 0x5b4a73, roughness: 0.5, metalness: 0.5 }),
    front: new T3.MeshStandardMaterial({ color: 0x5fc8ff, emissive: 0x2a8fd0, emissiveIntensity: 1.4 }), back: new T3.MeshStandardMaterial({ color: 0xff6a4a, emissive: 0xd0402a, emissiveIntensity: 1.4 }),
    crac: new T3.MeshStandardMaterial({ color: 0xd9e2ea, roughness: 0.45, metalness: 0.35 }), crah: new T3.MeshStandardMaterial({ color: 0xcfe9e2, roughness: 0.45, metalness: 0.35 }),
    inrow: new T3.MeshStandardMaterial({ color: 0x5a6b85, roughness: 0.45, metalness: 0.5 }), grille: new T3.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.9 }),
    fan: new T3.MeshStandardMaterial({ color: 0x9fb4c4, roughness: 0.35, metalness: 0.7 }), core: new T3.MeshStandardMaterial({ color: 0x23272e, roughness: 0.5, metalness: 0.6 }),
    glass: new T3.MeshStandardMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false }),
    frame: new T3.MeshStandardMaterial({ color: 0x8a96a6, roughness: 0.4, metalness: 0.8 }), wall: new T3.MeshStandardMaterial({ color: 0x5a5f66, roughness: 0.95 }),
    roof: new T3.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: T3.DoubleSide }),
    ret: new T3.MeshStandardMaterial({ color: 0xffb02e, emissive: 0x8a5400, emissiveIntensity: 0.8, transparent: true, opacity: 0.75, side: T3.DoubleSide }),
    curb: new T3.MeshStandardMaterial({ color: 0x5fc8ff, emissive: 0x1a5a80, emissiveIntensity: 0.8 }),
  };
  const LED = {}; for (const [k, c] of Object.entries({ on: 0x5ff0a8, dim: 0x1f4a36, warn: 0xffb02e, bad: 0xff3a2a, off: 0x2a3038, net: 0x5fc8ff, gold: 0xffcf5a, purple: 0xc9a8ff }))
    LED[k] = new T3.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k == 'off' || k == 'dim' ? 0.2 : 2.2 });
  const G = {
    tile: new T3.BoxGeometry(0.98, 0.08, 0.98), rack: new T3.BoxGeometry(0.9, RH, 0.92), unit: new T3.BoxGeometry(0.82, 1, 0.03), led: new T3.BoxGeometry(0.035, 0.018, 0.012),
    strip: new T3.BoxGeometry(0.86, 0.05, 0.02), crac: new T3.BoxGeometry(0.94, 2.7, 0.94), grille: new T3.PlaneGeometry(0.8, 2.0), hub: new T3.CylinderGeometry(0.07, 0.07, 0.06, 12),
    blade: new T3.BoxGeometry(0.34, 0.015, 0.08), ring: new T3.TorusGeometry(0.3, 0.025, 6, 24), door: new T3.BoxGeometry(0.9, RH, 0.9), wall: new T3.BoxGeometry(1, 3.4, 1),
    roof: new T3.PlaneGeometry(1, 1), cap: new T3.BoxGeometry(0.9, 0.04, 0.92),
  };
  // ---- sàn
  const floors = {}; for (const k of ['solid', 'perf', 'grate', 'locked']) { const m = new T3.InstancedMesh(G.tile, M[k], W * H); m.receiveShadow = true; m.count = 0; scene.add(m); floors[k] = m; }
  const heatData = new Uint8Array(W * H * 4), heatTex = new T3.DataTexture(heatData, W, H, T3.RGBAFormat);
  heatTex.magFilter = heatTex.minFilter = T3.LinearFilter; heatTex.needsUpdate = true;
  const heatMat = new T3.MeshBasicMaterial({ map: heatTex, transparent: true, depthWrite: false, opacity: 0.3 });
  const heatPlane = new T3.Mesh(new T3.PlaneGeometry(W, H), heatMat); heatPlane.rotation.x = -Math.PI / 2; heatPlane.position.set(W / 2, 0.05, H / 2); heatPlane.renderOrder = 2; scene.add(heatPlane);
  const curbs = new T3.Group(); scene.add(curbs);
  const objs = new Map(), ceil = new Map(), net = new T3.Group(); scene.add(net);
  // ---- hạt khí
  const NP = 1400, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP);
  const pGeo = new T3.BufferGeometry(); pGeo.setAttribute('position', new T3.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new T3.BufferAttribute(pCol, 3));
  const dot = tex(g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const pts = new T3.Points(pGeo, new T3.PointsMaterial({ size: 0.16, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); for (let k = 0; k < NP; k++) pPos[k * 3 + 1] = -10;
  // ---- con trỏ
  const ghostMat = new T3.MeshBasicMaterial({ color: 0x5fc8ff, transparent: true, opacity: 0.28, depthWrite: false });
  const ghost = new T3.Mesh(new T3.BoxGeometry(0.96, 1, 0.96), ghostMat); ghost.visible = false; scene.add(ghost);
  const cone = new T3.Mesh(new T3.ConeGeometry(0.16, 0.4, 12), new T3.MeshBasicMaterial({ color: 0x5fc8ff })); cone.visible = false; scene.add(cone);
  const hint = new T3.Mesh(new T3.ConeGeometry(0.28, 0.6, 16), new T3.MeshBasicMaterial({ color: 0xffcf5a })); hint.rotation.x = Math.PI; hint.visible = false; scene.add(hint);
  const hintRing = new T3.Mesh(new T3.RingGeometry(0.38, 0.48, 32), new T3.MeshBasicMaterial({ color: 0xffcf5a, side: T3.DoubleSide, transparent: true })); hintRing.rotation.x = -Math.PI / 2; hintRing.visible = false; scene.add(hintRing);
  const selBox = new T3.LineSegments(new T3.EdgesGeometry(new T3.BoxGeometry(1, RH + 0.1, 1)), new T3.LineBasicMaterial({ color: 0xffffff })); selBox.visible = false; scene.add(selBox);
  const ray = new T3.Raycaster(), plane = new T3.Plane(new T3.Vector3(0, 1, 0), 0), v2 = new T3.Vector2(), hit = new T3.Vector3();
  const rotY = d => Math.atan2(DV[d][0], DV[d][1]);

  function mkFan(parent, x, y, z, axis) {
    const f = new T3.Group(); f.position.set(x, y, z); if (axis == 'z') f.rotation.x = Math.PI / 2;
    const ring = new T3.Mesh(G.ring, M.frame); ring.rotation.x = Math.PI / 2; f.add(ring); f.add(new T3.Mesh(G.hub, M.fan));
    const rot = new T3.Group(); for (let k = 0; k < 5; k++) { const b = new T3.Mesh(G.blade, M.fan); b.position.x = 0.15; const h = new T3.Group(); h.rotation.y = k * 1.2566; b.rotation.x = 0.35; h.add(b); rot.add(h); }
    f.add(rot); parent.add(f); return rot;
  }
  function build(o) {
    const g = new T3.Group(), rec = { g, leds: [], fans: [], cap: null, front: null };
    const add = (geo, mat, x, y, z, sy) => { const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); if (sy) m.scale.y = sy; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    if (o.k == 'rack' || o.k == 'core') {
      add(G.rack, o.colo ? M.rackColo : o.k == 'core' ? M.core : M.rack, 0, RH / 2, 0);
      add(G.unit, M.hole, 0, RH / 2, 0.462, 2.78);
      rec.front = add(G.strip, M.front, 0, 0.06, 0.465); add(G.strip, M.back, 0, 0.06, -0.465);
      rec.cap = add(G.cap, M.rack, 0, RH + 0.02, 0);
      if (o.k == 'core') { for (let r = 0; r < 10; r++) { add(G.unit, M.tor, 0, 0.4 + r * 0.24, 0.475, 0.16); for (let j = 0; j < 8; j++) rec.leds.push({ m: add(G.led, LED.gold, -0.3 + j * 0.08, 0.4 + r * 0.24, 0.493), k: -2, j: j + r * 8 }); } }
      else if (o.colo) { for (let r = 0; r < 14; r++) { const h = (1 + (r * 7 % 3)) * UH * 2; add(G.unit, M.colo, 0, 0.2 + r * 0.18, 0.475, Math.min(h, 0.16)); rec.leds.push({ m: add(G.led, LED.purple, 0.32, 0.2 + r * 0.18, 0.493), k: -3, j: r }); } }
      else {
        let u = 0;
        o.srv.forEach((s, k) => {
          const st = dstats(s.spec), h = st.u * UH, y = 0.12 + u * UH + h / 2; u += st.u;
          add(G.unit, M[s.spec.ch], 0, y, 0.475, h - 0.008);
          rec.leds.push({ m: add(G.led, LED.on, 0.33, y, 0.493), k, j: 0 }); rec.leds.push({ m: add(G.led, LED.on, 0.28, y, 0.493), k, j: 1 });
        });
        if (o.tor) { const y = 0.12 + 41.5 * UH; add(G.unit, M.tor, 0, y, 0.475, UH - 0.008); for (let j = 0; j < 8; j++) rec.leds.push({ m: add(G.led, LED.net, -0.32 + j * 0.06, y, 0.493), k: -1, j }); }
        if (o.blank) { const top = o.tor ? 41 : 42; if (top > u) add(G.unit, M.blank, 0, 0.12 + (u + top) / 2 * UH, 0.474, (top - u) * UH - 0.004); }
      }
    } else if (B[o.k].cap) {
      const inrow = o.k == 'inrow';
      add(inrow ? G.rack : G.crac, M[o.k], 0, (inrow ? RH : 2.7) / 2, 0);
      if (inrow) { add(new T3.PlaneGeometry(0.8, 2.6), M.grille, 0, RH / 2, -0.465).rotation.y = Math.PI; for (let k = 0; k < 4; k++) rec.fans.push(mkFan(g, 0, 0.5 + k * 0.65, 0.47, 'z')); }
      else { const gr = add(G.grille, M.grille, 0, 1.55, 0.475); gr.material = M.grille; add(G.strip, M.back, 0, 2.62, 0.475); rec.fans.push(mkFan(g, -0.2, 2.74, 0.2, 'y'), mkFan(g, 0.2, 2.74, -0.2, 'y')); if (o.k == 'crah') rec.fans.push(mkFan(g, 0.2, 2.74, 0.2, 'y')); }
      rec.leds.push({ m: add(G.led, LED.on, 0.3, 2.4, 0.48), k: -4, j: 0 });
    } else if (o.k == 'door') {
      add(G.door, M.glass, 0, RH / 2, 0); for (const [x, z] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]]) add(new T3.BoxGeometry(0.04, RH, 0.04), M.frame, x, RH / 2, z);
    } else if (o.k == 'wall') add(G.wall, M.wall, 0, 1.7, 0);
    if (B[o.k].dir) g.rotation.y = rotY(o.dir);
    return rec;
  }
  const sigOf = o => o.k + (o.dir ?? '') + (o.srv ? o.srv.map(s => s.spec.ch).join('') : '') + (o.colo ? 'c' : '') + (o.tor || '') + (o.blank ? 'b' : '');
  let floorSig = '';
  const mtx = new T3.Matrix4();
  function syncStatic() {
    const fs = S.unl.w + 'x' + S.unl.h + S.tiles.map(t => t.f[0]).join('');
    if (fs != floorSig) {
      floorSig = fs; const cnt = { solid: 0, perf: 0, grate: 0, locked: 0 };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const k = inU(x, y) ? S.tiles[ti(x, y)].f : 'locked'; mtx.makeTranslation(x + 0.5, k == 'locked' ? -0.06 : -0.04, y + 0.5); floors[k].setMatrixAt(cnt[k]++, mtx);
      }
      for (const k in floors) { floors[k].count = cnt[k]; floors[k].instanceMatrix.needsUpdate = true; }
      curbs.clear(); const cw = S.unl.w, chh = S.unl.h;
      for (const [w, d, x, z] of [[cw, 0.06, cw / 2, 0], [cw, 0.06, cw / 2, chh], [0.06, chh, 0, chh / 2], [0.06, chh, cw, chh / 2]]) { const m = new T3.Mesh(new T3.BoxGeometry(w, 0.05, d), M.curb); m.position.set(x, 0.03, z); curbs.add(m); }
    }
    S.tiles.forEach((t, i) => {
      const cur = objs.get(i);
      if (!t.o) { if (cur) { scene.remove(cur.g); objs.delete(i); } }
      else { const sg = sigOf(t.o); if (!cur || cur.sig != sg) { if (cur) scene.remove(cur.g); const r = build(t.o); r.sig = sg; r.g.position.set(tx(i) + 0.5, 0, ty(i) + 0.5); scene.add(r.g); objs.set(i, r); } }
      const cs = (t.roof ? 'r' : '') + (t.ret ? 't' : ''), cc = ceil.get(i);
      if (!cc || cc.sig != cs) {
        if (cc) scene.remove(cc.g); if (!cs) { ceil.delete(i); return; }
        const g = new T3.Group(); g.position.set(tx(i) + 0.5, 0, ty(i) + 0.5);
        if (t.roof) { const m = new T3.Mesh(G.roof, M.roof); m.rotation.x = -Math.PI / 2; m.position.y = RH + 0.06; g.add(m); }
        if (t.ret) { const m = new T3.Mesh(new T3.PlaneGeometry(0.7, 0.7), M.ret); m.rotation.x = Math.PI / 2; m.position.y = 3.9; g.add(m); const d = new T3.Mesh(new T3.BoxGeometry(0.06, 0.6, 0.06), M.frame); d.position.y = 4.2; g.add(d); }
        scene.add(g); ceil.set(i, { g, sig: cs });
      }
    });
  }
  function ledMat(o, l, t) {
    if (l.k == -4) return o.br || o.needChill ? (Math.sin(t / 130) > 0 ? LED.bad : LED.off) : o.on ? LED.on : LED.off;
    if (l.k == -2) return o.br ? LED.bad : Math.sin(t / 80 + l.j * 1.7) > 0 ? LED.gold : LED.off;
    if (l.k == -3) return o.trip ? LED.off : Math.sin(t / 150 + l.j) > -0.3 ? LED.purple : LED.off;
    if (l.k == -1) return o.torBr ? LED.bad : o.ok ? (Math.sin(t / 60 + l.j * 2.1) > 0 ? LED.net : LED.off) : LED.warn;
    const s = o.srv[l.k]; if (!s) return LED.off;
    if (s.br) return Math.sin(t / 130) > 0 ? LED.bad : LED.off;
    if (l.j == 1) return s.deg ? LED.warn : s.on ? LED.on : LED.off;
    if (!s.on) return s.hot ? LED.warn : LED.off;
    return Math.sin(t / (60 + l.k * 7) + l.k * 2.3) > 0.4 - (o.kw || 0) / 20 ? (o.inlet > 32 ? LED.warn : LED.on) : LED.dim;
  }
  function spawn(k, x, y, z, vx, vy, vz, rgb, life) { const j = k * 3; pPos[j] = x; pPos[j + 1] = y; pPos[j + 2] = z; pVel[j] = vx; pVel[j + 1] = vy; pVel[j + 2] = vz; pCol[j] = rgb[0] / 255; pCol[j + 1] = rgb[1] / 255; pCol[j + 2] = rgb[2] / 255; pLife[k] = life; }
  let pk = 0, lastT = 0, netSig = '';
  R3.frame = (t, V) => {
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016); lastT = t;
    syncStatic();
    const out = S.live && S.live.grid === false;
    hemi.intensity = out && !S.live.onGen ? 0.15 : 0.6; sun.intensity = out && !S.live.onGen ? 0.25 : 1.3; alarm.intensity = out ? (Math.sin(t / 200) > 0 ? 60 : 0) : 0;
    for (const [i, r] of objs) {
      const o = S.tiles[i].o; if (!o) continue;
      for (const l of r.leds) l.m.material = ledMat(o, l, t);
      const sp = o.on && !o.br ? dt * 14 * (S.ops.fan / 80) : 0; for (const f of r.fans) f.rotation.y += sp;
      if (r.cap) {
        if (V.mode == 'power' && o.k == 'rack') { const q = (o.kw || 0) / PDU[o.pdu].kw; r.cap.material = q > 0.9 ? LED.bad : q > 0.7 ? LED.warn : q > 0 ? LED.on : M.rack; }
        else r.cap.material = o.trip ? (Math.sin(t / 130) > 0 ? LED.bad : M.rack) : M.rack;
      }
      if (r.front && o.k == 'rack') { if (V.mode == 'heat' && o.inlet != null) { const c = tempRGB(o.inlet); r.front.material = r.front.userData.m || (r.front.userData.m = new T3.MeshStandardMaterial()); r.front.material.color.setRGB(c[0] / 255, c[1] / 255, c[2] / 255); r.front.material.emissive.copy(r.front.material.color); r.front.material.emissiveIntensity = 1.6; r.front.scale.y = 3; } else { r.front.material = M.front; r.front.scale.y = 1; } }
    }
    // bản đồ nhiệt trên sàn
    for (let i = 0; i < W * H; i++) { const a = isAir(i), c = tempRGB(a ? S.T[i] : 22), j = i * 4; heatData[j] = c[0]; heatData[j + 1] = c[1]; heatData[j + 2] = c[2]; heatData[j + 3] = a ? 255 : 0; }
    heatTex.needsUpdate = true; heatMat.opacity = V.mode == 'heat' ? 0.78 : 0.22; heatPlane.position.y = V.mode == 'heat' ? 0.06 : 0.05;
    // dây mạng
    const ns = V.mode == 'net' ? S.tiles.map(t => t.o && t.o.k == 'rack' ? t.o.core : '').join(',') : '';
    if (ns != netSig) {
      netSig = ns; net.clear();
      if (ns) { const pts2 = []; S.tiles.forEach((t, i) => { const o = t.o; if (!o || o.k != 'rack' || o.core < 0) return; const a = new T3.Vector3(tx(i) + 0.5, RH + 0.3, ty(i) + 0.5), b = new T3.Vector3(tx(o.core) + 0.5, RH + 0.3, ty(o.core) + 0.5), m = new T3.Vector3(a.x, RH + 0.3, b.z); pts2.push(a, m, m, b); });
        net.add(new T3.LineSegments(new T3.BufferGeometry().setFromPoints(pts2), new T3.LineBasicMaterial({ color: 0xffcf5a }))); }
    }
    // hạt khí: lạnh bay lên từ sàn đục lỗ, nóng thổi ra sau rack
    const dens = V.mode == 'flow' ? 1 : 0.35;
    S.tiles.forEach((tl, i) => {
      if (tl.cfm > 0 && Math.random() < tl.cfm / 900 * 0.5 * dens) { spawn(pk, tx(i) + 0.15 + Math.random() * 0.7, 0.05, ty(i) + 0.15 + Math.random() * 0.7, (Math.random() - 0.5) * 0.2, 0.9 + Math.random() * 0.6, (Math.random() - 0.5) * 0.2, tempRGB(S.Ts), 2.2); pk = (pk + 1) % NP; }
      const o = tl.o; if (!o) return;
      if (o.k == 'rack' && o.kw > 0 && Math.random() < Math.min(0.9, o.kw / 6) * 0.6 * dens) { const [dx, dz] = DV[(o.dir + 2) % 4]; spawn(pk, tx(i) + 0.5 + dx * 0.5 + (Math.random() - 0.5) * 0.7 * (1 - Math.abs(dx)), 0.3 + Math.random() * 2.5, ty(i) + 0.5 + dz * 0.5 + (Math.random() - 0.5) * 0.7 * (1 - Math.abs(dz)), dx * 1.1, 0.35, dz * 1.1, tempRGB(o.outT ?? 30), 1.6); pk = (pk + 1) % NP; }
      if (B[o.k].cap && o.on && o.k != 'inrow' && Math.random() < 0.5 * dens) { const [dx, dz] = DV[o.dir]; spawn(pk, tx(i) + 0.5 + dx * 1.6 + (Math.random() - 0.5), 2.4 + Math.random() * 0.8, ty(i) + 0.5 + dz * 1.6 + (Math.random() - 0.5), -dx * 1.2, 0, -dz * 1.2, tempRGB(o.ret ?? 30), 1.1); pk = (pk + 1) % NP; }
      if (o.k == 'inrow' && o.on && Math.random() < 0.5 * dens) { const [dx, dz] = DV[o.dir]; spawn(pk, tx(i) + 0.5 + dx * 0.5, 0.4 + Math.random() * 2.4, ty(i) + 0.5 + dz * 0.5, dx * 1.3, 0, dz * 1.3, tempRGB(S.Ts), 1.2); pk = (pk + 1) % NP; }
    });
    for (let k = 0; k < NP; k++) { const j = k * 3; if (pLife[k] <= 0) { pPos[j + 1] = -10; continue; } pLife[k] -= dt; pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt; pVel[j + 1] *= 0.985; if (pPos[j + 1] > RH + 0.6) pVel[j + 1] = 0; }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    // con trỏ & ô chọn
    const h = V.hov; ghost.visible = cone.visible = false;
    if (h && h.x >= 0 && h.y >= 0 && h.x < W && h.y < H) {
      const mv = V.tool == 'move' && V.carry, gk = V.tool == 'move' ? (mv ? V.carry.key : null) : V.tool, gd = mv && V.carry.dir != null ? V.carry.dir : V.dir;
      const b = B[gk], hh = b ? (b.solid ? RH : b.ceil ? 0.1 : 0.12) : 0.1; ghost.visible = true; ghost.scale.y = hh;
      ghost.position.set(h.x + 0.5, b && b.ceil ? (gk == 'roof' ? RH + 0.06 : 3.9) : hh / 2, h.y + 0.5);
      const ok = b ? inU(h.x, h.y) && (mv || (S.money >= b.$ && S.rep >= (b.rep || 0))) : V.tool != 'sell'; ghostMat.color.setHex(mv ? 0xffcf5a : ok ? 0x5fc8ff : 0xff4a3a);
      if (b && b.dir) { cone.visible = true; const [dx, dz] = DV[gd]; cone.position.set(h.x + 0.5 + dx * 0.75, 0.5, h.y + 0.5 + dz * 0.75); cone.rotation.set(dz * Math.PI / 2, 0, -dx * Math.PI / 2); }
    }
    hint.visible = hintRing.visible = V.hint >= 0; if (V.hint >= 0) { const b = Math.sin(t / 200); hint.position.set(tx(V.hint) + 0.5, RH + 1.1 + b * 0.25, ty(V.hint) + 0.5); hintRing.position.set(tx(V.hint) + 0.5, 0.08, ty(V.hint) + 0.5); hintRing.material.opacity = 0.6 + 0.4 * b; }
    selBox.visible = V.sel >= 0; if (V.sel >= 0) selBox.position.set(tx(V.sel) + 0.5, (RH + 0.1) / 2, ty(V.sel) + 0.5);
    ctl.update(); renderer.render(scene, cam);
  };
  R3.pick = e => { const r = renderer.domElement.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, cam); if (!ray.ray.intersectPlane(plane, hit)) return null; return { x: Math.floor(hit.x), y: Math.floor(hit.z) }; };
  R3.focus = () => { ctl.target.set(S.unl.w / 2, 0.8, S.unl.h / 2); cam.position.set(S.unl.w / 2 + 2, 7 + S.unl.w * 0.25, S.unl.h + 5); };
  R3.dom = renderer.domElement;
  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = w / h; cam.updateProjectionMatrix(); });
  ro.observe(host); R3.focus(); R3.ok = true; return true;
}
