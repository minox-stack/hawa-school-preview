// قبل الرسم: المظهر والحركة، حتى لا تومض الصفحة
(d => {
  let t, m; try { t = localStorage.theme; m = localStorage.motion; } catch {}
  d.classList.add('js'); d.dataset.theme = t === 'dark' ? 'dark' : 'light';
  d.dataset.motion = m === 'full' || m === 'calm' ? m : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'calm' : 'full';
})(document.documentElement);
addEventListener('pagereveal', e => e.viewTransition?.ready.catch(() => {})); // متصفح تخطى الانتقال: ليس خطأ
