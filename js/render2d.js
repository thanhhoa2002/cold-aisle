'use strict';
/* Bản vẽ mặt bằng 2D: dùng để xây và xem lớp phủ nhiệt / gió / điện / mạng. */
const TS = 34;
const R2 = { cv: null, ctx: null };
function init2d(cv) {
  R2.cv = cv; R2.ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * TS * dpr; cv.height = H * TS * dpr; R2.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const TSTOPS = [[16, [50, 110, 255]], [21, [60, 190, 255]], [25, [80, 225, 150]], [29, [250, 215, 70]], [34, [255, 120, 50]], [42, [215, 30, 70]]];
function tempRGB(t) {
  if (t <= TSTOPS[0][0]) return TSTOPS[0][1];
  for (let k = 1; k < TSTOPS.length; k++) if (t <= TSTOPS[k][0]) {
    const [a, ca] = TSTOPS[k - 1], [b, cb] = TSTOPS[k], f = (t - a) / (b - a);
    return ca.map((v, j) => Math.round(v + (cb[j] - v) * f));
  }
  return TSTOPS[TSTOPS.length - 1][1];
}
const tcss = (t, a) => { const c = tempRGB(t); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function rrect(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function arrow(c, x1, y1, x2, y2, col, wd = 2) {
  const a = Math.atan2(y2 - y1, x2 - x1); c.strokeStyle = c.fillStyle = col; c.lineWidth = wd;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 7 * Math.cos(a - 0.5), y2 - 7 * Math.sin(a - 0.5)); c.lineTo(x2 - 7 * Math.cos(a + 0.5), y2 - 7 * Math.sin(a + 0.5)); c.fill();
}
function edge(c, px, py, d, col, w) {
  c.fillStyle = col;
  if (d == 0) c.fillRect(px + 3, py + 2, TS - 6, w); else if (d == 2) c.fillRect(px + 3, py + TS - 2 - w, TS - 6, w);
  else if (d == 1) c.fillRect(px + TS - 2 - w, py + 3, w, TS - 6); else c.fillRect(px + 2, py + 3, w, TS - 6);
}
function drawObj(c, o, x, y, t, ghost) {
  const px = x * TS, py = y * TS, b = B[o.k];
  c.save(); if (ghost) c.globalAlpha = 0.6;
  c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, px + 4, py + 5, TS - 6, TS - 6, 4); c.fill();
  if (o.k == 'rack') {
    c.fillStyle = o.colo ? '#3a2f4a' : '#2a323e'; rrect(c, px + 2, py + 2, TS - 4, TS - 4, 3); c.fill();
    edge(c, px, py, o.dir, '#5fc8ff', 3); edge(c, px, py, (o.dir + 2) % 4, '#ff6a4a', 3);
    const n = o.colo ? 8 : o.srv.length, cols = 4;
    for (let k = 0; k < Math.min(16, n); k++) {
      const s = o.srv[k], lx = px + 9 + (k % cols) * 5, ly = py + 10 + Math.floor(k / cols) * 5;
      const on = o.colo ? !o.trip : s && s.on, br = s && s.br;
      const blink = Math.sin(t / 90 + k * 1.9 + x * 3 + y * 7) > -0.2;
      c.fillStyle = br ? (Math.sin(t / 130) > 0 ? '#ff4a3a' : '#5a1d14') : !on ? '#4a5462' : (o.inlet > 32 ? '#ffb02e' : (blink ? '#5ff0a8' : '#2b6b4c'));
      c.fillRect(lx, ly, 3, 3);
    }
    if (o.colo) { c.fillStyle = '#c9a8ff'; c.font = '700 10px "Chakra Petch",sans-serif'; c.fillText('COLO', px + 5, py + TS - 6); }
    if (o.trip) { c.strokeStyle = '#ff4a3a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(px + 8, py + 8); c.lineTo(px + TS - 8, py + TS - 8); c.moveTo(px + TS - 8, py + 8); c.lineTo(px + 8, py + TS - 8); c.stroke(); }
    else if (!ghost && !o.colo && o.srv.length && (o.core < 0 || !o.tor || o.torBr)) { c.strokeStyle = '#ffb02e'; c.lineWidth = 2; c.beginPath(); c.arc(px + TS - 9, py + TS - 9, 4, 0, 7); c.moveTo(px + TS - 12, py + TS - 12); c.lineTo(px + TS - 6, py + TS - 6); c.stroke(); }
  } else if (b.cap) {
    const g = c.createLinearGradient(px, py, px, py + TS); g.addColorStop(0, o.k == 'crac' ? '#d8eef9' : o.k == 'crah' ? '#cdf3ea' : '#cfe0ff'); g.addColorStop(1, o.k == 'crac' ? '#86b4cf' : o.k == 'crah' ? '#79bfae' : '#7d95cf');
    c.fillStyle = g; rrect(c, px + 2, py + 2, TS - 4, TS - 4, 4); c.fill();
    edge(c, px, py, o.dir, '#ff6a4a', 3);
    const cx = px + TS / 2, cy = py + TS / 2, R = o.k == 'crah' ? 12 : 10;
    c.fillStyle = '#20364a'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    const a = o.on && !o.br ? t / 110 * (S.ops.fan / 80) : 0; c.fillStyle = '#9fd8f2';
    for (let k = 0; k < 3; k++) { const q = a + k * 2.094; c.beginPath(); c.ellipse(cx + Math.cos(q) * R * 0.45, cy + Math.sin(q) * R * 0.45, R * 0.5, R * 0.2, q, 0, 7); c.fill(); }
    if (o.br || o.needChill) { c.fillStyle = '#ff4a3a'; c.font = '700 13px "Chakra Petch",sans-serif'; c.fillText('!', px + TS - 9, py + 13); }
  } else if (o.k == 'core') {
    c.fillStyle = '#2a2f3a'; rrect(c, px + 2, py + 2, TS - 4, TS - 4, 3); c.fill(); c.fillStyle = '#ffcf5a'; c.fillRect(px + 3, py + 3, TS - 6, 2);
    for (let r = 0; r < 3; r++) for (let j = 0; j < 6; j++) { const on = !o.br && Math.sin(t / 70 + j * 1.3 + r * 2) > 0; c.fillStyle = o.br ? '#ff4a3a' : on ? '#ffcf5a' : '#3a3424'; c.fillRect(px + 6 + j * 4, py + 10 + r * 6, 2, 3); }
  } else if (o.k == 'door') {
    c.fillStyle = '#3a3f48'; rrect(c, px + 3, py + 3, TS - 6, TS - 6, 2); c.fill(); c.strokeStyle = '#e8c547'; c.lineWidth = 2;
    for (let k = 6; k < TS; k += 8) { c.beginPath(); c.moveTo(px + k, py + 5); c.lineTo(px + k - 4, py + TS - 5); c.stroke(); }
  } else if (o.k == 'wall') { c.fillStyle = '#4a4f57'; c.fillRect(px + 1, py + 1, TS - 2, TS - 2); c.fillStyle = '#565c65'; c.fillRect(px + 1, py + 1, TS - 2, 4); }
  c.restore();
}
function draw2d(t, V) {
  const c = R2.ctx; if (!c) return;
  c.fillStyle = '#0b0d11'; c.fillRect(0, 0, W * TS, H * TS);
  const mode = V.mode;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ti(x, y), px = x * TS, py = y * TS, tl = S.tiles[i];
    if (!inU(x, y)) { c.fillStyle = '#0f1216'; c.fillRect(px, py, TS, TS); continue; }
    c.fillStyle = (x + y) % 2 ? '#1d232c' : '#20272f'; c.fillRect(px + 1, py + 1, TS - 2, TS - 2);
    if (tl.f == 'perf') { c.fillStyle = '#34536a'; for (let a = 0; a < 4; a++) for (let b2 = 0; b2 < 4; b2++) c.fillRect(px + 6 + a * 7, py + 6 + b2 * 7, 3, 3); }
    else if (tl.f == 'grate') { c.fillStyle = '#3d6680'; for (let a = 0; a < 6; a++) c.fillRect(px + 5, py + 5 + a * 4.5, TS - 10, 2); }
    if (isAir(i)) {
      const a = mode == 'heat' ? 0.62 : 0.2; c.fillStyle = tcss(S.T[i], a); c.fillRect(px, py, TS, TS);
      if (mode == 'heat') { c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 10px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.fillText(Math.round(S.T[i]), px + TS / 2, py + TS / 2 + 4); c.textAlign = 'left'; }
    }
  }
  c.fillStyle = 'rgba(127,211,255,.5)'; c.fillRect(S.unl.w * TS - 1, 0, 2, S.unl.h * TS); c.fillRect(0, S.unl.h * TS - 1, S.unl.w * TS, 2);
  // thiết bị
  S.tiles.forEach((tl, i) => { if (tl.o) drawObj(c, tl.o, tx(i), ty(i), t, false); });
  // trần: mái che & cửa hồi
  S.tiles.forEach((tl, i) => {
    const px = tx(i) * TS, py = ty(i) * TS;
    if (tl.roof) { c.fillStyle = 'rgba(220,235,255,.13)'; c.fillRect(px, py, TS, TS); c.strokeStyle = 'rgba(220,235,255,.35)'; c.lineWidth = 1; c.beginPath(); for (let k = -TS; k < TS; k += 7) { c.moveTo(px + Math.max(0, k), py + Math.max(0, -k)); c.lineTo(px + Math.min(TS, k + TS), py + Math.min(TS, TS - k)); } c.stroke(); }
    if (tl.ret) { c.strokeStyle = '#ffb02e'; c.setLineDash([3, 3]); c.lineWidth = 1.5; c.strokeRect(px + 4, py + 4, TS - 8, TS - 8); c.setLineDash([]); c.fillStyle = 'rgba(255,176,46,.5)'; for (let k = 0; k < 3; k++) c.fillRect(px + 8, py + 10 + k * 6, TS - 16, 2); }
  });
  // lớp phủ
  if (mode == 'flow') {
    S.tiles.forEach((tl, i) => {
      const px = tx(i) * TS + TS / 2, py = ty(i) * TS + TS / 2;
      if (tl.cfm > 0) { const r = 4 + Math.sqrt(tl.cfm / 1980) * 11, ph = (t / 600 + i * 0.37) % 1; c.strokeStyle = `rgba(95,200,255,${0.9 - ph * 0.8})`; c.lineWidth = 2; c.beginPath(); c.arc(px, py, r * (0.4 + ph * 0.8), 0, 7); c.stroke(); c.fillStyle = 'rgba(95,200,255,.25)'; c.beginPath(); c.arc(px, py, r * 0.5, 0, 7); c.fill(); }
      const o = tl.o; if (!o || !B[o.k].dir) return;
      const [dx, dy] = DV[o.dir];
      if (o.k == 'rack' && o.kw > 0) arrow(c, px + dx * TS * 0.9, py + dy * TS * 0.9, px - dx * TS * 0.9, py - dy * TS * 0.9, `rgba(255,120,80,${0.5 + Math.min(0.5, o.kw / 15)})`, 1.5 + Math.min(4, o.kw / 4));
      if (B[o.k].cap && o.on) { if (o.k == 'inrow') arrow(c, px - dx * TS, py - dy * TS, px + dx * TS, py + dy * TS, '#5fc8ff', 3); else arrow(c, px + dx * TS * 1.2, py + dy * TS * 1.2, px + dx * 5, py + dy * 5, '#ff9a6a', 3); }
    });
  }
  if (mode == 'power') S.tiles.forEach((tl, i) => {
    const o = tl.o; if (!o || o.k != 'rack') return; const px = tx(i) * TS, py = ty(i) * TS, r = (o.kw || 0) / PDU[o.pdu].kw;
    c.fillStyle = r > 0.9 ? 'rgba(255,74,58,.55)' : r > 0.7 ? 'rgba(255,176,46,.5)' : 'rgba(95,240,168,.35)'; c.fillRect(px + 2, py + 2, TS - 4, TS - 4);
    c.fillStyle = '#fff'; c.font = '700 10px "Chakra Petch",sans-serif'; c.textAlign = 'center'; c.fillText((o.kw || 0).toFixed(1), px + TS / 2, py + TS / 2); c.fillText('/' + PDU[o.pdu].kw, px + TS / 2, py + TS / 2 + 11); c.textAlign = 'left';
  });
  if (mode == 'net') S.tiles.forEach((tl, i) => {
    const o = tl.o; if (!o || o.k != 'rack') return; const px = tx(i) * TS + TS / 2, py = ty(i) * TS + TS / 2;
    if (o.core >= 0) { c.strokeStyle = 'rgba(255,207,90,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px, ty(o.core) * TS + TS / 2); c.lineTo(tx(o.core) * TS + TS / 2, ty(o.core) * TS + TS / 2); c.stroke(); }
    else if (!o.colo) { c.strokeStyle = '#ff4a3a'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 11, 0, 7); c.stroke(); }
  });
  // nhiệt độ gió vào trên rack ở lớp nhiệt
  if (mode == 'heat') S.tiles.forEach((tl, i) => {
    const o = tl.o; if (!o || o.k != 'rack' || o.inlet == null) return; const px = tx(i) * TS, py = ty(i) * TS;
    c.fillStyle = tcss(o.inlet, 0.9); rrect(c, px + 6, py + TS / 2 - 7, TS - 12, 14, 3); c.fill();
    c.fillStyle = '#0b0d11'; c.font = '700 10px "Chakra Petch",sans-serif'; c.textAlign = 'center'; c.fillText(o.inlet.toFixed(0) + '°', px + TS / 2, py + TS / 2 + 4); c.textAlign = 'left';
  });
  // ô hướng dẫn tân thủ
  if (V.hint >= 0) { const p = 0.5 + 0.5 * Math.sin(t / 180); c.strokeStyle = `rgba(255,207,90,${0.5 + p * 0.5})`; c.lineWidth = 3; c.setLineDash([6, 4]); c.strokeRect(tx(V.hint) * TS + 2, ty(V.hint) * TS + 2, TS - 4, TS - 4); c.setLineDash([]); arrow(c, tx(V.hint) * TS + TS / 2, ty(V.hint) * TS - 22 - p * 6, tx(V.hint) * TS + TS / 2, ty(V.hint) * TS - 3, '#ffcf5a', 3); }
  // chọn & bóng xây
  if (V.carry) { c.strokeStyle = '#ffcf5a'; c.setLineDash([4, 3]); c.lineWidth = 2; c.strokeRect(tx(V.carry.from) * TS + 3, ty(V.carry.from) * TS + 3, TS - 6, TS - 6); c.setLineDash([]); }
  if (V.sel >= 0) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(tx(V.sel) * TS + 1, ty(V.sel) * TS + 1, TS - 2, TS - 2); }
  if (V.hov) {
    const { x, y } = V.hov; if (x < 0 || y < 0 || x >= W || y >= H) return;
    const mv = V.tool == 'move' && V.carry, gk = V.tool == 'move' ? (mv ? V.carry.key : null) : V.tool, gd = mv && V.carry.dir != null ? V.carry.dir : V.dir;
    if (B[gk]) {
      const b = B[gk], ok = inU(x, y) && (mv || (S.money >= b.$ && S.rep >= (b.rep || 0)));
      if (b.solid) drawObj(c, mv ? { ...S.tiles[V.carry.from].o, dir: gd } : { k: gk, dir: gd, srv: [], pdu: 'p5', on: true }, x, y, t, true);
      if (b.dir) { const [dx, dy] = DV[gd]; arrow(c, x * TS + TS / 2, y * TS + TS / 2, x * TS + TS / 2 + dx * TS * 0.8, y * TS + TS / 2 + dy * TS * 0.8, '#5fc8ff', 2); }
      if (gk == 'core') { c.strokeStyle = 'rgba(255,207,90,.5)'; c.setLineDash([4, 4]); c.beginPath(); const r = B.core.range * TS; c.moveTo(x * TS + TS / 2, y * TS + TS / 2 - r); c.lineTo(x * TS + TS / 2 + r, y * TS + TS / 2); c.lineTo(x * TS + TS / 2, y * TS + TS / 2 + r); c.lineTo(x * TS + TS / 2 - r, y * TS + TS / 2); c.closePath(); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = ok ? 'rgba(95,200,255,.9)' : '#ff4a3a'; c.lineWidth = 2; c.strokeRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2);
    } else { c.strokeStyle = V.tool == 'sell' ? '#ff4a3a' : 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.strokeRect(x * TS + 2, y * TS + 2, TS - 4, TS - 4); }
  }
}
function pick2d(e) { const r = R2.cv.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) / r.width * W), y: Math.floor((e.clientY - r.top) / r.height * H) }; }
