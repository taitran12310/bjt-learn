#!/usr/bin/env bash
# Chạy gen.py ở nền trên máy thuê (SPEC-10, AC-10-4): đứt SSH vẫn chạy; gọi lại thì gắn vào log, không chạy trùng.
#   bash run.sh            chạy hết (hoặc xem tiếp nếu đang chạy); Ctrl+C chỉ thoát xem log, không dừng việc tạo ảnh
#   bash run.sh --limit 3  chạy thử 3 ảnh đầu, kéo về xem trước khi chạy hết
#   bash run.sh status   số ảnh đã có
set -uo pipefail
cd "$(dirname "$0")"
PY="$(cat .python 2>/dev/null || command -v python3)"

count() { ls out/*.png 2>/dev/null | wc -l | tr -d ' '; }
if [ "${1:-}" = "status" ]; then
  echo "Ảnh đã có: $(count)"; [ -f out/DONE ] && cat out/DONE; exit 0
fi

if [ -f run.pid ] && kill -0 "$(cat run.pid)" 2>/dev/null; then
  echo "Đang chạy (pid $(cat run.pid)), xem tiếp log:"
else
  rm -f out/DONE
  setsid nohup "$PY" gen.py "$@" > run.log 2>&1 < /dev/null &
  echo $! > run.pid
  echo "Đã chạy nền (pid $(cat run.pid)), log: run.log"
fi
tail -n 20 --pid="$(cat run.pid)" -f run.log
echo "Ảnh đã có: $(count)"
[ -f out/DONE ] && cat out/DONE
