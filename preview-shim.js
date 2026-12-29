// Loaded first in the static preview: stands in for the server. Nothing is stored or sent anywhere.
(() => {
  const D = window.PREVIEW, real = window.fetch.bind(window);
  const used = () => { try { return JSON.parse(sessionStorage.getItem('hawa-used')) || {}; } catch { return {}; } };
  const clock = () => new Date().toTimeString().slice(0, 5);
  const json = (x) => new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } });
  const count = (door) => { const u = used(), mine = D.tickets.filter((t) => t.course === door && t.status === 'confirmed'); return { inside: mine.filter((t) => u[t.token]).length, total: mine.length }; };
  const scan = (door, input) => {
    const t = D.tickets.find((x) => input.includes(x.token) || input.toUpperCase().replace(/[\s-]/g, '') === x.pin), c = D.courses;
    const out = (state, title, text) => ({ state, ok: state === 'ok', title, text, ...(t && { id: t.id, name: t.name, grade: t.grade, course: c[t.course].title }), count: count(door) });
    if (!t) return input.trim().length < 12 ? out('unknown', 'كود غير صحيح', 'لا توجد تذكرة بهذا الكود. راجع الحروف والأرقام، أو ابحث باسم التلميذ.') : out('unknown', 'تذكرة غير معروفة', 'هذا الرمز ليس من تذاكر المدرسة.');
    if (t.status === 'pending') return out('pending', 'الدفع غير مؤكد', 'راجع وصل هذا التلميذ وأكد الطلب، ثم امسح التذكرة من جديد.');
    if (t.course !== door) return out('wrong', 'تذكرة لدورة أخرى', `هذا الرمز خاص بـ«${c[t.course].title}»، وليس بـ«${c[door].title}».`);
    const u = used();
    if (u[t.token]) return out('hawa-used', 'هذا الرمز مستعمل من قبل', `دخل به التلميذ على الساعة ${u[t.token]}.`);
    if (!c[door].today) return out('early', 'الدورة ليست اليوم', `موعد هذه الدورة ${c[door].date}. لم نستعمل التذكرة.`);
    u[t.token] = clock(); try { sessionStorage.setItem('hawa-used', JSON.stringify(u)); } catch { /* private mode */ }
    return out('ok', 'تفضل بالدخول', 'تم تسجيل الحضور.');
  };
  window.fetch = async (url, o = {}) => {
    const p = new URL(url, location.href).pathname.slice(D.base.length), door = Number((p.match(/^\/admin\/checkin\/(\d+)/) || [])[1]);
    if (/\/live\/?$/.test(p)) { const u = used(); return json({ count: count(door), recent: D.tickets.filter((t) => t.course === door && u[t.token]).map((t) => ({ id: t.id, name: t.name, at: u[t.token] })) }); }
    if (p === '/admin/api/state') return real(`${D.base}/pv/state.json`);
    if (p.startsWith('/admin/api/')) return new Response(JSON.stringify({ error: 'هذه معاينة: لا يحفظ شيء.' }), { status: 403 });
    if (o.method !== 'POST') return real(url, o);
    if (/\/register\/?$/.test(p)) { await new Promise((r) => setTimeout(r, 900)); return json({ to: `${D.base}/ticket/${D.tickets.find((t) => t.status === 'pending').token}/` }); }
    if (door) return json(scan(door, String(o.body.get('code') || '')));
    return json({ errors: { form: 'هذه معاينة: لا يحفظ شيء.' } });
  };

  let box, timer;
  const toast = (text) => {
    if (!box) { box = document.createElement('p'); box.className = 'pv-toast'; box.setAttribute('role', 'status'); document.body.append(box); }
    box.textContent = text; box.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => box.classList.remove('on'), 3200);
  };
  addEventListener('submit', (e) => {
    const f = e.target;
    if (f.matches('[data-enroll], #scan-form')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const to = f.getAttribute('action') || '';
    if (/\/admin\/desk\/\d+\/?$/.test(to)) { location.href = `${D.base}${D.desk}/`; return; }
    if (/\/track\/?$/.test(to)) { location.href = `${D.base}/ticket/${D.tickets.find((t) => t.status === 'confirmed').token}/`; return; }
    if (/logout\/?$/.test(to)) { location.href = `${D.base}/`; return; }
    toast('هذه معاينة فقط: الزر يعمل في الموقع الحقيقي، وهنا لا يحفظ شيء.');
  }, true);
  addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-off]');
    if (a) { e.preventDefault(); toast('هذه معاينة: لا ترسل رسائل ولا مكالمات إلى تلاميذ وهميين.'); }
  }, true);
})();
