// Icon level SVG vẽ trong mã (SPEC-1 v16, v21–v22 phong cách v3 "Tranh 2D anime – nét Nhật", AC-1-24):
// tô phẳng, mỗi khối một mảng bóng cel cứng phía dưới-phải (màu đậm hơn cùng tông, không viền), một vệt sáng nhỏ trên-trái,
// mọi nét viền `#2e1065` cùng độ dày (đặt một lần ở nhóm `O`), không gradient nên không có id; trang trí: aria-hidden.

const O = '<g fill="none" stroke="#2e1065" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">';
const SAKURA = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0c-6-4-8-11-3-14 2 2 3 2 3 2s1 0 3-2c5 3 3 10-3 14z" fill="#f9a8d4" stroke="#2e1065" stroke-width="3" stroke-linejoin="round"></path><path d="M-1-9h2v5h-2z" fill="#ec4899"></path></g>`;
const SHINE = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-8l2.4 5.6 5.6 2.4-5.6 2.4L0 8l-2.4-5.6L-8 0l5.6-2.4z" fill="#f5b83d" stroke="#2e1065" stroke-width="2.4" stroke-linejoin="round"></path>`;

const ART = {
  // J4: sổ tay gáy lò xo + bút chì + một cánh hoa anh đào (xanh lá)
  'j4': '<rect x="24" y="22" width="58" height="80" rx="7" fill="#f1f8e9"></rect><path d="M80 60v35a6 6 0 0 1-6 6H44z" fill="#d7ebc4"></path>'
    + '<rect x="24" y="22" width="58" height="14" rx="6" fill="#4caf50"></rect><path d="M80 28v7H58z" fill="#2e7d32"></path>'
    + '<g fill="#a5d6a7"><rect x="33" y="48" width="38" height="3" rx="1.5"></rect><rect x="33" y="60" width="38" height="3" rx="1.5"></rect><rect x="33" y="72" width="30" height="3" rx="1.5"></rect><rect x="33" y="84" width="22" height="3" rx="1.5"></rect></g>'
    + O + '<rect x="24" y="22" width="58" height="80" rx="7"></rect><path d="M24 36h58"></path><circle cx="34" cy="22" r="4" fill="#fef3c7"></circle><circle cx="46" cy="22" r="4" fill="#fef3c7"></circle><circle cx="58" cy="22" r="4" fill="#fef3c7"></circle><circle cx="70" cy="22" r="4" fill="#fef3c7"></circle></g>'
    + '<g transform="rotate(35 86 66)"><rect x="80" y="30" width="13" height="52" fill="#fbc02d"></rect><rect x="87" y="30" width="6" height="52" fill="#e0a100"></rect><rect x="80" y="22" width="13" height="10" rx="2" fill="#f48fb1"></rect><path d="M80 82h13l-6.5 14z" fill="#ffe0b2"></path><path d="M84.3 91h4.4l-2.2 5z" fill="#2e1065"></path>'
    + O + '<rect x="80" y="30" width="13" height="52"></rect><rect x="80" y="22" width="13" height="10" rx="2"></rect><path d="M80 82h13l-6.5 14z"></path></g></g>'
    + SAKURA(36, 104, -20) + '<ellipse cx="34" cy="44" rx="5" ry="2.5" fill="#fff"></ellipse>',
  // J3: một cuốn giáo trình bìa họa tiết sóng seigaiha + dải đánh dấu (xanh dương)
  'j3': '<rect x="78" y="30" width="16" height="70" rx="3" fill="#fff8e1"></rect><rect x="24" y="22" width="62" height="80" rx="6" fill="#42a5f5"></rect><path d="M84 56v40a4 4 0 0 1-4 4H46z" fill="#1e88e5"></path><rect x="24" y="22" width="13" height="80" rx="5" fill="#1565c0"></rect>'
    + '<g fill="#90caf9"><path d="M44 82a8 8 0 0 1 16 0zM60 82a8 8 0 0 1 16 0zM52 94a8 8 0 0 1 16 0z"></path></g><g fill="#e3f2fd"><path d="M48 82a4 4 0 0 1 8 0zM64 82a4 4 0 0 1 8 0zM56 94a4 4 0 0 1 8 0z"></path></g>'
    + '<rect x="44" y="36" width="34" height="22" rx="4" fill="#e3f2fd"></rect><g fill="#64b5f6"><rect x="50" y="43" width="22" height="3" rx="1.5"></rect><rect x="50" y="50" width="14" height="3" rx="1.5"></rect></g>'
    + '<path d="M66 100v14l5-4 5 4v-14z" fill="#e53935"></path>'
    + O + '<path d="M44 82a8 8 0 0 1 16 0a8 8 0 0 1 16 0M52 94a8 8 0 0 1 16 0"></path><rect x="78" y="30" width="16" height="70" rx="3"></rect><rect x="24" y="22" width="62" height="80" rx="6"></rect><path d="M37 22v80"></path><rect x="44" y="36" width="34" height="22" rx="4"></rect><path d="M66 100v14l5-4 5 4v-14"></path></g>'
    + '<ellipse cx="50" cy="29" rx="7" ry="2.5" fill="#fff"></ellipse>',
  // J2: chồng 2 sách + sổ còng có tab và dây bùa omamori (tím)
  'j2': '<rect x="16" y="88" width="88" height="18" rx="4" fill="#7e57c2"></rect><path d="M104 96v6a4 4 0 0 1-4 4H60z" fill="#5e35b1"></path><rect x="88" y="92" width="12" height="10" fill="#fff8e1"></rect>'
    + '<rect x="22" y="70" width="80" height="18" rx="4" fill="#b39ddb"></rect><path d="M102 78v6a4 4 0 0 1-4 4H62z" fill="#9575cd"></path><rect x="86" y="74" width="12" height="10" fill="#fff8e1"></rect>'
    + '<rect x="84" y="28" width="10" height="9" rx="2" fill="#f5b83d"></rect><rect x="84" y="40" width="10" height="9" rx="2" fill="#29b6f6"></rect><rect x="84" y="52" width="10" height="9" rx="2" fill="#66bb6a"></rect>'
    + '<rect x="26" y="20" width="62" height="50" rx="6" fill="#ab47bc"></rect><path d="M86 40v24a4 4 0 0 1-4 4H50z" fill="#8e24aa"></path><rect x="44" y="30" width="32" height="16" rx="3" fill="#f3e5f5"></rect>'
    + '<rect x="52" y="46" width="3" height="17" rx="1.5" fill="#e53935" transform="rotate(18 53 54)"></rect><rect x="44" y="62" width="12" height="15" rx="3" fill="#f48fb1"></rect><rect x="46" y="66" width="8" height="2.5" fill="#f5b83d"></rect>'
    + O + '<rect x="16" y="88" width="88" height="18" rx="4"></rect><rect x="22" y="70" width="80" height="18" rx="4"></rect><rect x="84" y="28" width="10" height="9" rx="2"></rect><rect x="84" y="40" width="10" height="9" rx="2"></rect><rect x="84" y="52" width="10" height="9" rx="2"></rect><rect x="26" y="20" width="62" height="50" rx="6"></rect><rect x="44" y="30" width="32" height="16" rx="3"></rect><rect x="44" y="62" width="12" height="15" rx="3"></rect>'
    + '<rect x="21" y="28" width="11" height="5" rx="2.5" fill="#eceff1"></rect><rect x="21" y="40" width="11" height="5" rx="2.5" fill="#eceff1"></rect><rect x="21" y="52" width="11" height="5" rx="2.5" fill="#eceff1"></rect></g>'
    + '<ellipse cx="38" cy="27" rx="7" ry="2.5" fill="#fff"></ellipse>',
  // J1: chồng 4 sách dày gáy viền vàng + bút lông fude (đỏ)
  'j1': '<rect x="14" y="90" width="90" height="16" rx="3" fill="#c62828"></rect><rect x="20" y="74" width="84" height="16" rx="3" fill="#ef5350"></rect><rect x="12" y="58" width="88" height="16" rx="3" fill="#b71c1c"></rect><rect x="22" y="42" width="78" height="16" rx="3" fill="#e57373"></rect>'
    + '<g fill="#000" opacity=".18"><rect x="60" y="99" width="44" height="7"></rect><rect x="62" y="83" width="42" height="7"></rect><rect x="58" y="67" width="42" height="7"></rect><rect x="62" y="51" width="38" height="7"></rect></g>'
    + '<g fill="#fff8e1"><rect x="92" y="94" width="9" height="8"></rect><rect x="92" y="78" width="9" height="8"></rect><rect x="88" y="62" width="9" height="8"></rect><rect x="88" y="46" width="9" height="8"></rect></g>'
    + '<g fill="#f5b83d"><rect x="24" y="90" width="5" height="16"></rect><rect x="30" y="74" width="5" height="16"></rect><rect x="22" y="58" width="5" height="16"></rect><rect x="32" y="42" width="5" height="16"></rect></g>'
    + O + '<rect x="14" y="90" width="90" height="16" rx="3"></rect><rect x="20" y="74" width="84" height="16" rx="3"></rect><rect x="12" y="58" width="88" height="16" rx="3"></rect><rect x="22" y="42" width="78" height="16" rx="3"></rect></g>'
    + '<g transform="rotate(-24 62 26)"><rect x="30" y="22" width="48" height="9" rx="4.5" fill="#8d5524"></rect><rect x="30" y="27" width="48" height="4" fill="#6d3f17"></rect><rect x="66" y="22" width="5" height="9" fill="#f5b83d"></rect><path d="M78 22c10 0 16 3 20 4.5-4 1.5-10 4.5-20 4.5z" fill="#263238"></path>'
    + O + '<rect x="30" y="22" width="48" height="9" rx="4.5"></rect><path d="M78 22c10 0 16 3 20 4.5-4 1.5-10 4.5-20 4.5z"></path></g></g>'
    + '<ellipse cx="34" cy="46" rx="6" ry="2" fill="#fff"></ellipse>',
  // J1+: sách bìa vàng mở, cành hoa anh đào và 3 lấp lánh (vàng đồng)
  'j1-plus': '<circle cx="60" cy="66" r="50" fill="#fef3c7" opacity=".7"></circle>'
    + '<path d="M10 42c18-6 36-4 50 6 14-10 32-12 50-6v58c-18-6-36-4-50 6-14-10-32-12-50-6z" fill="#d4a017"></path><path d="M110 70v30c-18-6-36-4-50 6z" fill="#a87a00"></path>'
    + '<path d="M60 46c-12-9-28-11-44-6v52c16-5 32-3 44 6z" fill="#fff8e1"></path><path d="M60 46c12-9 28-11 44-6v52c-16-5-32-3-44 6z" fill="#fffdf5"></path><path d="M104 66v26c-16-5-32-3-44 6z" fill="#f3e3b5"></path>'
    + '<g fill="#e6c77a"><rect x="24" y="54" width="28" height="3" rx="1.5"></rect><rect x="24" y="64" width="28" height="3" rx="1.5"></rect><rect x="24" y="74" width="28" height="3" rx="1.5"></rect><rect x="68" y="54" width="28" height="3" rx="1.5"></rect><rect x="68" y="64" width="28" height="3" rx="1.5"></rect></g>'
    + '<path d="M60 98v16l5-4 5 4v-17z" fill="#e53935"></path>'
    + O + '<path d="M10 42c18-6 36-4 50 6 14-10 32-12 50-6v58c-18-6-36-4-50 6-14-10-32-12-50-6z"></path><path d="M60 46c-12-9-28-11-44-6v52c16-5 32-3 44 6z"></path><path d="M60 46c12-9 28-11 44-6v52c-16-5-32-3-44 6z"></path><path d="M60 98v16l5-4 5 4v-17"></path><path d="M70 38c8-10 20-16 34-18"></path></g>'
    + SAKURA(82, 30, 10) + SAKURA(98, 24, 40) + SHINE(22, 18) + SHINE(108, 52, .75) + SHINE(40, 26, .6),
};

export const LEVEL_ART_IDS = Object.freeze(Object.keys(ART));

/** SVG icon level, cỡ `size` px (viewBox 120×120). */
export function levelArt(id, size = 112, cls = 'level-icon') {
  const body = ART[id];
  if (!body) throw new Error(`Thiếu icon level ${id}`);
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true" focusable="false">${body}</svg>`;
}
