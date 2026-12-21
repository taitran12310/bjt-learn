# SPEC-18: Luồng làm bài — focus, cuộn, thông báo (review UI/UX 2026-12-21)

- Trạng thái: Approved (v3: AC-18-9 câu báo trong vùng status ẩn khỏi màn hình, AC-18-15 ghi rõ đang đọc lời đầu — theo cổng code; v2 theo cổng spec #392)
- Task: BL-25

## Yêu cầu (lời người dùng)

"Hãy cho các sub-agent có chuyên môn cao về design, dùng thêm các skill như ui-ux-pro-max, taste ui,... để review lại UI/UX
và fix lại các lỗi".

Bốn agent review độc lập (skill `ui-ux-pro-max`; skill "taste ui" không có trong phiên) tìm ra các lỗi trong luồng làm bài ở
trang level và trang thi thử. Spec này gom các lỗi về **hành vi** (focus, cuộn, thông báo, xác nhận). Lỗi hiển thị nằm ở
SPEC-19. Mã lỗi (L-, M-, A-) lấy theo báo cáo gộp `ui-review/tong-hop.md` trong thư mục ghi chú của phiên.

## Phạm vi

- Trong: `quiz.mjs` (luyện level), `study.mjs` (máy thi), `player.mjs` (nút Nghe), `mock.css`, HTML khung thi
  (`pages.mjs` → `mockShell`) và thẻ câu (`components.mjs` → `questionCard`).
- Ngoài: đổi bố cục thẻ câu, bảng số câu bấm được, đổi vị trí nút Bắt đầu, nút mới trong hộp hoàn thành, đổi màu accent
  (để người dùng quyết, xem "Câu hỏi mở").
- Ràng buộc: CSS+JS mỗi trang < 61 440 B (AC-1-18), `/thi-thu/` chỉ còn ~926 B nên phần thêm vào `study.mjs`, `player.mjs`,
  `mock.css` phải thật gọn; không thêm z-index ≥ 20 vào `style.css`; không ghi "đề thật chỉ phát/nghe một lần" (AC-1-9).

## Tiêu chí chấp nhận

### Trang level (luyện tập, `quiz.mjs`)

- **AC-18-1** (L-1, A-5) Sau khi chấm một câu, focus chuyển tới dòng phản hồi `.feedback` của thẻ đó (`tabindex="-1"`,
  `preventScroll`). Chữ phản hồi được ghi trước rồi mới chuyển focus. Focus không còn rơi về `<body>` khi nút vừa bấm bị
  vô hiệu hoá.
- **AC-18-2** (L-2) Khi trả lời xong câu cuối cùng, hộp hoàn thành `[data-done]` nhận focus (`tabindex="-1"`) và được
  cuộn vào giữa màn hình.
- **AC-18-3** (L-6) Thanh điểm ghi cả số câu đã làm: "Đã làm *a*/*n* · Đúng *c*" (HTML ban đầu là "Đã làm 0/n · Đúng 0").
  Các số không bị tách bởi khe `gap` của flex (L-9).
- **AC-18-4** (L-7) "Làm lại từ đầu": nếu đã làm ít nhất 1 câu và chưa xong cả bài thì hỏi `confirm` trước khi xoá. Sau khi
  xoá, focus về tiêu đề `#qz-h` (`tabindex="-1"`).

### Trang thi thử (`study.mjs`, khung thi)

- **AC-18-5** (M-1) Khối kết quả `section.mock-result` nằm **trước** `.mock-parts` trong HTML. Sau khi nộp bài, người dùng
  thấy kết quả ở đầu, các câu xem lại nằm bên dưới. Ghi chú kết quả có thêm câu "Xem lại đáp án từng câu ở bên dưới."
- **AC-18-6** (M-7) Thẻ câu ở chế độ thi (`mode: 'mock'`) có `.feedback` **không** mang `role="status"`/`aria-live`. Thẻ ở
  trang level vẫn giữ nguyên.
- **AC-18-7** (M-8) Vùng `[data-progress]` (`role=status`) chỉ được ghi lại khi đổi câu, không ghi lại khi chọn đáp án.
- **AC-18-8** (M-9, bản nhỏ) Ở phần cho quay lại (phần 3), vạch tiến độ tô `done` cho câu đã trả lời, `cur` cho câu đang
  xem, `todo` cho câu chưa trả lời, theo đáp án chứ không theo vị trí. Thanh `--done` của phần 3 bằng tỉ lệ số câu đã trả
  lời trên số câu của phần. Phần 1–2 giữ cách tô cũ. Vì vạch phần 3 đổi theo đáp án, vạch được vẽ lại cả khi chọn đáp án.
- **AC-18-9** (M-5) Khi một phần hết giờ và máy tự sang phần sau, câu "Hết giờ phần *N*, đã sang phần *N+1*." được báo
  cả bằng mắt lẫn cho trình đọc màn hình: (1) dòng `[data-noback]` ghi câu này cho câu đầu tiên của phần mới (ghi đè dòng
  "không quay lại"); (2) vùng `[data-progress]` (`role=status`) ghi câu này ở đầu nội dung một lần, trong lần ghi khi đổi
  sang câu đầu của phần mới (AC-18-7). Trong vùng này câu báo nằm trong `<span class="skip">` (ẩn khỏi màn hình, trình đọc
  vẫn đọc) để thanh dính trên không cao thêm (đo ở 375 px: 159 px nếu hiện). Sang câu tiếp theo thì hai dòng trở lại bình
  thường; quay lại câu đó (phần 3) thì không báo lại.
- **AC-18-10** (M-11) Hai hộp xác nhận nộp bài (nút Nộp bài trên thanh và nút Nộp ở câu cuối) nói số câu chưa trả lời khi
  có câu chưa làm: "Còn *k* câu chưa trả lời. Nộp bài?". Không còn câu trống thì chỉ hỏi "Nộp bài?".
- **AC-18-11** (M-10) Đang thi (đã bắt đầu, chưa nộp) mà rời trang thì trình duyệt hỏi lại (`beforeunload`,
  `preventDefault`). Chưa bắt đầu hoặc đã nộp thì không hỏi.
- **AC-18-12** (M-13) Bấm "Làm lại" ở màn kết quả thì focus chuyển tới nút bắt đầu đầu tiên `[data-start]`.
- **AC-18-13** (M-2(1), A-2) Khi đang thi (`html.mock-js` và thanh điều hướng đang hiện), trang có `scroll-padding-bottom` đủ
  cho thanh điều hướng dính đáy và `scroll-padding-top` đủ cho header cộng thanh trạng thái dính trên. Đo được: ở 1280×800
  và 375×812, Tab tới mọi control của trình phát và nhóm tốc độ thì hình chữ nhật của control đang focus không giao với
  `.mock-nav` và không giao với `.mock-bar`.
- **AC-18-14** (M-3) Nút trong `.mock-nav` không xuống dòng (`white-space: nowrap`). `.mock-noback` rỗng không chiếm chỗ.

### Trình phát (`player.mjs`)

- **AC-18-15** (M-6) Bấm nút "Nghe" luôn đọc lại từ lời đầu tiên, kể cả khi đang đọc (cả khi đang ở lời đầu) hoặc đang tạm dừng. Nút ⏯ trong trình
  phát vẫn là tạm dừng/đọc tiếp. Quy tắc câu dẫn đọc một lần (`data-heard`, SPEC-14) giữ nguyên.

### Chung

- **AC-18-16** Mọi trang vẫn dưới ngân sách CSS+JS 61 440 B. `npm test` pass. Không có z-index mới ≥ 20 trong `style.css`.

## Luồng chạy

```mermaid
flowchart TD
  subgraph Level["Trang level (quiz.mjs)"]
    A[Bấm phương án] --> B[markCard: chấm, khoá nút]
    B --> C[focus .feedback - AC-18-1]
    C --> D[Cập nhật 'Đã làm a/n · Đúng c' - AC-18-3]
    D --> E{Đã làm hết?}
    E -- có --> F[Hiện hộp hoàn thành, cuộn + focus - AC-18-2]
    E -- chưa --> A
    G[Làm lại từ đầu] --> H{Đang làm dở?}
    H -- có --> I[confirm] --> J
    H -- không --> J[Xoá, focus #qz-h - AC-18-4]
  end
  subgraph Mock["Trang thi thử (study.mjs)"]
    S[Bắt đầu] --> T[show: đổi câu]
    T --> U[ghi progress khi đổi câu - AC-18-7]
    U --> V[vạch phần 3 theo đáp án - AC-18-8]
    T --> W{Hết giờ phần?}
    W -- có --> X[sang phần sau + 'Hết giờ phần N' - AC-18-9]
    T --> Y[Nộp: confirm kèm số câu trống - AC-18-10]
    Y --> Z[Kết quả ở trên các câu xem lại - AC-18-5]
    Z --> R[Làm lại: focus nút bắt đầu - AC-18-12]
    S -.-> BU[beforeunload hỏi khi đang thi - AC-18-11]
  end
```

## Rủi ro

- Ngân sách `/thi-thu/` chỉ còn ~926 B. Nếu vượt, phải tách tiếp (ví dụ chuyển luật chỉ trang khác dùng ra khỏi `style.css`).
  Không được bỏ bớt test ngân sách.
- `beforeunload` có thể làm phiền khi người dùng chủ ý rời trang. Đây là hành vi chuẩn của trình duyệt cho bài làm dở.
  Bài thi không lưu giữa chừng nên mất bài là rủi ro lớn hơn.
- Dời khối kết quả lên trước `.mock-parts` làm đổi thứ tự DOM. Test SPEC-17 về thứ tự **bên trong** khối kết quả giữ nguyên.

## Câu hỏi mở (để người dùng quyết, không làm trong spec này)

- L-3: tách màu tương tác khỏi màu level (J1 hover viền đỏ trùng màu "sai").
- L-8: link neo "Từ vựng · Luyện tập" trên hero level, hoặc thu gọn từ vựng trên mobile.
- L-2: thêm nút "Làm lại" và link level sau/Thi thử vào hộp hoàn thành.
- M-2(2): đổi lưới thẻ câu để nút Nghe nằm sát hình.
- M-9: bảng số câu bấm được ở phần 3.
- M-15: số câu trong phần so với số câu toàn bài.
- M-17: đưa nút Bắt đầu lên màn hình đầu trên mobile.
- A-3: bỏ dính header khi thi ở màn xoay ngang.
