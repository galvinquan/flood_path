# FloodPath

Web tìm đường ở Hà Nội khi có ngập. Chọn điểm đi, điểm đến, loại xe và các điểm ngập trên bản đồ, FloodPath sẽ tìm tuyến cân bằng giữa quãng đường và mức ngập.

> Đây là bản thử nghiệm phục vụ học tập. Dữ liệu ngập do người dùng nhập, **không dùng để dẫn đường thật khi có ngập**.

## Bắt đầu từ đâu

| Muốn | Đọc file |
|---|---|
| **Cài và chạy web** (cho người mới) | [HUONG_DAN.md](HUONG_DAN.md) |
| Hiểu ý tưởng, kết quả, lỗi đã biết | [TOMTAT_FLOODPATH.md](TOMTAT_FLOODPATH.md) |
| Xem bản thiết kế ban đầu | [Phần 3 AI nhập môn.md](<Phần 3 AI nhập môn.md>) |

## Tính năng chính

- Tìm đường bằng A\* và Weighted A\*, so sánh hai kết quả trên cùng bản đồ.
- Chi phí đường đi phụ thuộc độ ngập và khả năng lội nước của từng loại xe.
- Mực nước dâng hoặc rút theo thời gian.

## Công nghệ

- **Giao diện:** React, Vite, Leaflet
- **Backend:** Python, FastAPI
- **Bản đồ:** OpenStreetMap, OSMnx, NetworkX

## Lưu ý về bản đồ

File bản đồ toàn Hà Nội `backend/hanoi_full.graphml` (169 MB) không có trong repo vì vượt giới hạn của GitHub. Cách lấy file, hoặc chạy tạm bằng bản đồ nhỏ, có trong [HUONG_DAN.md](HUONG_DAN.md).
