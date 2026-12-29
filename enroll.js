// التسجيل بالوصل: خطوات فوق نموذج عادي، والمكتوب يبقى إذا أعاد الهاتف تحميل الصفحة بعد فتح بريدي موب
(() => {
  const form = document.querySelector('[data-enroll]'), $ = s => form.querySelector(s), $$ = s => [...form.querySelectorAll(s)];
  const steps = $$('.step'), labels = $$('.progress li'), last = steps.length - 1, prev = $('[data-prev]'), next = $('[data-next]'), file = form.elements.receipt, KEY = 'hawa-enroll-' + form.dataset.enroll;
  const FIELDS = ['full_name', 'phone', 'grade'].filter(k => form.elements[k]), store = { get() { try { return JSON.parse(sessionStorage[KEY] ?? '{}'); } catch { return {}; } }, set(v) { try { sessionStorage[KEY] = JSON.stringify(v); } catch {} } };
  let at = 0, receipt = null, sending = false; form.noValidate = true;
  const save = () => store.set({ at, ...Object.fromEntries(FIELDS.map(k => [k, form.elements[k].value])) });
  const fail = (k, text = '') => { const box = $(`[data-error=${k}]`), i = form.elements[k]; if (box) box.textContent = text; if (!i) return; text ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); if (text) { const t = i.type === 'file' ? i.parentElement : i; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); } };
  const RULE = {
    full_name: v => /\S+\s+\S+/.test(v.trim()) && v.trim().length > 4 ? '' : 'اكتب الاسم واللقب كاملين.',
    phone: v => { const d = v.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g, '').replace(/^(00)?213(?=0?[567]\d{8}$)/, '').replace(/^0?/, '0'); return /^0[567]\d{8}$/.test(d) ? '' : 'رقم الهاتف غير صحيح: عشرة أرقام تبدأ بـ 05 أو 06 أو 07.'; },
    grade: v => v ? '' : 'اختر من القائمة.',
  };
  const check = () => { let first; for (const k of FIELDS) { const m = RULE[k](form.elements[k].value); fail(k, m); if (m) first ||= form.elements[k]; } first?.focus(); return !first; };
  const show = (i, dir) => {
    at = i; steps.forEach((s, n) => { s.classList.remove('fwd', 'rev'); s.classList.toggle('on', n === i); }); if (dir) steps[i].classList.add(dir);
    $('.track i').style.transform = `scaleX(${(i + 1) / steps.length})`; labels.forEach((l, n) => n === i ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'));
    prev.hidden = i === 0; next.classList.toggle('high', i === last); next.querySelector('span').textContent = i === last ? 'أكّد التسجيل' : i ? 'دفعت، التالي' : 'التالي';
    if (i === last) $('[data-review]').replaceChildren(...FIELDS.map(k => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'), b = document.createElement('bdi'); t.textContent = { full_name: 'التلميذ', phone: 'الهاتف' }[k] ?? form.elements[k].closest('label').firstChild.textContent; b.textContent = form.elements[k].value; v.append(b); d.append(t, v); return d; }));
    save(); if (dir) { form.scrollIntoView({ block: 'nearest' }); steps[i].querySelector('legend').focus({ preventScroll: true }); }
  };
  const saved = store.get(); for (const k of FIELDS) if (saved[k] && !form.elements[k].value) form.elements[k].value = saved[k];
  form.addEventListener('input', e => { if (e.target !== file) { save(); if (e.target.hasAttribute('aria-invalid')) fail(e.target.name); } });

  // صورة كبيرة تُصغّر في الهاتف قبل الإرسال
  const shrink = async f => {
    if (!f.type.startsWith('image/') || f.size < 1.2e6) return f;
    try { const b = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = Object.assign(document.createElement('canvas'), { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const o = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); return o && o.size < f.size ? new File([o], 'receipt.jpg', { type: 'image/jpeg' }) : f; } catch { return f; }
  };
  const pick = async f => {
    const img = $('[data-preview]'), name = $('[data-file]'); receipt = null; img.hidden = true; name.textContent = 'اختر صورة الوصل'; if (!f) return;
    next.disabled = true; const g = await shrink(f); next.disabled = false;
    if (!/^image\/(jpeg|png|webp)$|^application\/pdf$/.test(g.type)) return fail('receipt', 'الملف لازم يكون صورة أو PDF.');
    if (g.size > 8 * 1024 * 1024) return fail('receipt', 'الملف أكبر من 8 ميغا.');
    receipt = g; fail('receipt'); name.textContent = f.name; if (g.type !== 'application/pdf') { URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(g); img.hidden = false; }
  };
  if (file) { file.addEventListener('change', () => pick(file.files[0])); const d = $('.drop'); for (const t of ['dragover', 'dragleave', 'drop']) d.addEventListener(t, e => { e.preventDefault(); d.classList.toggle('over', t === 'dragover'); if (t === 'drop') pick(e.dataTransfer.files[0]); }); }

  prev.addEventListener('click', () => show(at - 1, 'rev'));
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (sending) return;
    if (at === 0 && !check()) return; if (at < last) return show(at + 1, 'fwd');
    if (file && !receipt) return fail('receipt', 'ارفع صورة وصل الدفع.');
    const body = new FormData(); for (const k of FIELDS) body.set(k, form.elements[k].value); if (receipt) body.set('receipt', receipt, receipt.name);
    sending = true; fail('form'); next.classList.add('loading'); next.querySelector('span').textContent = 'جار الإرسال…';
    try {
      const r = await fetch(location.pathname, { method: 'POST', body, headers: { Accept: 'application/json' } }), j = await r.json();
      if (j.to) { try { sessionStorage.removeItem(KEY); } catch {} return location.replace(j.to); }
      if (FIELDS.some(k => j.errors[k])) show(0, 'rev'); for (const [k, m] of Object.entries(j.errors)) fail(k, m);
    } catch { fail('form', 'لم يصل الطلب. راجع الإنترنت ثم أكّد مرة أخرى، معلوماتك محفوظة.'); }
    sending = false; next.classList.remove('loading'); next.querySelector('span').textContent = at === last ? 'أكّد التسجيل' : 'التالي'; $('[data-error=form]').scrollIntoView({ block: 'center' });
  });
  const ready = FIELDS.every(k => !RULE[k](form.elements[k].value)); show(ready && saved.at > 0 && saved.at <= last ? saved.at : 0);
})();
