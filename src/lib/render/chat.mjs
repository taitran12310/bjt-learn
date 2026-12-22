// Trang /hoi-thoai/ (SPEC-3 mục 4): HTML tĩnh đọc được khi không có JS + KG nhúng (không review) cho chat-ui.mjs.
import { esc, ruby } from '../html.mjs';
import { icon } from '../../assets/js/icons.mjs';
import { publicKg } from '../chat-kg.mjs';

export const CHAT_PAGE = 'hoi-thoai/';

/** Tình huống kèm vai, số lượt, loại kính ngữ cần (gộp từ mọi lượt, theo thứ tự KeigoType trong nodes). */
export function chatSituations(kg) {
  const nodes = new Map(kg.nodes.map((n) => [n.id, n]));
  const out = (from, type) => kg.edges.filter((e) => e.from === from && e.type === type).map((e) => e.to);
  const keigoOrder = kg.nodes.filter((n) => n.type === 'KeigoType').map((n) => n.id);
  return kg.nodes.filter((n) => n.type === 'Situation').map((s) => {
    const used = new Set(s.turns.flatMap((t) => out(t.id, 'requires_keigo')));
    return {
      situation: s,
      roles: out(s.id, 'suitable_for_role').map((id) => nodes.get(id)),
      keigo: keigoOrder.filter((id) => used.has(id)).map((id) => nodes.get(id)),
    };
  });
}

export function chatMain(ctx, kg) {
  const { urls } = ctx;
  const list = chatSituations(kg).map(({ situation: s, roles, keigo }) => `<li class="chat-sit">
  <h3><span lang="ja">${ruby(s.title)}</span> <span class="vi">${esc(s.titleVi)}</span></h3>
  <p class="chat-meta">Nói với: <b>${roles.map((r) => esc(r.label)).join(', ')}</b> · ${s.turns.length} lượt · Kính ngữ cần: <span lang="ja">${keigo.map((k) => esc(k.ja)).join('、')}</span></p>
  <p>${esc(s.context)}</p>
  ${roles.map((r) => {
    const label = `Bắt đầu${roles.length > 1 ? ` (${esc(r.label)})` : ''}`;
    return `<button type="button" class="btn primary" data-chat-start="${esc(s.id)}" data-role="${esc(r.id)}" aria-label="${label}: ${esc(s.titleVi)}" hidden>${icon('play')} ${label}</button>`;
  }).join(' ')}
</li>`).join('\n');
  return `<h1>Luyện hội thoại kính ngữ trong công việc</h1>
<p class="lead answer">Bạn đóng vai nhân viên công ty Nhật và trả lời từng lượt của một tình huống thương mại: gọi cho khách hàng, từ chối khéo cấp trên. Mỗi lượt bạn chọn một câu trong các phương án hoặc tự gõ câu tiếng Nhật. Trang chấm theo vai vế người nghe và loại kính ngữ (尊敬語, 謙譲語, 丁寧語): đúng ngay được 2 điểm, đúng sau khi sai hoặc xem gợi ý được 1 điểm, bỏ qua được 0 điểm. Câu sai được giải thích bằng tiếng Việt kèm câu nên nói.</p>
<section class="chat" data-chat aria-labelledby="chat-h">
<h2 id="chat-h">Chọn tình huống</h2>
<ul class="chat-list">
${list}
</ul>
<div class="chat-box" data-chat-box hidden></div>
<p data-live aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></p>
<noscript><p class="note">Cần bật JavaScript để luyện hội thoại; danh sách tình huống ở trên vẫn đọc được.</p></noscript>
</section>
<p class="note">Câu mẫu, câu sai và giải thích do AI soạn, đã qua 2 lượt kiểm định AI độc lập; có thể còn sai sót. Điểm cao nhất của mỗi tình huống chỉ lưu trên máy bạn. Xem <a href="${urls.path('quyen-rieng-tu/')}">Quyền riêng tư</a>.</p>
<script type="application/json" id="chat-kg">${JSON.stringify(publicKg(kg)).replace(/</g, '\\u003c')}</script>`;
}
