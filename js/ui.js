'use strict';
{
const KEY = 'coldaisle-v2', TICK_MS = 500;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V = { mode: 'normal', hov: null, tool: 'inspect', dir: 2, sel: -1, view: '3d', hint: -1, carry: null };
let pdown = false, addSel = 0, speed = 1, tab = 'sel', acc = 0, last = 0, drag = false, lastCell = -1, dz = null, dzEdit = 0, uiT = 0, dirty = true;
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const kw = v => (v || 0).toFixed(1) + ' kW', pct = v => Math.round(v * 100) + '%';

/* ---------- lưu / tải ---------- */
function save() { try { const { live, ...rest } = S; localStorage.setItem(KEY, JSON.stringify(rest)); } catch (e) { } }
function load() {
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v == 2 && j.tiles && j.tiles.length == W * H) { S = j; S.live = { it: 0, fac: 0, prN: 1, tier: 1 }; return true; } } catch (e) { }
  return false;
}
function toast(m) { if (!m || m == 'skip') return; const t = $('#toast'); t.textContent = m; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.opacity = 0, 2200); }
function modal(html, btns) {
  $('#mbox').innerHTML = html + '<div class="act">' + btns.map((b, i) => `<button class="${b[1]}" data-m="${i}">${b[0]}</button>`).join('') + '</div>';
  $('#modal').style.display = 'grid'; $('#mbox').querySelectorAll('[data-m]').forEach(el => el.onclick = () => { $('#modal').style.display = 'none'; btns[+el.dataset.m][2](); });
}

/* ---------- thanh chỉ số ---------- */
function renderTop() {
  const L = S.live, net = (L.rev || 0) * TPH - (L.cost || 0) * TPH;
  $('#sMoney').textContent = fmt(S.money); $('#sMoney').style.color = S.money < 0 ? 'var(--hot)' : '';
  $('#sNet').textContent = (net >= 0 ? '+' : '') + fmt(net); $('#sNet').style.color = net < 0 ? 'var(--hot)' : 'var(--ok)';
  $('#sRep').textContent = Math.round(S.rep); $('#bRep').style.width = S.rep + '%';
  $('#sTier').textContent = 'Tier ' + ROMAN[L.tier || 1];
  $('#sPue').textContent = L.pue ? L.pue.toFixed(2) : '–'; $('#sPue').style.color = !L.pue ? '' : L.pue < 1.4 ? 'var(--ok)' : L.pue < 1.8 ? '' : 'var(--warn)';
  $('#sPw').textContent = `${(L.it || 0).toFixed(1)} / ${(L.fac || 0).toFixed(0)} kW`;
  const pw = (L.fac || 0) / (L.utilKW || UTIL[S.fac.util].kw); $('#bPw').style.width = Math.min(100, pw * 100) + '%'; $('#bPw').style.background = pw > 1 ? 'var(--hot)' : pw > 0.85 ? 'var(--warn)' : 'var(--ice)';
  $('#sCool').textContent = `${(L.heatIn || 0).toFixed(0)} / ${(L.cap || 0).toFixed(0)} kW`;
  const cr = L.cap ? L.heatIn / L.cap : (L.heatIn ? 2 : 0); $('#bCool').style.width = Math.min(100, cr * 100) + '%'; $('#bCool').style.background = cr > 1 ? 'var(--hot)' : cr > 0.85 ? 'var(--warn)' : 'var(--ice)';
  $('#sInlet').textContent = L.maxIn ? L.maxIn.toFixed(1) + '°C' : '–'; $('#sInlet').style.color = L.maxIn > 32 ? 'var(--hot)' : L.maxIn > 27 ? 'var(--warn)' : L.maxIn ? 'var(--ok)' : '';
  $('#sDate').textContent = `Ngày ${dayOf(S.t)} · ngoài trời ${(L.Tout || 27).toFixed(0)}°C`; $('#sTime').textContent = clock().split('· ')[1];
  document.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp == speed));
  const al = [];
  if (L.grid === false) al.push(['', L.onGen ? 'Mất điện lưới — đang chạy máy phát' : L.itOn ? 'Mất điện lưới — UPS đang gánh, làm mát tạm ngừng' : 'Mất điện lưới — trạm đã sập']);
  if (L.prN < 1) al.push(['', `Quá tải đường điện: chỉ đủ ${pct(L.prN)}`]);
  if (cr > 1) al.push(['', 'Thiếu công suất làm mát — nhiệt cấp vượt máy lạnh']);
  if (S.ev.heat > 0) al.push(['w', 'Nắng nóng']);
  if (S.ev.isp > 0) al.push(['w', `Đứt cáp internet số ${S.ev.ispK + 1}`]);
  const trips = S.tiles.filter(t => t.o && t.o.trip).length; if (trips) al.push(['', `${trips} rack nhảy cầu dao`]);
  const brk = S.tiles.reduce((a, t) => a + (t.o ? (t.o.br ? 1 : 0) + (t.o.torBr ? 1 : 0) + (t.o.srv ? t.o.srv.filter(s => s.br).length : 0) : 0), 0); if (brk) al.push(['w', `${brk} thiết bị đang chờ sửa`]);
  const nc = S.tiles.filter(t => t.o && t.o.needChill).length; if (nc) al.push(['', `${nc} máy lạnh nước chưa có chiller`]);
  $('#alerts').innerHTML = al.map(a => `<span class="${a[0]}">${a[1]}</span>`).join('');
}

/* ---------- bảng xây ---------- */
const GROUPS = [['Công cụ', ['inspect', 'move', 'sell']], ['IT', ['rack', 'core']], ['Làm mát', ['crac', 'crah', 'inrow']], ['Luồng gió', ['perf', 'grate', 'ret', 'roof', 'door', 'wall']]];
const TOOLD = { inspect: ['Chọn / xem', 'Bấm ô để xem chi tiết, lắp server'], move: ['Di chuyển', 'Nhấc vật lên rồi bấm ô mới — miễn phí, rack giữ nguyên server'], sell: ['Bán / tháo', 'Hoàn 50% giá thiết bị'] };
function renderPal() {
  $('#pal').innerHTML = GROUPS.map(([g, ks]) => `<h3>${g}</h3>` + ks.map(k => {
    const b = B[k], lock = b && S.rep < (b.rep || 0);
    return `<button class="tool${V.tool == k ? ' on' : ''}" data-tool="${k}" ${lock ? 'disabled' : ''}>${b ? b.n : TOOLD[k][0]}${b ? `<em>${fmt(b.$)}</em>` : ''}<span>${lock ? `Cần uy tín ${b.rep}` : b ? b.d : TOOLD[k][1]}</span></button>`;
  }).join('')).join('');
  if (V.tool == 'move') { const c = V.carry, b = c && B[c.key]; $('#dirHint').innerHTML = c ? `Đang cầm <b>${b.n}</b> — bấm ô mới để đặt${c.dir != null ? `, hướng <b>${DIRN[c.dir]}</b> (R để xoay)` : ''}; Esc để huỷ` : 'Bấm vào vật muốn dời để nhấc lên'; return; }
  $('#dirHint').innerHTML = B[V.tool] && B[V.tool].dir ? `Hướng mặt trước: <b>${DIRN[V.dir]}</b> — phím R để xoay` : 'Chuột phải kéo để xoay camera, cuộn để zoom, chuột giữa để kéo';
}

/* ---------- tab Chi tiết ---------- */
function rowsHTML(rows) { return rows.map(([a, b, c]) => `<div class="row">${a}<b class="${c || ''}">${b}</b></div>`).join(''); }
function tcls(t) { return t > 32 ? 'badt' : t > 27 ? 'warnt' : 'good'; }
function panelSel() {
  const i = V.sel; if (i < 0) return `<div class="card"><h2>Cách chơi nhanh</h2>
    <p>Server hút khí lạnh ở <b style="color:var(--ice)">mặt trước</b> và thổi khí nóng ra <b style="color:var(--hot)">mặt sau</b>. Xếp rack thành dãy, hai dãy quay mặt vào nhau tạo <b>lối lạnh</b>, quay lưng vào nhau tạo <b>lối nóng</b>.</p>
    <p>Đặt <b>sàn đục lỗ</b> ở lối lạnh để khí từ máy lạnh thổi lên. Hướng mặt hút của máy lạnh về phía lối nóng. Muốn mật độ cao: thêm <b>mái che</b>, <b>cửa cuối dãy</b>, <b>cửa hồi trần</b>, <b>tấm che rack</b> và sàn lưới.</p>
    <p>Mỗi rack cần một <b>switch ToR</b> và phải nằm trong tầm 10 ô của <b>core router</b>. Thiết kế server ở tab Server, nhận khách ở tab Khách hàng, tối ưu PUE ở tab Hạ tầng.</p>
    <p class="mu">ASHRAE khuyến nghị gió vào server 18–27°C. Trên 32°C server tự giảm xung, trên 45°C server tự tắt.</p></div>`;
  const t = S.tiles[i], o = t.o, x = tx(i), y = ty(i);
  if (!o) {
    const air = isAir(i);
    return `<div class="card"><h2>Ô ${pos(i)}</h2>${rowsHTML([
      ['Loại sàn', t.f == 'perf' ? 'Đục lỗ 25%' : t.f == 'grate' ? 'Lưới 56%' : 'Sàn kín'],
      ['Nhiệt độ khí', air ? S.T[i].toFixed(1) + '°C' : '–', air ? tcls(S.T[i]) : ''],
      ...(t.f != 'solid' ? [['Gió cấp từ sàn', Math.round(t.cfm || 0) + ' CFM'], ['Rack đang hút từ ô này', Math.round(t.dem || 0) + ' CFM', (t.dem || 0) > (t.cfm || 0) ? 'warnt' : '']] : []),
      ['Mái che', t.roof ? 'Có' : 'Không'], ['Cửa hồi trần', t.ret ? 'Có' : 'Không']])}
      ${(t.f != 'solid' && (t.dem || 0) > (t.cfm || 0)) ? '<p class="warnt">Rack hút nhiều gió hơn sàn cấp — khí nóng sẽ bị hút ngược vào. Dùng sàn lưới hoặc thêm máy lạnh.</p>' : ''}</div>`;
  }
  const b = B[o.k];
  if (o.k == 'rack') {
    const used = usedU(o), pdu = PDU[o.pdu];
    const st = o.colo ? `Colo cho ${esc((S.con.find(c => c.id == o.colo) || {}).name || '?')}` : o.trip ? 'Nhảy cầu dao PDU' : !o.tor ? 'Chưa có switch ToR' : o.torBr ? 'Switch ToR hỏng' : o.core < 0 ? 'Chưa nối core router (xa quá 10 ô hoặc hết cổng)' : 'Đang chạy';
    const stc = st == 'Đang chạy' || o.colo ? 'good' : 'badt';
    const designs = S.designs.map(d => { const s = dstats(d); return `<option value="${d.id}" ${d.id == addSel ? 'selected' : ''} ${s.err.length || S.rep < s.lock ? 'disabled' : ''}>${esc(d.name)} · ${s.u}U · ${fmt(s.cost)}</option>`; }).join('');
    const colos = S.con.filter(k => k.type == 'colo' && S.tiles.filter(t => t.o && t.o.colo == k.id).length < k.racks);
    return `<div class="card"><h2>Tủ rack ${pos(i)}</h2>${rowsHTML([
      ['Trạng thái', st, stc], ['Mặt trước hướng', DIRN[o.dir]],
      ['Gió vào', o.inlet != null ? o.inlet.toFixed(1) + '°C' : '–', o.inlet != null ? tcls(o.inlet) : ''],
      ['Gió ra', o.outT != null ? o.outT.toFixed(1) + '°C' : '–'],
      ['Công suất hiện tại / đỉnh', `${kw(o.kw)} / ${kw(o.peak)}`, (o.peak || 0) > pdu.kw ? 'warnt' : ''],
      ['PDU', pdu.n], ['Gió cần / sàn trước cấp', `${Math.round(o.cfm || 0)} / ${Math.round(o.frontCfm || 0)} CFM`, (o.cfm || 0) > (o.frontCfm || 0) ? 'warnt' : ''],
      ['Đã dùng', `${used}/42U`], ['Uplink', `${(o.bwCap || 0).toFixed(0)} Gbps`]])}
      ${(o.peak || 0) > pdu.kw ? '<p class="warnt">Công suất đỉnh vượt PDU: khi tải cao cầu dao sẽ nhảy.</p>' : ''}
      ${!o.blank && used < 42 && used > 0 ? `<p class="warnt">${42 - used}U trống không che: khí nóng phía sau lọt ngược ra trước.</p>` : ''}
      <div class="act"><button data-a="rot">Xoay</button><button data-a="grab">Di chuyển</button>${o.trip ? '<button class="pri" data-a="reset">Bật lại cầu dao</button>' : ''}${o.blank ? '' : `<button data-a="blank">Lắp tấm che ${fmt(BLANK$)}</button>`}<button class="bad" data-a="sell">Bán rack</button></div></div>
      ${o.colo ? `<div class="card"><h3>Colocation</h3><p class="mu">Khách tự lắp máy, bạn lo điện, mát (≤27°C) và an ninh.</p><div class="act"><button class="bad" data-a="uncolo">Thu hồi rack</button></div></div>` : `
      <div class="card"><h3>Thiết bị rack</h3><div class="grid2">
        <label>PDU<select data-a="pdu">${Object.entries(PDU).map(([k, p]) => `<option value="${k}" ${o.pdu == k ? 'selected' : ''} ${S.rep < (p.rep || 0) ? 'disabled' : ''}>${p.n} · ${fmt(p.$)}</option>`).join('')}</select></label>
        <label>Switch ToR<select data-a="tor"><option value="">Không có</option>${Object.entries(TOR).map(([k, p]) => `<option value="${k}" ${o.tor == k ? 'selected' : ''} ${S.rep < (p.rep || 0) ? 'disabled' : ''}>${p.n} · ${fmt(p.$)}</option>`).join('')}</select></label>
      </div>
      <h3 style="margin-top:10px">Lắp server</h3><div class="act"><select id="addD">${designs}</select><button class="pri" data-a="add">Mua & lắp</button></div>
      <div class="umap">${o.tor ? `<div class="srow"><span class="dot" style="background:${o.torBr ? 'var(--hot)' : 'var(--ice)'}"></span>${TOR[o.tor].n}<span>1U</span><span></span></div>` : ''}
      ${o.srv.map((s, n) => { const st2 = dstats(s.spec); const c = s.br ? 'var(--hot)' : s.hot || s.deg ? 'var(--warn)' : s.on ? 'var(--ok)' : '#4a5462';
        return `<div class="srow"><span class="dot" style="background:${c}"></span><span>${esc(s.spec.name)} <span class="mu">${s.br ? 'hỏng, chờ sửa' : s.hot ? 'tắt do quá nhiệt' : s.deg ? 'lỗi 1 nguồn' : s.on ? (s.kw * 1000).toFixed(0) + ' W' : 'tắt'}</span></span><span>${st2.u}U</span><button data-a="rm" data-n="${n}">Gỡ</button></div>`; }).join('') || '<div class="empty">Rack trống.</div>'}</div></div>
      ${!o.srv.length && !o.tor && colos.length ? `<div class="card"><h3>Cho khách colo thuê rack này</h3><div class="act"><select id="coloK">${colos.map(k => `<option value="${k.id}">${esc(k.name)} · ${k.kw} kW/rack</option>`).join('')}</select><button class="pri" data-a="colo">Giao rack</button></div></div>` : ''}`}`;
  }
  if (b.cap) {
    return `<div class="card"><h2>${b.n} ${pos(i)}</h2>${rowsHTML([
      ['Trạng thái', o.br ? 'Hỏng — chờ kỹ thuật viên' : o.needChill ? 'Không có nước lạnh — mua chiller' : o.on ? 'Đang chạy' : 'Tắt (mất điện)', o.on ? 'good' : 'badt'],
      ['Mặt hút gió hướng', DIRN[o.dir]], ['Nhiệt khí hồi', o.ret != null ? o.ret.toFixed(1) + '°C' : '–'],
      ['Công suất lạnh hiện có', `${(o.capNow || 0).toFixed(1)} / ${b.cap} kW`],
      ['Lưu lượng gió', Math.round(b.cfm * S.ops.fan / 100) + ' CFM'], ['Điện quạt', (b.fan * (S.ops.fan / 100) ** 3).toFixed(2) + ' kW']])}
      <p class="mu">${b.d}. Khí hồi càng nóng (lối nóng được cách ly tốt) thì máy lạnh càng khoẻ.</p>
      <div class="act"><button data-a="rot">Xoay</button><button data-a="grab">Di chuyển</button><button class="bad" data-a="sell">Bán ${fmt(b.$ * 0.5)}</button></div></div>`;
  }
  if (o.k == 'core') return `<div class="card"><h2>Core router ${pos(i)}</h2>${rowsHTML([['Trạng thái', o.br ? 'Hỏng' : 'Đang chạy', o.br ? 'badt' : 'good'], ['Cổng đã dùng', `${o.used || 0}/${B.core.ports}`], ['Tầm cáp', B.core.range + ' ô']])}<div class="act"><button data-a="grab">Di chuyển</button><button class="bad" data-a="sell">Bán</button></div></div>`;
  return `<div class="card"><h2>${b.n} ${pos(i)}</h2><p class="mu">${b.d || ''}</p><div class="act"><button data-a="grab">Di chuyển</button><button class="bad" data-a="sell">Bán</button></div></div>`;
}

/* ---------- tab Server (thiết kế máy) ---------- */
function opt(cat, cur, extra) { return Object.entries(cat).map(([k, v]) => `<option value="${k}" ${cur == k ? 'selected' : ''} ${S.rep < (v.rep || 0) ? 'disabled' : ''}>${v.n}${v.$ ? ' · ' + fmt(v.$) : ''}${v.rep && S.rep < v.rep ? ` (uy tín ${v.rep})` : ''}${extra ? extra(v) : ''}</option>`).join(''); }
function panelSrv() {
  if (!dz) { const { id, ...d } = S.designs[0]; dz = { ...d }; dzEdit = id; }
  const s = dstats(dz), ch = CH[dz.ch];
  const num = (f, max, min = 0) => `<input type="number" data-dz="${f}" min="${min}" max="${max}" value="${dz[f]}">`;
  return `<div class="card"><h2>Thiết kế server</h2><div class="grid2">
    <label style="grid-column:1/3">Tên mẫu<input type="text" data-dz="name" value="${esc(dz.name)}" maxlength="24"></label>
    <label>Khung<select data-dz="ch">${opt(CH, dz.ch, v => ` · ${v.sock} CPU, ${v.dimm} RAM, ${v.bay} ổ, ${v.gpu} GPU`)}</select></label><label>Số CPU (tối đa ${ch.sock})${num('cpuN', ch.sock, 1)}</label>
    <label>CPU<select data-dz="cpu">${opt(CPU, dz.cpu)}</select></label><label>RAM: thanh<select data-dz="ram">${opt(RAM, dz.ram)}</select></label>
    <label>Số thanh RAM (tối đa ${ch.dimm})${num('ramN', ch.dimm, 1)}</label><label>Ổ cứng<select data-dz="drv">${opt(DRV, dz.drv)}</select></label>
    <label>Số ổ (tối đa ${ch.bay})${num('drvN', ch.bay)}</label><label>GPU<select data-dz="gpu">${opt(GPU, dz.gpu)}</select></label>
    <label>Số GPU (tối đa ${ch.gpu})${num('gpuN', ch.gpu)}</label><label>Card mạng<select data-dz="nic">${opt(NIC, dz.nic)}</select></label>
    <label>Bộ nguồn<select data-dz="psu">${opt(PSU, dz.psu)}</select></label><label>Số bộ nguồn (tối đa ${ch.psu})${num('psuN', ch.psu, 1)}</label>
    <label>Chuẩn hiệu suất<select data-dz="tier">${opt(TIER, dz.tier, v => ` (giá ×${v.m})`)}</select></label>
    <label>Dự phòng nguồn<select data-dz="red"><option value="0" ${!dz.red ? 'selected' : ''}>Không (N)</option><option value="1" ${dz.red ? 'selected' : ''}>Có (N+1)</option></select></label>
  </div></div>
  <div class="card"><h3>Thông số</h3>${rowsHTML([['Kích thước', s.u + 'U'], ['vCPU', s.vcpu], ['RAM', s.ram + ' GB'], ['Lưu trữ', s.tb + ' TB'], ['GPU', s.gpu + ' đơn vị'], ['Mạng', s.bw + ' Gbps'],
    ['Công suất tối đa (DC)', Math.round(s.pMax) + ' W'], ['Công suất từ ổ cắm', Math.round(s.wallMax) + ' W'], ['Nguồn khả dụng', s.psuCap + ' W'], ['Gió cần', Math.round(s.pMax / 1000 * CFM_PER_KW) + ' CFM'],
    ['Giá', fmt(s.cost)], ['Doanh thu tối đa', fmt(s.vcpu * RATE.cpu + s.ram * RATE.ram + s.tb * RATE.tb + s.gpu * RATE.gpu) + '/giờ', 'good']])}
    ${s.err.map(e => `<div class="err">${e}</div>`).join('')}${S.rep < s.lock ? `<div class="err">Linh kiện cần uy tín ${s.lock}</div>` : ''}
    <div class="act"><button class="pri" data-a="dzNew" ${s.err.length ? 'disabled' : ''}>Lưu thành mẫu mới</button>${dzEdit ? `<button data-a="dzSave" ${s.err.length ? 'disabled' : ''}>Ghi đè mẫu đang sửa</button>` : ''}</div>
    <p class="mu">Server đã lắp giữ nguyên cấu hình cũ; mẫu mới chỉ áp cho máy mua sau.</p></div>
  <div class="card"><h3>Mẫu đã lưu</h3>${S.designs.map(d => { const t = dstats(d); return `<div class="srow" style="grid-template-columns:1fr auto auto"><span><b>${esc(d.name)}</b> <span class="mu">${t.u}U · ${t.vcpu} vCPU · ${t.ram} GB · ${t.tb} TB${t.gpu ? ' · ' + t.gpu + ' GPU' : ''} · ${Math.round(t.wallMax)} W · ${fmt(t.cost)}</span></span><button data-a="dzLoad" data-id="${d.id}">Sửa</button><button data-a="dzDel" data-id="${d.id}" ${S.designs.length < 2 ? 'disabled' : ''}>Xoá</button></div>`; }).join('')}</div>`;
}

/* ---------- tab Khách hàng ---------- */
function needTxt(k) { if (k.type == 'colo') return `${k.racks} rack × ${k.kw} kW`; return Object.entries(k.req).filter(([, v]) => v > 0).map(([d, v]) => `${+v.toFixed(1)} ${NEED[d]}`).join(' · '); }
function tierWhy(need) {
  const ti2 = S.live.tierInfo || { t: 1, miss: [] }, cur = S.live.tier || 1;
  const miss = need == cur + 1 ? ti2.miss : [`Lên Tier ${ROMAN[cur + 1]} trước`];
  return `<div class="warnt" style="font-size:12.5px;margin-top:4px">Khách yêu cầu data center đạt <b>Tier ${ROMAN[need]}</b>, trạm của bạn đang Tier ${ROMAN[cur]}. Còn thiếu:</div>${miss.map(m => `<div class="mu" style="font-size:12.5px">• ${m}</div>`).join('')}`;
}
function panelCus() {
  const L = S.live, free = L.left || {};
  const offers = S.off.map(o => {
    const lowTier = (L.tier || 1) < o.tier;
    const short = o.type != 'colo' && Object.entries(o.req).some(([d, v]) => v > 0 && (free[d] || 0) < v);
    return `<div class="card"><h3>${esc(o.name)} <span class="mu">· ${CT[o.type].n}${o.renew ? ' · gia hạn' : ''}</span></h3>${rowsHTML([
      ['Cần', needTxt(o)], ['SLA · Tier tối thiểu', `${o.sla}% · Tier ${ROMAN[o.tier]}`, (L.tier || 1) < o.tier ? 'badt' : ''],
      ['Trả', `${fmt(o.rate)}/giờ · ${o.days} ngày`, 'good'], ['Tổng giá trị', fmt(o.rate * o.days * 24)], ['Lời mời hết hạn sau', Math.ceil(o.exp / TPH) + ' giờ']])}
      ${short ? '<div class="warnt" style="font-size:12.5px">Tài nguyên trống hiện chưa đủ — cần lắp thêm máy trước khi nhận, nếu không sẽ trượt SLA.</div>' : ''}
      ${lowTier ? tierWhy(o.tier) : ''}${o.type == 'colo' && !lowTier ? `<div class="mu" style="font-size:12.5px">Sau khi nhận: chọn ${o.racks} rack trống (không server, không switch) và bấm "Giao rack" ở tab Chi tiết.</div>` : ''}
      <div class="act">${lowTier ? `<button class="pri" data-a="goFac">Mở tab Hạ tầng</button>` : `<button class="pri" data-a="acc" data-id="${o.id}">Nhận</button>`}<button data-a="dec" data-id="${o.id}">Từ chối</button></div></div>`;
  }).join('') || '<div class="empty">Chưa có khách mới. Uy tín càng cao, khách đến càng nhiều.</div>';
  const cons = S.con.map(k => {
    const av = k.n ? k.up / k.n * 100 : 100, left = Math.max(0, k.end - S.t) / TPH / 24, colos = S.tiles.filter(t => t.o && t.o.colo == k.id).length;
    return `<div class="card"><h3>${esc(k.name)} <span class="mu">· ${CT[k.type].n}</span></h3>${rowsHTML([
      ['Cần', needTxt(k)], ['Đang đáp ứng', pct(k.f), k.f < 0.999 ? 'badt' : 'good'], ['Khả dụng / SLA', `${av.toFixed(2)}% / ${k.sla}%`, av < k.sla ? 'badt' : 'good'],
      ['Doanh thu', `${fmt(k.rate)}/giờ · đã thu ${fmt(k.paid)}`], ['Còn', left.toFixed(1) + ' ngày'], ...(k.type == 'colo' ? [['Rack đã giao', `${colos}/${k.racks}`, colos < k.racks ? 'warnt' : 'good']] : [])])}
      <div class="bar"><i style="width:${(1 - left / k.days) * 100}%"></i></div>
      ${k.type == 'colo' && colos < k.racks ? '<div class="warnt" style="font-size:12.5px">Chọn một rack trống (không server, không ToR) ở tab Chi tiết để giao cho khách.</div>' : ''}
      <div class="act"><button class="bad" data-a="cancel" data-id="${k.id}">Huỷ hợp đồng</button></div></div>`;
  }).join('') || '<div class="empty">Chưa có hợp đồng.</div>';
  const P = L.pool || {}, F = L.left || {};
  return `<div class="card"><h3>Tài nguyên đang chạy</h3>${rowsHTML(Object.keys(NEED).map(d => [NEED[d], `${+(P[d] - F[d] || 0).toFixed(1)} dùng / ${+(P[d] || 0).toFixed(1)}`]))}
    <p class="mu">Hợp đồng ký trước được cấp tài nguyên trước. Băng thông bị giới hạn bởi gói internet.</p></div>
    <h2>Lời mời (${S.off.length})</h2>${offers}<h2>Hợp đồng (${S.con.length})</h2>${cons}`;
}

/* ---------- tab Hạ tầng ---------- */
function panelFac() {
  const L = S.live, f = S.fac, tierI = L.tierInfo || { t: 1, miss: [] }, it = L.it || 0;
  const parts = [['IT', it, '#5ff0a8'], ['Quạt máy lạnh', L.fanKW, '#5fc8ff'], ['Máy nén', L.compKW, '#3a8fd0'], ['Chiller', L.chillKW, '#7aa8ff'], ['Tổn hao UPS', L.upsLoss, '#ffb02e'], ['Phân phối', L.distLoss, '#c9a8ff'], ['Đèn & mạng lõi', L.light, '#8d9aab']];
  const tot = parts.reduce((a, p) => a + (p[1] || 0), 0) || 1;
  const nextU = UTIL[f.util + 1], isp2 = f.isp.length < 2;
  return `<div class="card"><h2>Vận hành</h2>
    <label class="mu">Nhiệt độ khí cấp của máy lạnh: <b id="lSet" style="color:var(--ink)">${S.ops.set}°C</b><input type="range" min="16" max="27" step="1" value="${S.ops.set}" data-op="set"></label>
    <p class="mu" style="margin:2px 0 8px">Đặt cao hơn thì máy nén đỡ tốn điện (COP tăng) và tận dụng làm mát tự do lâu hơn, nhưng gió vào server nóng hơn.</p>
    <label class="mu">Tốc độ quạt máy lạnh: <b id="lFan" style="color:var(--ink)">${S.ops.fan}%</b><input type="range" min="30" max="100" step="5" value="${S.ops.fan}" data-op="fan"></label>
    <p class="mu" style="margin:2px 0 8px">Điện quạt tỉ lệ lập phương tốc độ: 80% chỉ tốn 51% điện. Nhưng gió yếu thì sàn đục lỗ cấp ít khí lạnh.</p>
    <div class="row">Gió cấp / rack đang hút<b>${Math.round(L.perfCfm || 0)} / ${Math.round(L.rackCfm || 0)} CFM</b></div>
    <div class="act"><button data-a="eco" class="${S.ops.eco ? 'on' : ''}">UPS chế độ eco: ${S.ops.eco ? 'bật' : 'tắt'}</button></div>
    <p class="mu">Eco giảm tổn hao UPS từ 6% còn 1.5%, nhưng 30% khả năng sập tải lúc mất điện.</p></div>
  <div class="card"><h2>PUE ${L.pue ? L.pue.toFixed(2) : '–'}</h2><div class="pbar">${parts.map(p => `<i style="width:${(p[1] || 0) / tot * 100}%;background:${p[2]}" title="${p[0]}"></i>`).join('')}</div>
    <div class="legend">${parts.map(p => `<span><i style="background:${p[2]}"></i>${p[0]} ${(p[1] || 0).toFixed(1)} kW</span>`).join('')}</div>
    <p class="mu">PUE = tổng điện toàn trạm ÷ điện IT. Data center tốt đạt khoảng 1.2–1.4. Giá điện lúc này ${fmt(L.price || PRICE.mid)}/kWh (cao điểm 17–21h).</p></div>
  <div class="card"><h2>Tier ${ROMAN[tierI.t]}</h2>${tierI.miss.length ? `<p class="mu">Để lên Tier ${ROMAN[tierI.t + 1]} còn thiếu:</p>${tierI.miss.map(m => `<div class="warnt" style="font-size:13px">• ${m}</div>`).join('')}` : '<p class="good">Đạt mức cao nhất.</p>'}</div>
  <div class="card"><h2>Điện</h2>${rowsHTML([['Đường điện lưới', `${UTIL[f.util].kw} kW (đang dùng ${(L.fac || 0).toFixed(0)} kW)`], ['UPS', `${f.ups} module × ${UPSM.kw} kW`], ['Máy phát diesel', `${f.gen} × ${GEN.kw} kW · dầu ${fmt(GEN.fuel)}/kWh`]])}
    <div class="act"><button data-a="util" ${nextU ? '' : 'disabled'}>${nextU ? `Nâng lên ${nextU.kw} kW · ${fmt(nextU.$)}` : 'Đã tối đa'}</button></div>
    <div class="act"><button data-a="ups+">+ UPS ${fmt(UPSM.$)}</button><button data-a="ups-" ${f.ups ? '' : 'disabled'}>− UPS</button></div>
    <div class="act"><button data-a="gen+">+ Máy phát ${fmt(GEN.$)}</button><button data-a="gen-" ${f.gen ? '' : 'disabled'}>− Máy phát</button></div></div>
  <div class="card"><h2>Nước lạnh</h2>${rowsHTML([['Chiller', `${f.chill} × ${CHILL.kw} kW`], ['Làm mát tự do (economizer)', f.econ ? `Có — đang gánh ${pct(L.free || 0)}` : 'Chưa có']])}
    <p class="mu">CRAH và in-row cần chiller. Chiller hiệu quả hơn máy nén của CRAC; economizer dùng không khí ngoài trời khi trời mát hơn nhiệt độ cấp.</p>
    <div class="act"><button data-a="chill+">+ Chiller ${fmt(CHILL.$)}</button><button data-a="chill-" ${f.chill ? '' : 'disabled'}>− Chiller</button></div>
    <div class="act"><button data-a="econ" ${f.econ || !f.chill ? 'disabled' : ''}>${f.econ ? 'Đã có economizer' : `Economizer ${fmt(ECON$)}`}</button></div></div>
  <div class="card"><h2>Internet</h2>${f.isp.map((v, k) => `<div class="act"><select data-isp="${k}">${ISP.map((p, j) => `<option value="${j}" ${v == j ? 'selected' : ''}>Đường ${k + 1}: ${p.n} · ${fmt(p.h)}/giờ</option>`).join('')}</select>${k ? `<button data-a="isp-">Bỏ</button>` : ''}</div>`).join('')}
    ${isp2 ? '<div class="act"><button data-a="isp+">Thêm đường internet thứ hai (dự phòng)</button></div>' : ''}</div>
  <div class="card"><h2>Nhân sự & phần mềm</h2>${rowsHTML([['Kỹ thuật viên', `${S.techs} người · ${fmt(TECH.h)}/giờ mỗi người`], ['Thời gian sửa', 'mỗi việc 1 giờ-người']])}
    <div class="act"><button data-a="tech+">Tuyển ${fmt(TECH.$)}</button><button data-a="tech-" ${S.techs ? '' : 'disabled'}>Cho nghỉ</button></div>
    <div class="act"><button data-a="dcim" ${f.dcim ? 'disabled' : ''}>${f.dcim ? 'Đã có DCIM' : `Phần mềm DCIM ${fmt(DCIM$)} — giảm 40% hỏng hóc`}</button></div></div>
  <div class="card"><h2>Mặt bằng</h2>${rowsHTML([['Đang thuê', `${S.unl.w} × ${S.unl.h} ô · ${fmt(S.unl.w * S.unl.h * RENT)}/giờ`]])}
    <div class="act"><button data-a="expand" ${expandCost() ? '' : 'disabled'}>${expandCost() ? `Thuê thêm · ${fmt(expandCost())}` : 'Đã hết mặt bằng'}</button></div></div>`;
}

/* ---------- tab Báo cáo ---------- */
function spark(arr, key, col, fmtv) {
  if (arr.length < 2) return '<div class="empty">Cần ít nhất 2 ngày số liệu.</div>';
  const vs = arr.map(h => h[key]), mn = Math.min(...vs), mx = Math.max(...vs), r = mx - mn || 1, Wd = 320, Hd = 90;
  const p = vs.map((v, k) => `${(k / (vs.length - 1) * (Wd - 10) + 5).toFixed(1)},${(Hd - 14 - (v - mn) / r * (Hd - 26)).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${Wd} ${Hd}" style="width:100%;height:auto"><polyline points="${p}" fill="none" stroke="${col}" stroke-width="2"/><text x="4" y="10">${fmtv(mx)}</text><text x="4" y="${Hd - 2}">${fmtv(mn)} · ngày ${arr[0].d}–${arr[arr.length - 1].d}</text></svg>`;
}
function panelRep() {
  const L = S.live, h = S.hist.slice(-30), A = S.acc;
  const line = [['Doanh thu', L.rev], ['Tiền điện', -L.eCost], ['Dầu máy phát', -L.fuel], ['Internet', -L.ispCost], ['Nhân sự', -L.staff], ['Thuê mặt bằng', -L.rent], ['Lãi vay', -L.interest]];
  return `<div class="card"><h2>Lãi lỗ mỗi giờ (hiện tại)</h2>${rowsHTML(line.map(([a, v]) => [a, fmt((v || 0) * TPH), (v || 0) < 0 ? 'badt' : 'good']))}
    <div class="row"><b>Hôm nay đến giờ</b><b class="${A.rev - A.cost < 0 ? 'badt' : 'good'}">${fmt(A.rev - A.cost)}</b></div></div>
    <div class="card"><h3>Tiền mặt theo ngày</h3>${spark(h, 'money', '#5ff0a8', fmt)}</div>
    <div class="card"><h3>PUE trung bình theo ngày</h3>${spark(h.filter(x => x.pue), 'pue', '#5fc8ff', v => v.toFixed(2))}</div>
    <div class="card"><h3>Tải IT trung bình (kW)</h3>${spark(h, 'it', '#ffb02e', v => v.toFixed(1))}</div>
    <div class="card"><h2>Vay ngân hàng</h2>${rowsHTML([['Dư nợ', fmt(S.loan)], ['Lãi', fmt(S.loan * LOAN.rate * TPH * 24) + '/ngày']])}
    <div class="act"><button data-a="loan+" ${S.loan >= LOAN.max ? 'disabled' : ''}>Vay ${fmt(LOAN.step)}</button><button data-a="loan-" ${S.loan && S.money >= LOAN.step ? '' : 'disabled'}>Trả ${fmt(LOAN.step)}</button></div></div>
    <div class="card"><h2>Trò chơi</h2><div class="act"><button data-a="save">Lưu ngay</button><button class="bad" data-a="new">Ván mới</button></div><p class="mu">Tự lưu vào trình duyệt mỗi 20 giây.</p></div>`;
}

function renderPanel(force) {
  const p = $('#panel'), ae = document.activeElement;
  if (!force && p.contains(ae) && (ae.tagName == 'SELECT' || ae.tagName == 'INPUT')) return;
  if (!force && (tab == 'srv' || pdown)) return;
  const st = p.scrollTop;
  p.innerHTML = tab == 'sel' ? panelSel() : tab == 'srv' ? panelSrv() : tab == 'cus' ? panelCus() : tab == 'fac' ? panelFac() : panelRep();
  p.scrollTop = st;
  document.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab == tab); if (b.dataset.tab == 'cus') b.textContent = `Khách hàng${S.off.length ? ' (' + S.off.length + ')' : ''}`; });
}
function renderLog() { $('#log').innerHTML = S.log.slice(0, 40).map(l => `<div class="${l.c == 'bad' ? 'badt' : l.c == 'warn' ? 'warnt' : l.c}"><span class="t">${clock(l.t)}</span>${esc(l.m)}</div>`).join(''); }
function refresh(force) { renderTop(); renderPanel(force); renderLog(); }

/* ---------- thao tác trên sàn ---------- */
function act(x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = ti(x, y);
  if (V.tool == 'inspect') { V.sel = inU(x, y) ? i : -1; tab = 'sel'; renderPanel(true); return; }
  if (V.tool == 'move') {
    if (!V.carry) { const c = carryAt(i); if (!c) { toast('Ô này không có gì để dời'); return; } V.carry = c; V.sel = i; sfx('click'); renderPal(); renderPanel(true); return; }
    const e = moveTo(V.carry, i); if (e) { toast(e); return; }
    V.sel = V.carry.kind == 'o' ? i : -1; V.carry = null; sfx('build'); renderPal(); refresh(true); return;
  }
  if (V.tool == 'sell') { const e = sellAt(i); if (e) { if (!drag || lastCell < 0) toast(e); } else { sfx('sell'); if (V.sel == i) V.sel = -1; refresh(true); } return; }
  const e = build(V.tool, x, y, V.dir);
  if (e) { if (e != 'skip' && lastCell < 0) toast(e); return; }
  if (B[V.tool].solid) { V.sel = i; }
  sfx('build'); refresh(true);
}
function pickAt(e) { return V.view == '3d' && R3.ok ? R3.pick(e) : pick2d(e); }
function bindView(el) {
  el.addEventListener('pointerdown', e => { if (e.button != 0) return; const p = pickAt(e); if (!p) return; drag = true; lastCell = -1; act(p.x, p.y); lastCell = ti(p.x, p.y); });
  el.addEventListener('pointermove', e => {
    const p = pickAt(e); V.hov = p;
    if (p && drag && V.tool != 'inspect' && V.tool != 'move' && p.x >= 0 && p.y >= 0 && p.x < W && p.y < H && ti(p.x, p.y) != lastCell) { lastCell = ti(p.x, p.y); act(p.x, p.y); }
    hoverInfo(p);
  });
  el.addEventListener('pointerleave', () => { V.hov = null; });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('pointerup', () => { drag = false; lastCell = -1; setTimeout(() => pdown = false, 0); });
$('#panel').addEventListener('pointerdown', () => { pdown = true; });
function hoverInfo(p) {
  const el = $('#hoverInfo'); if (!p || p.x < 0 || p.y < 0 || p.x >= W || p.y >= H) { el.textContent = ''; return; }
  const i = ti(p.x, p.y), t = S.tiles[i], o = t.o;
  if (!inU(p.x, p.y)) { el.innerHTML = `Ô (${p.x + 1},${p.y + 1}) chưa thuê.`; return; }
  let s = `Ô <b>(${p.x + 1},${p.y + 1})</b>`;
  if (isAir(i)) s += ` · khí <b class="${tcls(S.T[i])}">${S.T[i].toFixed(1)}°C</b>`;
  if (t.f != 'solid') s += ` · sàn ${t.f == 'perf' ? 'đục lỗ' : 'lưới'} cấp ${Math.round(t.cfm || 0)} CFM`;
  if (o) s += ` · <b>${B[o.k].n}</b>` + (o.k == 'rack' ? ` · ${o.srv.length} server · ${kw(o.kw)} · gió vào ${o.inlet != null ? o.inlet.toFixed(1) + '°C' : '–'}` : B[o.k].cap ? ` · khí hồi ${o.ret != null ? o.ret.toFixed(1) + '°C' : '–'}` : '');
  if (t.roof) s += ' · có mái che'; if (t.ret) s += ' · có cửa hồi trần';
  el.innerHTML = s;
}

/* ---------- nút & phím ---------- */
$('#pal').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (!b) return; V.tool = b.dataset.tool; V.carry = null; renderPal(); });
$('#speed').addEventListener('click', e => { const b = e.target.closest('[data-sp]'); if (b) { speed = +b.dataset.sp; renderTop(); } });
$('#modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
function setMode(m) { V.mode = m; document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode == m)); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderPanel(true); } });
function setView(v) {
  if (v == '3d' && !R3.ok) { if (R3.failed) toast('Không tải được three.js (cần internet) — dùng mặt bằng 2D'); v = '2d'; }
  V.view = v; $('#v3').style.display = v == '3d' ? 'block' : 'none'; $('#cv').style.display = v == '2d' ? 'block' : 'none';
  $('#v3btn').classList.toggle('on', v == '3d'); $('#v2btn').classList.toggle('on', v == '2d');
}
$('#v3btn').onclick = () => setView('3d'); $('#v2btn').onclick = () => setView('2d');

const PANEL_ACT = {
  rot: () => rotate(V.sel), grab: () => { V.tool = 'move'; V.carry = carryAt(V.sel); renderPal(); }, reset: () => resetTrip(V.sel), blank: () => buyBlank(V.sel), sell: () => { const e = sellAt(V.sel); if (!e) V.sel = -1; return e; },
  add: () => addServer(V.sel, +$('#addD').value), rm: b => removeServer(V.sel, +b.dataset.n), colo: () => assignColo(V.sel, +$('#coloK').value),
  uncolo: () => { S.tiles[V.sel].o.colo = 0; },
  acc: b => accept(+b.dataset.id), goFac: () => { tab = 'fac'; }, dec: b => { S.off = S.off.filter(o => o.id != +b.dataset.id); },
  cancel: b => { const k = S.con.find(c => c.id == +b.dataset.id); modal(`<h2>Huỷ hợp đồng ${esc(k.name)}?</h2><p>Phải bồi thường 15% giá trị phần còn lại và mất uy tín.</p>`, [['Giữ lại', '', () => { }], ['Huỷ hợp đồng', 'bad', () => { finish(k, true); refresh(true); }]]); },
  eco: () => { S.ops.eco = !S.ops.eco; },
  util: () => { const n = UTIL[S.fac.util + 1]; const e = pay(n.$); if (!e) { S.fac.util++; log(`Nâng đường điện lên ${n.kw} kW`, 'good'); } return e; },
  'ups+': () => { const e = pay(UPSM.$); if (!e) S.fac.ups++; return e; }, 'ups-': () => { S.fac.ups--; S.money += UPSM.$ * 0.5; },
  'gen+': () => { const e = pay(GEN.$); if (!e) S.fac.gen++; return e; }, 'gen-': () => { S.fac.gen--; S.money += GEN.$ * 0.5; },
  'chill+': () => { const e = pay(CHILL.$); if (!e) S.fac.chill++; return e; }, 'chill-': () => { S.fac.chill--; S.money += CHILL.$ * 0.5; if (!S.fac.chill) S.fac.econ = false; },
  econ: () => { const e = pay(ECON$); if (!e) S.fac.econ = true; return e; }, dcim: () => { const e = pay(DCIM$); if (!e) S.fac.dcim = true; return e; },
  'isp+': () => { S.fac.isp.push(0); }, 'isp-': () => { S.fac.isp.length = 1; },
  'tech+': () => { const e = pay(TECH.$); if (!e) S.techs++; return e; }, 'tech-': () => { S.techs--; },
  expand: () => expand(),
  'loan+': () => { S.loan += LOAN.step; S.money += LOAN.step; }, 'loan-': () => { S.loan -= LOAN.step; S.money -= LOAN.step; },
  save: () => { save(); toast('Đã lưu'); },
  new: () => modal('<h2>Bắt đầu ván mới?</h2><p>Ván hiện tại sẽ bị xoá.</p>', [['Huỷ', '', () => { }], ['Ván mới', 'bad', () => { newGame(); V.sel = -1; dz = null; save(); renderPal(); refresh(true); if (R3.ok) R3.focus(); }]]),
  dzNew: () => { const id = S.nid++; S.designs.push({ ...dz, id, name: dz.name || 'Mẫu ' + id }); dzEdit = id; toast('Đã lưu mẫu ' + dz.name); },
  dzSave: () => { const d = S.designs.find(d => d.id == dzEdit); if (d) Object.assign(d, dz); toast('Đã cập nhật mẫu'); },
  dzLoad: b => { const { id, ...d } = S.designs.find(d => d.id == +b.dataset.id); dz = { ...d }; dzEdit = id; },
  dzDel: b => { S.designs = S.designs.filter(d => d.id != +b.dataset.id); if (dzEdit == +b.dataset.id) dzEdit = 0; },
};
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b || b.disabled) return;
  const r = PANEL_ACT[b.dataset.a](b); if (typeof r == 'string') toast(r); else sfx('click'); refresh(true);
});
$('#panel').addEventListener('change', e => {
  const el = e.target;
  if (el.id == 'addD') { addSel = +el.value; return; }
  if (el.dataset.a == 'pdu') { toast(setPDU(V.sel, el.value)); refresh(true); }
  else if (el.dataset.a == 'tor') { toast(setTOR(V.sel, el.value)); refresh(true); }
  else if (el.dataset.isp != null) { S.fac.isp[+el.dataset.isp] = +el.value; refresh(true); }
  else if (el.dataset.dz) { const f = el.dataset.dz; if (f == 'name') return; dz[f] = f == 'red' ? el.value == '1' : el.type == 'number' ? Math.max(0, Math.round(+el.value || 0)) : el.value; renderPanel(true); }
  else if (el.dataset.op) { el.blur(); refresh(true); }
});
$('#panel').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.dz == 'name') dz.name = el.value.slice(0, 24);
  if (el.dataset.op) { S.ops[el.dataset.op] = +el.value; const l = $(el.dataset.op == 'set' ? '#lSet' : '#lFan'); if (l) l.textContent = el.value + (el.dataset.op == 'set' ? '°C' : '%'); }
});
addEventListener('keydown', e => {
  if (['INPUT', 'SELECT'].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k == ' ') { e.preventDefault(); speed = speed ? 0 : 1; renderTop(); }
  else if (k == 'r') { if (V.carry) { if (V.carry.dir != null) { V.carry.dir = (V.carry.dir + 1) % 4; renderPal(); } } else if (B[V.tool] && B[V.tool].dir) { V.dir = (V.dir + 1) % 4; renderPal(); } else if (V.sel >= 0) { rotate(V.sel); renderPanel(true); } }
  else if (k == 'escape') { V.carry = null; V.tool = 'inspect'; V.sel = -1; renderPal(); renderPanel(true); }
  else if (k == 'delete' && V.sel >= 0) { toast(PANEL_ACT.sell()); refresh(true); }
  else if (k == 'v') setView(V.view == '3d' ? '2d' : '3d');
  else if (k == 'm') { auSetOn(!AU.on); renderSnd(); }
  else if ('12345'.includes(k) && k) setMode(['normal', 'heat', 'flow', 'power', 'net'][+k - 1]);
});

/* ---------- vòng lặp ---------- */
function frame(ts) {
  const dt = Math.min(250, ts - (last || ts)); last = ts; acc += dt * speed;
  let n = 0; while (acc >= TICK_MS && n < 16) { tick(); acc -= TICK_MS; n++; dirty = true; } if (n >= 16) acc = 0;
  if (S.over && !frame.over) { frame.over = true; speed = 0; modal(`<h2>Phá sản</h2><p>Công ty nợ quá $40,000 sau ${dayOf(S.t)} ngày. Data center đóng cửa.</p>`, [['Chơi lại', 'pri', () => { frame.over = false; newGame(); save(); speed = 1; refresh(true); if (R3.ok) R3.focus(); }]]); }
  if (ts - uiT > 250) { uiT = ts; if (dirty) { dirty = false; refresh(false); } auLog(); auUpdate(speed == 0 || S.over); if (GAME.onTick) GAME.onTick(); }
  if (V.view == '3d' && R3.ok) R3.frame(ts, V); else draw2d(ts, V);
  requestAnimationFrame(frame);
}
if (!load()) newGame();
tick();
init2d($('#cv')); bindView($('#cv'));
function renderSnd() { $('#sndBtn').textContent = 'Âm thanh: ' + (AU.on ? 'bật' : 'tắt'); $('#sndBtn').classList.toggle('on', AU.on); $('#sndVol').value = AU.vol; }
$('#sndBtn').onclick = () => { auInit(); auSetOn(!AU.on); renderSnd(); };
$('#sndVol').oninput = e => { auInit(); auSetVol(+e.target.value); };
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, auInit, { capture: true });
renderSnd();
renderPal(); setMode('normal'); setView('2d'); refresh(true);
setInterval(save, 20000); addEventListener('beforeunload', save);
window.GAME = { V, get speed() { return speed; }, set speed(v) { speed = v; renderTop(); }, get tab() { return tab; }, setTab(t) { tab = t; renderPanel(true); },
  refresh, setMode, setView, renderPal, modal, toast, onTick: null, newGame() { newGame(); V.sel = -1; V.hint = -1; dz = null; renderPal(); refresh(true); if (R3.ok) R3.focus(); } };
requestAnimationFrame(frame);
init3d($('#v3')).then(ok => { $('#loading').style.display = 'none'; if (ok) { bindView(R3.dom); setView('3d'); } else toast('Không tải được three.js — đang dùng mặt bằng 2D'); });
}
