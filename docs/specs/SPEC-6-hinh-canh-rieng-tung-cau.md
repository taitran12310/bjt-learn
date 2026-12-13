# SPEC-6: Mỗi câu một hình cảnh riêng + chỉnh thiết kế nhân vật

- Trạng thái: Draft (v4 — reception dùng người phụ làm khách)
- Task: BL-7
- Liên quan: SPEC-1 (mục "Nguồn hình", "5 nhân vật anime chủ đạo", bảng khoá hình cảnh; AC-1-6 duyệt 2 reviewer, AC-1-24, AC-1-25).
  Spec này **thay** bảng khoá hình cảnh và mô tả Sora/Kaito/người phụ của SPEC-1.

## Yêu cầu (lời người dùng)

> "Hiện tại 1 số câu đang dùng lại hình ảnh (bị trùng hình với câu khác) => hãy sửa lại để mỗi câu một hình ảnh khác nhau.
> Về nhân vật, việc mặc vest kèm áo choàng nhìn hơi kì. hãy bỏ áo choàng đi.
> nhân vật đeo tai nghe và nghe điện thoại cũng không hợp lý. có thể thay tai nghe bằng băng đô.
> Các nhân vật phụ tôi cũng muốn tạo theo phong cách của nhân vật chính.
> Về việc tạo ảnh, nếu như bị limit thì nên ghi nhận task và để sang hôm sau hồi neurons rồi tạo tiếp."

## Hiện trạng

- 25 câu có `scene` nhưng chỉ có 16 hình: `phone` dùng cho 6 câu (j1p-q02, j1-q02, j1-q03, j2-q02, j3-q02, j3-q03),
  `boss-talk` cho 3 câu (j1p-q04, j2-q04, j2-q05), `client-meeting` cho 3 câu (j1p-q03, j1-q04, j2-q03).
- Kaito: vest xám than + **áo choàng ngắn đỏ**. Sora: **tai nghe điện thoại**, phải dùng ảnh mẫu phụ `sora-plain.png` cho cảnh cầm ống nghe.
- Người phụ (đồng nghiệp, khách thứ hai) là "nhân viên văn phòng chung chung", prompt vẽ đơn giản nên lệch phong cách với nhân vật chính.

## Phạm vi

Làm:
1. **Thiết kế nhân vật**
   - **Kaito**: vest xám than, áo sơ mi trắng, cà vạt đỏ, **không áo choàng** (không có vật gì khoác trên vai).
   - **Sora**: **băng đô** (headband) màu xanh dương nhạt trên tóc thay cho tai nghe; **không** đeo tai nghe trong mọi hình.
     Bỏ ảnh mẫu phụ `sora-plain.png` (không còn cần).
   - Hina, Rin, Ouka giữ nguyên.
   - Tạo lại ảnh mẫu `tools/art/ref/kaito.png`, `tools/art/ref/sora.png` theo thiết kế mới (người làm site chọn bản đúng: không áo choàng / có băng đô, không tai nghe).
2. **Nhân vật phụ cùng phong cách** (không tên, không phải nhân vật thứ 6, không phải "nhân vật chủ đạo" theo AC-1-25):
   cùng phong cách chibi anime, cel shading, nét viền đậm như 5 nhân vật chính, mỗi người có một ảnh mẫu `tools/art/ref/extra-<id>.png`
   để giữ cùng mặt/áo giữa các hình:
   - `extra-man` — nhân viên nam trẻ, tóc nâu ngắn gọn, vest xanh navy, cà vạt xám (đồng nghiệp ngồi bàn, người nghe trong phòng họp).
   - `extra-senior` — nam trung niên, tóc muối tiêu, kính chữ nhật, vest xám (khách, người nghe lớn tuổi).
   - `extra-woman` — nữ nhân viên, tóc đen buộc đuôi ngựa thấp, vest màu be (đồng nghiệp nữ, khách nữ).
   Danh mục người phụ nằm trong `art.mjs` (`EXTRAS`: id, giới tính, vai, ngoại hình) để prompt, alt và test dùng chung.
   Cảnh có người phụ truyền ảnh mẫu người phụ làm tham chiếu; API nhận **tối đa 4 ảnh tham chiếu** mỗi lần gọi.
   **Cảnh đông người** (người dùng chọn phương án 1, 2026-12-13): cảnh cần nhiều người hơn số ảnh tham chiếu còn chỗ
   (`leaving` 3 đồng nghiệp, `chart-line` 4 người, `chart-bar` 4 người, `presentation-man` nhiều người nghe) dùng ảnh mẫu người phụ
   còn chỗ, **những người còn lại vẽ cùng phong cách chibi anime nhưng không cố định mặt** (không ảnh mẫu); prompt yêu cầu mỗi người
   một khuôn mặt/kiểu tóc khác nhau, không lặp lại cùng một người trong một hình.
   Bỏ câu prompt cũ cho người phụ "drawn simply, clearly not the main characters" (`EXTRA` trong `scripts/art-prompts.mjs`) và thay bằng
   câu cùng phong cách với nhân vật chính.
3. **Mỗi câu một hình**: 25 câu có `scene` dùng 25 khoá khác nhau (thêm 9 khoá). Bảng khoá thay bảng của SPEC-1:

   | Khoá | Hình | Câu |
   |---|---|---|
   | `meishi` | Kaito cầm danh thiếp bằng hai tay trao cho Hina đang đưa tay nhận | j4-q01 |
   | `leaving` | Chiều tối, Hina cầm cặp chuẩn bị về, ba đồng nghiệp nam (người phụ) vẫn ngồi làm việc ở máy tính | j4-q02 |
   | `desk-pen` | Hina ở bàn không có bút; bàn bên cạnh của Sora có một cây bút vàng | j4-q03 |
   | `mentor-talk` | Kaito (cấp trên) nói chuyện với Hina (nhân viên mới, ôm sổ tay) | j4-q04 |
   | `reception` | Quầy lễ tân tầng 1: một khách nam mặc vest (người phụ `extra-man`, không phải Kaito vì j4-q04 Kaito là người được hẹn gặp) đứng trước quầy nói với Sora (lễ tân) sau quầy | j4-q05 |
   | `phone-memo` | Sora ngồi bàn, một tay cầm ống nghe, tay kia viết giấy ghi lời nhắn; máy tính xách tay gập | j3-q01 |
   | `phone` | Hina ngồi bàn cầm ống nghe điện thoại; bàn bên cạnh (của cấp trên) trống, ghế không người | j3-q02 |
   | `phone-name` | Rin ngồi bàn cầm ống nghe, nghiêng người lắng nghe với vẻ hơi khó nghe, tay kia cầm bút trên tờ giấy nhớ | j3-q03 |
   | `phone-calendar` | Sora ngồi bàn nghe điện thoại, trước mặt là cuốn lịch để bàn | j3-q04 |
   | `whiteboard-talk` | Kaito và Sora đứng nói chuyện cạnh bảng trắng có lịch trống | j3-q05 |
   | `chart-bar` | Rin đứng cạnh màn hình biểu đồ cột chỉ tay; bốn người phụ ngồi quanh bàn ghi chép | j2-q01 |
   | `phone-reception` | Sora đứng sau quầy lễ tân cầm ống nghe của điện thoại để trên quầy | j2-q02 |
   | `client-meeting` | Tại công ty khách: Kaito và Rin (người phụ trách bên khách) ngồi cùng bàn họp, có tài liệu trên bàn | j2-q03 |
   | `boss-schedule` | Ouka (nữ trưởng ban) ngồi bàn chỉ vào màn hình laptop; Kaito đứng cạnh ghi vào sổ tay | j2-q04 |
   | `boss-talk` | Ouka ngồi ở bàn, Kaito đứng trước bàn trao đổi với vẻ băn khoăn | j2-q05 |
   | `chart-line` | Rin đứng cạnh màn chiếu chỉ vào biểu đồ đường; bốn người phụ nam ngồi quanh bàn, có người ghi chép | j1-q01 |
   | `phone-deadline` | Kaito ngồi bàn cầm ống nghe, hơi cúi đầu vẻ áy náy; lịch treo tường phía sau có một ngày khoanh đỏ | j1-q02 |
   | `phone-request` | Rin đứng cạnh bàn cầm ống nghe, trên bàn có laptop mở, chồng bìa hồ sơ và một phong bì | j1-q03 |
   | `price-negotiation` | Phòng họp công ty khách: Kaito và Rin ngồi đối diện, trên bàn có máy tính bỏ túi, bảng báo giá và vài hộp hàng mẫu | j1-q04 |
   | `phone-man` | Kaito ngồi bàn gọi điện, trước mặt là tập tài liệu đề xuất mở sẵn | j1-q05 |
   | `apology` | Phòng họp của khách: Ouka và một khách nam lớn tuổi (người phụ) ngồi; Kaito đứng hai tay thẳng cúi đầu sâu; trên bàn có sản phẩm hỏng | j1p-q01 |
   | `phone-complaint` | Bàn chăm sóc khách hàng: Hina cầm ống nghe, vẻ mặt xin lỗi, trên bàn là hộp các-tông đã mở có một món hàng | j1p-q02 |
   | `proposal-feedback` | Phòng họp công ty khách: Rin cầm tập đề xuất, vẻ mặt lịch sự nhưng hơi ngần ngại; Kaito ngồi đối diện, laptop mở | j1p-q03 |
   | `boss-report` | Ouka ngồi bàn; Kaito đứng trước bàn cầm một tờ báo cáo và một linh kiện nhỏ | j1p-q04 |
   | `presentation-man` | Kaito đứng trước màn chiếu trình bày, các người phụ ngồi quanh bàn nghe | j1p-q05 |

   Mô tả `scene.vi` của câu và `alt` của hình phải **tả đúng hình thật** sau khi tạo (luật sẵn có của SPEC-1): nếu hình lệch mô tả
   mà đáp án và phương án nhiễu vẫn đúng/sai rõ ràng thì sửa mô tả cho khớp hình; ngược lại tạo lại hình.
4. **Tạo ảnh và hạn mức**: tạo bằng `scripts/gen-art.mjs` như cũ (mặc định `flux-2-klein-4b`, cảnh nhạy số người dùng `flux-2-dev`).
   Khi API báo hết hạn mức ngày (gói Free 10.000 neurons, reset 0h UTC = 7h sáng giờ Việt Nam), script **dừng cả lượt** (hiện đã dừng) và
   **(mới)** in đủ danh sách khoá chưa tạo: khoá vừa lỗi **và mọi khoá phía sau chưa thử**, dạng `Chưa tạo được: a, b, c`, thoát mã ≠ 0.
   Việc nhận diện lỗi hạn mức tách thành hàm thuần `isQuotaError(status, message)` và việc lập danh sách còn thiếu thành hàm thuần
   `remainingKeys(keys, failedKey)` trong `scripts/lib/` (có test). Người làm việc **ghi danh sách còn thiếu vào task BL-7**
   (log_progress, trạng thái `paused`) và hôm sau tạo tiếp; không đổi sang dịch vụ trả phí.
   **Trạng thái trung gian**: khoá mới chỉ được thêm vào `SCENES`/`SCENE_KEYS` (art.mjs) **khi ảnh của nó đã được pick** (có file + dòng
   manifest), vì AC-1-24 bắt mọi khoá phải có ảnh. Câu nào chưa có ảnh mới thì vẫn trỏ khoá cũ (có thể còn dùng chung) để build không gãy;
   khoá cũ đã có thì thay ảnh tại chỗ khi ảnh mới được pick. AC-6-1 chỉ kiểm ở **trạng thái cuối** (đủ 25 ảnh).
5. Duyệt lại: mọi câu đổi ảnh (hash mục đổi) qua 2 reviewer AI nhìn ảnh thật (AC-1-6) trước khi build thật. Reviewer cũng xem
   **các nhóm cảnh gần nhau** có phân biệt rõ bằng mắt không: (`client-meeting`, `price-negotiation`, `proposal-feedback`),
   (`boss-talk`, `boss-schedule`, `boss-report`), (`chart-line`, `chart-bar`); hai hình trong một nhóm phải khác bố cục/đồ vật chính
   nhìn thấy ngay (không chỉ khác chi tiết nhỏ).

Không làm: đổi nội dung câu hỏi/đáp án (trừ `scene.vi` cho khớp hình), thêm câu mới, đổi icon/banner.

## Tiêu chí chấp nhận

- **AC-6-1** (trạng thái cuối) Mỗi khoá trong `SCENE_KEYS` được đúng **một** câu dùng, và mọi câu có `scene` dùng khoá riêng: 25 câu ↔ 25 khoá,
  file ảnh `img/scene/<khoá>.jpg` của các khoá khác nhau có `sha256` khác nhau (test). 2 reviewer xác nhận các nhóm cảnh gần nhau
  (mục 5 phạm vi) phân biệt rõ bằng mắt. Test luôn chạy được ở trạng thái trung gian: mọi khoá đang có trong `SCENE_KEYS` có `sha256`
  khác nhau và mỗi khoá **mới** (không thuộc 16 khoá cũ) chỉ được một câu dùng; điều kiện "đủ 25 khoá, mỗi khoá đúng một câu" chỉ assert
  khi cả 9 khoá mới đã có trong `SCENE_KEYS`, trước đó test ghi `todo` (không đỏ). Khi chưa đủ ảnh task BL-7 ở `paused`.
- **AC-6-2** Kaito không có áo choàng: `art.mjs` (`CHARACTERS.kaito.look`, mọi `alt`), `scene.vi` của mọi câu, `scripts/gen-art.mjs` và
  `scripts/art-prompts.mjs` không còn chữ "áo choàng"/"cape" (trừ câu cấm dạng "no cape") (test quét); ảnh mẫu mới và mọi hình cảnh có Kaito
  không có áo choàng (2 reviewer xem ảnh).
- **AC-6-3** Sora đeo băng đô, không tai nghe: `CHARACTERS.sora.look` có "băng đô"; `art.mjs` (mọi `alt`), `scene.vi` của mọi câu và hai script
  không còn "tai nghe"/"headset"/"headphone" (trừ câu cấm dạng "NO headset") (test quét); prompt Sora có headband; không còn ảnh mẫu
  `sora-plain`, biến thể `plain` và cảnh nào trỏ tới nó; mọi hình có Sora không có tai nghe (2 reviewer xem ảnh).
- **AC-6-4** Người phụ cùng phong cách: `EXTRAS` có 3 người phụ (id, giới tính, vai, ngoại hình), mỗi người có ảnh mẫu `tools/art/ref/extra-<id>.png`
  tạo cùng câu phong cách với nhân vật chính; cảnh có người phụ khai báo người phụ trong `extras` của cảnh và truyền ảnh mẫu khi tạo
  (manifest `reference` của ảnh cảnh chứa `extra-…`); tổng ảnh tham chiếu mỗi cảnh ≤ 4 (test). Cảnh đông người ghi số người không có ảnh mẫu
  (`crowd`) và prompt có câu cùng phong cách + mỗi người một gương mặt khác nhau (test). Prompt không còn "drawn simply"/"clearly not the main
  characters" (test). Người phụ không có tên riêng trong alt/mô tả; AC-1-25 (đúng 5 nhân vật chủ đạo) vẫn đúng.
- **AC-6-5** Ảnh cảnh mới đúng định dạng cũ: 1024×640, ≤ 220 KB, có dòng manifest khớp `sha256`, `model`, `prompt`, ngày (test sẵn có).
- **AC-6-6** `scene.vi` và `alt` của từng cảnh tả đúng hình thật (người, giới tính, số người, đồ vật, tư thế), đối chiếu được với đáp án
  và 3 phương án nhiễu; mỗi câu đổi ảnh có 2 báo cáo reviewer AI "pass" ở hash mới (validate `--require-review`).
- **AC-6-7** Hết hạn mức (**mã mới**): hàm thuần `isQuotaError(status, message)` nhận ra lỗi hạn mức (HTTP 429, hoặc thông báo có
  neuron/allocation/quota) và không nhận nhầm lỗi khác (3030 bộ lọc, 400 thường); `remainingKeys(keys, failedKey)` trả khoá lỗi + mọi khoá
  phía sau (test cả hai trong `tests/lib.test.mjs`). `gen-art.mjs` dùng hai hàm này: dừng ở lỗi hạn mức đầu tiên, không gọi API tiếp,
  in `Chưa tạo được: <đủ danh sách>` (khoá đã lỗi trước đó trong lượt vì lý do khác, ví dụ 3030 sau 3 lần thử, cộng khoá lỗi hạn mức
  và mọi khoá chưa thử, không trùng) và thoát mã ≠ 0. Phần còn thiếu được ghi vào BL-7 (`paused`) kèm danh sách khoá; khoá mới chỉ vào
  `SCENE_KEYS` khi có ảnh, câu chưa có ảnh mới vẫn trỏ khoá cũ nên `node build.mjs --draft` và test build vẫn qua ở mọi trạng thái trung gian.
- **AC-6-8** Tài liệu cập nhật: SPEC-1 (thiết kế Sora, Kaito, người phụ, bảng khoá → trỏ sang SPEC-6), README/CHANGELOG (Unreleased) ghi thay đổi.

## Luồng chạy

```mermaid
flowchart TD
  A[Sửa thiết kế: art.mjs CHARACTERS + EXTRAS, art-prompts.mjs] --> B[Tạo ảnh mẫu kaito, sora, 3 người phụ]
  B --> C{Ảnh mẫu đúng? không áo choàng, có băng đô, cùng phong cách}
  C -->|không| B
  C -->|có| D[pick → tools/art/ref/]
  D --> E[Tạo hình cảnh theo bảng khoá, cảnh đông người: ảnh mẫu còn chỗ + người cùng phong cách]
  E --> Q{API báo hết hạn mức?}
  Q -->|có| P[Dừng lượt, in khoá lỗi + mọi khoá chưa thử, ghi vào BL-7, paused] --> W[Hôm sau sau 7h VN] --> E
  Q -->|không| F{Hình khớp mô tả, đáp án, phương án nhiễu?}
  F -->|lệch nhưng đáp án vẫn rõ| G[Sửa scene.vi + alt cho khớp hình]
  F -->|lệch làm sai đáp án| E
  F -->|khớp| H[pick → src/assets/img/scene + manifest]
  G --> H
  H --> I[Thêm khoá vào SCENE_KEYS, câu trỏ khoá mới: hash mục đổi]
  I --> R[2 reviewer AI nhìn ảnh thật]
  R -->|fail| F
  R -->|pass| T{Đủ 25 ảnh?}
  T -->|chưa| E
  T -->|đủ| U[Test trạng thái cuối: 25 câu ↔ 25 khoá, sha khác nhau, không cape/headset, manifest]
```

## Rủi ro

- Hạn mức 10.000 neurons/ngày: klein ~100 neurons/hình, dev ~1.500–2.000 neurons/hình; 25 cảnh + 5 ảnh mẫu + hình làm lại có thể cần 2–3 ngày.
- Model ảnh nhỏ chép phụ kiện từ ảnh tham chiếu và đếm sai người (đã gặp): ảnh mẫu mới không có áo choàng/tai nghe nên giảm rủi ro chép;
  vẫn phải xem từng hình.
- Đổi 25 ảnh làm 25 mục cần duyệt lại: build thật bị chặn tới khi 2 reviewer duyệt xong (đã có 8 mục đang fail từ trước).
- Thêm 9 ảnh (~100–150 KB mỗi ảnh) chỉ tăng dung lượng ảnh tải lười, không ảnh hưởng ngân sách CSS+JS (AC-1-18).

## Câu hỏi mở

- Đã chốt (2026-12-13): cảnh đông người dùng phương án 1 (3 người phụ có ảnh mẫu, người còn lại cùng phong cách, không cố định mặt).
- Thiết kế băng đô (màu xanh dương nhạt, hợp áo xanh của Sora) và 3 người phụ là đề xuất; người dùng xem ảnh mẫu trước khi tạo cảnh.
