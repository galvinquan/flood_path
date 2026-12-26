# FloodPath: tài liệu bàn giao

> Dành cho người tiếp nhận, chưa cần biết gì về project.
> Nội dung dựa trên code, tài liệu thiết kế `Phần 3 AI nhập môn.md` và kết quả chạy thử ngày 26/12/2026.
>
> **Ít thời gian thì đọc mục 1, 2 và 7.** Mục 7 nói rõ phần nào chạy thật, phần nào mới nằm trên giấy.

## Mục lục

1. [Project này là gì](#1-project-này-là-gì)
2. [Ý tưởng cốt lõi](#2-ý-tưởng-cốt-lõi)
3. [Kiến trúc và luồng xử lý](#3-kiến-trúc-và-luồng-xử-lý)
4. [Từng phần bên trong](#4-từng-phần-bên-trong)
5. [Cài đặt và chạy](#5-cài-đặt-và-chạy)
6. [Kết quả đã đo](#6-kết-quả-đã-đo)
7. [Đã xong, chưa xong và lỗi đã biết](#7-đã-xong-chưa-xong-và-lỗi-đã-biết)
8. [Giới hạn về mặt nghiên cứu](#8-giới-hạn-về-mặt-nghiên-cứu)
9. [Nên làm gì tiếp](#9-nên-làm-gì-tiếp)
10. [Bản đồ file và lộ trình đọc code](#10-bản-đồ-file-và-lộ-trình-đọc-code)
11. [Thuật ngữ](#11-thuật-ngữ)

---

## 1. Project này là gì

**FloodPath là ứng dụng web tìm đường ở Hà Nội khi có ngập.** Người dùng chọn điểm đi, điểm đến, loại xe và các điểm ngập trên bản đồ. Hệ thống trả về tuyến đường cân bằng giữa quãng đường và rủi ro ngập.

**Vấn đề.** Khi mưa lớn, đường ngắn nhất chưa chắc đi được. Cùng một đoạn ngập, ô tô có thể qua nhưng xe máy chết máy. Mực nước còn dâng hoặc rút theo thời gian, nên đường đi được lúc này có thể không đi được sau 30 phút.

**Ý nghĩa.**

- **Thực tế:** đưa mức ngập và khả năng lội nước của từng loại xe vào việc chọn đường, thay vì chỉ xét quãng đường.
- **Học thuật:** áp dụng A\* và Weighted A\* lên mạng đường thật (khoảng 166 nghìn nút), với chi phí cạnh phụ thuộc loại xe và thời gian.
- **Minh họa:** cho thấy trực quan đánh đổi giữa tìm nhanh và tìm tối ưu, khi so hai thuật toán trên cùng bản đồ.

**Hiện trạng:** đây là **prototype**. Bản đồ là thật (OpenStreetMap), còn dữ liệu ngập do người dùng tự nhập hoặc mô phỏng. Chưa có cảm biến hay nguồn dữ liệu ngập thật, nên **không dùng để dẫn đường thật khi có ngập**.

---

## 2. Ý tưởng cốt lõi

### 2.1. Đường phố là một đồ thị có hướng

- **Nút** là giao lộ, **cạnh** là đoạn đường, có độ dài tính bằng mét.
- "Có hướng" để thể hiện đường một chiều.

### 2.2. Chi phí mỗi đoạn đường có tính đến ngập

$$
Cost(n,m) = \begin{cases} d(n,m)\left(1 + \alpha \dfrac{F(n,m)}{C_v}\right) & F(n,m) < C_v \\ \text{loại bỏ cạnh} & F(n,m) \ge C_v \end{cases}
$$

| Ký hiệu | Ý nghĩa | Trong code |
|---|---|---|
| `d` | Độ dài đoạn đường (m) | `length` từ OpenStreetMap |
| `F` | Mức ngập trên đoạn đường | `water_level()`, đơn vị mm |
| `C_v` | Mức ngập tối đa xe chịu được | `H_max` trong `VEHICLES` |
| `α` | Mức độ e ngại rủi ro, càng lớn càng né ngập | `ALPHA = 3.0`, cố định |

Ví dụ: đoạn đường 500 m ngập 15 mm, đi xe máy (`C_v` = 20 mm). Chi phí là 500 × (1 + 3 × 15/20) = **1625**, tức thuật toán coi nó như dài 1625 m. Nếu có đường vòng khô ngắn hơn 1625 m thì nó sẽ chọn đường vòng.

Ngưỡng đang cài (code ghi rõ là **số liệu mô phỏng**):

| Loại xe | Khóa | Ngưỡng |
|---|---|---|
| Xe máy | `motorbike` | 20 mm (2 cm) |
| VF3 | `vf3` | 30 mm (3 cm) |
| Ô tô | `car` | 50 mm (5 cm) |

### 2.3. A\* và Weighted A\*

A\* luôn mở rộng nút có `f` nhỏ nhất:

```
f(n) = g(n) + w × h(n)
```

- `g(n)`: chi phí thật từ điểm đi tới `n`.
- `h(n)`: ước lượng phần còn lại, bằng khoảng cách đường thẳng tới đích.
- `w`: trọng số. `w = 1` là A\* chuẩn. `w > 1` là Weighted A\*: lao về đích nhanh hơn, xét ít nút hơn, nhưng tuyến có thể kém tối ưu.

Vì hệ số phạt ngập luôn ≥ 1, chi phí thật không nhỏ hơn quãng đường, nên `h` gần như không ước lượng quá. Khi mức ngập không đổi, `w = 1` cho tuyến tối ưu, và Weighted A\* có chi phí tối đa bằng `w` lần tối ưu. Khi ngập thay đổi theo thời gian thì bảo đảm này không còn chắc, xem [mục 8](#8-giới-hạn-về-mặt-nghiên-cứu).

### 2.4. Nước lan theo khoảng cách và thay đổi theo thời gian

```
độ sâu tại điểm ngập lúc t = max(0, độ sâu ban đầu + tốc độ × t)
độ sâu trên đoạn đường     = độ sâu tại điểm ngập × max(0, 1 − khoảng cách / bán kính)
```

- Tốc độ âm là nước rút, 0 là ổn định, dương là nước dâng. Đơn vị cm/phút.
- Bán kính giao diện gửi lên cố định 250 m.
- Khoảng cách tính từ điểm ngập tới **trung điểm** của hai đầu đoạn đường.
- Nhiều điểm ngập cùng ảnh hưởng một đoạn thì lấy mức **sâu nhất**.

Trong lúc tìm đường, thuật toán ước tính giờ xe tới từng nút rồi lấy mức ngập đúng thời điểm đó. Tốc độ nền là 20 km/h, giảm dần theo độ sâu, tối đa còn một nửa.

### 2.5. Dự đoán rủi ro bằng Machine Learning

Ý tưởng là dùng Random Forest phân loại mỗi đoạn đường thành `LOW`, `MEDIUM`, `HIGH`, rồi cộng thêm chi phí cho đoạn rủi ro:

```
risk_score = P(HIGH) + 0.5 × P(MEDIUM)
cost       = cost_ngập × (1 + 2 × risk_score)
```

> ⚠️ **Phần này chưa hoạt động.** Mô hình đã train và hàm đã viết, nhưng A\* đang đặt cứng `risk_score = 0.0`. ML hiện **không ảnh hưởng gì** tới tuyến đường.

---

## 3. Kiến trúc và luồng xử lý

```
 Trình duyệt: React + Leaflet (src/App.jsx)
        │  POST http://127.0.0.1:8000/api/solve
        ▼
 FastAPI (backend/main.py)
        ▼
 api_adapter.py ── osm_adapter.py ── hanoi_full.graphml
        │   • nạp bản đồ (lần đầu) và giữ trong RAM
        │   • gán mức ngập cho các đoạn đường
        │   • tìm nút gần điểm đi và điểm đến nhất
        ▼
 weighted_astar.py: chạy A* và Weighted A*
        ▼
 Trả tọa độ tuyến, chi phí, số nút đã mở rộng ──▶ vẽ lên bản đồ

 ml_model.py (Random Forest): ĐỨNG RIÊNG, chưa nối vào luồng trên
```

| Phần | Công nghệ |
|---|---|
| Giao diện | React 19, Vite 8, Leaflet / react-leaflet |
| Backend | Python, FastAPI, uvicorn |
| Bản đồ | OSMnx, NetworkX, dữ liệu OpenStreetMap |
| ML | scikit-learn, pandas, numpy, joblib |
| Dịch vụ ngoài | Photon (gợi ý địa điểm), tile server của OpenStreetMap |

---

## 4. Từng phần bên trong

### 4.1. Thuật toán: `backend/weighted_astar.py`

Đây là file quan trọng nhất.

| Thành phần | Vai trò |
|---|---|
| `VEHICLES`, `ALPHA`, `SPEED_KMH` | Các tham số chính |
| `Graph` | Lưu tọa độ, danh sách kề, dữ liệu ngập |
| `Graph.water_level(u, v, t)` | Mức ngập (mm) của một đoạn tại phút `t` |
| `flood_penalty()`, `edge_cost()` | Tính chi phí, trả vô cực nếu vượt ngưỡng |
| `travel_minutes()` | Thời gian đi qua đoạn đường |
| `predict_edge_risk()` | Gọi mô hình ML, **chưa được dùng ở đâu** |
| `weighted_a_star()` | Vòng lặp tìm đường chính |
| `compare()` | Chạy `w = 1` và `w` tùy chọn rồi so sánh |
| `make_grid()`, `build_test_graph()` | Tạo lưới nhỏ để test |

Có hai chế độ:

- `tradeoff` (mặc định): chấp nhận ngập nhẹ, có phạt chi phí.
- `safe`: mặc định cấm mọi đoạn có nước. Backend hỗ trợ, giao diện chưa có nút chọn.

Khi `record_steps=True`, thuật toán ghi từng bước: nút được chọn, `g/h/f`, lý do chọn và cạnh bị chặn. Phần này hữu ích để giải thích thuật toán khi thuyết trình.

### 4.2. Lớp trung gian: `backend/api_adapter.py`

- `apply_flood_points()`: xóa dữ liệu ngập cũ, gán mức ngập mới cho các đoạn trong bán kính.
- `get_osm_graph()`: nạp bản đồ ở request đầu tiên rồi giữ lại.
- `solve_request()`: hàm chính, nhận hai kiểu đầu vào: tọa độ thật (`start_coords`, `goal_coords`), hoặc lưới test 5×5 (`start`, `goal`).

### 4.3. API: `backend/main.py`

| Endpoint | Việc |
|---|---|
| `GET /` | Kiểm tra server còn sống |
| `POST /api/solve` | Tìm đường |

Request giao diện đang gửi:

```json
{
  "start_coords": [21.0285, 105.8542],
  "goal_coords": [21.035, 105.845],
  "vehicle": "motorbike",
  "w": 2.0,
  "start_time": 0,
  "mode": "tradeoff",
  "compare": true,
  "flood_points": [
    {"coords": [21.0317, 105.8496], "depth_mm": 100, "rate_cm_min": -0.2, "radius_m": 250}
  ]
}
```

Tọa độ theo thứ tự **[vĩ độ, kinh độ]**. Độ sâu gửi bằng **mm**, còn tốc độ là **cm/phút**, rất dễ nhầm.

Với `compare: true`, kết quả gồm `astar`, `weighted`, `nodes_saved`, `nodes_saved_pct`, `cost_increase_pct`. Mỗi tuyến có `found`, `path_coords`, `cost`, `arrival_min`, `nodes_expanded`. `cost` là chi phí đã phạt ngập, **không phải số mét**.

### 4.4. Bản đồ

- `hanoi_full.graphml` (khoảng 169 MB): toàn Hà Nội, **166.088 nút, 405.840 cạnh**. App dùng file này.
- `hanoi_test.graphml`: bán kính 1,5 km quanh Hồ Hoàn Kiếm, 623 nút, 1.468 cạnh. Dùng để thử nhanh.
- `download_hanoi.py`: tải theo từng ô 0,2° rồi ghép, lỗi giữa chừng thì chạy lại để tải tiếp.
- `osm_adapter.py`: đổi sang tọa độ mét, giữ chiều đường. Hai nút có nhiều đường nối thì giữ đường ngắn nhất.

### 4.5. Giao diện: `src/App.jsx`

- Chọn điểm đi, điểm đến bằng gợi ý địa điểm hoặc click bản đồ.
- Thêm nhiều điểm ngập, mỗi điểm có độ sâu 0–100 cm và tốc độ −1 đến +1 cm/phút.
- Chọn xe máy hoặc ô tô, giờ xuất phát 0–70 phút, `w` từ 1 đến 5.
- Vẽ vùng ngập: xanh nhạt là trên 10 mm, xanh đậm là trên 30 mm.
- Vẽ hai tuyến để so sánh: A\* màu xanh dương, Weighted A\* màu tím.

### 4.6. Machine Learning: `ml_model.py`

- Tự sinh 15.000 mẫu giả lập, lưu ở `flood_dataset.csv`.
- Nhãn đặt theo tỷ lệ độ sâu / ngưỡng xe: dưới 0,5 là `LOW`, từ 0,5 đến dưới 1 là `MEDIUM`, từ 1 trở lên là `HIGH`.
- Random Forest 200 cây, độ sâu tối đa 12, chia train/test 80/20. Lưu ở `flood_rf_model.joblib`.
- Chạy `python ml_model.py` sẽ sinh lại dữ liệu, train lại và **ghi đè** hai file trên.

---

## 5. Cài đặt và chạy

Môi trường đã thử: Windows 11, Python 3.13.7, Node 24.15.

**Bước 1. Cài thư viện Python.** Project chưa có `requirements.txt`. Các bản đang chạy được:

```powershell
pip install fastapi==0.136.1 uvicorn==0.46.0 osmnx==2.1.0 networkx==3.6.1 scikit-learn==1.7.2 pandas==2.3.2 numpy==2.3.3 scipy==1.16.3 shapely==2.1.2 joblib==1.5.2 pytest==9.0.3
```

**Bước 2. Chạy backend** (terminal thứ nhất, đứng ở thư mục gốc). Phải vào `backend` trước:

```powershell
cd backend; python -m uvicorn main:app --port 8000
```

**Bước 3. Chạy giao diện** (terminal thứ hai, đứng ở thư mục gốc):

```powershell
npm install
```

```powershell
npm run dev
```

Mở `http://localhost:5173`. Backend chỉ cho phép `localhost` cổng 5173–5175.

> **Lần tìm đường đầu tiên rất lâu**, khoảng 70 giây khi đo, vì phải nạp bản đồ. Các lần sau thường 1–3 giây. Đừng tưởng app bị treo.

**Test và demo thuật toán** (không cần bản đồ):

```powershell
cd backend; python integration_test.py
```

```powershell
cd backend; python demo_scenarios.py
```

---

## 6. Kết quả đã đo

Đo lại ngày 26/12/2026 trên máy hiện tại. Mỗi cấu hình chạy một lần, nên thời gian chỉ để tham khảo.

### 6.1. Lưới nhỏ

| Tình huống | Kết quả |
|---|---|
| Tường ngập 30 mm, xe máy | Đi vòng, chi phí 6000 |
| Tường ngập 30 mm, ô tô | Đi thẳng, chi phí 2900 |
| Nước dâng phút 5, rút phút 60: đi lúc t = 0 / 10 / 70 | Chi phí 2000 / 3000 / 2000 |
| Lưới 10×10 khô, `w = 1` so với `w = 2` | 83 nút so với 19 nút, cùng chi phí 9000 |

Ba ý tưởng chính (theo loại xe, theo thời gian, Weighted A\* nhanh hơn) đều chạy đúng ở đây.

### 6.2. Bản đồ Hà Nội thật

**Hồ Hoàn Kiếm → Hà Đông**, xe máy, không ngập:

| Thuật toán | Nút mở rộng | Chi phí | So với A\* |
|---|---|---|---|
| A\* (`w = 1`) | 856 | 11.565,78 | |
| `w = 1.5` | 152 | 12.698,61 | ít hơn 82,2% nút, chi phí +9,8% |
| `w = 2` | 147 | 12.946,94 | ít hơn 82,8% nút, chi phí +11,9% |
| `w = 5` | 114 | 12.839,91 | ít hơn 86,7% nút, chi phí +11,0% |

Weighted A\* xét ít nút hơn hẳn, đổi lại tuyến tốn hơn khoảng 10–12%. Đây mới là một cặp điểm, chưa đủ để kết luận chung.

**Tuyến ngắn mặc định, một điểm ngập giữa đường, xe máy:**

| Tình huống | Chi phí A\* |
|---|---|
| Không ngập | 1463,99 |
| Ngập 10 mm | 1535,95 |
| Ngập 20 mm trở lên | 1551,71 |
| Ngập 100 mm, rút 0,2 cm/phút, đi sau 70 phút | 1463,99 (đã khô) |

### 6.3. Mô hình ML

Trên 3.000 mẫu test: accuracy **99,4%**, macro F1 **0,9685**. Riêng lớp `MEDIUM` có precision 0,8455, recall 0,9894.

> ⚠️ **Đừng trình bày 99,4% như một thành tích.** Nhãn được tạo từ công thức `water_depth / vehicle_max`, mà cả hai đại lượng đều là đầu vào của mô hình. Chỉ cần viết `if/else` theo công thức đó là đúng **100%**. Mô hình đang học lại một quy tắc có sẵn, chưa chứng minh được gì về ngập thật.

Dữ liệu cũng lệch: `HIGH` 7.520, `LOW` 7.012, `MEDIUM` chỉ 468 mẫu.

### 6.4. Kiểm tra code

- Integration test: **6/7 pass** (xem lỗi số 3 bên dưới).
- Build giao diện: thành công. ESLint: 1 lỗi ở `App.jsx:215`.
- Backend khởi động và trả kết quả đúng với lưới test.
- **Chưa kiểm tra:** thao tác trực tiếp trên giao diện trong trình duyệt.

---

## 7. Đã xong, chưa xong và lỗi đã biết

### 7.1. Tài liệu thiết kế so với code

`Phần 3 AI nhập môn.md` là bản **thiết kế**, nhiều chỗ khác code. Khi mâu thuẫn, code cho biết cái gì đang chạy.

| Hạng mục | Thiết kế | Code hiện tại | |
|---|---|---|---|
| Hàm chi phí theo ngập và loại xe | Có | Đúng công thức | ✅ |
| A\*, Weighted A\*, so sánh | Có | Có | ✅ |
| Không có đường thì báo rõ | Có | Trả `found: false` | ✅ |
| Ngập thay đổi theo thời gian | Có | Có, tuyến tính | ✅ |
| Loại cạnh vượt ngưỡng | Lọc trước khi tìm, không dùng vô cực | Bỏ qua **trong lúc** tìm, dùng `INF` nội bộ | 🔶 |
| Heuristic | Haversine | Khoảng cách thẳng trên tọa độ mét đã chiếu | 🔶 |
| Lan nước | Multi-source Dijkstra | Theo khoảng cách đường chim bay | 🔶 |
| Backend | Flask, `/route`, `/flood-sources` | FastAPI, một endpoint `/api/solve` | 🔶 |
| Nạp bản đồ | Khi server khởi động | Khi có request đầu tiên | 🔶 |
| Người dùng chọn `α` | Có | Cố định bằng 3 | ❌ |
| Bán kính lan phụ thuộc độ sâu | Có | Cố định 250 m | ❌ |
| Tốc độ rút theo vị trí địa lý | Có | Người dùng tự kéo thanh trượt | ❌ |
| Hysteresis chống đổi tuyến liên tục | Có | Chưa có | ❌ |
| Kiểm tra đầu vào, lỗi 400/404 | Có | Chưa có, thiếu trường là lỗi 500 | ❌ |
| `GET /graph-bounds` | Có | Chưa có | ❌ |
| ML ảnh hưởng tới tuyến | Không có trong tài liệu này | Viết xong nhưng chưa nối | ❌ |

✅ đã có · 🔶 có nhưng làm khác · ❌ chưa có

**Hysteresis** là ý tưởng: chỉ đổi tuyến khi tuyến mới tốt hơn hẳn (`C_mới < C_hiện_tại × (1 − ε)`) hoặc tuyến cũ không đi được nữa. Mục đích là tránh việc chỉ đường đổi liên tục.

### 7.2. Lỗi đã biết

**Ảnh hưởng tới kết quả hoặc gây lỗi:**

1. **ML bị tắt.** `weighted_astar.py:263` đặt cứng `risk_score = 0.0`. Muốn bật thì cần xử lý thêm hai việc:
   - `ml_model.py` nằm ở thư mục gốc, nên backend chạy trong `backend/` sẽ báo `ModuleNotFoundError`.
   - Mỗi lần dự đoán mất khoảng 150 ms. Gọi cho từng cạnh sẽ rất chậm, cần dự đoán theo lô hoặc tính trước.
2. **Có thể crash ở đường cụt.** 84 nút không có đường ra nên không có trong `adj`. Thuật toán chạm tới sẽ báo `KeyError` ở dòng 258, API trả lỗi 500. Đã tái hiện khi xuất phát từ một nút như vậy. Cách sửa: `g.adj.get(cur, {}).items()`.
3. **Một test fail.** `test_response_schema_has_steps` báo `IndexError`, vì `solve_request` mặc định `record_steps=False` nên `steps` rỗng. Sửa bằng cách truyền `"record_steps": true` trong test.
4. **Các request dùng chung dữ liệu ngập.** Bản đồ là biến toàn cục và bị ghi lại mỗi request, nên hai người dùng cùng lúc có thể lẫn dữ liệu của nhau.

**Giao diện:**

5. **Khung "Search diagnostics" luôn trống** ("Not run"), vì `runSearch` đặt `result` là `null` và chỉ lưu vào `comparison`.
6. **Hai nút "Demo scenario" chưa có tác dụng**, chỉ đổi màu khi bấm.
7. **Tuyến cũ vẫn hiện khi đổi thông số.** Đổi độ sâu, giờ hoặc loại xe không xóa tuyến cũ. Phải bấm chạy lại.
8. Chưa có lựa chọn VF3 và chế độ `safe`, dù backend hỗ trợ.
9. Tuyến vẽ bằng đoạn thẳng nối các giao lộ, nên có thể lệch khỏi đường cong thật.

**Quản lý project:**

10. **Chưa có Git.** Hiện không có lịch sử thay đổi, nên khởi tạo trước khi sửa code.
11. `hanoi_full.graphml` vượt giới hạn 100 MB mỗi file của GitHub. Đưa nó và `backend/cache/` vào `.gitignore`, chia sẻ file bản đồ riêng.
12. Chưa có `requirements.txt`. `README.md` vẫn là mẫu mặc định của Vite.

---

## 8. Giới hạn về mặt nghiên cứu

Cần nắm phần này trước khi viết báo cáo hoặc bị hỏi phản biện.

- **Ngưỡng ngập chưa có nguồn.** 2, 3 và 5 cm là số mô phỏng và có vẻ rất thấp. Ví dụ trong tài liệu thiết kế, "ngập 5 cm", đã đủ chặn cả ba loại xe tại tâm điểm ngập. Nên tìm số liệu có trích dẫn.
- **Mô hình lan nước rất đơn giản.** Không xét độ cao địa hình, cống thoát nước, lượng mưa hay vật cản.
- **Có thể bỏ sót đoạn ngập.** Ngập chỉ xét tại trung điểm. Một đoạn dài có đầu bị ngập nhưng trung điểm ở xa vẫn bị coi là khô.
- **Chưa chắc tối ưu khi ngập đổi theo thời gian.** Mỗi nút chỉ giữ đường rẻ nhất cùng giờ tới của nó. Một đường đắt hơn nhưng tới sớm hơn có thể kịp qua trước khi nước dâng, và đang bị bỏ mất. Mức ngập cũng chỉ lấy lúc xe **bắt đầu** vào đoạn đường.
- **Thời gian di chuyển là giả định.** Tốc độ nền 20 km/h cho mọi loại đường và loại xe, không xét tắc đường.
- **ML chưa có dữ liệu thật**, xem mục 6.3.
- **Thực nghiệm còn ít.** Mới vài cặp điểm, chưa so với Dijkstra hay ứng dụng bản đồ có sẵn.

---

## 9. Nên làm gì tiếp

**Bước 1: làm cho chắc nền tảng**

- [ ] Khởi tạo Git, thêm `requirements.txt`, viết lại README.
- [ ] Sửa crash ở đường cụt và test đang fail.
- [ ] Sửa khung diagnostics, nút demo, và xóa tuyến cũ khi đổi thông số.
- [ ] Kiểm tra đầu vào API (Pydantic) và nạp bản đồ lúc khởi động.

**Bước 2: hoàn thiện ý tưởng gốc**

- [ ] Cho người dùng chỉnh `α`, thêm VF3 và chế độ `safe`.
- [ ] Thêm hysteresis.
- [ ] Bán kính lan phụ thuộc độ sâu.
- [ ] Kiểm tra ngập dọc theo hình dạng thật của đoạn đường.

**Bước 3: tăng giá trị nghiên cứu**

- [ ] Tìm nguồn cho ngưỡng ngập từng loại xe.
- [ ] Chạy nhiều cặp điểm ngẫu nhiên, thống kê số nút, chi phí, thời gian theo `w`, so với Dijkstra.
- [ ] **Quyết định số phận của ML.** Nếu giữ thì cần dữ liệu thật (mưa, địa hình, lịch sử điểm ngập) và nhãn không suy ra trực tiếp từ đầu vào. Nếu không có, nên bỏ hoặc nói rõ chỉ là minh họa. Bật mô hình hiện tại chỉ phạt ngập thêm lần nữa bằng thông tin đã có.

---

## 10. Bản đồ file và lộ trình đọc code

```
floodpath/
├── BAN_GIAO_FLOODPATH.md     ← file này
├── Phần 3 AI nhập môn.md     Tài liệu thiết kế ban đầu
├── ml_model.py               Sinh dữ liệu, train và dự đoán
├── flood_dataset.csv         15.000 mẫu giả lập
├── flood_rf_model.joblib     Mô hình đã train
├── src/App.jsx               Toàn bộ giao diện
├── src/App.css               Định dạng giao diện
└── backend/
    ├── main.py               API
    ├── api_adapter.py        Nối API, bản đồ và thuật toán
    ├── weighted_astar.py     ★ Thuật toán chính
    ├── osm_adapter.py        Đọc bản đồ, tìm nút gần nhất
    ├── demo_scenarios.py     Demo trên terminal
    ├── integration_test.py   7 test
    ├── test_osm_routing.py   Thử tìm đường trên bản đồ nhỏ
    ├── download_hanoi.py     Tải bản đồ toàn Hà Nội
    ├── download_osm_graph.py Tải bản đồ nhỏ
    ├── inspect_osm_graph.py  Xem thông tin bản đồ nhỏ
    ├── hanoi_full.graphml    Bản đồ đầy đủ
    ├── hanoi_test.graphml    Bản đồ nhỏ
    └── cache/                Cache của OSMnx
```

**Thứ tự nên đọc:**

1. Chạy `demo_scenarios.py`, đối chiếu kết quả với mục 2.
2. Đọc `integration_test.py`. Mỗi test là một ví dụ ngắn về hành vi mong muốn.
3. Đọc `weighted_astar.py`: `edge_cost` → `water_level` → `weighted_a_star`.
4. Đọc `api_adapter.py`, bắt đầu từ `solve_request`.
5. Mở giao diện, thêm một điểm ngập, rồi xem request trong tab Network của trình duyệt.
6. Xem `ml_model.py` sau cùng, vì nó chưa nối vào hệ thống.

---

## 11. Thuật ngữ

| Từ | Giải thích |
|---|---|
| Đồ thị, nút, cạnh | Cách biểu diễn bản đồ: giao lộ và đoạn đường nối giữa chúng |
| Heuristic | Ước lượng chi phí còn lại tới đích, giúp tìm đúng hướng |
| Nodes expanded | Số nút thuật toán đã xét, càng ít càng đỡ tốn công |
| Haversine | Công thức tính khoảng cách giữa hai tọa độ trên mặt cầu |
| OSM / OSMnx | OpenStreetMap, và thư viện Python để tải, xử lý dữ liệu của nó |
| GraphML | Định dạng file lưu đồ thị |
| Random Forest | Mô hình ML gồm nhiều cây quyết định cùng bỏ phiếu |
| Hysteresis | Chỉ đổi trạng thái khi khác biệt đủ lớn, tránh đổi qua đổi lại |
