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

## Chạy theo nhóm 2–5 bộ (v9, AC-11-26 … AC-11-29)

> Làm nhóm Đề <a>–<b> theo docs/pipeline/runbook.md. Lặp: chạy `node scripts/set-pipe.mjs next-batch <a>-<b>`, làm đúng mọi việc nó in
> (lệnh chạy lần lượt, prompt giao song song), cho tới khi mọi bộ land.

- `start-batch <a>-<b>` lập kế hoạch cả nhóm (mã chung ≤ cap, khác dạng); lỗi thì tự hoàn tác. Bị ngắt giữa chừng (không kịp hoàn tác):
  xoá `tools/work/de-<n>/` của nhóm, `git checkout src/content/mock-sets/_topics.json`, chạy lại.
- `next-batch` in tối đa k prompt agent (`--agents k`, mặc định 6) và tối đa **một agent sửa** cả nhóm (`fixer.json`). Không tự chạy
  `merge`/`land` khi agent sửa đang chạy (lệnh sẽ từ chối). Chỉ chạy lại `next-batch` sau khi agent sửa đã báo xong (không chạy giữa lúc nó
  đang ghi): bước sửa hết khi mọi câu đã đổi hash, lúc đó `fixer.json` bị xoá.
- Kiểm khung: `frames-batch` (một lượt cả nhóm, prompt agent in ra) → chạy lại `frames-batch` khi agent xong để phân `frames.json` về từng bộ.
- `record` của bộ trong nhóm ghi `staged-*.json` trong `tools/work/de-<n>/`. Xong chữ: thêm dòng README + usage của bộ, `land <n>` theo thứ
  tự số bộ; `land` chạy `npm test` trên cây của chỉ mục rồi in lệnh commit — chạy đúng lệnh đó (một commit mỗi bộ).
- **Chạm giới hạn sử dụng**: dừng; ở phiên mới chạy lại `next-batch` (mọi trạng thái nằm trong file; agent dở thì giao lại).
- **Hạ nhóm 5 → 3** (yêu cầu người dùng): `next-batch <a>-<b> --active <x>-<y>` với x = bộ nhỏ nhất chưa land; **báo người dùng ngay**
  bộ nào chạy, bộ nào tạm dừng, lý do. Bộ tạm dừng chạy tiếp sau khi các bộ trước land: `--active <bộ tiếp>-<b>`.
