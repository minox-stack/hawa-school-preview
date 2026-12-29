// صفحات الموقع. كل شيء يعمل بلا هذا الملف
const $$ = s => [...document.querySelectorAll(s)], menu = document.querySelector('.menu');
addEventListener('click', e => { if (menu?.open && !e.target.closest('.menu')) menu.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu?.open) { menu.open = false; menu.firstElementChild.focus(); } });
// البطاقات تصعد مرة واحدة. لا يُخفى إلا ما هو تحت الشاشة
if ('IntersectionObserver' in window && document.documentElement.dataset.motion === 'full') {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.replace('waiting', 'risen'); io.unobserve(e.target); } }), { rootMargin: '100000px 0px -4% 0px' });
  $$('.year, .course, .prog, .news, .how li, .pickyear, .subjects > section, .ask-us').forEach(n => { if (n.getBoundingClientRect().top > innerHeight) { n.classList.add('waiting'); n.style.setProperty('--i', [...n.parentElement.children].indexOf(n) % 4); io.observe(n); n.addEventListener('animationend', () => n.classList.remove('risen'), { once: true }); } });
}
$$('.shot img').forEach(i => { if (i.complete) return; const b = i.parentElement, done = () => b.classList.remove('wait'); b.classList.add('wait'); i.addEventListener('load', done); i.addEventListener('error', done); });
// السنة المختارة تظهر دائما داخل الشريط
$$('.seg [aria-current]').forEach(a => { const p = a.parentElement; p.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - p.getBoundingClientRect().left - p.offsetWidth / 2; });
const form = document.querySelector('.wizard[action="/register"]');
form?.addEventListener('submit', () => form.querySelector('.btn.lg').classList.add('loading'));
addEventListener('pageshow', () => form?.querySelector('.btn.lg').classList.remove('loading'));
form?.querySelector('[aria-invalid]')?.focus();
