'use strict';
/* Âm thanh tổng hợp bằng Web Audio — không cần file âm thanh.
   Nền: tiếng gió quạt (nhiễu lọc dải) + tiếng phách cánh quạt + tiếng ù điện theo tải IT.
   Cảnh báo: còi hai tông khi nguy cấp, bíp đơn khi cần chú ý; hiệu ứng ngắn cho sự kiện. */
const AU = { on: true, vol: 0.6, ctx: null, nodes: null, nextAlarm: 0, seen: null };
try { const p = JSON.parse(localStorage.getItem('coldaisle-audio')); if (p) { AU.on = !!p.on; AU.vol = +p.vol || 0.6; } } catch (e) { }
function auSavePrefs() { try { localStorage.setItem('coldaisle-audio', JSON.stringify({ on: AU.on, vol: AU.vol })); } catch (e) { } }

function auInit() {
  if (AU.ctx) { if (AU.ctx.state == 'suspended') AU.ctx.resume().catch(() => { }); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(); AU.ctx = ctx;
  const master = ctx.createGain(); master.gain.value = AU.on ? AU.vol : 0; master.connect(ctx.destination);
  // bộ đệm nhiễu trắng 3 giây, lặp
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; }
  const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
  // gió quạt: nhiễu qua lọc dải
  const fanBP = ctx.createBiquadFilter(); fanBP.type = 'bandpass'; fanBP.frequency.value = 600; fanBP.Q.value = 0.6;
  const fanLP = ctx.createBiquadFilter(); fanLP.type = 'lowpass'; fanLP.frequency.value = 2200;
  const fanG = ctx.createGain(); fanG.gain.value = 0;
  noise.connect(fanBP).connect(fanLP).connect(fanG).connect(master);
  // tiếng ầm phòng máy: nhiễu tần thấp
  const rumLP = ctx.createBiquadFilter(); rumLP.type = 'lowpass'; rumLP.frequency.value = 160;
  const rumG = ctx.createGain(); rumG.gain.value = 0; noise.connect(rumLP).connect(rumG).connect(master);
  // phách cánh quạt: sóng tam giác thấp, rung biên độ nhẹ
  const blade = ctx.createOscillator(); blade.type = 'triangle'; blade.frequency.value = 80;
  const bladeG = ctx.createGain(); bladeG.gain.value = 0;
  const trem = ctx.createOscillator(); trem.frequency.value = 3.1; const tremG = ctx.createGain(); tremG.gain.value = 0;
  trem.connect(tremG).connect(bladeG.gain); blade.connect(bladeG).connect(master);
  // ù điện 50 Hz + họa âm, và tiếng rít điện tử của server
  const hum = ctx.createOscillator(); hum.frequency.value = 100; const hum2 = ctx.createOscillator(); hum2.frequency.value = 150;
  const humG = ctx.createGain(); humG.gain.value = 0; hum.connect(humG); hum2.connect(humG); humG.connect(master);
  const whine = ctx.createOscillator(); whine.frequency.value = 4800; const whineG = ctx.createGain(); whineG.gain.value = 0; whine.connect(whineG).connect(master);
  for (const n of [noise, blade, trem, hum, hum2, whine]) n.start();
  AU.nodes = { master, fanBP, fanG, rumG, blade, bladeG, tremG, humG, whine, whineG };
}
function auSetOn(on) { AU.on = on; auSavePrefs(); if (AU.nodes) AU.nodes.master.gain.setTargetAtTime(on ? AU.vol : 0, AU.ctx.currentTime, 0.1); }
function auSetVol(v) { AU.vol = v; auSavePrefs(); if (AU.nodes && AU.on) AU.nodes.master.gain.setTargetAtTime(v, AU.ctx.currentTime, 0.05); }

/* hiệu ứng ngắn */
function tone(f, t0, dur, type = 'sine', vol = 0.2, f2) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(AU.nodes.master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function thud(t0, vol = 0.5) {
  const c = AU.ctx, n = c.createBufferSource(), len = c.sampleRate * 0.25, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  n.buffer = buf; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const g = c.createGain(); g.gain.value = vol;
  n.connect(lp).connect(g).connect(AU.nodes.master); n.start(t0); tone(70, t0, 0.3, 'sine', vol * 0.8, 40);
}
function sfx(kind) {
  if (!AU.ctx || !AU.on || AU.ctx.state != 'running') return; const t = AU.ctx.currentTime + 0.01;
  switch (kind) {
    case 'build': tone(1400, t, 0.05, 'square', 0.05); tone(900, t + 0.04, 0.07, 'square', 0.04); break;
    case 'sell': tone(500, t, 0.08, 'triangle', 0.08, 300); break;
    case 'click': tone(1800, t, 0.03, 'square', 0.03); break;
    case 'cash': [1318, 1568, 2093].forEach((f, k) => tone(f, t + k * 0.06, 0.18, 'triangle', 0.09)); break;
    case 'good': [523, 659, 784, 1047].forEach((f, k) => tone(f, t + k * 0.09, 0.32, 'sine', 0.12)); break;
    case 'fail': [600, 450, 300].forEach((f, k) => tone(f, t + k * 0.16, 0.3, 'sawtooth', 0.06)); break;
    case 'break': tone(1200, t, 0.09, 'square', 0.07); tone(1200, t + 0.14, 0.09, 'square', 0.07); break;
    case 'warn': tone(880, t, 0.22, 'sine', 0.1); break;
    case 'trip': thud(t, 0.55); tone(1500, t + 0.25, 0.08, 'square', 0.05); tone(1500, t + 0.4, 0.08, 'square', 0.05); break;
    case 'outage': thud(t, 0.7); for (let k = 0; k < 3; k++) tone(500, t + 0.3 + k * 0.7, 0.6, 'sawtooth', 0.09, 1100); break;
    case 'restore': tone(400, t, 0.5, 'sine', 0.1, 900); tone(900, t + 0.45, 0.25, 'sine', 0.08); break;
  }
}

/* cập nhật âm nền & còi, gọi khoảng 4 lần/giây */
function auUpdate(paused) {
  if (!AU.nodes || !S) return;
  const c = AU.ctx, now = c.currentTime, L = S.live || {}, n = AU.nodes, f = S.ops.fan / 100;
  let units = 0, big = 0;
  for (const t of S.tiles) { const o = t.o; if (o && B[o.k].cap && o.on && !o.br) { units++; big += B[o.k].cap / 30; } }
  const coolOn = L.coolOn !== false && units > 0, it = L.itOn === false ? 0 : (L.it || 0);
  const fanLv = coolOn ? Math.min(0.32, 0.07 * Math.sqrt(big) * (0.25 + f * f)) : 0;
  const k = paused ? 0.5 : 1;
  n.fanG.gain.setTargetAtTime(fanLv * k, now, 0.6);
  n.fanBP.frequency.setTargetAtTime(350 + 650 * f, now, 0.6);
  n.rumG.gain.setTargetAtTime((coolOn ? 0.18 * Math.min(1, Math.sqrt(big) * f) : 0.03) * k, now, 0.8);
  n.blade.frequency.setTargetAtTime(45 + 95 * f, now, 0.6);
  n.bladeG.gain.setTargetAtTime(coolOn ? 0.012 * Math.min(2, Math.sqrt(units)) * f : 0, now, 0.6);
  n.tremG.gain.setTargetAtTime(coolOn ? 0.006 * f : 0, now, 0.6);
  n.humG.gain.setTargetAtTime(Math.min(0.035, 0.004 + it * 0.0006) * (it > 0 ? 1 : 0) * k, now, 0.8);
  n.whineG.gain.setTargetAtTime(Math.min(0.006, it * 0.00012) * k, now, 0.8);
  n.whine.frequency.setTargetAtTime(4200 + Math.min(1500, it * 15), now, 1);
  // còi báo động lặp lại
  if (!AU.on || paused) return;
  const crit = (L.grid === false && !L.onGen) || L.itOn === false || (L.maxIn || 0) > 35 || (L.prN ?? 1) < 1 || S.tiles.some(t => t.o && t.o.trip);
  const warn = !crit && ((L.maxIn || 0) > 28 || (L.cap && L.heatIn > L.cap) || S.ev.isp > 0);
  if (now >= AU.nextAlarm) {
    if (crit) { tone(960, now + 0.01, 0.28, 'square', 0.07); tone(720, now + 0.32, 0.28, 'square', 0.07); AU.nextAlarm = now + 1.2; }
    else if (warn) { tone(1046, now + 0.01, 0.16, 'sine', 0.06); AU.nextAlarm = now + 4; }
    else AU.nextAlarm = now + 0.5;
  }
}
/* phát hiệu ứng theo nhật ký mới */
function auLog() {
  if (!S || !S.log.length) return;
  if (AU.seen == null) { AU.seen = S.log[0]; return; }
  const fresh = []; for (const l of S.log) { if (l === AU.seen) break; fresh.push(l); }
  if (!fresh.length) return; AU.seen = S.log[0];
  if (fresh.length > 6) return; // bỏ qua khi vừa tải ván
  const m = fresh.map(l => l.m).join(' | ');
  if (/Mất điện lưới/.test(m)) sfx('outage');
  else if (/Cầu dao/.test(m)) sfx('trip');
  else if (/Điện lưới đã có lại/.test(m)) sfx('restore');
  else if (/trượt SLA|Huỷ hợp đồng|Đã huỷ/.test(m)) sfx('fail');
  else if (/hoàn tất/.test(m)) sfx('good');
  else if (/Ký hợp đồng/.test(m)) sfx('cash');
  else if (fresh.some(l => l.c == 'bad')) sfx('break');
  else if (fresh.some(l => l.c == 'warn')) sfx('warn');
}
