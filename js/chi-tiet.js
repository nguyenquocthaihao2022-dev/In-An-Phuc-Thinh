import { Supabase as sb } from './supabase.js';

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const q = new URLSearchParams(location.search), t = q.get('t');

const { data: r } = ['san_pham', 'kien_thuc'].includes(t)
  ? await sb.from(t).select('*').eq('id', q.get('id')).maybeSingle() : {};

function renderContent(data) {
  if (!data) {
    $('#ct').innerHTML = '<p>Không tìm thấy nội dung.</p>';
    document.title = 'Không tìm thấy nội dung – Phúc Thịnh Labels';
    return;
  }
  document.title = `${data.ten} – Phúc Thịnh Labels`;
  $('#ct').innerHTML = `<h1>${esc(data.ten)}</h1><img src="${esc(data.anh)}" alt="${esc(data.ten)}">`
    + DOMPurify.sanitize(data.noi_dung || '<p>Nội dung đang được cập nhật.</p>')
    + (t === 'san_pham' ? `<p><a class="btn" href="bao-gia.html?sp=${encodeURIComponent(data.slug)}">Nhận báo giá sản phẩm này</a></p>` : '')
    + `<p><a href="${t === 'san_pham' ? 'index.html#san-pham' : 'tin-tuc.html'}">← Quay lại</a></p>`;
}

renderContent(r);
sb
  .channel(`render-${t}-updated`)
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: t,
    },
    (payload) => {
      if (payload.new && payload.new.id === r.id) {
        renderContent(payload.new);
      }
    })
  .subscribe();