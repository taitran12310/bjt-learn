// Thu gọn CSS/JS khi build (không phụ thuộc gói ngoài). Chỉ làm những bước an toàn:
//   CSS: bỏ chú thích /* */, gộp khoảng trắng, bỏ khoảng trắng quanh { } ; , :  (trừ trong chuỗi không có ở style.css).
//   JS : bỏ dòng chỉ chứa chú thích (// hoặc khối /* */ bắt đầu đầu dòng), bỏ thụt đầu dòng và dòng trống.
//        Không đụng vào giữa dòng nên chuỗi, regex, URL có "//" vẫn giữ nguyên.

export function minifyCss(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim() + '\n';
}

export function minifyJs(src) {
  const out = [];
  let inBlock = false;
  for (const raw of src.split('\n')) {
    const line = raw.trim();
    if (inBlock) { if (line.includes('*/')) inBlock = false; continue; }
    if (line.startsWith('/*')) { if (!line.includes('*/')) inBlock = true; continue; }
    if (!line || line.startsWith('//')) continue;
    out.push(line);
  }
  return out.join('\n') + '\n';
}
