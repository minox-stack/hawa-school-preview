// Runs on pages answered by the live engine.
(() => {
  try { sessionStorage.removeItem('hawa-boot'); } catch { /* private mode */ }
  addEventListener('click', (e) => {
    if (!e.target.closest?.('a[data-off]')) return; e.preventDefault();
    const t = document.createElement('p'); t.className = 'pv-toast'; t.setAttribute('role', 'status'); t.textContent = 'هذا رقم وهمي. سجّل تلميذا برقمك لتجربة واتساب.'; document.body.append(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('on'))); setTimeout(() => t.remove(), 3400);
  }, true);
})();
