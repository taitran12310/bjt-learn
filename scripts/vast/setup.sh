#!/usr/bin/env bash
# Cài môi trường tạo hình trên máy GPU thuê (SPEC-10, AC-10-4). Chạy trong thư mục gói: bash setup.sh
# Không cần token của site. Nếu Hugging Face đòi đăng nhập: export HF_TOKEN=<token chỉ đọc> trước khi chạy (không lưu vào gói).
set -euo pipefail
cd "$(dirname "$0")"

echo "== 1. Kiểm tra mạng (máy Vast có thể bị lọc mạng: đổi máy nếu bước này lỗi)"
bad=()
for url in https://pypi.org/simple/pip/ https://github.com/ https://huggingface.co/api/models/black-forest-labs/FLUX.2-klein-4B; do
  if curl -fsS -m 20 -o /dev/null "$url"; then echo "  ok   $url"; else echo "  LỖI  $url"; bad+=("$url"); fi
done
if [ "${#bad[@]}" -gt 0 ]; then
  echo "Không vào được: ${bad[*]}. Dừng trước khi tốn giờ thuê; destroy và thuê máy khác." >&2
  exit 2
fi

echo "== 2. Python có torch + CUDA sẵn của image (không tạo venv mới)"
PY=""
for cand in /venv/main/bin/python python3 python; do
  if command -v "$cand" >/dev/null 2>&1 && "$cand" -c 'import torch' >/dev/null 2>&1; then PY="$(command -v "$cand")"; break; fi
done
if [ -z "$PY" ]; then echo "Không tìm thấy Python có torch: chọn image PyTorch của Vast." >&2; exit 3; fi
echo "  $PY"
echo "$PY" > .python
"$PY" -c 'import torch; print("  torch", torch.__version__, "CUDA", torch.version.cuda, "GPU", torch.cuda.is_available())'
TORCH_BEFORE="$("$PY" -c 'import torch; print(torch.__version__)')"

echo "== 3. Cài diffusers (git main, theo model card) + transformers, accelerate, pillow (giữ nguyên torch của image)"
echo "torch==$TORCH_BEFORE" > .torch-constraint.txt  # pip không được thay torch của image
"$PY" -m pip install -q --upgrade-strategy only-if-needed -c .torch-constraint.txt "git+https://github.com/huggingface/diffusers.git" transformers accelerate pillow safetensors sentencepiece
TORCH_AFTER="$("$PY" -c 'import torch; print(torch.__version__)')"
if [ "$TORCH_BEFORE" != "$TORCH_AFTER" ]; then
  echo "pip đã đổi torch $TORCH_BEFORE -> $TORCH_AFTER (có thể hỏng CUDA). Dừng: destroy, chọn image PyTorch mới hơn." >&2
  exit 4
fi

echo "== 4. Tải model vào cache (~16 GB)"
"$PY" - <<'EOF'
from huggingface_hub import snapshot_download
print("  cache:", snapshot_download("black-forest-labs/FLUX.2-klein-4B"))
EOF

echo "== 5. Kiểm tra GPU và gói việc"
"$PY" -c 'import torch, sys; sys.exit(0 if torch.cuda.is_available() else "Không thấy GPU CUDA")'
"$PY" gen.py --dry --limit 3
echo "Xong. Chạy: bash run.sh"
