# Cold Aisle — Data Center Simulator

Game mô phỏng vận hành data center chạy trên trình duyệt: dựng phòng máy, lắp ráp server, thiết kế luồng khí nóng/lạnh, lo điện và mạng, nhận khách hàng và giữ SLA.

## Chơi

Mở `index.html` bằng trình duyệt (Chrome, Edge, Firefox). Không cần cài đặt hay build.

- Khung 3D dùng [three.js](https://threejs.org/) tải từ CDN, nên cần internet. Không có mạng thì game tự chuyển sang mặt bằng 2D và vẫn chơi đầy đủ.
- Game tự lưu vào trình duyệt mỗi 20 giây.
- Lần đầu mở sẽ có phần giới thiệu và hướng dẫn tân thủ 14 bước. Cẩm nang mở bằng phím `?`.

## Có gì trong game

- **Lắp ráp server**: khung 1U/2U/4U, CPU, RAM, ổ cứng, GPU, card mạng, bộ nguồn (công suất, chuẩn 80+, dự phòng N+1), có kiểm tra cấu hình.
- **Tủ rack**: PDU có giới hạn kW (vượt là nhảy cầu dao), switch ToR, tấm che U trống.
- **Luồng khí**: nhiệt mô phỏng theo từng ô sàn; lối nóng/lối lạnh, sàn đục lỗ, sàn lưới, mái che, cửa cuối dãy, cửa hồi trần; máy lạnh CRAC, CRAH, in-row.
- **Vận hành tối ưu**: nhiệt độ khí cấp, tốc độ quạt (điện tỉ lệ lập phương), economizer, UPS eco, giá điện theo giờ, PUE tách theo từng khoản.
- **Điện & độ tin cậy**: đường điện lưới, UPS, máy phát diesel, xếp hạng Tier I–IV.
- **Khách hàng**: Web, lưu trữ, CDN, AI/GPU, cơ sở dữ liệu tài chính, colocation; SLA, hoàn phí, uy tín.
- **Sự cố**: hỏng server/nguồn/switch/máy lạnh, mất điện lưới, nắng nóng, đứt cáp internet.
- **Âm thanh** tổng hợp bằng Web Audio: tiếng quạt theo tốc độ, còi cảnh báo, hiệu ứng sự kiện.

## Điều khiển

| Thao tác | Phím / chuột |
|---|---|
| Đặt, chọn, bán (kéo để làm nhiều ô) | Chuột trái |
| Xoay / zoom / di chuyển camera | Chuột phải kéo / cuộn / chuột giữa, phím mũi tên |
| Xoay hướng thiết bị | R |
| Lớp xem Thường, Nhiệt, Luồng gió, Điện, Mạng | 1 – 5 |
| Đổi 3D ↔ 2D | V |
| Dừng / chạy | Space |
| Bật/tắt âm thanh | M |
| Cẩm nang | ? |

## Cấu trúc

```
index.html      khung trang
style.css       giao diện
js/data.js      danh mục linh kiện, thiết bị, hằng số
js/sim.js       mô phỏng: nhiệt/khí, điện, mạng, khách hàng (không phụ thuộc DOM)
js/render2d.js  mặt bằng 2D và các lớp phủ
js/render3d.js  khung 3D (three.js)
js/audio.js     âm thanh
js/ui.js        bảng điều khiển, thao tác, vòng lặp game
js/tutorial.js  giới thiệu, hướng dẫn tân thủ, cẩm nang
```
