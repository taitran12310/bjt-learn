# Runbook: soạn một bộ đề trong một phiên ngắn (SPEC-11 AC-11-15)

Mỗi bộ đề làm trong **một phiên Claude Code mới**. Phiên chính chỉ điều phối; mọi trạng thái nằm trong file, không cần ngữ cảnh
của phiên trước. Agent soạn và reviewer luôn là agent riêng (Opus, ngữ cảnh trống), chỉ nhận prompt ngắn + brief + gói.

## Prompt mở phiên

> Làm Đề <n> theo docs/pipeline/runbook.md. Lặp: chạy `node scripts/set-pipe.mjs next <n>`, làm đúng bước nó in, cho tới khi in
> "Chữ + hình đủ 2 pass". Báo tôi ngắn gọn sau mỗi vòng duyệt và khi xong.

## Luật cho phiên điều phối

- Chỉ chạy `set-pipe` / `gen-art` và giao agent theo đúng prompt `next` in ra (thay `<k>`, `<x>`, `<ngày>`). Không tự đọc gói, mảnh đề,
  hay file duyệt vào ngữ cảnh: `set-pipe` in tóm tắt đủ dùng.
- (v8) Kiểm khung: `next` có thể in nhiều prompt (mỗi mảnh frames-old một agent) — giao song song, mỗi agent một prompt.
- Agent soạn 3 phần chạy song song; 2 reviewer chạy song song, độc lập (không gửi kết quả người này cho người kia). Gói duyệt > 50 mục thì
  vẫn giao một reviewer cho cả gói (đọc gói theo từng đoạn).
- `gen-art.mjs` đọc `.env`: luôn lọc output `| grep -v -i -E "token|authorization|account"`. Không mở `.env`.
- Hết hạn mức Workers AI: dừng, báo người dùng, chạy lại sau 7h sáng giờ VN.
- Giai đoạn hình: `gen-art queue run`, rồi `gen-art pick <file> scene-<khoá>` cho từng ảnh `generated`, rồi `next`.
- Ghi token mỗi agent (`subagent_tokens` trong thông báo hoàn tất) vào `docs/content-review/usage.md`.
- Phát hành: mẫu reviewer 3 của đợt, bỏ `draft`, dòng README (kết thúc " |"), `npm test` + build nháp + build **sau lần sửa cuối**, commit
  (người dùng cho phép commit mỗi bộ sạch, không hỏi lại). Không push khi chưa được yêu cầu.
