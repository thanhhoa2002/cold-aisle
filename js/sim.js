'use strict';
/* Mô phỏng: trạng thái, vật lý khí/nhiệt, điện, mạng, khách hàng. Không đụng DOM để chạy thử được bằng Node. */
let S = null;
const ti = (x, y) => y * W + x, tx = i => i % W, ty = i => (i / W) | 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = n => Math.floor(Math.random() * n), rr = (a, b) => a + Math.random() * (b - a), pick = a => a[rnd(a.length)];
const pos = i => `(${tx(i) + 1},${ty(i) + 1})`;
const inU = (x, y) => x >= 0 && y >= 0 && x < S.unl.w && y < S.unl.h;
function nb(i, d) { const x = tx(i) + DV[d][0], y = ty(i) + DV[d][1]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : ti(x, y); }
function solidAt(i) { const o = S.tiles[i].o; return !!(o && B[o.k].solid); }
function isAir(i) { return i >= 0 && inU(tx(i), ty(i)) && !solidAt(i); }
function log(m, c = '') { S.log.unshift({ t: S.t, m, c }); if (S.log.length > 60) S.log.length = 60; }
const hourOf = t => Math.floor(t / TPH) % 24, dayOf = t => Math.floor(t / TPH / 24) + 1;
function clock(t = S.t) { const m = (t % TPH) * 10; return `Ngày ${dayOf(t)} · ${String(hourOf(t)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }

/* ---------- thông số server ---------- */
const statCache = {};
function dstats(d) {
  const key = [d.ch, d.cpu, d.cpuN, d.ram, d.ramN, d.drv, d.drvN, d.gpu, d.gpuN, d.nic, d.psu, d.psuN, d.tier, d.red ? 1 : 0].join('|');
  if (statCache[key]) return statCache[key];
  const ch = CH[d.ch], cp = CPU[d.cpu], rm = RAM[d.ram], dv = DRV[d.drv], gp = GPU[d.gpu], nc = NIC[d.nic], ps = PSU[d.psu], tr = TIER[d.tier];
  const drvN = d.drv == 'none' ? 0 : d.drvN, gpuN = d.gpu == 'none' ? 0 : d.gpuN;
  const cpuW = cp.w * d.cpuN, gpuW = gp.w * gpuN, fixW = ch.w + rm.w * d.ramN + dv.w * drvN + nc.w;
  const pMax = cpuW + gpuW + fixW, psuCap = ps.w * (d.psuN - (d.red ? 1 : 0));
  const cost = ch.$ + cp.$ * d.cpuN + rm.$ * d.ramN + dv.$ * drvN + gp.$ * gpuN + nc.$ + Math.round(ps.$ * tr.m) * d.psuN;
  const err = [];
  if (d.cpuN < 1 || d.cpuN > ch.sock) err.push(`Khung ${ch.n} chỉ có ${ch.sock} socket CPU`);
  if (d.ramN < d.cpuN) err.push('Mỗi CPU cần ít nhất 1 thanh RAM');
  if (d.ramN > ch.dimm) err.push(`Khung ${ch.n} có tối đa ${ch.dimm} khe RAM`);
  if (drvN > ch.bay) err.push(`Khung ${ch.n} có tối đa ${ch.bay} khay ổ cứng`);
  if (gpuN > ch.gpu) err.push(ch.gpu ? `Khung ${ch.n} lắp tối đa ${ch.gpu} GPU` : 'Khung 1U không lắp được GPU');
  if (d.psuN < 1 || d.psuN > ch.psu) err.push(`Khung ${ch.n} lắp 1–${ch.psu} bộ nguồn`);
  if (d.red && d.psuN < 2) err.push('Nguồn dự phòng cần ít nhất 2 bộ nguồn');
  if (psuCap < pMax * 1.1) err.push(`Nguồn ${psuCap} W không đủ cho ${Math.round(pMax)} W cộng 10% dư`);
  const lock = Math.max(CPU[d.cpu].rep || 0, RAM[d.ram].rep || 0, GPU[d.gpu].rep || 0);
  return statCache[key] = {
    u: ch.u, vcpu: cp.c * d.cpuN * 2, ram: rm.gb * d.ramN, tb: +(dv.tb * drvN).toFixed(2), gpu: gp.u * gpuN, bw: nc.g,
    cpuW, gpuW, fixW, pMax, eff: tr.e, wallMax: pMax / tr.e, cost, err, lock, psuCap,
  };
}
const usedU = o => (o.tor ? 1 : 0) + o.srv.reduce((a, s) => a + dstats(s.spec).u, 0);

/* ---------- ván mới ---------- */
function newGame() {
  S = {
    v: 2, money: 60000, rep: 20, t: 8 * TPH, unl: { w: 14, h: 10 }, tiles: [], T: [], designs: [], con: [], off: [],
    techs: 1, rp: 0, fac: { util: 0, ups: 0, gen: 0, chill: 0, econ: false, isp: [0], dcim: false },
    ops: { set: 20, fan: 80, eco: false }, ev: { out: 0, outT: 0, heat: 0, isp: 0, ispK: 0 }, nid: 1, log: [], hist: [],
    acc: { rev: 0, cost: 0, e: 0, it: 0, fac: 0, n: 0 }, loan: 0, over: false, Ts: 20, live: { it: 0, fac: 0, prN: 1, tier: 1 },
  };
  for (let i = 0; i < W * H; i++) { S.tiles.push({ f: 'solid', o: null, ret: 0, roof: 0 }); S.T.push(22); }
  S.designs = PRESETS.map(p => ({ ...p, id: S.nid++ }));
  const web = S.designs[0];
  // một dãy 4 rack quay mặt về phía Nam: lối lạnh ở hàng y=5, lối nóng ở hàng y=3
  for (let x = 4; x <= 7; x++) {
    const o = { k: 'rack', dir: 2, srv: [], pdu: 'p5', tor: null, blank: false, trip: false, colo: 0 };
    if (x < 6) { o.tor = 't10'; for (let n = 0; n < 6; n++) o.srv.push(mkServer(web)); }
    S.tiles[ti(x, 4)].o = o; S.tiles[ti(x, 5)].f = 'perf';
  }
  S.tiles[ti(9, 3)].o = { k: 'crac', dir: 3, br: false };
  S.tiles[ti(1, 8)].o = { k: 'core' };
  S.off.push({ id: S.nid++, type: 'web', name: 'Shop Lá Chuối', req: { cpu: 96, ram: 256, tb: 0, gpu: 0, bw: 1.5 }, racks: 0, kw: 0, sla: 99, tier: 1, rate: 17, days: 7, exp: TPH * 48 });
  log('Chào mừng tới Cold Aisle! Nhận hợp đồng đầu tiên ở tab Khách hàng, rồi lắp thêm server vào hai rack còn trống.', 'good');
  return S;
}
function mkServer(d) { const { id, ...spec } = d; return { spec: { ...spec }, br: false, deg: false, hot: false, on: false, kw: 0 }; }

/* ---------- xếp hạng Tier ---------- */
function tierCalc(L, units) {
  const it = L.it, fac = L.fac, ups = S.fac.ups * UPSM.kw, gen = S.fac.gen * GEN.kw;
  const caps = units.filter(u => !u.o.br).map(u => B[u.o.k].cap * (B[u.o.k].dx || S.fac.chill ? 1 : 0));
  const capT = caps.reduce((a, b) => a + b, 0), capMax = caps.length ? Math.max(...caps) : 0;
  const miss2 = [], miss3 = [], miss4 = [];
  if (!(S.fac.ups && ups >= it)) miss2.push(`UPS gánh được tải IT: cần ≥ ${Math.ceil(it)} kW, đang có ${ups} kW (mỗi module ${UPSM.kw} kW, ${fmt(UPSM.$)})`);
  if (!(S.fac.gen && gen >= fac)) miss2.push(`Máy phát gánh được cả trạm: cần ≥ ${Math.ceil(fac)} kW, đang có ${gen} kW (mỗi máy ${GEN.kw} kW, ${fmt(GEN.$)})`);
  if (!(S.fac.ups >= 2 && ups - UPSM.kw >= it)) miss3.push('UPS dự phòng N+1');
  if (!(S.fac.gen >= 2 && gen - GEN.kw >= fac)) miss3.push('Máy phát dự phòng N+1');
  if (!(capT - capMax >= L.heatIn)) miss3.push('Làm mát dự phòng N+1 (hỏng 1 máy vẫn đủ)');
  if (S.fac.isp.length < 2) miss3.push('Hai đường internet');
  if (!(ups >= 2 * it && S.fac.ups >= 2)) miss4.push('UPS 2N (gấp đôi tải IT)');
  if (!(gen >= 2 * fac)) miss4.push('Máy phát 2N');
  const t = !miss2.length ? (!miss3.length ? (!miss4.length ? 4 : 3) : 2) : 1;
  return { t, miss: t == 1 ? miss2 : t == 2 ? miss3 : t == 3 ? miss4 : [] };
}

/* ---------- một tick (10 phút) ---------- */
function tick() {
  if (S.over) return;
  S.t++;
  const hour = hourOf(S.t), day = dayOf(S.t), P = S.live;
  const Tout = 27 + 5 * Math.sin((hour - 9) / 24 * 2 * Math.PI) + 4 * Math.sin(day / 60 * 2 * Math.PI) + (S.ev.heat > 0 ? 7 : 0);

  // ---- nguồn điện
  const grid = S.ev.out <= 0;
  let itOn = true, coolOn = true, onGen = false;
  if (!grid) {
    const k = S.ev.outT++;
    const upsOk = S.fac.ups > 0 && S.fac.ups * UPSM.kw >= (P.it || 0);
    const genOk = S.fac.gen > 0 && S.fac.gen * GEN.kw >= (P.fac || 0);
    if (k == 0) { itOn = upsOk && !(S.ops.eco && Math.random() < 0.3); coolOn = false; if (S.ops.eco && upsOk && !itOn) log('UPS chế độ eco chuyển mạch chậm — tải IT bị sập!', 'bad'); }
    else if (genOk) onGen = true;
    else { itOn = upsOk && k < 2; coolOn = false; }
  }
  const pr = grid ? (P.prN ?? 1) : 1;

  // ---- liệt kê thiết bị
  const cores = [], racks = [], units = [];
  S.tiles.forEach((t, i) => {
    const o = t.o; if (!o) return;
    if (o.k == 'core') cores.push({ i, o, used: 0 }); else if (o.k == 'rack') racks.push({ i, o }); else if (B[o.k].cap) units.push({ i, o });
  });
  // ---- mạng: mỗi rack có ToR nối về core gần nhất còn cổng
  for (const r of racks) {
    r.o.core = -1; if (!r.o.tor || r.o.torBr || r.o.colo) continue;
    let best = null, bd = 1e9;
    for (const c of cores) { const d = Math.abs(tx(c.i) - tx(r.i)) + Math.abs(ty(c.i) - ty(r.i)); if (d <= B.core.range && c.used < B.core.ports && d < bd) { bd = d; best = c; } }
    if (best) { best.used++; r.o.core = best.i; }
  }
  for (const c of cores) c.o.used = c.used;

  // ---- tài nguyên đang chạy
  const pool = { cpu: 0, ram: 0, tb: 0, gpu: 0, bw: 0 };
  for (const r of racks) {
    const o = r.o; o.ok = itOn && !o.trip && o.core >= 0 && !o.colo; let bw = 0;
    for (const s of o.srv) {
      const st = dstats(s.spec); s.on = o.ok && !s.br && !s.hot; if (!s.on) continue;
      const thr = (o.inlet || 22) > 32 ? 0.7 : 1;
      pool.cpu += st.vcpu * thr * pr; pool.ram += st.ram; pool.tb += st.tb; pool.gpu += st.gpu * thr * pr; bw += st.bw;
    }
    o.bwCap = o.ok && o.tor ? Math.min(bw, TOR[o.tor].up) : 0; pool.bw += o.bwCap;
  }
  const ispG = S.fac.isp.reduce((a, v, k) => a + (S.ev.isp > 0 && k == S.ev.ispK ? 0 : ISP[v].g), 0);
  pool.bw = Math.min(pool.bw, ispG);

  // ---- phân bổ cho hợp đồng (ký trước ưu tiên trước)
  const left = { ...pool }; let rev = 0;
  for (const k of S.con) {
    if (k.type == 'colo') {
      let good = 0;
      for (const r of racks) if (r.o.colo == k.id) { const inl = r.o.inlet || 22; good += itOn && !r.o.trip ? (inl <= 27 ? 1 : inl <= 32 ? 0.6 : 0) : 0; }
      k.f = k.racks ? Math.min(1, good / k.racks) : 0;
    } else {
      let f = 1; for (const d in k.req) if (k.req[d] > 0) f = Math.min(f, left[d] / k.req[d]);
      f = clamp(f, 0, 1); for (const d in k.req) left[d] -= k.req[d] * f; k.f = f;
    }
    if (k.age++ >= (k.type == 'colo' ? 12 : 3)) { k.up += k.f; k.n++; }
    const inc = k.rate / TPH * k.f; rev += inc; k.paid += inc;
  }
  const util = { cpu: pool.cpu ? 1 - left.cpu / pool.cpu : 0, gpu: pool.gpu ? 1 - left.gpu / pool.gpu : 0 };

  // ---- công suất từng rack
  let it = 0;
  for (const r of racks) {
    const o = r.o; let kw = 0, peak = 0;
    for (const s of o.srv) {
      const st = dstats(s.spec); peak += st.wallMax / 1000;
      if (!s.on) { s.kw = 0; continue; }
      s.kw = (st.fixW + st.cpuW * (0.3 + 0.7 * util.cpu) + st.gpuW * (0.1 + 0.9 * util.gpu)) / st.eff / 1000 * pr; kw += s.kw;
    }
    if (o.tor) { peak += TOR[o.tor].w / 1000; if (!o.torBr && itOn) kw += TOR[o.tor].w / 1000; }
    if (o.colo) { const k = S.con.find(c => c.id == o.colo); if (k) { peak += k.kw * 1.1; if (itOn) kw += k.kw * rr(0.85, 1.08); } }
    if (!o.trip && kw > PDU[o.pdu].kw) { o.trip = true; log(`Cầu dao PDU rack ${pos(r.i)} nhảy: ${kw.toFixed(1)} kW vượt ${PDU[o.pdu].kw} kW`, 'bad'); }
    if (o.trip || !itOn) { kw = 0; for (const s of o.srv) { s.on = false; s.kw = 0; } }
    o.kw = kw; o.peak = peak; o.cfm = kw * CFM_PER_KW; it += kw;
  }

  // ---- làm mát
  const fanF = S.ops.fan / 100, chillCap = S.fac.chill * CHILL.kw;
  let capDX = 0, capCW = 0, plenum = 0, fanKW = 0; const ret = [], inrows = [];
  for (const u of units) {
    const b = B[u.o.k]; u.on = coolOn && !u.o.br && (b.dx || chillCap > 0); u.o.on = u.on;
    u.o.needChill = !b.dx && !chillCap;
    if (!u.on) { u.cap = 0; u.o.capNow = 0; continue; }
    const rf = clamp(((u.o.ret ?? S.ops.set + 10) - S.ops.set) / 10, 0.5, 1.3);
    u.cap = b.cap * Math.min(1, fanF / 0.6) * rf;
    if (b.dx) capDX += u.cap; else capCW += u.cap;
    fanKW += b.fan * fanF ** 3;
    if (u.o.k == 'inrow') inrows.push(u);
    else {
      plenum += b.cfm * fanF;
      const f = nb(u.i, u.o.dir);
      if (isAir(f)) { ret.push({ i: f, w: 1, u }); for (const pd of [(u.o.dir + 1) % 4, (u.o.dir + 3) % 4]) { const s = nb(f, pd); if (isAir(s)) ret.push({ i: s, w: 0.5, u }); } }
    }
  }
  if (capCW > chillCap) { const k = chillCap / capCW; for (const u of units) if (u.on && !B[u.o.k].dx) u.cap *= k; capCW = chillCap; }
  for (const u of units) u.o.capNow = u.cap;
  const cap = capDX + capCW, heatIn = it + fanKW;
  if (cap > 0) S.Ts += (S.ops.set + Math.max(0, heatIn - cap) / cap * 14 - S.Ts) * 0.5;
  if (units.some(u => u.on && u.o.k != 'inrow')) S.tiles.forEach((t, i) => { if (t.ret && isAir(i)) ret.push({ i, w: 1, u: null }); });
  const perfs = [], pidx = {}; let pw = 0;
  S.tiles.forEach((t, i) => { t.cfm = 0; if ((t.f == 'perf' || t.f == 'grate') && isAir(i)) { const w = t.f == 'grate' ? 2.2 : 1; const p = { i, w, dem: 0 }; perfs.push(p); pidx[i] = p; pw += w; } });
  for (const p of perfs) { p.cfm = Math.min(plenum * p.w / pw, 900 * p.w); S.tiles[p.i].cfm = p.cfm; }
  const ra = [];
  for (const r of racks) {
    const F = nb(r.i, r.o.dir), Bk = nb(r.i, (r.o.dir + 2) % 4), fa = isAir(F), ba = isAir(Bk);
    if (fa && pidx[F]) pidx[F].dem += r.o.cfm;
    const empty = Math.max(0, 42 - usedU(r.o)) / 42;
    ra.push({ r, F: fa ? F : -1, B: ba ? Bk : -1, kw: r.o.kw, leak: r.o.blank ? 0.02 : 0.02 + 0.3 * empty });
  }
  for (const p of perfs) { p.m = Math.min(0.85, p.cfm / (p.dem + 350)); S.tiles[p.i].dem = p.dem; }

  // ---- mô phỏng khí: nguồn nhiệt, khí lạnh, hồi khí, khuếch tán
  const T = S.T, N = W * H, air = new Uint8Array(N), roof = new Uint8Array(N);
  for (let i = 0; i < N; i++) { air[i] = isAir(i) ? 1 : 0; roof[i] = S.tiles[i].roof ? 1 : 0; }
  const env = Tout * 0.4 + 14, T2 = new Float64Array(N);
  for (let i = 0; i < N; i++) if (air[i] && T[i] < 5) T[i] = env; // ô vừa được giải phóng (bán/dời thiết bị)
  for (let s = 0; s < SUB; s++) {
    for (const a of ra) { if (!a.kw) continue; const g = a.B >= 0 ? a.B : a.F; if (g >= 0) T[g] += a.kw * HK; }
    for (const p of perfs) T[p.i] += (S.Ts - T[p.i]) * p.m;
    for (const u of inrows) {
      const F = nb(u.i, u.o.dir), Bk = nb(u.i, (u.o.dir + 2) % 4);
      if (Bk >= 0 && air[Bk]) T[Bk] -= Math.min(u.cap, Math.max(0, T[Bk] - S.Ts) * 3.5) * HK;
      if (F >= 0 && air[F]) T[F] += (S.Ts - T[F]) * 0.5 * fanF;
    }
    let req = 0; for (const r of ret) { r.e = Math.max(0, T[r.i] - S.Ts) * 1.2 * r.w * fanF; req += r.e; }
    const sc = req > cap ? cap / req : 1; for (const r of ret) T[r.i] -= r.e * sc * HK;
    for (let i = 0; i < N; i++) {
      T2[i] = T[i]; if (!air[i]) continue;
      const x = i % W; let acc = 0;
      if (x > 0 && air[i - 1]) acc += T[i - 1] - T[i];
      if (x < W - 1 && air[i + 1]) acc += T[i + 1] - T[i];
      if (i >= W && air[i - W]) acc += T[i - W] - T[i];
      if (i < N - W && air[i + W]) acc += T[i + W] - T[i];
      T2[i] += DIFF * acc + (env - T[i]) * 0.002;
    }
    for (const a of ra) { if (a.F < 0 || a.B < 0) continue; const g = roof[a.F] || roof[a.B] ? 0.006 : 0.045, fl = g * (T[a.B] - T[a.F]); T2[a.F] += fl; T2[a.B] -= fl; }
    for (let i = 0; i < N; i++) T[i] = air[i] ? T2[i] : 0;
  }
  // ---- nhiệt độ vào/ra của rack, nhiệt hồi của máy lạnh
  let maxIn = 0;
  for (const a of ra) {
    const o = a.r.o, tf = a.F >= 0 ? T[a.F] : (a.B >= 0 ? T[a.B] + 6 : 40), tb = a.B >= 0 ? T[a.B] : tf + 8;
    o.inlet = tf + a.leak * Math.max(0, tb - tf); o.outT = tb; o.frontCfm = a.F >= 0 && pidx[a.F] ? pidx[a.F].cfm : 0;
    if (o.kw > 0) maxIn = Math.max(maxIn, o.inlet);
    for (const s of o.srv) {
      if (s.hot && o.inlet < 36) s.hot = false;
      else if (!s.hot && s.on && o.inlet > 45) { s.hot = true; if (!o.hotLog || S.t - o.hotLog > TPH * 6) { o.hotLog = S.t; log(`Rack ${pos(a.r.i)} gió vào ${o.inlet.toFixed(0)}°C — server tự tắt để bảo vệ`, 'bad'); } }
    }
  }
  for (const u of units) {
    if (u.o.k == 'inrow') { const Bk = nb(u.i, (u.o.dir + 2) % 4); u.o.ret = air[Bk] ? T[Bk] : null; continue; }
    const rs = ret.filter(r => r.u === u); u.o.ret = rs.length ? rs.reduce((a, r) => a + T[r.i], 0) / rs.length : null;
  }

  // ---- hỏng hóc
  const dm = (S.fac.dcim ? 0.6 : 1) * (S.tut ? 0 : 1);
  for (const r of racks) {
    const o = r.o, inl = o.inlet || 22, f = Math.pow(2, (inl - 25) / 8) * (inl > 40 ? 4 : 1);
    for (const s of o.srv) {
      if (s.br || !s.on || Math.random() >= f * dm / (45 * 24 * TPH)) continue;
      s.bt = S.t;
      if (Math.random() < 0.3 && s.spec.red && !s.deg) { s.deg = true; log(`Một bộ nguồn của ${s.spec.name} ở rack ${pos(r.i)} hỏng — nguồn dự phòng đang gánh`, 'warn'); }
      else { s.br = true; log(`${s.spec.name} ở rack ${pos(r.i)} hỏng`, 'bad'); }
    }
    if (o.tor && !o.torBr && Math.random() < dm / (60 * 24 * TPH)) { o.torBr = true; o.bt = S.t; log(`Switch ToR rack ${pos(r.i)} hỏng — cả rack mất mạng`, 'bad'); }
  }
  for (const u of units) if (u.on && Math.random() < dm / (30 * 24 * TPH)) { u.o.br = true; u.o.bt = S.t; log(`${B[u.o.k].n} ở ${pos(u.i)} hỏng`, 'bad'); }
  for (const c of cores) if (!c.o.br && Math.random() < dm / (120 * 24 * TPH)) { c.o.br = true; c.o.bt = S.t; log(`Core router ở ${pos(c.i)} hỏng — các rack nối vào đó mất mạng`, 'bad'); }

  // ---- kỹ thuật viên sửa chữa (6 giờ-người... = 6 tick-người mỗi việc)
  S.rp += S.techs;
  const brk = [];
  for (const r of racks) {
    r.o.srv.forEach(s => { if (s.br || s.deg) brk.push({ t: s.bt, fix: () => { const c = s.br ? dstats(s.spec).cost * 0.1 : PSU[s.spec.psu].$; s.br = false; s.deg = false; return [c, s.spec.name]; } }); });
    if (r.o.torBr) brk.push({ t: r.o.bt, fix: () => { r.o.torBr = false; return [TOR[r.o.tor].$ * 0.2, 'switch ToR']; } });
  }
  for (const u of [...units, ...cores]) if (u.o.br) brk.push({ t: u.o.bt, fix: () => { u.o.br = false; return [B[u.o.k].$ * 0.08, B[u.o.k].n]; } });
  brk.sort((a, b) => a.t - b.t);
  while (S.rp >= 6 && brk.length) { const [c, n] = brk.shift().fix(); S.money -= c; S.rp -= 6; log(`Kỹ thuật viên đã sửa ${n} (${fmt(c)} linh kiện)`, 'good'); }
  if (!brk.length) S.rp = Math.min(S.rp, 6);
  for (const c of cores) if (c.o.br) for (const r of racks) if (r.o.core == c.i) r.o.core = -1;

  // ---- điện năng toàn trạm & PUE
  const dxShare = cap > 0 ? capDX / cap : 0, Qrem = Math.min(heatIn, cap);
  const copDX = Math.max(1.6, 2.8 + 0.12 * (S.ops.set - 18) - 0.06 * Math.max(0, Tout - 28));
  const copCW = Math.max(2.5, 5 + 0.2 * (S.ops.set - 18) - 0.08 * Math.max(0, Tout - 28));
  const free = S.fac.econ ? clamp((S.ops.set + 2 - Tout) / 8, 0, 0.85) : 0;
  if (!coolOn) fanKW = 0;
  const compKW = coolOn ? Qrem * dxShare / copDX : 0;
  const chillKW = coolOn && S.fac.chill ? Qrem * (1 - dxShare) / copCW * (1 - free) + S.fac.chill * CHILL.pump : 0;
  const upsLoss = S.fac.ups ? it * (S.ops.eco ? 0.015 : 0.06) : 0, distLoss = it * 0.02;
  const light = 0.4 + S.unl.w * S.unl.h * 0.004, coreKW = cores.length * B.core.kw;
  const coolKW = fanKW + compKW + chillKW, fac = it + upsLoss + distLoss + coolKW + light + coreKW;
  const utilKW = UTIL[S.fac.util].kw, facFull = fac / (pr || 1);
  const prN = grid ? Math.min(1, utilKW / facFull) : 1;
  if (grid && prN < 1 && S.t % TPH == 0) log(`Quá tải đường điện: cần ${facFull.toFixed(0)} kW, chỉ có ${utilKW} kW — nâng cấp ở tab Hạ tầng`, 'bad');

  // ---- chi phí
  const price = hour >= 17 && hour < 21 ? PRICE.peak : hour >= 22 || hour < 6 ? PRICE.off : PRICE.mid;
  const eCost = grid ? fac * price / TPH : 0, fuel = onGen ? fac * GEN.fuel / TPH : 0;
  const ispCost = S.fac.isp.reduce((a, v) => a + ISP[v].h, 0) / TPH, staff = S.techs * TECH.h / TPH;
  const rent = S.unl.w * S.unl.h * RENT / TPH, interest = S.loan * LOAN.rate;
  const cost = eCost + fuel + ispCost + staff + rent + interest;
  S.money += rev - cost;

  // ---- kết thúc hợp đồng
  for (const k of S.con.slice()) if (S.t >= k.end) finish(k, false);

  // ---- lời mời & sự kiện
  S.off.forEach(o => o.exp--); S.off = S.off.filter(o => o.exp > 0);
  if (S.off.length < 5 && Math.random() < 0.025 + S.rep / 2500) S.off.push(genOffer(pool));
  if (S.ev.out > 0) { if (--S.ev.out == 0) log('Điện lưới đã có lại', 'good'); }
  else if (!S.tut && Math.random() < 1 / (10 * 24 * TPH)) { S.ev.out = 3 + rnd(10); S.ev.outT = 0; log(`Mất điện lưới khoảng ${S.ev.out * 10} phút! UPS gánh tải IT, máy phát khởi động sau 10 phút`, 'bad'); }
  if (S.ev.heat > 0) { if (--S.ev.heat == 0) log('Đợt nắng nóng đã qua', 'good'); }
  else if (!S.tut && Math.random() < 1 / (15 * 24 * TPH)) { S.ev.heat = (2 + rnd(3)) * 24 * TPH; log('Nắng nóng: nhiệt độ ngoài trời +7°C, máy lạnh kém hiệu quả hơn', 'warn'); }
  if (S.ev.isp > 0) { if (--S.ev.isp == 0) log('Đường internet đã khôi phục', 'good'); }
  else if (!S.tut && Math.random() < 1 / (12 * 24 * TPH)) { S.ev.isp = 2 + rnd(8); S.ev.ispK = rnd(S.fac.isp.length); log(`Đường internet số ${S.ev.ispK + 1} bị đứt cáp`, 'bad'); }
  S.rep = clamp(S.rep, 0, 100);

  // ---- số liệu sống & lịch sử
  const L = { it, fac, pue: it > 0.05 ? fac / it : 0, Tout, cap, heatIn, fanKW, compKW, chillKW, upsLoss, distLoss, light: light + coreKW, coolKW,
    pool, left, util, rev, cost, eCost, fuel, ispCost, staff, rent, interest, ispG, grid, itOn, coolOn, onGen, price, maxIn, plenum, prN, utilKW, chillCap,
    perfCfm: perfs.reduce((a, p) => a + p.cfm, 0), rackCfm: ra.reduce((a, x) => a + x.r.o.cfm, 0), free };
  L.tier = tierCalc(L, units).t; L.tierInfo = tierCalc(L, units);
  S.live = L;
  const A = S.acc; A.rev += rev; A.cost += cost; A.e += eCost + fuel; A.it += it; A.fac += fac; A.n++;
  if (S.t % (24 * TPH) == 0) {
    S.hist.push({ d: day - 1, money: Math.round(S.money), rev: Math.round(A.rev), cost: Math.round(A.cost), pue: A.it ? +(A.fac / A.it).toFixed(2) : 0, it: +(A.it / A.n).toFixed(1) });
    if (S.hist.length > 120) S.hist.shift();
    S.acc = { rev: 0, cost: 0, e: 0, it: 0, fac: 0, n: 0 };
  }
  if (S.money < -40000) { S.over = true; log('Phá sản: nợ vượt $40,000', 'bad'); }
}

function finish(k, cancelled) {
  S.con = S.con.filter(c => c !== k);
  for (const t of S.tiles) if (t.o && t.o.colo == k.id) t.o.colo = 0;
  const av = k.n ? k.up / k.n * 100 : 100, size = Math.min(5, k.rate / 40);
  if (cancelled) {
    const pen = k.rate * Math.max(0, k.end - S.t) / TPH * 0.15; S.money -= pen; S.rep -= 5 + size;
    log(`Đã huỷ hợp đồng ${k.name}: bồi thường ${fmt(pen)}`, 'bad'); return;
  }
  if (av >= k.sla) {
    S.rep += 1.5 + size; log(`${k.name} hoàn tất: khả dụng ${av.toFixed(2)}% ≥ SLA ${k.sla}%`, 'good');
    if (Math.random() < 0.45 && S.off.length < 6) { const o = { ...k, id: S.nid++, rate: Math.round(k.rate * 1.1 * 100) / 100, exp: TPH * 24, renew: true }; delete o.up; S.off.push(o); log(`${k.name} muốn gia hạn với giá cao hơn 10%`, 'good'); }
  } else {
    const gap = k.sla - av, pct = gap < 0.5 ? 0.1 : gap < 2 ? 0.25 : 0.5, cr = k.paid * pct;
    S.money -= cr; S.rep -= 3 + size;
    log(`${k.name} kết thúc, trượt SLA (${av.toFixed(2)}% < ${k.sla}%): hoàn ${Math.round(pct * 100)}% phí = ${fmt(cr)}`, 'bad');
  }
}

function genOffer(pool) {
  const Pl = pool || S.live.pool || { cpu: 0, ram: 0, tb: 0, gpu: 0, bw: 0 };
  const types = Object.keys(CT).filter(k => S.rep >= (CT[k].rep || 0) && (CT[k].tier || 1) <= (S.live.tier || 1) + 1), ty = pick(types), c = CT[ty];
  const g = (0.25 + Math.random() * 0.5) * (1 + S.rep / 60);
  const req = { cpu: 0, ram: 0, tb: 0, gpu: 0, bw: 0 }; let kw = 0, racks = 0;
  const r1 = v => Math.round(v * 10) / 10;
  if (ty == 'web') { req.cpu = Math.max(16, Math.round(Math.max(Pl.cpu, 200) * g / 8) * 8); req.ram = req.cpu * pick([2, 4]); req.bw = r1(req.cpu * rr(0.01, 0.03)); }
  if (ty == 'db') { req.cpu = Math.max(32, Math.round(Math.max(Pl.cpu, 200) * g * 0.6 / 8) * 8); req.ram = req.cpu * 8; req.tb = Math.round(req.cpu * 0.08); req.bw = r1(req.cpu * 0.01); }
  if (ty == 'store') { req.tb = Math.max(10, Math.round(Math.max(Pl.tb, 40) * g)); req.cpu = Math.max(8, Math.round(req.tb * 0.3 / 4) * 4); req.ram = req.tb * 4; req.bw = r1(req.tb * 0.03); }
  if (ty == 'ai') { req.gpu = Math.max(2, Math.round(Math.max(Pl.gpu, 8) * g)); req.cpu = req.gpu * 12; req.ram = req.gpu * 96; req.bw = r1(req.gpu * 0.5); }
  if (ty == 'cdn') { req.bw = Math.max(2, Math.round(Math.max(Pl.bw, 10) * g * 0.8)); req.tb = req.bw * 3; req.cpu = req.bw * 8; req.ram = req.bw * 16; }
  if (ty == 'colo') { racks = 1 + rnd(1 + Math.floor(S.rep / 30)); kw = Math.round(rr(3, 6 + S.rep / 8)); }
  const sla = pick(c.sla), slaM = 1 + (sla - 99) * 0.35;
  const base = ty == 'colo' ? racks * kw * COLO_RATE : Object.keys(req).reduce((a, d) => a + req[d] * RATE[d], 0);
  const rate = Math.round(base * (c.mult || 1) * slaM * rr(0.9, 1.2) * (1 + S.rep / 250) * 100) / 100;
  return { id: S.nid++, type: ty, name: pick(CUST), req, racks, kw, sla, tier: c.tier || 1, rate, days: pick(c.days), exp: TPH * (12 + rnd(36)) };
}

/* ---------- thao tác của người chơi (trả về chuỗi lỗi hoặc null) ---------- */
function pay(c) { if (S.money < c) return 'Không đủ tiền'; S.money -= c; return null; }
function build(k, x, y, dir) {
  const b = B[k]; if (!inU(x, y)) return 'Ô này chưa thuê — mở rộng mặt bằng ở tab Hạ tầng';
  if (S.rep < (b.rep || 0)) return `Cần uy tín ${b.rep}`;
  const i = ti(x, y), t = S.tiles[i];
  if (b.floor) { if (t.o && B[t.o.k].solid) return 'Ô đang có thiết bị'; if (t.f == b.floor) return 'skip'; const e = pay(b.$); if (e) return e; t.f = b.floor; return null; }
  if (b.ceil) { if (solidAt(i)) return 'Chỉ đặt trên lối đi trống'; if (t[b.ceil]) return 'skip'; const e = pay(b.$); if (e) return e; t[b.ceil] = 1; return null; }
  if (t.o) return 'skip';
  const e = pay(b.$); if (e) return e;
  t.f = 'solid'; t.ret = 0; t.roof = 0;
  t.o = k == 'rack' ? { k, dir, srv: [], pdu: 'p5', tor: null, blank: false, trip: false, colo: 0 } : b.dir ? { k, dir, br: false } : { k, br: false };
  return null;
}
function sellAt(i) {
  const t = S.tiles[i];
  if (t.o) {
    const o = t.o; if (o.colo) return 'Rack đang cho khách colo thuê — thu hồi trước';
    let v = B[o.k].$ * 0.5;
    if (o.k == 'rack') { v += o.srv.reduce((a, s) => a + dstats(s.spec).cost * 0.4, 0) + PDU[o.pdu].$ * 0.5 + (o.tor ? TOR[o.tor].$ * 0.5 : 0) + (o.blank ? BLANK$ * 0.5 : 0); }
    S.money += v; t.o = null; return null;
  }
  if (t.roof) { t.roof = 0; S.money += B.roof.$ * 0.5; return null; }
  if (t.ret) { t.ret = 0; S.money += B.ret.$ * 0.5; return null; }
  if (t.f != 'solid') { S.money += B[t.f].$ * 0.5; t.f = 'solid'; return null; }
  return 'skip';
}
/* dời đồ: nhấc thứ ở ô i lên ({from, kind, key, dir}) rồi đặt sang ô khác, miễn phí */
function carryAt(i) {
  const t = S.tiles[i]; if (!inU(tx(i), ty(i))) return null;
  if (t.o) return { from: i, kind: 'o', key: t.o.k, dir: t.o.dir };
  if (t.roof) return { from: i, kind: 'roof', key: 'roof' };
  if (t.ret) return { from: i, kind: 'ret', key: 'ret' };
  if (t.f != 'solid') return { from: i, kind: 'floor', key: t.f };
  return null;
}
function moveTo(c, to) {
  if (!inU(tx(to), ty(to))) return 'Ô này chưa thuê — mở rộng mặt bằng ở tab Hạ tầng';
  const a = S.tiles[c.from], b = S.tiles[to];
  if (c.kind == 'o') {
    if (!a.o) return 'Thiết bị không còn ở chỗ cũ';
    if (to == c.from) { if (c.dir != null) a.o.dir = c.dir; return null; }
    if (b.o) return 'Ô đích đã có thiết bị';
    if (b.f != 'solid') return 'Ô đích có tấm sàn đục lỗ/lưới — dời tấm sàn đi trước';
    if (b.roof || b.ret) return 'Ô đích có mái che hoặc cửa hồi trần — dời chúng đi trước';
    b.o = a.o; a.o = null; if (c.dir != null) b.o.dir = c.dir;
    S.T[c.from] = S.T[to] > 5 ? S.T[to] : 24; return null;
  }
  if (to == c.from) return null;
  if (solidAt(to)) return 'Chỉ đặt được trên ô trống';
  if (c.kind == 'floor') {
    if (a.f != c.key || solidAt(c.from)) return 'Tấm sàn không còn ở chỗ cũ';
    if (b.f != 'solid') return 'Ô đích đã có tấm sàn'; b.f = a.f; a.f = 'solid'; return null;
  }
  if (!a[c.kind]) return 'Không còn ở chỗ cũ';
  if (b[c.kind]) return `Ô đích đã có ${B[c.kind].n.toLowerCase()}`; b[c.kind] = 1; a[c.kind] = 0; return null;
}
function rotate(i) { const o = S.tiles[i].o; if (o && B[o.k].dir) o.dir = (o.dir + 1) % 4; }
function addServer(i, did) {
  const o = S.tiles[i].o, d = S.designs.find(d => d.id == did); if (!o || o.k != 'rack' || !d) return 'Không hợp lệ';
  if (o.colo) return 'Rack colo do khách tự lắp máy';
  const st = dstats(d); if (st.err.length) return 'Mẫu server còn lỗi: ' + st.err[0];
  if (S.rep < st.lock) return `Linh kiện cần uy tín ${st.lock}`;
  if (usedU(o) + st.u > 42) return 'Rack hết chỗ (42U)';
  const e = pay(st.cost); if (e) return e;
  o.srv.push(mkServer(d)); return null;
}
function removeServer(i, n) { const o = S.tiles[i].o, s = o.srv[n]; if (!s) return; S.money += dstats(s.spec).cost * 0.4; o.srv.splice(n, 1); }
function setPDU(i, k) { const o = S.tiles[i].o; if (o.pdu == k) return null; if (S.rep < (PDU[k].rep || 0)) return `Cần uy tín ${PDU[k].rep}`; const e = pay(PDU[k].$); if (e) return e; S.money += PDU[o.pdu].$ * 0.5; o.pdu = k; return null; }
function setTOR(i, k) {
  const o = S.tiles[i].o; if ((o.tor || '') == k) return null;
  if (k && !o.tor && usedU(o) >= 42) return 'Rack hết chỗ cho switch';
  if (k) { if (S.rep < (TOR[k].rep || 0)) return `Cần uy tín ${TOR[k].rep}`; const e = pay(TOR[k].$); if (e) return e; }
  if (o.tor) S.money += TOR[o.tor].$ * 0.5; o.tor = k || null; o.torBr = false; return null;
}
function buyBlank(i) { const o = S.tiles[i].o; if (o.blank) return null; const e = pay(BLANK$); if (e) return e; o.blank = true; return null; }
function resetTrip(i) { const o = S.tiles[i].o; o.trip = false; }
function assignColo(i, kid) {
  const o = S.tiles[i].o, k = S.con.find(c => c.id == kid); if (!k) return 'Không có hợp đồng';
  if (o.srv.length || o.tor) return 'Rack colo phải trống (không server, không ToR)';
  if (S.tiles.filter(t => t.o && t.o.colo == kid).length >= k.racks) return 'Hợp đồng này đã đủ rack';
  o.colo = kid; return null;
}
function accept(id) {
  const o = S.off.find(o => o.id == id); if (!o) return 'Lời mời đã hết hạn';
  if ((S.live.tier || 1) < o.tier) return `Khách yêu cầu data center đạt Tier ${o.tier}`;
  S.off = S.off.filter(x => x !== o);
  S.con.push({ ...o, start: S.t, end: S.t + o.days * 24 * TPH, up: 0, n: 0, age: 0, paid: 0, f: 0 });
  log(`Ký hợp đồng ${CT[o.type].n} với ${o.name}: ${fmt(o.rate)}/giờ trong ${o.days} ngày`, 'good'); return null;
}
function expandCost() { const n = (S.unl.w - 14) / 2 + (S.unl.h - 10) / 2; return S.unl.w >= W && S.unl.h >= H ? 0 : 15000 * (n + 1); }
function expand() {
  const c = expandCost(); if (!c) return 'Đã dùng hết mặt bằng'; const e = pay(c); if (e) return e;
  if (S.unl.w < W && (S.unl.w - 14) <= (S.unl.h - 10) * 1.5 || S.unl.h >= H) S.unl.w = Math.min(W, S.unl.w + 2); else S.unl.h = Math.min(H, S.unl.h + 2);
  log(`Thuê thêm mặt bằng: ${S.unl.w}×${S.unl.h} ô`, 'good'); return null;
}
function fmt(n) { const a = Math.abs(n); return (n < 0 ? '-$' : '$') + (a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : Math.round(a).toLocaleString('en-US')); }

if (typeof module != 'undefined') module.exports = { get S() { return S; } };
