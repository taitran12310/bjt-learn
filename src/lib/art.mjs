// Danh mục hình của BJT-Learn (AC-1-24, AC-1-25). Thuần, không I/O.
// Ảnh thật do AI tạo (scripts/gen-art.mjs) nằm ở src/assets/img/; file này chỉ mô tả: nhân vật, cảnh, đường dẫn.
// 5 nhân vật là thiết kế GỐC của BJT-Learn và CHỈ xuất hiện trong hình cảnh hội thoại của câu hỏi.

/** Thiết kế 5 nhân vật (nguồn cho prompt tạo ảnh và mô tả alt); outfit = màu chủ đạo của trang phục. */
export const CHARACTERS = Object.freeze({
  hina: { name: 'Hina', gender: 'nữ', role: 'thực tập sinh mới', look: 'tóc nâu ngắn, kẹp tóc mầm cây, áo xanh lá', outfit: '#2e7d32' },
  sora: { name: 'Sora', gender: 'nữ', role: 'lễ tân', look: 'tóc xanh đậm buộc hai bên, băng đô xanh nhạt, áo xanh dương', outfit: '#1565c0' },
  rin: { name: 'Rin', gender: 'nữ', role: 'thư ký pháp sư', look: 'tóc tím dài, kính tròn, áo tím', outfit: '#6a1b9a' },
  kaito: { name: 'Kaito', gender: 'nam', role: 'trưởng nhóm kiểu hiệp sĩ', look: 'tóc đen dựng, vest xám than, cà vạt đỏ', outfit: '#37323a' },
  ouka: { name: 'Ouka', gender: 'nữ', role: 'nữ hiền giả cố vấn', look: 'tóc trắng dài, hai sừng vàng nhỏ, áo nâu đồng viền vàng', outfit: '#8d5300' },
});
export const CHARACTER_IDS = Object.freeze(Object.keys(CHARACTERS));

/**
 * Người phụ không tên (SPEC-6): vẽ cùng phong cách nhân vật chính, có ảnh mẫu tools/art/ref/<id>.png để giữ cùng mặt giữa các hình.
 * Không phải nhân vật chủ đạo (AC-1-25 vẫn là 5 người); cảnh đông người vẽ thêm người cùng phong cách không có ảnh mẫu.
 */
export const EXTRAS = Object.freeze({
  'extra-man': { gender: 'nam', role: 'nhân viên văn phòng trẻ', look: 'tóc nâu ngắn gọn, vest xanh navy, cà vạt xám' },
  'extra-senior': { gender: 'nam', role: 'nhân viên/khách trung niên', look: 'tóc muối tiêu, kính chữ nhật, vest xám' },
  'extra-woman': { gender: 'nữ', role: 'nhân viên văn phòng', look: 'tóc đen buộc đuôi ngựa thấp, vest màu be' },
});

/**
 * Hình cảnh câu hỏi: nhân vật có trong cảnh (cast) và mô tả alt tả đúng ảnh thật (ai, làm gì, số người).
 * Đổi ảnh thì phải xem lại alt và scene.vi của mọi câu dùng cảnh đó.
 */
export const SCENES = Object.freeze({
  meishi: {
    cast: ['kaito', 'hina'],
    alt: 'Văn phòng: Kaito (nam) cầm danh thiếp bằng hai tay trao cho Hina (nữ), Hina đưa hai tay ra nhận.',
  },
  reception: {
    cast: ['sora'],
    alt: 'Quầy lễ tân: một người đàn ông trẻ mặc vest xanh navy (khách) đứng trước quầy nói chuyện với Sora (nữ, lễ tân) ngồi sau quầy; tổng cộng hai người.',
  },
  leaving: {
    cast: ['hina'],
    alt: 'Văn phòng lúc hoàng hôn: Hina đứng bên trái, hai tay cầm cặp, mỉm cười chuẩn bị về; bốn đồng nghiệp nam vẫn ngồi làm việc ở laptop dọc một dãy bàn; tổng cộng năm người.',
  },
  'desk-pen': {
    cast: ['hina', 'sora'],
    alt: 'Hai bàn làm việc cạnh nhau: Hina ngồi bàn bên trái, trên bàn chỉ có tờ giấy và con chuột, không có bút; Sora ngồi bàn bên phải, trên bàn có giấy và một cây bút vàng lớn; hai người quay sang nhìn nhau.',
  },
  'mentor-talk': {
    cast: ['kaito', 'hina'],
    alt: 'Văn phòng: Kaito (cấp trên) đứng nói chuyện, một tay đưa ra như đang giải thích, với Hina (nhân viên mới, ôm sổ tay); hai người.',
  },
  'whiteboard-talk': {
    cast: ['kaito', 'sora'],
    alt: 'Kaito (nam) và Sora (nữ) đứng nói chuyện cạnh bảng trắng kẻ ô lịch còn trống.',
  },
  phone: {
    cast: ['hina'],
    alt: 'Hina (nữ) ngồi một mình ở bàn làm việc, cầm ống nghe điện thoại nói chuyện, mỉm cười; bàn bên cạnh có một laptop gập, ghế trống, không có ai.',
  },
  'phone-memo': {
    cast: ['sora'],
    alt: 'Sora (nữ) ngồi ở bàn: một tay cầm ống nghe áp vào tai, tay kia cầm bút viết lên tờ giấy ghi lời nhắn; trên bàn chỉ có điện thoại bàn, tờ giấy và cốc cắm bút, không có máy tính.',
  },
  'phone-calendar': {
    cast: ['sora'],
    alt: 'Sora (nữ) ngồi một mình ở bàn, áp ống nghe điện thoại vào tai, mỉm cười nói chuyện; trên bàn phía bên phải có một cuốn lịch để bàn.',
  },
  'phone-man': {
    cast: ['kaito'],
    alt: 'Kaito ngồi ở bàn làm việc gọi điện thoại, trước mặt là tập tài liệu đề xuất mở sẵn.',
  },
  'presentation-man': {
    cast: ['kaito'],
    alt: 'Phòng họp: Kaito đứng trước màn chiếu trình bày, một tay đưa về phía màn chiếu; bốn đồng nghiệp ngồi quanh bàn lắng nghe.',
  },
  'chart-line': {
    cast: ['rin'],
    alt: 'Phòng họp: Rin (nữ) đứng cạnh màn chiếu, chỉ tay vào biểu đồ đường đi lên; năm người đàn ông ngồi quanh bàn, ba người đang ghi chép.',
  },
  'chart-bar': {
    cast: ['rin'],
    alt: 'Phòng họp: Rin (nữ) đứng cạnh màn hình biểu đồ cột, giơ tay chỉ vào biểu đồ; năm người (bốn nam, một nữ) ngồi quanh bàn ghi chép.',
  },
  'client-meeting': {
    cast: ['kaito', 'rin'],
    alt: 'Phòng họp nhỏ công ty khách: Kaito (nhân viên bán hàng) và Rin (người phụ trách bên khách) ngồi cạnh nhau ở bàn tròn; trên bàn có hai tách cà phê, trước mặt mỗi người có tài liệu.',
  },
  apology: {
    cast: ['kaito', 'ouka'],
    alt: 'Phòng họp của khách: hai khách (Ouka và một người đàn ông tóc bạc đeo kính) ngồi cạnh nhau ở bàn; Kaito đứng cạnh bàn, hai tay buông thẳng, cúi gập người thật sâu để xin lỗi; trên bàn có một thiết bị bị nứt vỡ.',
  },
  'boss-talk': {
    cast: ['ouka', 'kaito'],
    alt: 'Văn phòng: Ouka (nữ, cấp trên) ngồi ở bàn có sổ mở; Kaito (nam, nhân viên) đứng trước bàn, một tay gãi sau đầu, trao đổi với vẻ băn khoăn.',
  },
  'phone-name': {
    cast: ['rin'],
    alt: 'Rin (nữ) ngồi một mình ở bàn làm việc, áp ống nghe điện thoại vào tai, nhíu mày lắng nghe như nghe không rõ; tay kia cầm bút trên tập giấy ghi.',
  },
  'phone-reception': {
    cast: ['sora'],
    alt: 'Quầy lễ tân: Sora (nữ, lễ tân) đứng một mình sau quầy, áp ống nghe điện thoại vào tai, mỉm cười nói chuyện lịch sự.',
  },
  'boss-schedule': {
    cast: ['ouka', 'kaito'],
    alt: 'Văn phòng: Ouka (nữ, cấp trên) ngồi ở bàn gõ laptop, màn hình có các khối màu; Kaito (nam) đứng bên cạnh, cầm sổ tay ghi chép.',
  },
  'phone-deadline': {
    cast: ['kaito'],
    alt: 'Kaito (nam) ngồi một mình ở bàn làm việc, áp ống nghe điện thoại vào tai, cau mày, hơi cúi đầu với vẻ khó xử; trên bàn có một cuốn sổ gáy xoắn đang mở và một cuốn sổ khác cũng mở.',
  },
  'phone-request': {
    cast: ['rin'],
    alt: 'Văn phòng: Rin (nữ) một mình ở bàn làm việc gọi điện thoại, mỉm cười; trên bàn có laptop mở với màn hình các khối màu, chồng bìa hồ sơ, một bảng kẹp giấy và một phong bì trắng.',
  },
  'price-negotiation': {
    cast: ['kaito', 'rin'],
    alt: 'Phòng họp dài: Kaito (nam) và Rin (nữ) ngồi đối diện nhau qua bàn; Kaito bấm máy tính bỏ túi, trước mặt Rin có một tờ giấy, giữa bàn có bốn hộp hàng mẫu nhỏ màu trắng.',
  },
  'phone-complaint': {
    cast: ['hina'],
    alt: 'Văn phòng: Hina (nữ) ngồi một mình ở bàn, áp ống nghe vào tai, vẻ mặt lo lắng, có lỗi; trên bàn hai bên có hai thùng các-tông đã mở nắp.',
  },
  'proposal-feedback': {
    cast: ['kaito', 'rin'],
    alt: 'Phòng họp có cửa kính nhìn ra thành phố: Rin (nữ) đứng cầm tập giấy, vẻ mặt ngần ngại, đổ mồ hôi; Kaito (nam) ngồi ở bàn trước laptop mở có biểu đồ đường, cũng đổ mồ hôi.',
  },
  'boss-report': {
    cast: ['ouka', 'kaito'],
    alt: 'Văn phòng: Kaito (nam) ngồi bên trái, một tay ôm bìa hồ sơ xanh trước ngực, tay kia cầm một bánh răng kim loại nhỏ đưa về phía Ouka (nữ, cấp trên) ngồi bên phải, hai tay đan vào nhau; hai người ngồi ở cùng một bàn, quay về phía nhau.',
  },
});
export const SCENE_KEYS = Object.freeze(Object.keys(SCENES));
export const sceneAlt = (key) => SCENES[key].alt;

/**
 * Ảnh cảnh theo manifest (SPEC-8 mục 4–5): {khoá: 'img/scene/<khoá>.<đuôi>'} cho mọi dòng `scene-<khoá>` có file trong
 * src/assets/img/scene/. Đuôi lấy theo manifest (ảnh mới là .webp, ảnh JPEG cũ của câu luyện giữ .jpg).
 */
export function sceneFiles(manifest) {
  const out = {};
  for (const [name, m] of Object.entries(manifest || {})) {
    const key = name.startsWith('scene-') ? name.slice(6) : null;
    const file = typeof m?.file === 'string' ? m.file : '';
    if (key && file.startsWith('src/assets/img/scene/')) out[key] = file.slice('src/assets/'.length);
  }
  return out;
}

/** Đường dẫn ảnh, tương đối với thư mục assets (src/assets/ và dist/assets/): theo manifest nếu có, mặc định .jpg. */
export const scenePath = (key, files = {}) => files?.[key] ?? `img/scene/${key}.jpg`;
export const HERO_PATH = 'img/hero/home.jpg';

/**
 * Khoá cảnh hợp lệ khi build thường: SCENE_KEYS (câu luyện, có alt viết tay) + khoá có ảnh pick trong manifest
 * (khoá MOCK_SCENES của bộ đề, SPEC-8 AC-8-4). Không truyền files = chỉ SCENE_KEYS như trước.
 */
export const sceneKeys = (files = {}) => [...new Set([...SCENE_KEYS, ...Object.keys(files || {})])];

/** alt của hình cảnh: alt viết tay của câu luyện (SCENES), còn khoá bộ đề lấy `scene.vi` của câu dùng khoá đó (SPEC-8 mục 5). */
export const questionSceneAlt = (q) => (SCENES[q?.scene?.art] ? SCENES[q.scene.art].alt : q?.scene?.vi ?? '');

/**
 * sha256 ảnh cảnh theo khoá, từ bảng ảnh loader đọc ({'img/scene/x.jpg': {sha256, width, height}}).
 * Đưa vào hash mục để thay ảnh thì mục phải được duyệt lại (AC-1-24). files = sceneFiles(manifest): thêm khoá bộ đề có ảnh pick
 * (SPEC-8); khoá câu luyện giữ đúng đường dẫn cũ nên hash câu luyện không đổi.
 */
export function sceneShas(images, files = {}) {
  return Object.fromEntries(sceneKeys(files).filter((k) => images?.[scenePath(k, files)]).map((k) => [k, images[scenePath(k, files)].sha256]));
}

/**
 * Khoá chờ ảnh (SPEC-5): khoá đã có prompt trong scripts/art-prompts.mjs (SCENES, MOCK_SCENES) nhưng chưa có ảnh trong manifest
 * (`scene-<khoá>`) và chưa vào SCENE_KEYS. Chỉ `--draft` chấp nhận câu trỏ khoá này (schema `pendingScenes`).
 */
export function pendingSceneKeys(promptKeys, manifest) {
  return [...new Set(promptKeys)].filter((k) => !SCENE_KEYS.includes(k) && !manifest?.[`scene-${k}`]).sort();
}

/** Trang HTML 1200×630 để chụp og.png (tools/og.html): banner + chữ, không nhân vật. */
export function ogHtml({ heroSrc, siteName }) {
  return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>og</title><style>
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{position:relative;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;background:#3b1d6e}
img{position:absolute;inset:0;width:1200px;height:630px;object-fit:cover;object-position:70% 50%}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(46,22,92,.86) 0%,rgba(60,32,110,.55) 45%,rgba(60,32,110,0) 75%)}
.brand{position:absolute;left:72px;top:56px;font-size:30px;font-weight:700;letter-spacing:.5px}
.text{position:absolute;left:72px;top:150px;width:660px}
h1{margin:0;font:italic 400 100px/1.1 Didot,"Bodoni 72",Palatino,"Palatino Linotype",Georgia,"Noto Serif",serif;text-shadow:0 3px 12px rgba(0,0,0,.35)}
p{margin:22px 0 0;font-size:34px;line-height:1.35;font-weight:600}
.lv{margin-top:30px;display:flex;gap:12px}.lv span{background:rgba(255,255,255,.92);color:#4c1d95;border-radius:14px;padding:8px 16px;font-size:26px;font-weight:700}
</style></head><body><img src="${heroSrc}" alt=""><div class="shade"></div>
<div class="brand">${siteName}</div>
<div class="text"><h1>Luyện thi BJT</h1><p>Ôn luyện tiếng Nhật thương mại miễn phí theo level</p>
<div class="lv"><span>J4</span><span>J3</span><span>J2</span><span>J1</span><span>J1+</span></div></div>
</body></html>
`;
}
