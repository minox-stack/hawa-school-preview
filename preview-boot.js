// On the static pages: start the live engine, then reload into it. Browsers without service workers keep the simpler static preview.
(() => {
  if (!('serviceWorker' in navigator) || !window.indexedDB) return;
  const base = window.PREVIEW.base, tried = () => { try { return sessionStorage.getItem('hawa-boot'); } catch { return '1'; } };
  if (tried() === '2') return; // it failed twice here: stay static
  const box = document.createElement('p'); box.className = 'pv-toast on'; box.textContent = 'لحظة، نحضّر المعاينة الحية…';
  let over = false; const stop = () => { over = true; box.remove(); };
  document.addEventListener('DOMContentLoaded', () => { if (!over) document.body.append(box); });
  setTimeout(stop, 12000);
  const go = () => { try { sessionStorage.setItem('hawa-boot', tried() === '1' ? '2' : '1'); } catch { /* private mode */ } location.reload(); };
  navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).then(() => navigator.serviceWorker.ready).then(() => { if (navigator.serviceWorker.controller) go(); else navigator.serviceWorker.addEventListener('controllerchange', go, { once: true }); }).catch(stop);
})();
