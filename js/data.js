'use strict';
/* Danh mục & hằng số của Cold Aisle. Mọi con số đều là số "game" đã nén thời gian. */
const W = 24, H = 16;          // lưới sàn (mỗi ô = 1 tấm sàn nâng 60 cm)
const TPH = 6;                 // 1 tick = 10 phút game
const SUB = 6;                 // bước con của mô phỏng khí mỗi tick
const HK = 0.22;               // °C tăng trên 1 ô khi nhận 1 kW trong 1 bước con
const DIFF = 0.16;             // hệ số khuếch tán khí giữa các ô
const CFM_PER_KW = 120;        // lưu lượng gió server cần cho mỗi kW
const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIRN = ['Bắc', 'Đông', 'Nam', 'Tây'];

/* ---- linh kiện server ---- */
const CH = {
  u1: { n: '1U', u: 1, sock: 1, dimm: 8, bay: 4, gpu: 0, psu: 2, w: 20, $: 150 },
  u2: { n: '2U', u: 2, sock: 2, dimm: 16, bay: 12, gpu: 2, psu: 2, w: 30, $: 220 },
  u4: { n: '4U', u: 4, sock: 2, dimm: 32, bay: 24, gpu: 8, psu: 4, w: 60, $: 450 },
};
const CPU = {
  c8: { n: '8 nhân · 65 W', c: 8, w: 65, $: 120 },
  c16: { n: '16 nhân · 125 W', c: 16, w: 125, $: 260 },
  c32: { n: '32 nhân · 205 W', c: 32, w: 205, $: 600 },
  c64: { n: '64 nhân · 280 W', c: 64, w: 280, $: 1400, rep: 25 },
  c96: { n: '96 nhân · 360 W', c: 96, w: 360, $: 2600, rep: 50 },
};
const RAM = {
  r16: { n: '16 GB', gb: 16, w: 3, $: 25 },
  r32: { n: '32 GB', gb: 32, w: 4, $: 45 },
  r64: { n: '64 GB', gb: 64, w: 5, $: 90 },
  r128: { n: '128 GB', gb: 128, w: 7, $: 200, rep: 30 },
};
const DRV = {
  none: { n: 'Không', tb: 0, w: 0, $: 0 },
  s2: { n: 'SSD 1.92 TB', tb: 1.92, w: 6, $: 60 },
  s8: { n: 'SSD 7.68 TB', tb: 7.68, w: 10, $: 220 },
  h16: { n: 'HDD 16 TB', tb: 16, w: 9, $: 90 },
};
const GPU = {
  none: { n: 'Không', u: 0, w: 0, $: 0 },
  ga: { n: 'Tensor A · 300 W', u: 1, w: 300, $: 1800, rep: 20 },
  gx: { n: 'Tensor X · 700 W', u: 3, w: 700, $: 6500, rep: 50 },
};
const NIC = {
  n10: { n: '10 GbE', g: 10, w: 8, $: 30 },
  n25: { n: '25 GbE', g: 25, w: 12, $: 80 },
  n100: { n: '100 GbE', g: 100, w: 20, $: 300 },
};
const PSU = {
  p8: { n: '800 W', w: 800, $: 60 },
  p16: { n: '1600 W', w: 1600, $: 110 },
  p24: { n: '2400 W', w: 2400, $: 180 },
  p32: { n: '3200 W', w: 3200, $: 260 },
};
const TIER = {
  b: { n: '80+ Bronze · 86%', e: 0.86, m: 1 },
  g: { n: '80+ Gold · 92%', e: 0.92, m: 1.35 },
  t: { n: '80+ Titanium · 95.5%', e: 0.955, m: 1.9 },
};

/* ---- phụ kiện rack ---- */
const PDU = {
  p5: { n: 'PDU 5 kW', kw: 5, $: 150 },
  p10: { n: 'PDU 10 kW', kw: 10, $: 400 },
  p20: { n: 'PDU 20 kW', kw: 20, $: 900 },
  p40: { n: 'PDU 40 kW', kw: 40, $: 2000, rep: 40 },
};
const TOR = {
  t10: { n: 'ToR 48×10G · uplink 160G', up: 160, w: 120, $: 900 },
  t100: { n: 'ToR 32×100G · uplink 800G', up: 800, w: 350, $: 3500, rep: 30 },
};
const BLANK$ = 60;

/* ---- hạ tầng cơ sở ---- */
const UTIL = [
  { kw: 120, $: 0 }, { kw: 300, $: 30000 }, { kw: 600, $: 70000 }, { kw: 1200, $: 150000 }, { kw: 2500, $: 320000 },
];
const UPSM = { kw: 60, $: 15000 };
const GEN = { kw: 300, $: 45000, fuel: 4.5 };
const CHILL = { kw: 200, $: 40000, pump: 1.5 };
const ECON$ = 30000, DCIM$ = 12000;
const ISP = [
  { n: '10 Gbps', g: 10, h: 3 }, { n: '40 Gbps', g: 40, h: 10 }, { n: '100 Gbps', g: 100, h: 22 }, { n: '400 Gbps', g: 400, h: 70 },
];
const PRICE = { off: 2.0, mid: 3.0, peak: 4.5 };      // $/kWh (giờ thấp điểm / bình thường / cao điểm)
const RATE = { cpu: 0.12, ram: 0.006, tb: 0.05, gpu: 6, bw: 2.5 }; // $/giờ cho mỗi đơn vị
const COLO_RATE = 7.5;                                 // $/kW-giờ
const TECH = { $: 2000, h: 12 };
const RENT = 0.02;                                     // $/giờ mỗi ô sàn đã thuê
const LOAN = { step: 50000, max: 300000, rate: 0.00003 }; // lãi mỗi tick

/* ---- vật dựng trên sàn ---- */
const B = {
  rack: { n: 'Tủ rack 42U', $: 600, solid: 1, dir: 1, grp: 'it', d: 'Mặt trước (vạch xanh) hút gió lạnh, mặt sau (vạch đỏ) thổi gió nóng' },
  core: { n: 'Core router', $: 15000, solid: 1, grp: 'it', ports: 24, range: 10, kw: 0.8, d: '24 cổng, kéo cáp tới rack xa tối đa 10 ô' },
  crac: { n: 'CRAC 30 kW', $: 9000, solid: 1, dir: 1, grp: 'cool', cap: 30, cfm: 4500, fan: 2.5, dx: 1, d: 'Máy lạnh có máy nén riêng. Hút khí nóng ở mặt trước, thổi khí lạnh xuống sàn nâng' },
  crah: { n: 'CRAH 90 kW', $: 20000, solid: 1, dir: 1, grp: 'cool', cap: 90, cfm: 13000, fan: 5.5, dx: 0, rep: 30, d: 'Dùng nước lạnh từ chiller (mua ở tab Hạ tầng). Hiệu quả hơn CRAC' },
  inrow: { n: 'In-row 25 kW', $: 11000, solid: 1, dir: 1, grp: 'cool', cap: 25, cfm: 3800, fan: 1.5, dx: 0, rep: 45, d: 'Đặt trong dãy rack: hút lối nóng phía sau, thổi lạnh ra phía trước. Cần chiller' },
  perf: { n: 'Sàn đục lỗ 25%', $: 80, floor: 'perf', grp: 'air', d: 'Cho khí lạnh từ sàn nâng thổi lên. Đặt ở lối lạnh, trước mặt rack' },
  grate: { n: 'Sàn lưới 56%', $: 200, floor: 'grate', grp: 'air', d: 'Gió nhiều gấp 2.2 lần tấm đục lỗ — cho rack mật độ cao' },
  ret: { n: 'Cửa hồi trần', $: 150, ceil: 'ret', grp: 'air', d: 'Đặt trên lối nóng: hút khí nóng qua trần về máy lạnh' },
  roof: { n: 'Mái che lối đi', $: 250, ceil: 'roof', grp: 'air', d: 'Cách ly lối đi: chặn khí nóng tràn qua nóc rack sang lối lạnh' },
  door: { n: 'Cửa cuối dãy', $: 400, solid: 1, grp: 'air', d: 'Chặn khí đi vòng qua đầu dãy rack' },
  wall: { n: 'Vách ngăn', $: 120, solid: 1, grp: 'air', d: 'Tường chắn khí' },
};

/* ---- mẫu server có sẵn ---- */
const PRESETS = [
  { name: 'Web 1U', ch: 'u1', cpu: 'c16', cpuN: 1, ram: 'r32', ramN: 8, drv: 's2', drvN: 2, gpu: 'none', gpuN: 0, nic: 'n10', psu: 'p8', psuN: 1, tier: 'g', red: false },
  { name: 'Compute 2U', ch: 'u2', cpu: 'c32', cpuN: 2, ram: 'r32', ramN: 16, drv: 's2', drvN: 2, gpu: 'none', gpuN: 0, nic: 'n25', psu: 'p16', psuN: 2, tier: 'g', red: true },
  { name: 'Storage 2U', ch: 'u2', cpu: 'c16', cpuN: 1, ram: 'r32', ramN: 8, drv: 'h16', drvN: 12, gpu: 'none', gpuN: 0, nic: 'n25', psu: 'p8', psuN: 2, tier: 'g', red: true },
  { name: 'GPU 4U', ch: 'u4', cpu: 'c32', cpuN: 2, ram: 'r64', ramN: 16, drv: 's8', drvN: 4, gpu: 'ga', gpuN: 8, nic: 'n100', psu: 'p24', psuN: 2, tier: 't', red: false },
];

/* ---- khách hàng ---- */
const CUST = ['Startup Mèo Lười', 'Shop Lá Chuối', 'Studio game Bão Cát', 'Ví điện tử Hạt Dẻ', 'Báo Sáng Sớm', 'Lab AI Đom Đóm',
  'Ngân hàng Sông Xanh', 'Chuỗi cà phê Gió Bấc', 'Sàn TMĐT Chợ Phiên', 'Bệnh viện Ánh Dương', 'ĐH Mây Trắng', 'App giao đồ Lẹ Làng',
  'Hãng bay Cánh Cam', 'Streaming Ốc Sên', 'Bảo hiểm Núi Đá', 'Logistics Thuyền Giấy', 'Fintech Hạt Tiêu', 'Viện gen Rêu Xanh'];
const CT = {
  web: { n: 'Web / SaaS', sla: [99, 99.5, 99.9], days: [5, 7, 10, 14] },
  store: { n: 'Lưu trữ / sao lưu', sla: [99, 99.5], days: [7, 14, 21, 30], rep: 5 },
  cdn: { n: 'Streaming / CDN', sla: [99.5, 99.9], days: [7, 10, 14], rep: 15, mult: 1.1 },
  colo: { n: 'Colocation (thuê chỗ đặt máy)', sla: [99.9], days: [14, 21, 30], rep: 20, tier: 2 },
  ai: { n: 'Huấn luyện AI (GPU)', sla: [98, 99], days: [5, 7, 10], rep: 25, mult: 1.15 },
  db: { n: 'Cơ sở dữ liệu tài chính', sla: [99.9, 99.95], days: [14, 21, 30], rep: 40, tier: 3, mult: 1.5 },
};
const NEED = { cpu: 'vCPU', ram: 'GB RAM', tb: 'TB lưu trữ', gpu: 'đơn vị GPU', bw: 'Gbps' };
