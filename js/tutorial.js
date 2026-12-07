'use strict';
/* Hướng dẫn tân thủ: màn giới thiệu, hướng dẫn tương tác từng bước, và cẩm nang tra cứu. */
{
const INTRO_KEY = 'coldaisle-intro';
const $ = s => document.querySelector(s);
const ov = document.createElement('div'); ov.id = 'ov'; ov.innerHTML = '<div class="obox" id="obox"></div>'; document.body.appendChild(ov);
const coach = document.createElement('div'); coach.id = 'coach'; document.body.appendChild(coach);
function openOv(html, wide) { $('#obox').className = 'obox' + (wide ? ' wide' : '') + (wide == 'hb' ? ' hb' : ''); $('#obox').innerHTML = html; ov.style.display = 'grid'; }
function closeOv() { ov.style.display = 'none'; }

/* ---------- hình minh hoạ ---------- */
const svgRacks = `<svg viewBox="0 0 420 170" class="ill">
  <rect x="0" y="140" width="420" height="30" fill="#1d232c"/>${[0, 1, 2, 3].map(k => `<g transform="translate(${70 + k * 72},20)"><rect width="56" height="120" rx="4" fill="#2a313c"/><rect x="4" y="4" width="48" height="112" fill="#0c0f14"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map(r => `<rect x="7" y="${10 + r * 13}" width="42" height="10" fill="#6d7886"/><circle cx="43" cy="${15 + r * 13}" r="2" fill="${(r + k) % 5 ? '#5ff0a8' : '#ffb02e'}"/>`).join('')}
  <rect x="0" y="116" width="56" height="4" fill="#5fc8ff"/></g>`).join('')}</svg>`;
const svgAisle = `<svg viewBox="0 0 440 210" class="ill">
  <defs><marker id="ab" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5fc8ff"/></marker><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff6a4a"/></marker></defs>
  <rect x="0" y="160" width="440" height="34" fill="#16324a"/><text x="300" y="183">Sàn nâng: khí lạnh đi bên dưới</text>
  <rect x="0" y="156" width="440" height="4" fill="#3a414c"/><rect x="196" y="156" width="48" height="4" fill="#5fc8ff"/>
  <rect x="18" y="56" width="56" height="100" rx="4" fill="#d9e2ea"/><text x="26" y="108" style="fill:#20364a">CRAC</text>
  <path d="M46 156 V178 H210" stroke="#5fc8ff" stroke-width="4" fill="none" marker-end="url(#ab)"/>
  <rect x="140" y="50" width="52" height="106" rx="3" fill="#2a313c"/><rect x="188" y="50" width="4" height="106" fill="#5fc8ff"/><rect x="140" y="50" width="4" height="106" fill="#ff6a4a"/>
  <rect x="248" y="50" width="52" height="106" rx="3" fill="#2a313c"/><rect x="248" y="50" width="4" height="106" fill="#5fc8ff"/><rect x="296" y="50" width="4" height="106" fill="#ff6a4a"/>
  <path d="M220 152 V80" stroke="#5fc8ff" stroke-width="4" marker-end="url(#ab)"/><path d="M212 100 H196" stroke="#5fc8ff" stroke-width="3" marker-end="url(#ab)"/><path d="M228 100 H244" stroke="#5fc8ff" stroke-width="3" marker-end="url(#ab)"/>
  <path d="M136 100 H104 Q90 100 90 70 V40" stroke="#ff6a4a" stroke-width="4" fill="none" marker-end="url(#ar)"/><path d="M304 100 H360 Q380 100 380 60 Q380 26 250 26 H60 Q48 26 48 50" stroke="#ff6a4a" stroke-width="4" fill="none" marker-end="url(#ar)"/>
  <text x="196" y="44" style="fill:#5fc8ff">Lối lạnh</text><text x="95" y="150" style="fill:#ff6a4a">Lối nóng</text><text x="320" y="150" style="fill:#ff6a4a">Lối nóng</text></svg>`;
const box = (x, y, w, t, c) => `<rect x="${x}" y="${y}" width="${w}" height="40" rx="6" fill="#232b36" stroke="${c}"/><text x="${x + w / 2}" y="${y + 25}" text-anchor="middle" style="fill:#e6edf3;font-size:12px">${t}</text>`;
const ar = (x1, y1, x2, y2, c) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="3" marker-end="url(#a${c == '#ffcf5a' ? 'y' : 'b'})"/>`;
const defs = `<defs><marker id="ay" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffcf5a"/></marker><marker id="ab" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5fc8ff"/></marker></defs>`;
const svgPower = `<svg viewBox="0 0 440 150" class="ill">${defs}${box(4, 20, 88, 'Lưới điện', '#ffcf5a')}${ar(94, 40, 118, 40, '#ffcf5a')}${box(120, 20, 84, 'UPS', '#ffcf5a')}${ar(206, 40, 230, 40, '#ffcf5a')}${box(232, 20, 84, 'PDU rack', '#ffcf5a')}${ar(318, 40, 342, 40, '#ffcf5a')}${box(344, 20, 92, 'Server (PSU)', '#5ff0a8')}
  ${box(120, 96, 84, 'Máy phát', '#ff6a4a')}${ar(162, 94, 162, 64, '#ffcf5a')}<text x="214" y="112">Khởi động sau ~10 phút</text><text x="214" y="128">UPS gánh trong lúc chờ</text></svg>`;
const svgNet = `<svg viewBox="0 0 440 110" class="ill">${defs}${box(4, 34, 96, 'Internet (ISP)', '#5fc8ff')}${ar(102, 54, 126, 54, '#5fc8ff')}${box(128, 34, 96, 'Core router', '#ffcf5a')}${ar(226, 54, 250, 54, '#5fc8ff')}${box(252, 34, 86, 'Switch ToR', '#5fc8ff')}${ar(340, 54, 360, 54, '#5fc8ff')}${box(362, 34, 74, 'Server', '#5ff0a8')}
  <text x="128" y="96">≤ 10 ô, 24 cổng</text><text x="252" y="96">1 cái / rack</text><text x="4" y="96">gói băng thông</text></svg>`;
const svgPue = `<svg viewBox="0 0 440 110" class="ill"><text x="0" y="16">PUE 2.0 — lãng phí</text><rect x="0" y="22" width="200" height="22" fill="#5ff0a8"/><rect x="200" y="22" width="200" height="22" fill="#5fc8ff"/>
  <text x="0" y="70">PUE 1.3 — nhà nghề</text><rect x="0" y="76" width="200" height="22" fill="#5ff0a8"/><rect x="200" y="76" width="60" height="22" fill="#5fc8ff"/>
  <text x="70" y="38" style="fill:#0c0f14">Điện IT</text><text x="250" y="38" style="fill:#0c0f14">Làm mát, tổn hao</text></svg>`;
const svgSla = `<svg viewBox="0 0 440 120" class="ill"><rect x="0" y="6" width="440" height="108" rx="10" fill="#151a21" stroke="#2a323e"/>
  <text x="16" y="32" style="fill:#e6edf3;font-size:14px">Ngân hàng Sông Xanh · CSDL tài chính</text><text x="16" y="54">Cần 256 vCPU · 2048 GB RAM · 20 TB · SLA 99.95% · Tier III</text>
  <rect x="16" y="70" width="300" height="10" rx="5" fill="#262e39"/><rect x="16" y="70" width="298" height="10" rx="5" fill="#5ff0a8"/><text x="326" y="80" style="fill:#5ff0a8">99.97% ✓</text>
  <text x="16" y="102">Thiếu tài nguyên, sập điện, quá nhiệt → khả dụng giảm → hoàn phí, mất uy tín</text></svg>`;

const SLIDES = [
  { t: 'Chào mừng tới Cold Aisle', p: svgRacks, b: ['Bạn là giám đốc vận hành một data center mới mở.', 'Bạn mua tủ rack, lắp server, giữ cho chúng <b>mát</b>, có <b>điện</b>, có <b>mạng</b>, rồi bán tài nguyên cho khách hàng.', 'Thành công là: lãi đều, uy tín cao, PUE thấp, đạt Tier cao. Phá sản khi nợ quá $40,000.'] },
  { t: 'Nhiệt là kẻ thù số một', p: svgAisle, b: ['Server hút khí ở <b style="color:#5fc8ff">mặt trước</b> (vạch xanh) và thổi khí nóng ra <b style="color:#ff6a4a">mặt sau</b> (vạch đỏ).', 'Xếp hai dãy rack quay mặt vào nhau tạo <b>lối lạnh</b>, đặt <b>sàn đục lỗ</b> ở đó để khí lạnh từ máy lạnh bốc lên.', 'Mặt hút của máy lạnh quay về <b>lối nóng</b>. Gió vào server nên ở 18–27°C; trên 32°C máy giảm xung, trên 45°C tự tắt, nóng thì hay hỏng.'] },
  { t: 'Điện: từ lưới đến từng server', p: svgPower, b: ['Mỗi rack có một <b>PDU</b> với giới hạn kW; vượt là <b>nhảy cầu dao</b>, cả rack tắt. Xem "công suất đỉnh" trước khi lắp thêm.', 'Đường điện lưới có hạn mức; quá tải thì mọi thứ chạy yếu đi.', '<b>UPS</b> giữ tải IT khi mất điện; <b>máy phát</b> gánh cả trạm sau 10 phút. Không có thì sập.'] },
  { t: 'Mạng: không có switch, server vô dụng', p: svgNet, b: ['Mỗi rack cần một <b>switch ToR</b> (lắp ở tab Chi tiết của rack).', 'Rack phải nằm trong <b>10 ô</b> (đếm ngang + dọc) của một <b>core router</b> còn cổng trống.', 'Tổng băng thông bị giới hạn bởi <b>gói internet</b>; thêm đường thứ hai để dự phòng.'] },
  { t: 'Khách hàng, SLA và uy tín', p: svgSla, b: ['Khách gửi lời mời: cần bao nhiêu vCPU, RAM, TB, GPU, băng thông; trả bao nhiêu mỗi giờ; cam kết <b>SLA</b> bao nhiêu %.', 'Hợp đồng ký trước được cấp tài nguyên trước. Nhận quá sức sẽ trượt SLA.', 'Hoàn thành tốt → <b>uy tín</b> tăng → mở khoá thiết bị mạnh hơn và khách lớn hơn (GPU, ngân hàng, colocation).'] },
  { t: 'PUE và Tier — thước đo nhà nghề', p: svgPue, b: ['<b>PUE</b> = tổng điện ÷ điện IT. Quạt, máy nén, tổn hao UPS đều làm PUE tăng và hoá đơn điện phình to.', 'Hạ tốc độ quạt, tăng nhiệt độ khí cấp, cách ly lối đi, dùng chiller + economizer để giảm PUE.', '<b>Tier</b> đo độ dự phòng: Tier II có UPS + máy phát; Tier III cần N+1 cho UPS, máy phát, làm mát và hai đường internet.'] },
];
function showIntro(k = 0) {
  GAME.speed = 0; const s = SLIDES[k], last = k == SLIDES.length - 1;
  openOv(`<div class="ohead"><span class="mu">${k + 1} / ${SLIDES.length}</span><button data-o="skip" class="lnk">Bỏ qua</button></div>
    <h2>${s.t}</h2><div class="opic">${s.p}</div><ul>${s.b.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="dots">${SLIDES.map((_, j) => `<i class="${j == k ? 'on' : ''}"></i>`).join('')}</div>
    <div class="act">${k ? '<button data-o="prev">Trước</button>' : ''}${last ? '<button data-o="play">Vào chơi luôn</button><button class="pri" data-o="tut">Hướng dẫn từng bước (nên chọn)</button>' : '<button class="pri" data-o="next">Tiếp</button>'}</div>`, true);
  $('#obox').onclick = e => {
    const a = e.target.closest('[data-o]')?.dataset.o; if (!a) return;
    if (a == 'next') showIntro(k + 1); else if (a == 'prev') showIntro(k - 1);
    else if (a == 'tut') { closeOv(); startTut(); }
    else if (a == 'play' || a == 'skip') { closeOv(); markSeen(); GAME.speed = 1; }
  };
  showIntro.k = k;
}
function markSeen() { try { localStorage.setItem(INTRO_KEY, '1'); } catch (e) { } }

/* ---------- hướng dẫn tương tác ---------- */
const R = (x, y) => S.tiles[ti(x, y)].o;
const STEPS = [
  { t: 'Điều khiển camera', d: 'Trong khung 3D: <b>giữ chuột phải và kéo</b> để xoay, <b>cuộn chuột</b> để phóng to/thu nhỏ, <b>giữ chuột giữa</b> (hoặc phím mũi tên) để di chuyển. Phím <b>V</b> chuyển sang mặt bằng 2D nhìn từ trên xuống.', hl: '#view', next: true },
  { t: 'Xem một rack', d: 'Chọn công cụ <b>Chọn / xem</b> rồi bấm vào tủ rack được đánh dấu — nó đã có 6 server đang chạy.', hl: '[data-tool="inspect"]', tile: () => ti(4, 4), ok: () => GAME.V.sel == ti(4, 4) },
  { t: 'Đọc bảng Chi tiết', d: 'Bảng bên phải cho biết <b>gió vào</b> (lý tưởng 18–27°C), <b>gió ra</b>, công suất so với <b>PDU</b>, số U đã dùng và danh sách server. Đèn LED xanh là chạy tốt, vàng là nóng, đỏ là hỏng.', hl: '#panel', next: true },
  { t: 'Nhận khách hàng đầu tiên', d: 'Mở tab <b>Khách hàng</b> và bấm <b>Nhận</b> ở lời mời của Shop Lá Chuối. Họ trả tiền mỗi giờ khi bạn đáp ứng đủ vCPU, RAM và băng thông.', hl: () => GAME.tab == 'cus' ? '[data-a="acc"]' : '[data-tab="cus"]', ok: () => S.con.length > 0 },
  { t: 'Lắp switch cho rack trống', d: 'Bấm vào rack trống được đánh dấu. Ở tab <b>Chi tiết</b>, mục <b>Switch ToR</b> chọn "ToR 48×10G". Không có switch, server không lên mạng.', tile: () => ti(6, 4), hl: () => GAME.V.sel == ti(6, 4) ? '[data-a="tor"]' : '[data-tool="inspect"]', ok: () => R(6, 4)?.tor },
  { t: 'Lắp server', d: 'Vẫn ở rack đó: chọn mẫu <b>Compute 2U</b> trong ô "Lắp server" rồi bấm <b>Mua & lắp</b> hai lần. Mỗi máy 2U, 128 vCPU.', tile: () => ti(6, 4), hl: () => GAME.V.sel == ti(6, 4) ? '#addD' : '[data-tool="inspect"]', ok: () => (R(6, 4)?.srv.length || 0) >= 2 },
  { t: 'Bản đồ nhiệt', d: 'Bấm chế độ <b>Nhiệt</b> (phím 2). Lối lạnh trước mặt rack màu xanh, lối nóng sau lưng ấm hơn. Mỗi rack hiện nhiệt độ gió vào ở mặt trước.', hl: '[data-mode="heat"]', ok: () => GAME.V.mode == 'heat' },
  { t: 'Nối dài dãy rack', d: 'Chọn <b>Tủ rack 42U</b>. Xem dòng "Hướng mặt trước" phía trên khung nhìn — nhấn <b>R</b> tới khi là <b>Nam</b> (cùng hướng dãy cũ), rồi bấm vào ô được đánh dấu.', hl: '[data-tool="rack"]', tile: () => ti(8, 4),
    ok: () => R(8, 4)?.k == 'rack' && R(8, 4).dir == 2, warn: () => R(8, 4)?.k == 'rack' && R(8, 4).dir != 2 ? 'Rack đang quay sai hướng: chọn "Chọn / xem", bấm vào nó rồi bấm "Xoay" tới khi mặt trước là Nam.' : '' },
  { t: 'Cấp khí lạnh cho rack mới', d: 'Chọn <b>Sàn đục lỗ 25%</b> và đặt ở ô được đánh dấu — ngay trước mặt rack mới, trong lối lạnh. Không có nó, rack sẽ hút khí nóng của phòng.', hl: '[data-tool="perf"]', tile: () => ti(8, 5), ok: () => S.tiles[ti(8, 5)].f != 'solid' },
  { t: 'Nhìn luồng gió', d: 'Bấm <b>Luồng gió</b> (phím 3). Hạt xanh bốc lên từ sàn đục lỗ, hạt cam/đỏ là khí nóng phả ra sau rack, máy lạnh hút khí nóng về để làm lạnh lại.', hl: '[data-mode="flow"]', ok: () => GAME.V.mode == 'flow' },
  { t: 'Tự thiết kế server', d: 'Mở tab <b>Server</b>. Thử đổi CPU, số thanh RAM hoặc bộ nguồn — bảng Thông số và dòng lỗi cấu hình cập nhật ngay. Đặt tên rồi bấm <b>Lưu thành mẫu mới</b>.', hl: () => GAME.tab == 'srv' ? '[data-a="dzNew"]' : '[data-tab="srv"]', ok: () => S.designs.length > PRESETS.length },
  { t: 'Tối ưu điện năng', d: 'Mở tab <b>Hạ tầng</b>, kéo <b>Tốc độ quạt</b> xuống 60% hoặc thấp hơn và xem PUE. Điện quạt tỉ lệ lập phương tốc độ — giảm một chút tiết kiệm rất nhiều, miễn gió vào vẫn dưới 27°C.', hl: () => GAME.tab == 'fac' ? '[data-op="fan"]' : '[data-tab="fac"]', ok: () => S.ops.fan <= 60 },
  { t: 'Cho thời gian trôi', d: 'Bấm <b>4×</b> để tăng tốc. Theo dõi <b>Lãi/giờ</b>, <b>PUE</b>, <b>Gió vào nóng nhất</b> trên thanh trên cùng. Khi có sự cố, dải cảnh báo đỏ hiện ra và còi kêu.', hl: '#speed', ok: () => GAME.speed >= 4 },
  { t: 'Hoàn thành!', d: 'Bạn đã nắm cơ bản và được thưởng <b>$5,000</b>. Từ giờ sự cố ngẫu nhiên (mất điện, hỏng máy, nắng nóng) sẽ xảy ra. Mở <b>Cẩm nang</b> (phím ?) bất cứ lúc nào để tra từng công cụ. Chúc vận hành suôn sẻ!', next: 'Bắt đầu chơi', final: true },
];
let step = -1;
function startTut() {
  GAME.newGame(); S.tut = 1; S.money = 60000; GAME.speed = 1; GAME.setTab('sel'); GAME.setMode('normal'); GAME.V.tool = 'inspect'; GAME.renderPal();
  step = 0; renderCoach();
}
function endTut(done) {
  if (S) { S.tut = 0; if (done) { S.money += 5000; log('Hoàn thành hướng dẫn tân thủ: thưởng $5,000', 'good'); } }
  step = -1; GAME.V.hint = -1; coach.style.display = 'none'; clearHL(); markSeen(); GAME.refresh(true);
}
function clearHL() { document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl')); }
function renderCoach() {
  const s = STEPS[step]; coach.style.display = 'block';
  coach.innerHTML = `<div class="ohead"><b class="mu">Hướng dẫn · bước ${step + 1}/${STEPS.length}</b><button class="lnk" data-c="quit">Thoát hướng dẫn</button></div>
    <h3>${s.t}</h3><p>${s.d}</p><p class="warnt" id="cwarn"></p><div class="pbar2"><i style="width:${step / (STEPS.length - 1) * 100}%"></i></div>
    <div class="act">${step ? '<button data-c="back">Lùi</button>' : ''}${s.next ? `<button class="pri" data-c="next">${s.next === true ? 'Hiểu rồi, tiếp' : s.next}</button>` : '<span class="mu" style="align-self:center">Làm theo để sang bước tiếp…</span>'}</div>`;
  tutTick();
}
coach.addEventListener('click', e => {
  const a = e.target.closest('[data-c]')?.dataset.c; if (!a) return;
  if (a == 'quit') { GAME.modal('<h2>Thoát hướng dẫn?</h2><p>Bạn sẽ tiếp tục chơi ván này, sự cố ngẫu nhiên được bật lại. Có thể mở lại hướng dẫn trong Cẩm nang.</p>', [['Ở lại', '', () => { }], ['Thoát', 'bad', () => endTut(false)]]); }
  if (a == 'back') { step--; renderCoach(); }
  if (a == 'next') { if (STEPS[step].final) endTut(true); else { step++; renderCoach(); } }
});
function tutTick() {
  if (step < 0) return; const s = STEPS[step];
  if (s.ok && s.ok()) { if (STEPS[step + 1]) { step++; renderCoach(); return; } }
  GAME.V.hint = s.tile ? s.tile() : -1;
  clearHL(); const sel = typeof s.hl == 'function' ? s.hl() : s.hl; if (sel) document.querySelectorAll(sel).forEach(e => e.classList.add('tut-hl'));
  const w = $('#cwarn'); if (w) w.textContent = s.warn ? s.warn() : '';
}
GAME.onTick = tutTick;

/* ---------- cẩm nang ---------- */
function icon(k) {
  const c = document.createElement('canvas'); c.width = c.height = 68; const g = c.getContext('2d'); g.scale(2, 2);
  g.fillStyle = '#20272f'; g.fillRect(0, 0, TS, TS);
  if (k == 'perf') { g.fillStyle = '#34536a'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) g.fillRect(6 + a * 7, 6 + b * 7, 3, 3); }
  else if (k == 'grate') { g.fillStyle = '#3d6680'; for (let a = 0; a < 6; a++) g.fillRect(5, 5 + a * 4.5, TS - 10, 2); }
  else if (k == 'ret') { g.strokeStyle = '#ffb02e'; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.strokeRect(4, 4, TS - 8, TS - 8); g.fillStyle = 'rgba(255,176,46,.6)'; for (let a = 0; a < 3; a++) g.fillRect(8, 10 + a * 6, TS - 16, 2); }
  else if (k == 'roof') { g.fillStyle = 'rgba(220,235,255,.18)'; g.fillRect(0, 0, TS, TS); g.strokeStyle = 'rgba(220,235,255,.5)'; for (let a = -TS; a < TS; a += 7) { g.beginPath(); g.moveTo(Math.max(0, a), Math.max(0, -a)); g.lineTo(Math.min(TS, a + TS), Math.min(TS, TS - a)); g.stroke(); } }
  else if (k == 'move') { g.strokeStyle = '#ffcf5a'; g.fillStyle = '#ffcf5a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(17, 7); g.lineTo(17, 27); g.moveTo(7, 17); g.lineTo(27, 17); g.stroke(); for (const [x, y, a] of [[17, 4, 0], [30, 17, 1], [17, 30, 2], [4, 17, 3]]) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(-4, 5); g.lineTo(4, 5); g.fill(); g.restore(); } }
  else if (k == 'inspect') { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(5, 5, TS - 10, TS - 10); }
  else if (k == 'sell') { g.strokeStyle = '#ff4a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(9, 9); g.lineTo(TS - 9, TS - 9); g.moveTo(TS - 9, 9); g.lineTo(9, TS - 9); g.stroke(); }
  else drawObj(g, { k, dir: 2, srv: Array.from({ length: 8 }, () => ({ on: true })), pdu: 'p5', tor: 't10', core: 1, inlet: 22, on: false }, 0, 0, 0, false);
  return c.toDataURL();
}
const TIPS = {
  move: 'Bấm vật muốn dời để nhấc lên (ô cũ có viền vàng), rồi bấm ô mới để đặt. Đang cầm thì nhấn R để xoay, Esc để huỷ. Miễn phí; rack giữ nguyên server, PDU, switch và khách colo. Dời được cả tấm sàn, mái che, cửa hồi trần. Hoặc chọn thiết bị rồi bấm nút Di chuyển ở tab Chi tiết.',
  inspect: 'Bấm vào bất kỳ ô nào — rack, máy lạnh, sàn — để xem số liệu và các nút thao tác ở tab Chi tiết. Phím Esc quay về công cụ này.',
  sell: 'Kéo chuột để bán nhiều ô. Hoàn 50% (server 40%). Gỡ theo thứ tự: thiết bị → mái/cửa hồi → tấm sàn. Rack đang cho thuê colo phải thu hồi trước.',
  rack: 'Nhấn R để xoay trước khi đặt. Hai dãy quay mặt vào nhau tạo lối lạnh. Rack mới trống: chọn nó để lắp PDU, switch ToR, server và tấm che.',
  core: 'Rack phải cách core ≤ 10 ô (đếm ngang + dọc). 24 cổng = 24 rack. Core hỏng thì mọi rack nối vào mất mạng — trạm lớn nên có 2 core.',
  crac: 'Mặt hút (vạch đỏ) quay về lối nóng. Khí lạnh xuống sàn nâng và thoát lên ở mọi tấm đục lỗ. Tự có máy nén, không cần chiller, nhưng tốn điện hơn.',
  crah: 'Gấp 3 công suất CRAC, hiệu quả hơn, nhưng cần chiller (tab Hạ tầng, 200 kW mỗi chiller). Kết hợp economizer để làm mát gần như miễn phí khi trời mát.',
  inrow: 'Đặt ngay trong dãy, mặt trước cùng hướng với rack. Hút thẳng khí nóng phía sau và thổi lạnh ra trước — dành cho rack GPU 15–30 kW.',
  perf: 'Đặt ở lối lạnh ngay trước mặt rack. Gió của mọi máy lạnh chia đều cho tất cả tấm — đặt thừa ở chỗ không có rack là phí khí lạnh.',
  grate: 'Cho gió gấp 2.2 lần tấm đục lỗ. Dùng khi rack trước mặt trên ~7 kW (bảng Chi tiết báo "gió cần" lớn hơn "sàn cấp").',
  ret: 'Đặt trên lối nóng. Khí nóng được hút qua trần về máy lạnh; khí hồi càng nóng máy lạnh càng khoẻ.',
  roof: 'Phủ lên lối lạnh (hoặc lối nóng) để khí nóng không tràn qua nóc rack. Kết hợp với cửa cuối dãy để khép kín hoàn toàn.',
  door: 'Đặt ở hai đầu lối đi đã có mái, chặn khí nóng đi vòng qua đầu dãy.',
  wall: 'Chia khu vực, chặn khí nóng đi tắt sang khu khác.',
};
const HB = {
  tools: () => `<h2>Công cụ xây dựng</h2><div class="hbgrid">${['inspect', 'move', 'sell', ...Object.keys(B)].map(k => { const b = B[k]; return `<div class="hbitem"><img src="${icon(k)}" alt="" width="52" height="52"><div><h3>${b ? b.n : k == 'inspect' ? 'Chọn / xem' : k == 'move' ? 'Di chuyển' : 'Bán / tháo'} ${b ? `<span class="good">${fmt(b.$)}</span>` : ''}${b && b.rep ? ` <span class="mu">· uy tín ${b.rep}</span>` : ''}</h3>${b && b.d ? `<p>${b.d}.</p>` : ''}<p class="mu">${TIPS[k]}</p></div></div>`; }).join('')}</div>`,
  rack: () => `<h2>Bên trong tủ rack</h2>
    <h3>PDU — ổ điện của rack</h3><p>Giới hạn công suất cả rack: ${Object.values(PDU).map(p => p.n).join(', ')}. Vượt giới hạn là nhảy cầu dao, cả rack tắt cho tới khi bạn bấm "Bật lại cầu dao". Hãy so <b>công suất đỉnh</b> với PDU trước khi lắp thêm máy.</p>
    <h3>Switch ToR</h3><p>Chiếm 1U ở đỉnh rack. Không có hoặc hỏng thì cả rack mất mạng. Uplink giới hạn băng thông của rack (160 hoặc 800 Gbps).</p>
    <h3>Tấm che (blanking panel)</h3><p>Che các U trống. Không che thì khí nóng phía sau lọt ngược ra mặt trước, gió vào nóng thêm vài độ.</p>
    <h3>Server</h3><p>Tự thiết kế ở tab Server: khung 1U/2U/4U quyết định số CPU, khe RAM, khay ổ, GPU và số bộ nguồn. Nguồn phải dư 10% so với công suất tối đa. Nguồn dự phòng N+1 giúp máy sống sót khi một bộ nguồn hỏng. Chuẩn Titanium tốn tiền nhưng giảm điện hao.</p>
    <h3>Colocation</h3><p>Khách thuê nguyên rack trống và tự lắp máy. Bạn chỉ lo điện, mát (gió vào ≤ 27°C). Giao rack ở tab Chi tiết của một rack trống.</p>`,
  view: () => `<h2>Chế độ xem & phím tắt</h2>
    <table class="hbt"><tr><td>Chuột trái</td><td>Đặt / chọn / bán (kéo để đặt nhiều ô)</td></tr><tr><td>Chuột phải kéo</td><td>Xoay camera 3D</td></tr><tr><td>Cuộn chuột</td><td>Phóng to / thu nhỏ</td></tr><tr><td>Chuột giữa, phím mũi tên</td><td>Di chuyển camera</td></tr>
    <tr><td>R</td><td>Xoay hướng thiết bị sắp đặt, đang cầm, hoặc đang chọn</td></tr><tr><td>1 – 5</td><td>Lớp xem: Thường, Nhiệt, Luồng gió, Điện, Mạng</td></tr><tr><td>V</td><td>Đổi 3D ↔ mặt bằng 2D</td></tr>
    <tr><td>Space</td><td>Dừng / chạy</td></tr><tr><td>Delete</td><td>Bán thiết bị đang chọn</td></tr><tr><td>Esc</td><td>Về công cụ Chọn / xem</td></tr><tr><td>M</td><td>Bật / tắt âm thanh</td></tr><tr><td>?</td><td>Mở cẩm nang này</td></tr></table>
    <h3>Các lớp xem</h3><p><b>Nhiệt</b>: màu khí trên sàn và nhiệt độ gió vào mỗi rack. <b>Luồng gió</b>: khí lạnh bốc lên từ sàn, khí nóng phả ra sau rack, máy lạnh hút về. <b>Điện</b>: tải từng rack so với PDU (xanh/vàng/đỏ). <b>Mạng</b>: dây nối rack về core; vòng đỏ là rack chưa có mạng.</p>`,
  tabs: () => `<h2>Các tab bên phải</h2>
    <h3>Chi tiết</h3><p>Số liệu của ô đang chọn; với rack là nơi lắp PDU, ToR, server, tấm che và giao rack cho khách colo.</p>
    <h3>Server</h3><p>Thiết kế cấu hình máy, xem giá, công suất, doanh thu tối đa; lưu thành mẫu để mua.</p>
    <h3>Khách hàng</h3><p>Lời mời và hợp đồng đang chạy, mức đáp ứng hiện tại, khả dụng so với SLA, tài nguyên còn trống.</p>
    <h3>Hạ tầng</h3><p>Nhiệt độ khí cấp, tốc độ quạt, UPS eco; nâng đường điện, UPS, máy phát, chiller, economizer, internet, kỹ thuật viên, DCIM, thuê thêm mặt bằng; xem PUE từng khoản và điều kiện lên Tier.</p>
    <h3>Báo cáo</h3><p>Lãi lỗ theo giờ, biểu đồ tiền, PUE, tải IT theo ngày; vay ngân hàng; lưu và chơi ván mới.</p>`,
  terms: () => `<h2>Thuật ngữ</h2><table class="hbt">
    <tr><td>Gió vào (inlet)</td><td>Nhiệt độ khí server hút vào. Khuyến nghị 18–27°C; trên 32°C giảm 30% hiệu năng; trên 45°C tự tắt.</td></tr>
    <tr><td>CFM</td><td>Lưu lượng gió (feet khối/phút). Server cần ~${CFM_PER_KW} CFM mỗi kW. Sàn cấp ít hơn rack hút thì khí nóng bị hút ngược.</td></tr>
    <tr><td>PUE</td><td>Tổng điện ÷ điện IT. 1.0 là lý tưởng; 1.2–1.4 là tốt; trên 2 là lãng phí.</td></tr>
    <tr><td>COP</td><td>Hiệu suất máy làm lạnh: kW lạnh trên mỗi kW điện. Tăng khi đặt nhiệt độ khí cấp cao hơn, giảm khi trời nóng.</td></tr>
    <tr><td>SLA</td><td>Cam kết khả dụng với khách, ví dụ 99.9%. Trượt thì hoàn 10–50% phí và mất uy tín.</td></tr>
    <tr><td>N, N+1, 2N</td><td>Vừa đủ; dư một thiết bị dự phòng; gấp đôi toàn bộ.</td></tr>
    <tr><td>Tier I–IV</td><td>Cấp độ tin cậy: II có UPS + máy phát; III cần N+1 mọi thứ và 2 đường internet; IV cần 2N.</td></tr>
    <tr><td>Economizer</td><td>Làm mát bằng không khí ngoài trời khi trời mát hơn nhiệt độ khí cấp, giảm điện chiller tới 85%.</td></tr>
    <tr><td>Colocation</td><td>Cho khách thuê chỗ đặt máy, tính tiền theo kW.</td></tr></table>`,
  start: () => `<h2>Bắt đầu lại</h2><p>Xem lại phần giới thiệu, hoặc chơi hướng dẫn từng bước trên một ván mới (ván hiện tại sẽ bị thay thế).</p>
    <div class="act"><button data-h="intro">Xem lại giới thiệu</button><button class="pri" data-h="tut">Chơi hướng dẫn từng bước</button></div>`,
};
const HBN = [['tools', 'Công cụ xây dựng'], ['rack', 'Bên trong rack'], ['view', 'Xem & phím tắt'], ['tabs', 'Các tab'], ['terms', 'Thuật ngữ'], ['start', 'Hướng dẫn lại']];
let hbSec = 'tools', hbPrevSpeed = 1;
function openHB(sec = hbSec) {
  if (ov.style.display != 'grid') hbPrevSpeed = GAME.speed; GAME.speed = 0; hbSec = sec;
  openOv(`<div class="ohead"><h2 style="margin:0">Cẩm nang vận hành</h2><button data-h="close">Đóng (Esc)</button></div>
    <div class="hbx"><nav>${HBN.map(([k, n]) => `<button class="${k == sec ? 'on' : ''}" data-h="sec" data-s="${k}">${n}</button>`).join('')}</nav><div class="hbbody">${HB[sec]()}</div></div>`, 'hb');
  $('#obox').onclick = e => {
    const b = e.target.closest('[data-h]'); if (!b) return; const a = b.dataset.h;
    if (a == 'sec') openHB(b.dataset.s);
    else if (a == 'close') { closeOv(); GAME.speed = hbPrevSpeed; }
    else if (a == 'intro') showIntro(0);
    else if (a == 'tut') { closeOv(); startTut(); }
  };
}
addEventListener('keydown', e => {
  if (['INPUT', 'SELECT'].includes(e.target.tagName)) return;
  if (ov.style.display == 'grid') e.stopImmediatePropagation();
  if (e.key == '?' || e.key == 'F1') { e.preventDefault(); ov.style.display == 'grid' ? null : openHB(); }
  else if (e.key == 'Escape' && ov.style.display == 'grid' && $('#obox').classList.contains('hb')) { closeOv(); GAME.speed = hbPrevSpeed; }
  else if (ov.style.display == 'grid' && showIntro.k != null && !$('#obox').classList.contains('hb')) {
    if (e.key == 'ArrowRight' && showIntro.k < SLIDES.length - 1) showIntro(showIntro.k + 1);
    if (e.key == 'ArrowLeft' && showIntro.k > 0) showIntro(showIntro.k - 1);
  }
}, true);
$('#hbBtn').onclick = () => openHB();
let seen = false; try { seen = !!localStorage.getItem(INTRO_KEY); } catch (e) { }
if (!seen) showIntro(0);
}
