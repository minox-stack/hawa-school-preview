// محتوى الموقع داخل لوحة الإدارة. القسم من الرابط (#groups)، والخانات تُرسم من schema.js عبر /admin/api/state، وكل نص يوضع بـ textContent.
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); n.append(...kids.flat().filter(x => x != null && x !== false)); return n; };
const button = (kind, props, ...kids) => el('button', { type: 'button', ...props, className: `btn ${kind} ${props.className ?? ''}` }, ...kids);
const STATUS = { new: 'جديد', called: 'تم الاتصال', confirmed: 'مؤكد', cancelled: 'ملغى' };
const page = document.querySelector('[data-content]'), side = view => document.querySelectorAll('.tabs a[href*="/admin/content"]').forEach(a => a.hash === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
let S, view = '', q = '', status = '', level = '', dirty = false;

async function api(method, path, body, raw) {
  const r = await fetch('/hawa-school-preview/admin/api' + path, { method, headers: { Accept: 'application/json', 'X-CSRF': page.dataset.csrf, ...(body && !raw ? { 'Content-Type': 'application/json' } : {}) }, body: raw ? body : body && JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => ({}));
  if (r?.status === 401) { dirty = false; location.reload(); }
  if (!r?.ok) throw new Error(data?.error ?? 'تعذر الاتصال بالسيرفر.');
  return data;
}
let timer; function toast(text, bad) { document.querySelector('.toast')?.remove(); document.body.append(el('p', { className: 'toast' + (bad ? ' bad' : ''), role: 'status' }, text)); clearTimeout(timer); timer = setTimeout(() => document.querySelector('.toast')?.remove(), 4000); }
const run = fn => async e => { e?.preventDefault?.(); const b = e?.submitter ?? e?.currentTarget; if (b) b.disabled = true; try { await fn(e); } catch (x) { toast(x.message, true); } finally { if (b) b.disabled = false; } };

async function load() { S = await api('GET', '/state'); view ||= fromHash(); draw(); }
// ما يظهر للزائر "اتصل بنا" لأنه ناقص
function gaps(key, r) {
  const m = [];
  if (key === 'groups') { if (!r.days.length) m.push('اليوم'); if (!r.start) m.push('التوقيت'); }
  if (key === 'programs') { if (!r.schedule) m.push('التوقيت'); if (!r.price) m.push('السعر'); if (!r.audience) m.push('لمن؟'); }
  return m;
}
const allGaps = () => ['programs', 'groups'].flatMap(k => S.content[k].map(r => ({ k, r, m: gaps(k, r) })).filter(x => x.m.length));
const go = v => { if (dirty && !confirm('عندك تغييرات غير محفوظة. تخرج بلا حفظ؟')) { history.replaceState(null, '', '#' + view); return; } dirty = false; view = v; if (location.hash !== '#' + v) history.pushState(null, '', '#' + v); draw(); scrollTo(0, 0); };
const fromHash = () => { const h = location.hash.slice(1); return ['regs', 'gaps'].includes(h) || Object.hasOwn(S.sections, h) ? h : 'regs'; };
for (const e of ['hashchange', 'popstate']) addEventListener(e, () => { if (S && fromHash() !== view) go(fromHash()); });
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

function draw() {
  const fresh = S.regs.filter(r => r.status === 'new').length, tab = document.querySelector('.tabs a[href$="#regs"]'); side(view);
  tab.querySelector('.count')?.remove(); if (fresh) tab.append(el('span', { className: 'count' }, fresh));
  page.replaceChildren(); ({ regs, gaps: gapsView }[view] ?? (m => S.sections[view].single ? form(m, view, S.content[view]) : list(m, view)))(page);
}

function regs(main) {
  const box = el('ul', { className: 'list glass' });
  const fill = () => {
    const rows = S.regs.filter(r => (!status || r.status === status) && (!q || [r.name, r.phone, r.choice, r.note, r.memo].join(' ').includes(q)));
    box.replaceChildren(...(rows.length ? rows.map(r => el('li', {}, el('div', { className: 'reg ' + r.status }, el('div', {}, el('b', {}, r.name), el('a', { href: 'tel:' + r.phone }, el('bdi', {}, r.phone)), ' ', el('a', { href: 'https://wa.me/' + r.phone.replace(/^(00|\+)/, '').replace(/^0/, '213'), target: '_blank', rel: 'noopener' }, 'واتساب')),
      el('div', {}, r.choice, r.note ? el('small', {}, el('br'), r.note) : null, el('small', {}, el('br'), new Date(r.created).toLocaleString('ar-DZ-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Algiers' }))),
      el('div', {}, el('select', { 'aria-label': 'حالة الطلب', onchange: async e => { const s = e.target.value; try { await api('PATCH', '/regs/' + r.id, { status: s }); r.status = s; draw(); } catch (x) { e.target.value = r.status; toast(x.message, true); } } }, Object.entries(STATUS).map(([k, t]) => el('option', { value: k, selected: k === r.status }, t))), el('input', { 'aria-label': 'ملاحظة الإدارة', placeholder: 'ملاحظة الإدارة', maxLength: 300, value: r.memo, className: 'memo', onchange: async e => { try { await api('PATCH', '/regs/' + r.id, { memo: e.target.value }); r.memo = e.target.value; toast('حُفظت الملاحظة'); } catch (x) { toast(x.message, true); } } })),
      button('soft bad', { onclick: run(async () => { if (!confirm(`حذف طلب ${r.name} نهائيا؟`)) return; await api('DELETE', '/regs/' + r.id); S.regs = S.regs.filter(x => x !== r); draw(); }) }, 'حذف')))) : [el('li', { className: 'empty' }, S.regs.length ? 'لا يوجد طلب بهذا البحث.' : 'لا توجد طلبات بعد. تظهر هنا بمجرد إرسالها من الموقع.')]));
  };
  // Excel ينفّذ الخانات التي تبدأ بهذه الرموز، فنسبقها بفاصلة علوية
  const cell = v => `"${String(v ?? '').replace(/^[=+\-@\t]/, "'$&").replace(/"/g, '""')}"`;
  const csv = () => { const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + [['الاسم', 'الهاتف', 'الدورة', 'ملاحظة', 'ملاحظة الإدارة', 'الحالة', 'التاريخ'], ...S.regs.map(r => [r.name, r.phone, r.choice, r.note, r.memo, STATUS[r.status], r.created])].map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' })), download: 'hawa-registrations.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  main.append(el('div', { className: 'bar' }, el('h2', {}, 'طلبات الأفواج والبرامج'), el('input', { type: 'search', placeholder: 'ابحث بالاسم أو الهاتف', 'aria-label': 'بحث', value: q, oninput: e => { q = e.target.value.trim(); fill(); } }), el('select', { 'aria-label': 'تصفية بالحالة', onchange: e => { status = e.target.value; fill(); } }, el('option', { value: '' }, 'كل الحالات'), Object.entries(STATUS).map(([k, t]) => el('option', { value: k, selected: k === status }, t))), button('soft', { onclick: run(load) }, 'تحديث'), button('soft', { disabled: !S.regs.length, onclick: csv }, 'تنزيل Excel')), box);
  fill();
}
function gapsView(main) {
  const all = allGaps();
  main.append(el('div', { className: 'bar' }, el('h2', {}, 'معلومات ناقصة')), el('p', { className: 'tip' }, 'هذه الخانات تظهر للزائر "اتصل بنا". املأها لتظهر المعلومة مباشرة.'), el('ul', { className: 'list glass' }, all.length ? all.map(({ k, r, m }) => el('li', {}, el('div', { className: 'row' }, el('div', {}, el('b', {}, name(k, r)), el('small', { className: 'miss' }, 'ينقص: ' + m.join('، '))), button('soft', { onclick: () => edit(k, r) }, 'أكمل')))) : el('li', { className: 'empty' }, 'كل المعلومات كاملة.')));
}
const name = (k, r) => k === 'groups' ? `${r.level}، ${r.subject}` : r.title ?? r.text;
const info = (k, r) => k === 'groups' ? [r.teacher, r.days.join(' و'), r.start && `${r.start} إلى ${r.end || '؟'}`, r.price].filter(Boolean).join('، ') : k === 'programs' ? [r.schedule, r.price].filter(Boolean).join('، ') : k === 'news' ? r.date : '';
const save = async (k, value, msg = 'تم الحفظ، ويظهر الآن في الموقع') => { S.content[k] = (await api('PUT', '/content/' + k, { value })).value; dirty = false; draw(); toast(msg); };
function edit(k, r) { if (dirty && !confirm('عندك تغييرات غير محفوظة. تخرج بلا حفظ؟')) return; dirty = false; view = k; draw(); page.replaceChildren(); form(page, k, r); scrollTo(0, 0); }

function list(main, k) {
  const s = S.sections[k], rows = S.content[k].filter(r => k !== 'groups' || !level || r.level === level), move = (r, d) => { const a = [...S.content[k]], i = a.indexOf(r), j = i + d; [a[i], a[j]] = [a[j], a[i]]; return save(k, a, 'تغيّر الترتيب'); };
  main.append(el('div', { className: 'bar' }, el('h2', {}, s.label), k === 'groups' ? el('select', { 'aria-label': 'المستوى', onchange: e => { level = e.target.value; draw(); } }, el('option', { value: '' }, 'كل المستويات'), S.levels.map(l => el('option', { selected: l === level }, l))) : null, button('high', { onclick: () => edit(k, k === 'groups' && level ? { level } : {}) }, `أضف ${s.one}`)),
    el('ul', { className: 'list glass' }, rows.length ? rows.map((r, i) => el('li', {}, el('div', { className: 'row' }, el('div', {}, el('b', {}, name(k, r)), el('small', {}, info(k, r)), gaps(k, r).length ? el('small', { className: 'miss' }, ' ينقص: ' + gaps(k, r).join('، ')) : null),
      el('div', { className: 'tools' }, ['programs', 'rules'].includes(k) ? [button('soft', { disabled: !i, 'aria-label': 'ارفع', onclick: run(() => move(r, -1)) }, '↑'), button('soft', { disabled: i === rows.length - 1, 'aria-label': 'أنزل', onclick: run(() => move(r, 1)) }, '↓')] : null, button('soft', { onclick: () => edit(k, r) }, 'عدّل'), button('soft bad', { onclick: run(async () => { if (confirm(`حذف "${name(k, r).slice(0, 60)}"؟`)) await save(k, S.content[k].filter(x => x !== r), 'تم الحذف'); }) }, 'حذف'))))) : el('li', { className: 'empty' }, `لا يوجد شيء هنا. اضغط "أضف ${s.one}".`)));
}
function form(main, k, r) {
  const s = S.sections[k], read = {}, isNew = !s.single && !r.id;
  const field = d => {
    const v = r[d.key] ?? '', wide = ['long', 'lines', 'days', 'dates', 'image'].includes(d.type) ? 'wide' : '';
    const wrap = n => { read[d.key] = () => n.value; return el('label', { className: 'field ' + wide }, d.label, n); }, need = { required: !!d.required };
    if (d.type === 'days') { const boxes = S.days.map(x => el('input', { type: 'checkbox', value: x, checked: (v || []).includes(x) })); read[d.key] = () => boxes.filter(b => b.checked).map(b => b.value); return el('fieldset', { className: 'field ' + wide }, el('legend', {}, d.label), el('div', { className: 'days' }, boxes.map(b => el('label', {}, b, b.value)))); }
    if (d.type === 'dates') { const box = el('div', { className: 'dates' }), add = x => box.append(el('input', { type: 'date', value: x, 'aria-label': 'تاريخ' })); (v || []).forEach(add); if (!v?.length) add(''); read[d.key] = () => [...box.children].map(i => i.value).filter(Boolean); return el('fieldset', { className: 'field ' + wide }, el('legend', {}, d.label), box, button('soft', { className: 'start', onclick: () => add('') }, 'أضف يوما')); }
    if (d.type === 'image') {
      let url = v; const pic = el('div', { className: 'pic' }), show = () => pic.replaceChildren(...(url ? [el('img', { src: '/hawa-school-preview' + url, alt: '' }), button('soft bad', { onclick: () => { url = ''; dirty = true; show(); } }, 'انزع الصورة')] : [])); show(); read[d.key] = () => url;
      return el('fieldset', { className: 'field ' + wide }, el('legend', {}, d.label), pic, el('input', { type: 'file', accept: 'image/webp,image/png,image/jpeg', 'aria-label': 'اختر صورة', onchange: async e => { const file = e.target.files[0]; if (!file) return; if (file.size > 4e6) return toast('الصورة أكبر من 4 ميغا.', true); try { url = (await api('POST', '/image', file, true)).url; show(); } catch (x) { toast(x.message, true); } e.target.value = ''; } }));
    }
    if (d.type === 'select') return wrap(el('select', need, d.required ? el('option', { value: '' }, 'اختر') : null, d.options.map(o => el('option', { selected: o === v }, o))));
    if (['long', 'lines'].includes(d.type)) return wrap(el('textarea', { rows: 4, maxLength: d.max, value: v, ...need }));
    return wrap(el('input', { type: { time: 'time', date: 'date', phone: 'tel', url: 'url' }[d.type] ?? 'text', maxLength: d.type === 'url' ? 500 : d.max, value: v, ...need }));
  };
  const fields = s.fields.map(field);
  main.append(el('div', { className: 'bar' }, el('h2', {}, s.single ? s.label : isNew ? `أضف ${s.one}` : `عدّل: ${name(k, r).slice(0, 50)}`)), s.single ? '' : el('p', { className: 'tip' }, 'اترك الخانة فارغة إذا المعلومة غير معروفة.'),
    el('form', { className: 'edit glass', oninput: () => { dirty = true; }, onsubmit: run(async () => {
      const out = { ...(r.id ? { id: r.id } : {}), ...Object.fromEntries(Object.entries(read).map(([f, fn]) => [f, fn()])) };
      for (const d of s.fields) if (d.type === 'phone' && out[d.key] && !/^0\d{8,9}$/.test(out[d.key].replace(/[\s.-]/g, ''))) throw new Error(`${d.label}: رقم غير صحيح.`);
      if (out.start && out.end && out.end <= out.start) throw new Error('وقت النهاية لازم يكون بعد البداية.');
      const all = S.content[k]; await save(k, s.single ? out : isNew ? (k === 'news' ? [out, ...all] : [...all, out]) : all.map(x => x === r ? out : x));
    }) }, fields, el('div', { className: 'bar wide flat' }, button('high', { type: 'submit' }, 'احفظ'), s.single ? null : button('soft', { onclick: () => go(k) }, 'إلغاء'))));
}
load().catch(e => toast(e.message, true));
