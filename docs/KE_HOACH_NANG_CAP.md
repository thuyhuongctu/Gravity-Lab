# Kế hoạch nâng cấp Gravity Lab, 2027

Cập nhật ngày 19/12/2026 (lộ trình cập nhật 24/12/2026), theo góp ý của thầy Phan Anh Tú sau khi bản Google Play được duyệt.

## Định hướng

Gravity Lab đi từ một ứng dụng giới thiệu mô hình trọng lực thành **phòng thực hành định lượng** cho học phần thạc sĩ
**KT793 – Chính sách ngoại thương và hội nhập kinh tế quốc tế** (Trường Kinh tế, Đại học Cần Thơ), cho cả hai hướng
thạc sĩ: ứng dụng và nghiên cứu. Mỗi bài mới phải có ba lớp:

1. **Nội hàm kiến thức**: khái niệm, trực giác, vì sao biến đó nằm ở tử số hay mẫu số.
2. **Mô hình ước lượng định lượng làm nền**: phương trình, cách đo biến, cách ước lượng (OLS, PPML, hiệu ứng cố định).
3. **Trích dẫn bài báo Q1**, ưu tiên tạp chí Mỹ (AER, QJE, REStat, JIE, JIBS, Journal of Management), mỗi DOI được
   kiểm qua Crossref trước khi đưa vào.

Khung chung: tử số là quy mô (GDP), mẫu số là khoảng cách, và khoảng cách có nhiều chiều: địa lý, văn hóa, ngôn ngữ,
thể chế, kinh tế.

## Lộ trình

| Giai đoạn | Nội dung | Trạng thái |
|---|---|---|
| **1. Khoảng cách văn hóa (Hofstede)** | Bài riêng trong phòng FDI: chọn chiều Hofstede, tính chỉ số Kogut–Singh từng bước, xem thứ hạng đối tác đổi khi đổi chiều, đặt khoảng cách địa lý và văn hóa trên hai trục riêng, đưa chỉ số vào phương trình trọng lực; hướng dẫn tự tính bằng Excel, Stata. | **Đã làm** |
| **2. Ngôn ngữ** | Phần «Nhiều chiều khoảng cách» trong phòng FDI: chung ngôn ngữ chính thức, ngôn ngữ nói (CSL) và ngôn ngữ mẹ đẻ (CNL) theo CEPII (Melitz & Toubal, 2014), giấy phép Etalab 2.0. | **Đã làm** |
| **3. Khoảng cách thể chế và kinh tế** | Cùng phần trên: Kogut–Singh trên sáu chỉ số WGI 2024 và \|ln GDP/người (PPP) 2024\| từ World Bank; đủ 17 nền kinh tế (WDI không có GDP Đài Loan). Bật, tắt từng chiều để xem thứ hạng đổi; ma trận tương quan cho thấy thể chế và kinh tế đi cùng nhau (0,81), gợi ý vì sao hệ số thể chế trong Phan & Do (2019, Bảng 6) mất ý nghĩa. | **Đã làm** |
| **4. Gravity cấu trúc cho chính sách thương mại** | Phần «Đánh giá FTA» trong phòng FDI: dữ liệu mô phỏng có β thật đã biết; so bốn cách ước lượng (OLS ngây thơ, OLS và PPML với hiệu ứng cố định xuất–năm, nhập–năm, PPML thêm cặp nước); chỉnh nội sinh, tỷ lệ số 0, độ nhiễu; chạy lặp 50 lần; tải CSV và mã Stata (ppmlhdfe); hướng dẫn làm với số liệu thật cho VJEPA, VKFTA, CPTPP, EVFTA, RCEP. Phần 2, mục «FTA: trễ và phúc lợi»: biến trễ 4 năm (tác động đến dần, tổng dài hạn kèm sai số chuẩn, chạy lặp 50 lần, mã Stata với lincom); ba bậc tác động của một kịch bản FTA (trực tiếp, cân bằng tổng thể có điều kiện, đầy đủ bằng đại số «hat»), thay đổi xuất khẩu và thu nhập thực của từng nền kinh tế, thấy thương mại chuyển hướng. | **Đã làm** |
| **5. Liên kết vùng và kinh tế vùng** | Phần 1 xong trên số liệu mô phỏng (chưa có số liệu tỉnh thật): bài «Liên kết vùng», 8 tỉnh giả định bị sông chia đôi; trọng lực liên tỉnh có rào cản ranh giới, tiếp cận thị trường (Harris, 1954; Donaldson & Hornbeck, 2016), so sánh cầu và cao tốc bằng cân bằng tổng thể. Còn lại khi có số liệu: GRDP, dân số Tổng cục Thống kê; vận tải, di cư. | **Phần 1** |
| **6. GIS, quy hoạch và viễn thám** | Phần 1 xong trong cùng bài: khoảng cách đường ngắn nhất trên mạng lưới (Floyd–Warshall) so với đường chim bay, cho thấy đường chim bay làm lệch hệ số khoảng cách. Còn lại: đường thủy, thời gian đi lại, lớp GeoJSON, ánh sáng ban đêm. | **Phần 1** |
| **7. Phân tích chi phí – lợi ích (CBA)** | Phần «Chi phí–lợi ích» trong phòng FDI: dự án hành lang thương mại giả định; lợi ích gồm chi phí tiết kiệm cho thương mại có sẵn và thương mại tăng thêm theo mô hình trọng lực (quy tắc một nửa); NPV, EIRR, B/C, hoàn vốn có chiết khấu; biểu đồ dòng tiền, biểu đồ lốc xoáy, giá trị chuyển đổi; chậm tiến độ, đội vốn, hệ số chuyển đổi; minh họa lỗi tính trùng; tải CSV và hướng dẫn Excel. Phần 2: phân tích rủi ro Monte Carlo (2.000 kịch bản, phân phối tam giác lệch về phía xấu cho đội vốn, thiếu lưu lượng, chậm tiến độ; NPV kỳ vọng, P10/P50/P90, xác suất NPV âm) và bảng «ai được, ai mất» giữa doanh nghiệp ba tỉnh, ngân sách tỉnh và trung ương. | **Đã làm** |
| **8. Gắn với luận án tiến sĩ** | Chưa làm, để sau. Liên kết các bài với luận án tiến sĩ của Đỗ Thùy Hương (Đại học Cần Thơ) trên trang cá nhân; bộ dữ liệu và mã mẫu cho học viên. Làm khi chị Hương cho biết phần nào của luận án được đưa vào app và số liệu nào được công bố. | **Để sau** |
| **9. Trò chơi «Bàn đàm phán FTA»** | Trò chơi theo lượt trong phòng FDI, trên thế giới mô phỏng: 8 lượt, chọn đối tác để ký FTA nông hoặc sâu. Người chơi chỉ thấy GDP và khoảng cách; lợi ích có độ trễ, nước khác ký với nhau gây chuyển hướng thương mại, mỗi hiệp định tốn điểm ủng hộ. Cuối trò so với ba máy: theo trọng lực, chỉ nhìn GDP, chỉ nhìn khoảng cách. | **Đã làm** |

## Bản giảng dạy và bản thương mại

- **Bản giảng dạy (miễn phí)**: giữ mọi bài cơ bản, chạy ngoại tuyến, không tài khoản.
- **Bản nâng cao (thương mại, cân nhắc)**: bộ dữ liệu lớn hơn, xuất báo cáo CBA, lớp GIS. Chỉ quyết định sau khi
  thống nhất quyền sở hữu với Trường (mục dưới).
- **Dữ liệu Hofstede**: trang geerthofstede.com cho nhà nghiên cứu dùng không cần xin phép, nhưng **dùng thương mại
  phải liên hệ** chủ dữ liệu. Bản thương mại cần xin phép trước, hoặc bỏ bộ điểm này.

## Tên miền, sở hữu và hợp tác với Đại học Cần Thơ

- Hiện ứng dụng chạy ở `gravity.bizonland.com`, dùng chung tên miền với BizOn.
- Thầy đề xuất **đăng ký Gravity Lab cho năm 2027 theo thông báo của CTU** (file Excel đăng ký). CTU sẽ sở hữu và hỗ
  trợ thủ tục.
- Hướng xử lý: tách Gravity Lab khỏi BizOn thành ứng dụng riêng, mua tên miền mới, chuyển gói Android
  (`twa-manifest.json`, `public/.well-known/assetlinks.json`) sang tên miền đó.
- **Cần quyết định trước khi làm**: tên miền, bên đứng tên trên Google Play, giấy phép (hiện là độc quyền tác giả),
  và quyền của tác giả khi CTU sở hữu. Không đổi tên miền trong mã cho tới khi có tên miền chính thức, để không làm
  hỏng bản đã được Google Play duyệt.

## Việc cần chị Hương làm

1. Gửi thầy xem bài «Văn hóa Hofstede» (phòng FDI) sau khi gộp nhánh và triển khai.
2. Điền file Excel đăng ký 2027 của CTU khi có thông báo.
3. Chọn tên miền mới và bên đứng tên trên Google Play.
4. ~~Kiểm lại điểm Hofstede với nguồn gốc~~: đã đối chiếu với bảng dữ liệu trên geerthofstede.com ngày 19/12/2026, sửa Úc (PDI 38) và Ma-lai-xi-a (PDI 104).
