"""Tối ưu ảnh đã chọn. Công cụ cho người làm site (cần Pillow), không chạy khi build.

  python3 -I scripts/imgtool.py photo <vào> <ra.jpg> <CẠNH_DÀI> <CHẤT_LƯỢNG>   thu nhỏ, JPEG progressive
  python3 -I scripts/imgtool.py webp  <vào> <ra.webp> <RỘNG> <CAO> <TỐI_ĐA_KB>   phủ kín khung (cắt giữa), WebP; hạ chất lượng
                                                                              tới khi ≤ TỐI_ĐA_KB (SPEC-8: hình cảnh 1024×640 ≤ 220 KB)
  python3 -I scripts/imgtool.py icon  <vào> <ra.png> <SIZE>                    xoá nền trắng, ô vuông, PNG bảng màu
  python3 -I scripts/imgtool.py sheet <ra.png> <ảnh1> <ảnh2> …                 bảng tổng hợp để duyệt: mỗi ảnh trên nền trắng,
                                                                              nền tím banner và cỡ nhỏ 24/48 px
"""
import sys
from collections import deque
from PIL import Image

mode = sys.argv[1]
if mode == "photo":
    src, dest, side, quality = sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
    im = Image.open(src).convert("RGB")
    im.thumbnail((side, side), Image.LANCZOS)
    im.save(dest, "JPEG", quality=quality, optimize=True, progressive=True)
    print(f"{dest}: {im.size[0]}x{im.size[1]}")
    sys.exit(0)
if mode == "webp":
    import io
    src, dest, W, H, max_kb = sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
    im = Image.open(src).convert("RGB")
    scale = max(W / im.size[0], H / im.size[1])
    rw, rh = max(W, round(im.size[0] * scale)), max(H, round(im.size[1] * scale))
    im = im.resize((rw, rh), Image.LANCZOS)
    left, top = (rw - W) // 2, (rh - H) // 2
    im = im.crop((left, top, left + W, top + H))
    data = None
    for quality in (82, 76, 70, 64, 58, 52, 46, 40, 34, 28, 20, 12):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=6)
        data = buf.getvalue()
        if len(data) <= max_kb * 1024:
            break
    if len(data) > max_kb * 1024:
        sys.exit(f"{dest}: {len(data) // 1024} KB > {max_kb} KB kể cả ở chất lượng thấp nhất")
    with open(dest, "wb") as f:
        f.write(data)
    print(f"{dest}: {W}x{H}, {len(data) // 1024} KB, chất lượng {quality}")
    sys.exit(0)
if mode == "sheet":
    from PIL import ImageDraw
    import os
    dest, files = sys.argv[2], sys.argv[3:]
    cell, pad, label_h = 200, 16, 22
    cols = 6
    rows = (len(files) + cols - 1) // cols
    W = cols * (cell + pad) + pad
    H = rows * (cell * 2 + label_h + 3 * pad) + pad
    sheet = Image.new("RGB", (W, H), "#f6f2fd")
    draw = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        icon = Image.open(f).convert("RGBA")
        x = pad + (i % cols) * (cell + pad)
        y = pad + (i // cols) * (cell * 2 + label_h + 3 * pad)
        draw.rectangle([x, y, x + cell, y + cell], fill="#ffffff")
        big = icon.copy(); big.thumbnail((cell - 24, cell - 24), Image.LANCZOS)
        sheet.paste(big, (x + (cell - big.width) // 2, y + (cell - big.height) // 2), big)
        y2 = y + cell + pad // 2
        draw.rectangle([x, y2, x + cell, y2 + cell], fill="#3b1d6e")
        for k, sz in enumerate((96, 48, 24)):
            sm = icon.copy(); sm.thumbnail((sz, sz), Image.LANCZOS)
            cx = x + [10, 120, 160][k]
            sheet.paste(sm, (cx, y2 + (cell - sm.height) // 2), sm)
        draw.text((x + 4, y2 + cell + 4), os.path.splitext(os.path.basename(f))[0], fill="#1f1235")
    sheet.save(dest)
    print(f"{dest}: {W}x{H}")
    sys.exit(0)
if mode != "icon":
    sys.exit("mode: photo | webp | icon | sheet")

src, dest, size = sys.argv[2], sys.argv[3], int(sys.argv[4])
im = Image.open(src).convert("RGBA")
w, h = im.size
px = im.load()
TH = 236  # điểm ảnh sáng hơn ngưỡng này ở cả 3 kênh và nối với mép = nền
seen = bytearray(w * h)
q = deque((x, y) for x in range(w) for y in (0, h - 1))
q.extend((x, y) for y in range(h) for x in (0, w - 1))
while q:
    x, y = q.popleft()
    i = y * w + x
    if seen[i]:
        continue
    seen[i] = 1
    r, g, b, _ = px[x, y]
    if min(r, g, b) < TH:
        continue
    px[x, y] = (255, 255, 255, 0)
    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
            q.append((nx, ny))
# Làm mềm viền: điểm sáng sát vùng trong suốt giảm alpha theo độ sáng
alpha = im.getchannel("A").load()
for y in range(1, h - 1):
    for x in range(1, w - 1):
        if alpha[x, y] and any(alpha[x + dx, y + dy] == 0 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            r, g, b, _ = px[x, y]
            light = min(r, g, b)
            if light > 200:
                px[x, y] = (r, g, b, int(255 * (255 - light) / 55))
box = im.getbbox()
if box:
    im = im.crop(box)
side = max(im.size)
pad = round(side * 0.06)
canvas = Image.new("RGBA", (side + 2 * pad, side + 2 * pad), (0, 0, 0, 0))
canvas.paste(im, (pad + (side - im.size[0]) // 2, pad + (side - im.size[1]) // 2))
canvas = canvas.resize((size, size), Image.LANCZOS)
# Bảng màu 256 màu (giữ alpha) để icon nhẹ (AC-1-24: icon ≤ 40 KB, icon level ≤ 80 KB)
canvas = canvas.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
canvas.save(dest, optimize=True)
print(f"{dest}: {size}x{size}, nền trong suốt")
