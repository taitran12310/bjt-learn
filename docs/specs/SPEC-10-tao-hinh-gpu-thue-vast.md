# SPEC-10: Tạo hình cảnh trên GPU thuê (Vast.ai)

- Trạng thái: Draft (v3 — SPEC-8 v5 (2026-12-18): khoá bị loại có prompt `p2` kiểu B (ngoại lệ của "không đổi prompt" ở mục 1 và 6, prompt do
  SPEC-8 quản lý) và `vast pack --seeds N` tạo N ứng viên `<khoá>-<lần>.png`, `<khoá>-<lần>c<i>.png`; `vast import` nhận mọi ứng viên hợp lệ
  theo luật AC-10-5, một lần tạo. Chi tiết và test ở SPEC-8 mục 10, AC-8-10, AC-8-11; v2 — sửa theo spec gate #353/review #397: thêm `/tools/art/vast/` vào .gitignore (v1 ghi sai là đã có), bước chạy thử vài ảnh thật trước lượt dài, quy tắc nhập khi hàng đợi đổi sau pack và không ghi đè ảnh, ghi ảnh nguyên tử, giữ nguyên torch của image, rủi ro lệch phong cách lên trung bình; v1 — spec đầu)
- Task: BL-17 (tiếp BL-12)
- Dựa trên: SPEC-8 (hàng đợi `tools/art/gen-queue.json`, prompt và ảnh tham chiếu `sceneJob`, duyệt 2 reviewer, `pick`), SPEC-7 mục 2
  (quy trình thuê GPU người dùng tả: thuê → tạo → lấy ảnh về → destroy → kiểm tra → thuê lại tạo các ảnh sai)

## Yêu cầu (lời người dùng)

> "tôi sẽ thue vast ai. hãy chuẩn bị những thứ cần thiết trước" (2026-12-17)

Bối cảnh: hàng đợi còn 240 khoá todo của Đề 3–10. Ngày 2026-12-17 Workers AI trả lỗi 4006 (hết 10 000 neurons/ngày) ngay khoá đầu dù repo chưa
gọi API nào sau giờ đặt lại; token không có quyền xem thống kê. Người dùng chọn thuê GPU trên Vast.ai. "Chuẩn bị trước" = mọi thứ để khi có máy
chỉ cần chép gói lên, chạy một lệnh, lấy ảnh về và nhập vào hàng đợi; người dùng tự thuê, trả tiền và destroy máy.
SPEC-10 thay quyết định 1 "không thuê GPU" của SPEC-8 theo lựa chọn này của người dùng (SPEC-8 ghi đó là cách tạm, cho phép đổi);
phần còn lại của SPEC-8 (prompt, duyệt, pick, số lượt klein) giữ nguyên.

## Phạm vi

1. **Model:** FLUX.2 [klein] 4B (`black-forest-labs/FLUX.2-klein-4B`, Apache 2.0, ~13 GB VRAM) chạy bằng diffusers `Flux2KleinPipeline`
   (cài diffusers từ git main như model card), 4 bước, `guidance_scale` 1.0, bf16, đầu ra 1024×640. Cùng model với Workers AI
   `@cf/black-forest-labs/flux-2-klein-4b` đã tạo Đề 1–2, nên giữ phong cách và cách dùng ảnh tham chiếu nhân vật. Không đổi prompt,
   không đổi `scene.vi`, không đổi quy trình duyệt của SPEC-8.
2. **Gói việc (trên Mac):** `node scripts/gen-art.mjs vast pack [--limit N] [--set de-3,de-4]` lấy các khoá của lượt (`nextBatch`: `todo` và
   `rejected` chưa hết lượt klein, theo thứ tự bộ) và ghi `tools/art/vast/bundle/` rồi nén `tools/art/vast/bundle.tgz` (`COPYFILE_DISABLE=1`, không kèm xattr/`._*` của macOS).
   Thêm dòng `/tools/art/vast/` vào `.gitignore` (gói, ảnh kéo về không vào repo):
   - `jobs.json`: mỗi việc `{ key, file, prompt, refs, width, height, seed, steps, guidance }`. `file` = `<khoá>-<attempts+1>.png` (cùng cách đặt
     tên của `queue run`); `seed` cố định từ khoá + lần (ghi lại được); `refs` = tên ảnh mẫu theo `sceneJob(key).refIds`.
   - `refs/<id>.png`: ảnh mẫu nhân vật/người phụ cần dùng, thu nhỏ cạnh dài 500 px như đường Workers AI (giữ đầu vào giống nhau).
   - `gen.py`, `setup.sh`, `run.sh`, `README.txt` (lệnh dùng trên máy thuê).
   - Gói **không** chứa `.env`, account id, token Cloudflare hay URL API: lệnh pack quét mọi file văn bản của gói bằng `queueSecretErrors`
     với giá trị trong `.env` (nếu có) và từ chối ghi khi có. Máy thuê không cần token nào (model công khai; nếu Hugging Face đòi đăng nhập,
     người dùng tự đặt `HF_TOKEN` chỉ đọc trên máy thuê, không lưu vào repo hay gói).
3. **Trên máy thuê** (image PyTorch của Vast, ≥ 16 GB VRAM, ví dụ RTX 4090/3090/5090):
   - `setup.sh`: kiểm tra mạng trước (pypi.org, github.com, huggingface.co; lỗi thì dừng ngay và in host nào không vào được — máy Vast có thể
     bị lọc mạng), dùng Python có sẵn torch + CUDA của image (không tạo venv mới), cài diffusers từ git, transformers, accelerate, pillow,
     tải model vào cache, kiểm tra `torch.cuda.is_available()`. Không được đổi torch của image: ghi phiên bản torch trước khi cài, cài với
     `--upgrade-strategy only-if-needed`, sau khi cài phiên bản torch phải giữ nguyên, khác thì dừng và báo (đổi image).
   - `run.sh [--limit N]`: chạy `gen.py` ở nền (`setsid nohup`, ghi `run.pid`, `run.log`), gọi lại thì gắn vào log, không chạy trùng;
     `--limit N` chỉ làm N việc đầu (chạy thử). `gen.py` bỏ qua việc đã có ảnh (chạy tiếp được sau khi đứt), mỗi ảnh ghi `out/<file>`
     (PNG 1024×640) và `out/<file>.json` (khoá, model, prompt, refs, seed, steps, guidance, ngày); ghi nguyên tử: ảnh ra file tạm, ghi xong
     `.json` rồi mới đổi tên thành `<file>`, nên ảnh dở khi bị kill không bị coi là xong. Cuối cùng ghi `out/DONE` với số ảnh tạo được/lỗi.
     Một việc lỗi không dừng cả lượt.
   - **Chạy thử trước lượt dài:** `bash run.sh --limit 3` → kéo `out/` về, `vast import`, người làm xem 3 ảnh so với ảnh Đề 1–2 đã duyệt
     (phong cách nhân vật, độ sạch chữ giả) trước khi chạy hết. Lệch rõ thì dừng, báo người dùng, chưa chạy tiếp.
   - Không tự destroy máy: người dùng lấy ảnh về (`scp -r`/`rsync`) rồi destroy, tránh mất ảnh như lỗi watchdog đã gặp ở dự án khác.
4. **Nhập ảnh (trên Mac):** `node scripts/gen-art.mjs vast import <thư mục out>` (đọc `out/jobs.json` do `gen.py` chép kèm): với mỗi việc có ảnh
   hợp lệ (PNG, đúng 1024×640, có `.json` khớp khoá và prompt hiện tại) → chép vào `tools/art/out/scene/<file>` kèm `.json`, `markGenerated` với
   model `flux-2-klein-4b (diffusers, vast)` (đếm vào lượt klein như SPEC-8). Hàng đợi có thể đã đổi sau lúc pack (ví dụ `queue run` của Workers AI
   chạy song song), nên chỉ nhập khi: khoá còn `todo`/`rejected`; số lần tạo của khoá vẫn như lúc pack (`file` = `<khoá>-<attempts+1>.png`);
   chưa có file cùng tên trong `tools/art/out/scene/` (không bao giờ ghi đè). Không đạt điều kiện nào (kể cả ảnh sai cỡ, thiếu, khoá lạ, prompt
   đổi) → bỏ qua và in lý do, khoá không đổi trạng thái; khoá đã `generated` đúng file đó → "đã nhập". In `queue status` sau khi nhập.
5. Sau khi nhập, quy trình SPEC-8 giữ nguyên: 2 reviewer Opus duyệt từng ảnh, `pick` ảnh đạt, `queue reject` ảnh lỗi; lượt sau `vast pack`
   chỉ còn khoá bị loại (thuê lại máy hoặc giữ máy trong lúc duyệt, người dùng chọn). Đường Workers AI (`queue run`) vẫn dùng được song song.
6. Không làm: tự thuê/destroy máy bằng API Vast, model khác (dev, Qwen), đổi prompt, LoRA, đổi quy trình duyệt hay phát hành.

## Tiêu chí chấp nhận

- **AC-10-1** `buildVastJobs(queue, { limit, sets })` (hàm thuần): đúng khoá và thứ tự của `nextBatch`, lọc theo bộ; mỗi việc có prompt và
  `refs` đúng `sceneJob`, `file` = `<khoá>-<attempts+1>.png`, 1024×640, `seed` xác định (cùng khoá + lần → cùng seed, khác khoá → khác),
  4 bước, guidance 1.0. Khoá không còn trong bảng cảnh → lỗi rõ. Test: lib.
- **AC-10-2** `vast pack` ghi đủ `jobs.json`, `refs/` (chỉ ảnh cần dùng, cạnh dài ≤ 500 px), `gen.py`, `setup.sh`, `run.sh`, `README.txt` và
  `bundle.tgz`; không có giá trị bí mật: kiểm tra quét từ chối khi một file có account id/token (test truyền bí mật giả) và gói thật không chứa
  chuỗi `CLOUDFLARE`, `api.cloudflare.com`, `Bearer`; `bundle.tgz` không có `._*`. `.gitignore` có `/tools/art/vast/` (`git check-ignore` khớp).
  Test: lib + chạy lệnh pack.
- **AC-10-3** `gen.py`: dùng `Flux2KleinPipeline.from_pretrained("black-forest-labs/FLUX.2-klein-4B", torch_dtype=bfloat16)`, gọi với
  `image=[ảnh mẫu]`, `prompt`, `height`, `width`, `num_inference_steps`, `guidance_scale`, `generator` theo seed; bỏ qua việc đã có ảnh; lỗi một
  việc thì ghi vào log và đi tiếp; ghi nguyên tử (file tạm → `.json` → đổi tên); `--limit N` chỉ làm N việc đầu; ghi `.json` kèm mỗi ảnh và
  `DONE`. Có chế độ `--dry` (không cần GPU/diffusers) đọc `jobs.json`, kiểm tra đủ ảnh mẫu và in việc sẽ làm (theo `--limit`).
  Test: chạy `python3 gen.py --dry [--limit]` trên gói thật + kiểm mã nguồn (tham số gọi pipeline, thứ tự ghi nguyên tử).
- **AC-10-4** `setup.sh` kiểm tra mạng (pypi, github, huggingface) trước khi cài, dừng với mã lỗi khác 0 và tên host khi không vào được;
  dùng Python có torch sẵn, cài `--upgrade-strategy only-if-needed` và dừng nếu phiên bản torch đổi sau khi cài; `run.sh` chạy nền có pid/log,
  truyền `--limit`, gọi lại không chạy trùng. Cả hai `bash -n` hợp lệ. Test: lib (bash -n, nội dung).
- **AC-10-5** `importVastResults(queue, jobs, files)` (hàm thuần) + `vast import`: ảnh hợp lệ → `generated`, `attempts`/`kleinAttempts` +1,
  `file` trỏ `tools/art/out/scene/<file>`, model `flux-2-klein-4b (diffusers, vast)`; ảnh sai cỡ, không phải PNG, thiếu `.json`, khoá không có
  trong `jobs.json`, prompt khác prompt hiện tại, khoá không còn `todo`/`rejected` (đã `picked`, hoặc `generated` bằng file khác do `queue run`),
  số lần tạo đã đổi sau pack, hoặc đã có file cùng tên ở `tools/art/out/scene/` → bỏ qua kèm lý do, trạng thái không đổi, không ghi đè file;
  nhập lại lần hai không tăng `attempts` ("đã nhập"). Hàng đợi ghi qua `saveQueue` (chặn bí mật). Test: lib + chạy lệnh trên bản sao tạm.
- **AC-10-6** `README.txt` trong gói và mục "Thuê GPU" trong spec này ghi đủ bước cho người dùng: chọn máy, chép gói, `setup.sh`, `run.sh`,
  lấy ảnh về, destroy, `vast import`. `npm test` không lỗi. Test: lib (README có các lệnh) + `npm test`.

## Thuê GPU (cho người dùng)

1. Trên Mac: `node scripts/gen-art.mjs vast pack` (mặc định mọi khoá todo/rejected; `--set de-3` để làm từng bộ).
2. Vast.ai: thuê 1 máy RTX 4090 (hoặc 3090, ≥ 16 GB VRAM; RTX 5090 cần image CUDA ≥ 12.8), image PyTorch (CUDA ≥ 12.1), đĩa ≥ 40 GB,
   chọn máy có mạng tốt; 240 ảnh ước 15–30 phút chạy + 10–15 phút cài và tải model.
3. `scp -P <port> tools/art/vast/bundle.tgz root@<host>:/workspace/` rồi SSH vào: `cd /workspace && tar xzf bundle.tgz && cd bundle &&
   bash setup.sh` (lỗi mạng hoặc torch đổi → destroy, thuê máy khác).
4. Chạy thử: `bash run.sh --limit 3`; trên Mac `rsync -a -e 'ssh -p <port>' root@<host>:/workspace/bundle/out/ tools/art/vast/out/` rồi
   `node scripts/gen-art.mjs vast import tools/art/vast/out`; xem 3 ảnh so với Đề 1–2. Ổn thì chạy hết: `bash run.sh` (giữ máy trong lúc xem).
5. Xong (`out/DONE`): kéo lại `out/` (và `run.log`) bằng lệnh rsync trên, kiểm số ảnh, rồi destroy máy.
6. Trên Mac: `node scripts/gen-art.mjs vast import tools/art/vast/out` → duyệt theo SPEC-8.

## Luồng chạy

```mermaid
flowchart TD
  Q[gen-queue.json: khoá todo/rejected] --> P[vast pack: jobs.json + refs 500px + gen.py/setup.sh/run.sh]
  P --> S{Quét bí mật: account id, token, URL API?}
  S -- có --> X[Từ chối ghi gói]
  S -- không --> T[bundle.tgz]
  T --> U[Người dùng thuê máy Vast, chép gói lên]
  U --> N{setup.sh: pypi, github, huggingface vào được?}
  N -- không --> NX[Dừng, báo host lỗi; đổi máy]
  N -- có --> I[Cài diffusers git + tải FLUX.2 klein 4B]
  I --> TR[run.sh --limit 3: chạy thử, kéo về, import, so với Đề 1–2]
  TR -- lệch rõ --> STOP[Dừng, báo người dùng]
  TR -- ổn --> R[run.sh: gen.py nền, bỏ qua ảnh đã có, ghi nguyên tử out/*.png + .json, DONE]
  R --> G[Người dùng lấy out/ về, destroy máy]
  G --> M[vast import: kiểm cỡ, json, prompt; khoá còn todo/rejected, lần tạo không đổi, không ghi đè]
  M -- hợp lệ --> GEN[queue: generated, ảnh vào tools/art/out/scene]
  M -- không --> SK[Bỏ qua, in lý do]
  GEN --> REV[SPEC-8: 2 reviewer, pick hoặc reject]
  REV -- reject --> Q
```

## Rủi ro

- **Ảnh khác Workers AI (trung bình):** cùng trọng số klein 4B, nhưng số bước/guidance thật của bản host Cloudflare không biết (đường Workers
  không gửi `steps` cho klein); 4 bước/guidance 1.0 lấy theo model card có thể cho phong cách khác Đề 1–2. Giảm bằng bước chạy thử 3 ảnh trước
  lượt dài; ảnh vẫn qua 2 reviewer như mọi ảnh. Lệch rõ thì dừng và báo người dùng (có thể chỉnh bước/guidance rồi pack lại).
- **pip đổi torch của image (thấp):** cài diffusers git/transformers có thể kéo torch khác làm hỏng CUDA. `setup.sh` cài `only-if-needed` và
  dừng nếu phiên bản torch đổi. RTX 5090 cần image CUDA ≥ 12.8.
- **Hàng đợi đổi sau lúc pack (thấp):** nếu `queue run` của Workers AI chạy song song, `vast import` bỏ qua khoá đã đổi trạng thái/lần tạo và không
  ghi đè file (mục 4).
- **Máy Vast bị lọc mạng (trung bình):** đã gặp ở dự án khác (DNS sai cho huggingface.co). `setup.sh` kiểm mạng trước, tốn vài phút thuê thay vì cả giờ.
- **Tiền thuê (thấp):** người dùng tự thuê và destroy; ước 1 giờ RTX 4090 cho 240 ảnh. Script không tự giữ hay tự huỷ máy.
- **diffusers git main thay đổi API (thấp):** `setup.sh` cài từ git main theo model card; nếu chữ ký `Flux2KleinPipeline` đổi, `gen.py` báo lỗi
  ngay ở việc đầu. Có thể ghim commit diffusers sau lần chạy đầu thành công.
- **Model bị gated (thấp):** nếu Hugging Face đòi đăng nhập, người dùng đặt `HF_TOKEN` chỉ đọc trên máy thuê; không ghi vào repo hay gói.

## Câu hỏi mở

Không có câu cần trả lời trước khi làm. Cỡ máy, số ảnh mỗi lượt và giữ máy trong lúc duyệt hay không là lựa chọn của người dùng khi thuê.
