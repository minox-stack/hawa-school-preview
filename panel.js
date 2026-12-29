// صفحات الإدارة: تأكيد الحذف، الطباعة، والبحث السريع في قائمة التلاميذ
for (const f of document.querySelectorAll('form[data-confirm]')) f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
for (const b of document.querySelectorAll('[data-print]')) b.addEventListener('click', () => print());
// أ/ا و ة/ه و ى/ي حرف واحد عند البحث
const fold = x => x.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(\d) (?=\d)/g, '$1');
for (const i of document.querySelectorAll('[data-filter]')) {
  const rows = [...document.querySelectorAll(i.dataset.filter + ' [data-find]')], none = document.querySelector('[data-none]');
  i.addEventListener('input', () => { const w = fold(i.value).split(/\s+/).filter(Boolean); let n = 0; for (const r of rows) { r.hidden = !w.every(x => fold(r.dataset.find).includes(x)); n += !r.hidden; } if (none) none.hidden = n > 0; });
}
document.querySelector('.tabs [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
