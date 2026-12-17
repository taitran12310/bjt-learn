#!/usr/bin/env python3
"""Tạo hình cảnh BJT-Learn trên máy GPU thuê (SPEC-10, AC-10-3).

Đọc jobs.json (do `node scripts/gen-art.mjs vast pack` ghi), mỗi việc một ảnh PNG vào out/<file> kèm out/<file>.json.
Bỏ qua việc đã có ảnh (chạy lại được sau khi đứt). Một việc lỗi: ghi log, sang việc sau. Xong ghi out/DONE.
Máy thuê không cần token của site; model FLUX.2 klein 4B công khai trên Hugging Face.

  python3 gen.py --dry [--limit N]   kiểm tra jobs.json và ảnh mẫu, không cần GPU/diffusers
  python3 gen.py [--limit N]         tạo ảnh (cần GPU, đã chạy setup.sh); --limit N chỉ làm N việc đầu (chạy thử)
"""
import json
import os
import sys
import time
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
MODEL_ID = "black-forest-labs/FLUX.2-klein-4B"
MODEL_LABEL = "flux-2-klein-4b (diffusers, vast)"


def load_jobs():
    with open(os.path.join(HERE, "jobs.json"), encoding="utf-8") as f:
        data = json.load(f)
    jobs = data["jobs"]
    missing = sorted({r for j in jobs for r in j["refs"] if not os.path.exists(os.path.join(HERE, "refs", f"{r}.png"))})
    if missing:
        sys.exit(f"Thiếu ảnh mẫu trong refs/: {', '.join(missing)}")
    return data, jobs


def done_path(job):
    return os.path.join(OUT, job["file"])


def arg_limit(argv):
    if "--limit" not in argv:
        return None
    i = argv.index("--limit")
    if i + 1 >= len(argv) or not argv[i + 1].isdigit() or int(argv[i + 1]) < 1:
        sys.exit("--limit cần một số nguyên dương")
    return int(argv[i + 1])


def main():
    dry = "--dry" in sys.argv
    limit = arg_limit(sys.argv)
    data, all_jobs = load_jobs()
    jobs = all_jobs[:limit] if limit else all_jobs
    todo = [j for j in jobs if not os.path.exists(done_path(j))]
    print(f"{len(jobs)} việc{f' (--limit {limit} / {len(all_jobs)})' if limit else ''}, còn {len(todo)} chưa có ảnh (gói {data.get('created', '?')})", flush=True)
    if dry:
        for j in todo:
            print(f"- {j['file']}: {j['width']}x{j['height']}, {j['steps']} bước, seed {j['seed']}, refs {', '.join(j['refs'])}")
        return

    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline

    if not torch.cuda.is_available():
        sys.exit("Không thấy GPU CUDA (torch.cuda.is_available() = False)")
    os.makedirs(OUT, exist_ok=True)
    # Giữ bản jobs.json của lượt cạnh ảnh để `vast import` đối chiếu.
    with open(os.path.join(OUT, "jobs.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    pipe = Flux2KleinPipeline.from_pretrained(MODEL_ID, torch_dtype=torch.bfloat16).to("cuda")
    ok, failed = 0, []
    start = time.time()
    for i, job in enumerate(todo, 1):
        try:
            refs = [Image.open(os.path.join(HERE, "refs", f"{r}.png")).convert("RGB") for r in job["refs"]]
            image = pipe(
                image=refs or None,
                prompt=job["prompt"],
                height=job["height"],
                width=job["width"],
                num_inference_steps=job["steps"],
                guidance_scale=job["guidance"],
                generator=torch.Generator(device="cuda").manual_seed(job["seed"]),
            ).images[0]
            if image.size != (job["width"], job["height"]):
                image = image.resize((job["width"], job["height"]), Image.LANCZOS)
            tmp = done_path(job) + ".tmp"
            image.save(tmp, format="PNG")  # ghi nguyên tử: file tạm → .json → đổi tên
            meta = {
                "key": job["key"], "model": MODEL_LABEL, "prompt": job["prompt"], "reference": job["refs"], "seed": job["seed"],
                "steps": job["steps"], "guidance": job["guidance"], "date": date.today().isoformat(),
            }
            with open(done_path(job) + ".json", "w", encoding="utf-8") as f:
                json.dump(meta, f, ensure_ascii=False, indent=2)
            os.replace(tmp, done_path(job))  # ảnh chỉ "có" khi đã ghi xong cả .json
            ok += 1
            print(f"[{i}/{len(todo)}] {job['file']} ({time.time() - start:.0f}s)", flush=True)
        except Exception as err:  # một việc lỗi không dừng cả lượt
            failed.append(job["file"])
            print(f"[{i}/{len(todo)}] LỖI {job['file']}: {err}", flush=True)
    have = sum(1 for j in all_jobs if os.path.exists(done_path(j)))
    with open(os.path.join(OUT, "DONE"), "w", encoding="utf-8") as f:
        f.write(f"tạo {ok}, lỗi {len(failed)}, có ảnh {have}/{len(all_jobs)}\n" + "".join(f"lỗi: {x}\n" for x in failed))
    print(f"Xong: tạo {ok}, lỗi {len(failed)}, có ảnh {have}/{len(all_jobs)}. Lấy thư mục out/ về máy rồi destroy máy thuê.", flush=True)


if __name__ == "__main__":
    main()
