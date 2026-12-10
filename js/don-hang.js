import { Supabase as sb } from './supabase.js';
import { STATUS } from './data.js';

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const val = (v) => esc(v) || '<span class="dash">—</span>';
const fmt = (d) => new Date(d).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });
const SIZE = 10;
let page = 0;

const row = (o) => `
<details class="order" data-id="${esc(o.id)}">
  <summary>
    <span class="o-main"><b>${esc(o.product_type || 'Yêu cầu báo giá')}</b>${o.quantity ? `<span class="o-qty">${esc(o.quantity)}</span>` : ''}</span>
    <span class="badge s-${esc(o.trang_thai)}">${esc(STATUS[o.trang_thai] ?? o.trang_thai)}</span>
    <span class="o-note">${esc(o.information)}</span>
    <time datetime="${esc(o.created_at)}">${esc(fmt(o.created_at))}</time>
  </summary>
  <dl>
    <dt>Thời gian đặt</dt><dd>${esc(fmt(o.created_at))}</dd>
    <dt>Loại sản phẩm</dt><dd>${val(o.product_type)}</dd>
    <dt>Số lượng</dt><dd>${val(o.quantity)}</dd>
    <dt>Thông tin thêm</dt><dd>${val(o.information)}</dd>
    <dt>Người đặt</dt><dd>${val(o.name)}</dd>
    <dt>Số điện thoại</dt><dd>${val(o.phone)}</dd>
    <dt>Email</dt><dd>${val(o.email)}</dd>
    <dt>Địa chỉ</dt><dd>${val(o.address)}</dd>
  </dl>
  <a class="btn alt" href="bao-gia.html?${new URLSearchParams({ loai: o.product_type ?? '', sl: o.quantity ?? '', nd: (o.information ?? '').slice(0, 500) })}">Đặt lại đơn này</a>
</details>`;

const find = (id) => document.querySelector(`.order[data-id="${CSS.escape(String(id))}"]`);

async function load() {
  const more = $('#more');
  more.disabled = true;
  const from = page * SIZE;
  // Lấy dư 1 dòng để biết còn trang sau không
  const { data, error } = await sb.from('don_hang_cua_toi').select('*')
    .order('created_at', { ascending: false }).range(from, from + SIZE);
  more.disabled = false;
  if (error) { $('#list').innerHTML = `<p class="msg err">${esc(error.message)}</p>`; return; }
  if (page === 0) $('#list').innerHTML = '';
  if (page === 0 && !data.length) {
    $('#list').innerHTML = '<div class="empty"><p>Bạn chưa có đơn hàng nào.</p><a class="btn" href="bao-gia.html">Nhận báo giá ngay</a></div>';
    return;
  }
  $('#list').insertAdjacentHTML('beforeend', data.slice(0, SIZE).map(row).join(''));
  more.hidden = data.length <= SIZE;
  page++;
}

async function refreshOne(id) {
  const { data } = await sb.from('don_hang_cua_toi').select('*').eq('id', id).maybeSingle();
  const old = find(id);
  if (!data) return old?.remove(); // không còn thuộc về người này
  const tpl = document.createElement('template');
  tpl.innerHTML = row(data).trim();
  const el = tpl.content.firstElementChild;
  el.classList.add('flash');
  if (old) { el.open = old.open; old.replaceWith(el); }
  else { $('#list .empty')?.remove(); $('#list').prepend(el); } // đơn mới
}

async function live() {
  const { data: { session } } = await sb.auth.getSession();
  sb.realtime.setAuth(session.access_token); // quan trọng: dùng token của người dùng, không phải khóa anon
  const channel = sb.channel('don-hang-cua-toi')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lien_he' }, (p) => {
      const id = p.new?.id ?? p.old?.id;
      if (p.eventType === 'DELETE') find(id)?.remove();
      else refreshOne(id);
    })
    .subscribe((status, err) => console.log('realtime:', status, err ?? ''));
  addEventListener('pagehide', () => sb.removeChannel(channel));
}

const { data: { user } } = await sb.auth.getUser();
if (!user) location.replace('dang-nhap.html');
else { $('#more').onclick = load; load(); live(); }
