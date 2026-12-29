// مشترك بين الموقع والإدارة: النسخ، وتبديل المظهر والحركة
const root = document.documentElement, full = () => root.dataset.motion === 'full';
const keep = (k, v) => { try { localStorage[k] = v; } catch {} };

// نسخ الأرقام، ويعمل أيضا بلا https
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const say = b.querySelector('[data-say], .sr'); let ok = true;
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { const a = document.createElement('textarea'); a.value = b.dataset.copy; a.className = 'sr'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus(); }
  b.classList.toggle('copied', ok); say.textContent = ok ? 'تم النسخ' : 'تعذر النسخ'; b.title = say.textContent;
  setTimeout(() => { b.classList.remove('copied'); say.textContent = b.dataset.label; b.title = ''; }, 1800);
}));
function paint() {
  const dark = root.dataset.theme === 'dark';
  document.querySelectorAll('[data-theme-switch]').forEach(b => { b.setAttribute('aria-label', dark ? 'المظهر الفاتح' : 'المظهر الداكن'); b.classList.toggle('is-dark', dark); });
  document.querySelectorAll('[data-motion-switch]').forEach(b => { b.textContent = full() ? 'الحركة: كاملة' : 'الحركة: هادئة'; b.setAttribute('aria-pressed', String(!full())); });
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#04102e' : '#e6f1fd');
}
addEventListener('click', e => {
  const t = e.target.closest?.('[data-theme-switch]'), m = e.target.closest?.('[data-motion-switch]');
  if (m) { root.dataset.motion = full() ? 'calm' : 'full'; keep('motion', root.dataset.motion); paint(); }
  if (!t) return;
  const flip = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; keep('theme', root.dataset.theme); paint(); };
  if (!document.startViewTransition || !full()) return flip();
  const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theming');
  const v = document.startViewTransition(flip);
  v.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  v.finished.finally(() => root.classList.remove('theming'));
});
globalThis.paintTheme = paint; paint();

