# Hướng dẫn đọc và chạy FloodPath

> Dành cho người mới, chưa cần biết gì về project hay lập trình web. Cứ làm lần lượt từ trên xuống.
>
> **FloodPath** là web tìm đường ở Hà Nội khi có ngập: chọn điểm đi, điểm đến, loại xe và chỗ ngập, web sẽ vẽ tuyến đường né ngập.

**Mục lục**

1. [Trong repo có gì, đọc cái nào trước](#1-trong-repo-có-gì-đọc-cái-nào-trước)
2. [Cài phần mềm cần thiết](#2-cài-phần-mềm-cần-thiết)
3. [Tải code về máy](#3-tải-code-về-máy)
4. [Cài đặt lần đầu](#4-cài-đặt-lần-đầu)
5. [Chạy web](#5-chạy-web)
6. [Dùng thử web](#6-dùng-thử-web)
7. [Dùng bản đồ toàn Hà Nội](#7-dùng-bản-đồ-toàn-hà-nội)
8. [Chạy riêng thuật toán và test](#8-chạy-riêng-thuật-toán-và-test)
9. [Gặp lỗi thì làm gì](#9-gặp-lỗi-thì-làm-gì)
10. [Muốn sửa code thì sửa ở đâu](#10-muốn-sửa-code-thì-sửa-ở-đâu)

---

## 1. Trong repo có gì, đọc cái nào trước

Project có hai phần chạy cùng lúc:

- **Backend** (Python, thư mục `backend/`): phần tính toán, tìm đường trên bản đồ.
- **Frontend** (React, thư mục `src/`): trang web người dùng nhìn thấy. Nó gửi yêu cầu cho backend rồi vẽ kết quả.

```
flood_path/
├── HUONG_DAN.md               File này
├── TOMTAT_FLOODPATH.md        Giải thích toàn bộ project: ý tưởng, kết quả, lỗi đã biết
├── Phần 3 AI nhập môn.md      Bản thiết kế ban đầu (một số chỗ khác với code)
├── README.md                  File mẫu có sẵn của Vite, bỏ qua được
│
├── backend/                   ── PHẦN TÍNH TOÁN ──
│   ├── main.py                Mở server, nhận yêu cầu từ web
│   ├── api_adapter.py         Nạp bản đồ, gán mức ngập, gọi thuật toán
│   ├── weighted_astar.py      ★ Thuật toán tìm đường, file quan trọng nhất
│   ├── osm_adapter.py         Đọc file bản đồ
│   ├── hanoi_test.graphml     Bản đồ nhỏ quanh Hồ Hoàn Kiếm
│   ├── demo_scenarios.py      Demo thuật toán trên terminal
│   ├── integration_test.py    7 bài test
│   ├── test_osm_routing.py    Thử tìm đường trên bản đồ nhỏ
│   ├── inspect_osm_graph.py   Xem bên trong bản đồ nhỏ
│   ├── download_osm_graph.py  Tải lại bản đồ nhỏ
│   └── download_hanoi.py      Tải bản đồ toàn Hà Nội
│
├── src/                       ── GIAO DIỆN WEB ──
│   ├── App.jsx                Toàn bộ giao diện
│   ├── App.css, index.css     Màu sắc, bố cục
│   └── main.jsx               File khởi động
│
├── ml_model.py                Mô hình dự đoán rủi ro (chưa nối vào web)
├── flood_dataset.csv          Dữ liệu giả lập để train mô hình
├── flood_rf_model.joblib      Mô hình đã train
│
└── package.json, vite.config.js, index.html, ...   File cấu hình web, chưa cần đọc
```

**Nên đọc theo thứ tự:**

1. `TOMTAT_FLOODPATH.md`, mục 1, 2 và 7, để hiểu project làm gì và phần nào chưa xong.
2. Làm theo file này để chạy web và bấm thử.
3. Quay lại đọc hết `TOMTAT_FLOODPATH.md`.
4. Đọc code: `weighted_astar.py` → `api_adapter.py` → `main.py` → `App.jsx`.

---

## 2. Cài phần mềm cần thiết

Hướng dẫn viết cho **Windows**. Máy Mac hoặc Linux xem [bảng lệnh ở cuối mục 5](#mac-hoặc-linux).

Cần ba thứ:

| Phần mềm | Để làm gì | Phiên bản |
|---|---|---|
| Python | Chạy backend | Nên dùng **3.13** (bản đã thử) |
| Node.js | Chạy giao diện web | Bản **LTS**, đã thử 24 |
| Git | Tải code về | Bản nào cũng được |

**Mở terminal:** bấm phím Windows, gõ `PowerShell`, Enter. Mỗi lệnh dưới đây thì copy, dán vào cửa sổ đó rồi Enter.

```powershell
winget install -e --id Python.Python.3.13
```

```powershell
winget install -e --id OpenJS.NodeJS.LTS
```

```powershell
winget install -e --id Git.Git
```

Lần đầu dùng, `winget` có thể hỏi đồng ý điều khoản, gõ `Y` rồi Enter.

Nếu máy không có `winget`, tải bộ cài từ [python.org](https://www.python.org/downloads/), [nodejs.org](https://nodejs.org/) và [git-scm.com](https://git-scm.com/). Khi cài Python nhớ tick **"Add python.exe to PATH"**.

**Cài xong phải đóng PowerShell rồi mở lại**, sau đó kiểm tra:

```powershell
py -3.13 --version
```

```powershell
node --version
```

```powershell
git --version
```

Mỗi lệnh hiện ra một số phiên bản là được.

---

## 3. Tải code về máy

Lệnh dưới tải code vào thư mục `Downloads`:

```powershell
cd $HOME\Downloads
```

```powershell
git clone https://github.com/galvinquan/flood_path.git
```

```powershell
cd flood_path
```

Từ đây, **"thư mục gốc"** nghĩa là thư mục `flood_path` này. Gõ `dir`, nếu thấy `backend`, `src` và `package.json` là đứng đúng chỗ.

> Không dùng Git thì vào trang GitHub, bấm **Code → Download ZIP** rồi giải nén. Thư mục khi đó tên là `flood_path-main`.

---

## 4. Cài đặt lần đầu

Chỉ làm **một lần**. Tất cả lệnh chạy ở **thư mục gốc**.

**Bước 1. Tạo môi trường Python riêng cho project**, để không ảnh hưởng thứ khác trên máy:

```powershell
py -3.13 -m venv .venv
```

**Bước 2. Cài thư viện Python.** Có thể mất vài phút tới hơn 10 phút, cứ để nó chạy:

```powershell
.\.venv\Scripts\python.exe -m pip install fastapi==0.136.1 uvicorn==0.46.0 osmnx==2.1.0 networkx==3.6.1 scikit-learn==1.7.2 pandas==2.3.2 numpy==2.3.3 scipy==1.16.3 shapely==2.1.2 joblib==1.5.2
```

**Bước 3. Cài thư viện cho giao diện web:**

```powershell
npm.cmd install
```

**Bước 4. Chuẩn bị bản đồ.** ⚠️ **Đừng bỏ qua bước này.**

Web cần file `backend/hanoi_full.graphml`, nhưng file này nặng 169 MB, vượt giới hạn 100 MB của GitHub, nên **không có trong repo**. Cách nhanh nhất để chạy thử là dùng tạm bản đồ nhỏ:

```powershell
Copy-Item backend\hanoi_test.graphml backend\hanoi_full.graphml
```

Bản đồ nhỏ chỉ gồm khu vực khoảng **1,5 km quanh Hồ Hoàn Kiếm**. Muốn cả Hà Nội thì xem [mục 7](#7-dùng-bản-đồ-toàn-hà-nội).

---

## 5. Chạy web

Cần **hai cửa sổ PowerShell mở cùng lúc**, một cho backend, một cho giao diện.

**Cửa sổ 1: backend**

```powershell
cd $HOME\Downloads\flood_path\backend
```

```powershell
..\.venv\Scripts\python.exe -m uvicorn main:app --port 8000
```

Thấy dòng `Uvicorn running on http://127.0.0.1:8000` là được. **Để nguyên cửa sổ này**, đóng là backend tắt.

Kiểm tra: mở <http://localhost:8000>, thấy `FloodPath API is running` là backend đang chạy.

**Cửa sổ 2: giao diện**

```powershell
cd $HOME\Downloads\flood_path
```

```powershell
npm.cmd run dev
```

Mở **<http://localhost:5173>** để dùng web. Phải gõ `localhost`, đừng gõ `127.0.0.1`, vì backend chỉ chấp nhận `localhost`.

**Tắt:** bấm `Ctrl + C` ở từng cửa sổ.

**Các lần sau** chỉ cần làm lại mục 5, không phải cài lại.

### Mac hoặc Linux

Các bước y hệt, chỉ khác lệnh. (Các lệnh này chưa được thử trên máy thật.)

| Việc | Lệnh |
|---|---|
| Tạo môi trường | `python3.13 -m venv .venv` |
| Cài thư viện Python | `.venv/bin/python -m pip install ...` (danh sách như bước 2) |
| Cài thư viện web | `npm install` |
| Chép bản đồ nhỏ | `cp backend/hanoi_test.graphml backend/hanoi_full.graphml` |
| Chạy backend, đứng ở `backend/` | `../.venv/bin/python -m uvicorn main:app --port 8000` |
| Chạy giao diện, đứng ở thư mục gốc | `npm run dev` |

---

## 6. Dùng thử web

Làm theo kịch bản này để thấy đủ các ý chính. Web đã đặt sẵn điểm đi và điểm đến gần Hồ Hoàn Kiếm.

1. **Tìm đường khi khô.** Bấm **Run route search**. Tuyến hiện trên bản đồ, `Cost` khoảng **1.464**.
2. **Thêm ngập.** Ở ô **MAP SELECTION MODE** chọn **Set flood location**, rồi click vào **giữa tuyến vừa vẽ**. Một vùng ngập màu xanh hiện ra.
3. **Tìm lại.** Bấm **Run route search**. Tuyến đi vòng và `Cost` tăng. Lần chạy thử lên khoảng 2.033, số của bạn sẽ khác tùy chỗ click.
4. **Đổi loại xe.** Chọn **Car**, bấm tìm lại. Ô tô chịu ngập tốt hơn nên chi phí thường thấp hơn (lần thử là 1.916).
5. **Cho nước rút.** Kéo **Tốc độ biến thiên mực nước** sang trái (số âm), tăng **Departure time**, rồi tìm lại. Nước rút hết thì tuyến trở về như lúc khô.
6. **So hai thuật toán.** Kéo **WEIGHTED A\* FACTOR** lên 2 rồi tìm lại. Thẻ A\* và Weighted A\* sẽ hiện hai kết quả khác nhau.

**Đọc kết quả:**

| Trên web | Nghĩa là |
|---|---|
| Đường xanh dương | Tuyến của A\* |
| Đường tím | Tuyến của Weighted A\*. Hai tuyến trùng nhau thì chỉ thấy màu tím |
| Cost | Quãng đường **đã cộng phạt ngập**, không phải số mét thật. Càng nhỏ càng tốt |
| Nodes expanded | Số giao lộ thuật toán phải xét. Càng ít càng đỡ tốn công |
| Xanh nhạt / xanh đậm | Ngập trên 1 cm / trên 3 cm |

**Những chỗ chưa hoàn thiện, không phải do bạn cài sai:**

- Hai nút **Demo scenario** bấm vào chưa có tác dụng.
- Khung **Search diagnostics** luôn ghi "Not run".
- Đổi thông số xong thì tuyến cũ vẫn còn, **phải bấm Run route search lại**.

---

## 7. Dùng bản đồ toàn Hà Nội

Với bản đồ nhỏ, điểm nằm ngoài khu Hoàn Kiếm sẽ bị kéo về giao lộ gần nhất trong bản đồ, nên tuyến ra sai. Muốn tìm đường cả Hà Nội thì cần bản đồ đầy đủ.

**Cách 1 (nên dùng): xin file từ chủ project.** Xin file `hanoi_full.graphml` (169 MB), chép vào `backend/`, đè lên bản tạm ở mục 4.

**Cách 2: tự tải từ OpenStreetMap.** Đứng ở `backend/` và chạy:

```powershell
..\.venv\Scripts\python.exe download_hanoi.py
```

Script tải từng ô nên có thể lâu và phụ thuộc mạng. Nếu cuối cùng báo có ô lỗi thì chạy lại lệnh đó, các ô đã tải sẽ được bỏ qua. Bản đồ tải mới có thể khác đôi chút so với bản project đang dùng.

**Sau khi thay bản đồ, tắt backend (`Ctrl + C`) rồi chạy lại.**

> Với bản đồ đầy đủ, **lần tìm đường đầu tiên mất khoảng 1 phút hoặc hơn** vì phải nạp bản đồ. Web hiện "Searching..." là bình thường. Các lần sau chỉ vài giây.

---

## 8. Chạy riêng thuật toán và test

Phần này không cần mở web. Đứng ở thư mục `backend/`.

**Xem demo thuật toán trên lưới nhỏ**, dễ hiểu nhất cho người mới:

```powershell
..\.venv\Scripts\python.exe -X utf8 demo_scenarios.py
```

**Chạy test:**

```powershell
..\.venv\Scripts\python.exe -X utf8 integration_test.py
```

Kết quả đúng hiện tại là **`6/7 passed`**. Bài `test_response_schema_has_steps` fail là lỗi đã biết của project, không phải do máy bạn.

**Thử tìm đường trên bản đồ nhỏ:**

```powershell
..\.venv\Scripts\python.exe -X utf8 test_osm_routing.py
```

**Gọi thử API không cần giao diện:** khi backend đang chạy, mở <http://localhost:8000/docs>, chọn `POST /api/solve` → **Try it out**, dán đoạn sau rồi bấm **Execute**:

```json
{
  "start_coords": [21.0285, 105.8542],
  "goal_coords": [21.035, 105.845],
  "vehicle": "motorbike",
  "w": 2,
  "compare": true,
  "flood_points": []
}
```

> ⚠️ Đừng chạy `python ml_model.py` nếu chưa cần: nó train lại và **ghi đè** `flood_dataset.csv` cùng `flood_rf_model.joblib`.

---

## 9. Gặp lỗi thì làm gì

| Hiện tượng | Nguyên nhân và cách sửa |
|---|---|
| `py`, `node` hoặc `git` "is not recognized" | Chưa cài, hoặc chưa mở lại PowerShell sau khi cài |
| `running scripts is disabled on this system` | Windows chặn script. Gõ `npm.cmd` thay cho `npm` như trong hướng dẫn |
| `ModuleNotFoundError: No module named 'fastapi'` (hoặc `osmnx`...) | Chưa làm bước 2 mục 4, hoặc gọi `python` thay vì `..\.venv\Scripts\python.exe` |
| `Could not import module "main"` | Đang đứng sai chỗ, cần `cd` vào `backend` trước |
| Web báo "Không kết nối được backend" | Kiểm tra lần lượt: cửa sổ 1 còn chạy không; đang mở `localhost` chứ không phải `127.0.0.1`; cửa sổ 1 có báo lỗi đỏ không |
| Cửa sổ backend báo `FileNotFoundError ... hanoi_full.graphml` | Chưa có bản đồ, làm bước 4 mục 4 |
| Tìm đường quay mãi | Lần đầu với bản đồ đầy đủ mất khoảng 1 phút hoặc hơn, cứ chờ |
| "Không tìm được tuyến đường phù hợp" | Ngập chặn hết đường, hoặc điểm đi/đến nằm trong vùng ngập sâu. Giảm độ sâu hoặc đổi điểm |
| Tuyến ở xa Hoàn Kiếm ra vô lý | Đang dùng bản đồ nhỏ, xem mục 7 |
| Port 8000 đã bị dùng (`address already in use`, `WinError 10048`) | Backend đang mở ở cửa sổ khác, tắt cửa sổ đó đi |
| Web mở ở cổng 5174 thay vì 5173 | Cổng 5173 đang bận. Cứ mở đúng địa chỉ terminal in ra. Backend chỉ nhận cổng 5173 đến 5175 |
| Bản đồ nền trắng, không gợi ý địa điểm | Mất mạng. Web cần Internet để tải hình bản đồ và tìm địa điểm |
| `UnicodeEncodeError` | Thêm `-X utf8` sau `python.exe` như ở mục 8 |

Vẫn không được thì copy **toàn bộ** dòng lỗi trong terminal gửi cho người hỗ trợ, kèm bước đang làm.

---

## 10. Muốn sửa code thì sửa ở đâu

| Muốn đổi | File | Tìm chỗ |
|---|---|---|
| Ngưỡng lội nước từng loại xe | `backend/weighted_astar.py` | `VEHICLES` |
| Mức độ né ngập | `backend/weighted_astar.py` | `ALPHA` |
| Cách tính chi phí đoạn đường | `backend/weighted_astar.py` | `edge_cost` |
| Thuật toán tìm đường | `backend/weighted_astar.py` | `weighted_a_star` |
| Cách nước lan ra xung quanh | `backend/api_adapter.py` | `apply_flood_points` |
| Bán kính vùng ngập (250 m) | `src/App.jsx` | `radius_m` và `radiusM`, sửa cả hai |
| Chữ, nút, thanh trượt trên web | `src/App.jsx` | Tìm đúng dòng chữ đang hiện |
| Màu sắc, bố cục | `src/App.css` | |

- Sửa trong `src/`: lưu file là web tự cập nhật.
- Sửa trong `backend/`: phải tắt (`Ctrl + C`) rồi chạy lại backend.
- Sửa thuật toán xong nên chạy lại test ở mục 8, kết quả không được thấp hơn 6/7.

**Lấy bản mới nhất từ GitHub**, đứng ở thư mục gốc:

```powershell
git pull
```

Danh sách lỗi đã biết và việc nên làm tiếp nằm ở mục 7 và 9 của `TOMTAT_FLOODPATH.md`.
