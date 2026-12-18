# Hình cần tạo lại (sau vòng 3, 2026-12-18)

23 khoá bị loại sau vòng 3 (prompt p2, 3 ứng viên mỗi khoá). Lý do đầy đủ của từng khoá nằm trong `tools/art/gen-queue.json` (trường `reason`).

Lỗi lặp lại nhiều nhất là chữ giả ở cổ tay áo vest. Ngoài ra còn chữ giả hoặc logo trên giấy, máy móc và xe, cùng vài lỗi sai hướng hoặc thừa tay. Khi tạo lại: thêm vào p2 câu cúc tay áo chỉ là nút tròn trơn, các thiết bị có mặt trước trơn không nhãn, và sửa hướng hoặc tư thế theo lý do của từng khoá.

9 khoá của Đề 3–6 đã chạy klein đủ 3 lần. Theo SPEC-8, các khoá này phải chuyển sang flux-2-dev, mỗi bộ tối đa 2 khoá. Đề 3 và Đề 4 mỗi bộ có 3 khoá nên vượt hạn mức, cần người dùng quyết định.

| Bộ | Khoá | Số lần klein | Lý do (rút gọn) |
|---|---|---|---|
| de-3 | d3-cable-desk | 3 | vòng 3 (p2) reviewer fail — a: Đáp án 1 đúng với ảnh (nam quỳ cạnh bàn cắm cáp, nữ đứng ôm laptop gập). Lỗi mục 3: trên lưới tản nhiệt phía dưới mặt trước thùng máy (khoảng x≈530, y≈545) có một logo/ký hiệu giả dạng chữ  |
| de-3 | d3-dinner-secret | 3 | vòng 3 (p2) reviewer fail — a: Nội dung câu và đáp án 3 đúng; ảnh khớp cảnh (nữ vest be nghiêng người cười hỏi nhỏ, nữ áo xanh ngồi đối diện). Lỗi mục 3: cổ tay áo khoác xanh của người bên phải (khoảng x≈700–740, y≈490–5 |
| de-3 | d3-expense-check | 3 | vòng 3 (p2) reviewer fail — a: Đáp án 0 đúng hội thoại; bố cục khớp (nam ngồi máy tính quay sang, nữ đứng cầm phiếu chỉ vào). Lỗi mục 3: tờ hoá đơn nhỏ kẹp ở góc trên trái tờ phiếu (khoảng x≈550–625, y≈270–300) có nét ch |
| de-4 | d4-hotel-window | 3 | v5 vòng 3: cả 3 ứng viên p2 hỏng — chữ giả ở cổ tay áo (3, 3c3), người nam ba tay (3c2) |
| de-4 | d4-order-catalog | 3 | vòng 3 (p2) reviewer fail — a: Đáp án 1 đúng với ảnh (nữ đứng sau chỉ catalogue, nam gõ bàn phím). Lỗi mục 3: catalogue mở ở góc dưới phải có nhãn sản phẩm mang nét chữ giả trên các hộp/chai (khoảng x≈600–900, y≈500–580) |
| de-4 | d4-cold-call | 3 | vòng 3 (p2) reviewer fail — a: Đáp án 0 đúng hội thoại. Lỗi mục 3: cổ tay áo trái của người nam đặt trên bàn (khoảng x≈570–595, y≈478–490) có cụm nét giống chữ giả ("ON"/"O7l"), không phải nút tròn. Lệch nhỏ: cầm điện th |
| de-5 | d5-stopped-line-call | 3 | vòng 3 (p2) reviewer fail — a: Ảnh lệch mô tả rõ: Kaito đứng NGAY TRÊN băng chuyền (giữa hai thanh ray, giữa khung hình), không phải đứng cạnh dây chuyền — không hợp lý trong nhà máy và dễ gây hiểu sai. Xưởng chỉ là căn  |
| de-6 | d6-kickoff-bow | 3 | vòng 3 (p2) reviewer fail — b: (1) Chữ/số giả ở cổ tay áo vest be của người nữ ngồi bên phải (khoảng x≈825,y≈467): nét đọc như 'G59'. (2) Nhân vật 'bạn' (đứng giữa) đeo tai nghe có micro như nhân viên tổng đài, không hợp |
| de-6 | d6-store-sale-ask | 3 | vòng 3 (p2) reviewer fail — b: Chữ giả trên gáy sách ở kệ bên trái: gáy vàng tầng thứ ba từ trên (khoảng x≈120,y≈405) có một cụm nét như một từ Latin viết tay, và gáy trắng sát mép trái (x≈5,y≈420) có ký tự lạ; đọc được  |
| de-8 | d8-colleague-other-line | 2 | vòng 3 (p2) reviewer fail — b: Chữ giả ở cổ tay áo: cổ tay áo phải của người nam (góc dưới phải, khoảng x≈850, y≈440 trên ảnh 1024px) có các nét đen giống chữ 'ƧNV', nhìn ở cỡ thường cũng thấy như ký tự. Ngoài ra lệch mô |
| de-8 | d8-budget-trio-table | 2 | vòng 3 (p2) reviewer fail — b: Chữ giả ở cổ tay áo: tay áo phải của người nữ áo xanh dương (bên phải ảnh, khoảng x≈820–850, y≈505–515) có dãy nét đen giống chữ 'OZZO'/'ƆƧƧO', đọc như ký tự chứ không phải cúc tròn. Còn lạ |
| de-8 | d8-two-sample-chairs | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Cả ba ảnh vẫn để Hina ngồi ghế đen (lặp lỗi cũ). Ca-ta-lô ở ảnh 2c2 và 2c3 có tiêu đề chữ giả; ảnh 2 có dòng chữ giả nhỏ ở chân trang ca-ta-lô và ký hiệu ở cổ tay áo. |
| de-8 | d8-career-window-counter | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Cả ba ảnh đều lặp lỗi cổ tay áo vest của trưởng ban có ký hiệu giống chữ (khi phóng to đọc như 'cogs', 'codo', 'GKO'). Ngoài ra Rin không thấy rõ đang nói. |
| de-8 | d8-catalog-room-leaflet | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Tờ thực đơn trong cả ba ảnh đều có tiêu đề hoặc dòng chữ giả (lặp lỗi cũ). Nam cũng nắm tờ thực đơn, trông như đang trao nhận. |
| de-9 | d9-guide-door-hold | 2 | vòng 3 (p2) reviewer fail — a: Lỗi vai/hướng: vị khách (phần phải ảnh, ~x 620–780) đang bước ra khỏi phòng về phía người xem — chính diện, chân bước tới trước, lưng quay về bàn ghế trong phòng — chứ không bước vào phòng. |
| de-9 | d9-newsletter-ask | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Bản tin trong cả ba ảnh vẫn có dòng tiêu đề chữ giả rõ nét (lặp lỗi cũ). Ở ảnh 2 và 2c3, Kaito cũng nắm tờ bản tin, trông như đang trao nhận. |
| de-9 | d9-truck-queue-call | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Cả ba ảnh vẫn có huy hiệu oval giống logo hãng xe trên lưới tản nhiệt (lặp lỗi cũ). Ảnh 2c3 còn có nhãn và biển số có ký tự giả trên thùng xe. |
| de-9 | d9-booth-report-top | 2 | vòng 3 (p2) reviewer fail — a: Lỗi giải phẫu: người nữ tóc tím có ba bàn tay trên tờ tài liệu — một tay cầm bút ở mép trên (~450,290), một tay ôm mép phải tờ giấy (~525,355) và một tay từ ống tay áo trái phía dưới (~395, |
| de-9 | d9-locked-id-card | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Ảnh 2 vẫn có hai laptop (lặp lỗi cũ). Ở ảnh 2c2, thẻ treo phụ ở đầu dây có ký tự giả; ở ảnh 2c3, thẻ có các ký hiệu nhỏ giống chữ, và cô cầm thẻ sát tai bên điện thoại. |
| de-10 | d10-calendar-sticker | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Ảnh 2c2 và 2c3 có lịch đầy chữ số và tiêu đề chữ giả. Ảnh 2 lịch trơn nhưng nhãn đỏ dán lên chính tờ hoá đơn chứ không dán vào ô lịch (lặp lỗi cũ). |
| de-10 | d10-cracked-bottle-box | 2 | v5 vòng 3: cả 3 ứng viên p2 hỏng — Đáp án cần đúng 2 chai nứt, nhưng phóng to thì ảnh 2 có cả 5 chai nứt, ảnh 2c2 có 3–4 chai nứt, ảnh 2c3 có 3 chai nứt (lặp lỗi cũ). |
| de-10 | d10-printer-it-man | 2 | vòng 3 (p2) reviewer fail — b: Ký tự giả trên máy móc: mặt trước máy in/photocopy (giữa ảnh, khoảng x≈545, y≈432) có một ký tự đen giống chữ Hán '司'/'口' như logo hãng, đọc được như chữ. Ngoài ra máy in là máy photocopy l |
| de-10 | d10-home-seminar-call | 2 | vòng 3 (p2) reviewer fail — b: Ký tự giả trên máy móc: trên mặt bên máy in để bàn (góc dưới phải, khoảng x≈830–845, y≈555) có một nhãn đen nhỏ giống chữ 'ETS'/'Ƨ' ngay trên nút xanh. Còn lại: người nữ tóc tím ngồi trước  |
