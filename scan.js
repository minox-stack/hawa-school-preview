// ماسح الباب. Door scanner. Uses the browser's own QR detector when it has one, otherwise jsQR.
(() => {
  const root = document.querySelector('[data-scan]');
  const q = (s) => root.querySelector(s);
  const form = q('#scan-form'), video = q('video'), view = q('[data-view]'), camBtn = q('[data-cam]'), camErr = q('[data-cam-err]'), fileLabel = q('[data-file]'), result = q('[data-result]'), log = q('[data-log]');
  const ICON = { ok: '<path d="m5 13 4.5 4.5L19 7"/>', warn: '<path d="M12 4 2.5 20h19L12 4ZM12 10v4M12 17h.01"/>', bad: '<path d="M6 6l12 12M18 6 6 18"/>' };
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  let pending = null, stream = null, busy = false, paused = false, lastText = '', lastAt = 0, timer = 0, detector = null, audio = null;

  camBtn.hidden = false; fileLabel.hidden = false;
  if ('BarcodeDetector' in window) window.BarcodeDetector.getSupportedFormats().then((f) => { if (f.includes('qr_code')) detector = new window.BarcodeDetector({ formats: ['qr_code'] }); }).catch(() => {});

  const beep = (kind) => {
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(kind === 'ok' ? 90 : [120, 70, 120, 70, 200]);
    if (!audio) return;
    (kind === 'ok' ? [[880, 0], [1320, 0.11]] : [[240, 0], [190, 0.2]]).forEach(([f, at]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.frequency.value = f; o.type = kind === 'ok' ? 'sine' : 'square';
      g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.2);
    });
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const svg = (k) => { const s = el('span', 'scan-ic'); s.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`; return s; };

  // Several people scan the same door: the count and the list are everyone's, refreshed every few seconds.
  const counts = (n) => { q('[data-inside]').textContent = n.inside; q('[data-total]').textContent = n.total; };
  let syncing = false;
  const sync = async () => {
    if (syncing || document.hidden) return;
    syncing = true;
    try {
      const x = await (await fetch(root.dataset.live, { headers: { Accept: 'application/json' } })).json();
      counts(x.count);
      const ul = log.querySelector('ul'), sign = JSON.stringify(x.recent);
      if (ul.dataset.sign !== sign) {
        ul.dataset.sign = sign;
        ul.replaceChildren(...x.recent.map((e) => { const li = el('li'), t = el('small', '', e.at); t.dir = 'ltr'; li.append(svg('ok'), el('b', '', e.name), t); return li; }));
        log.hidden = !x.recent.length;
      }
    } catch { /* offline: the next round tries again */ }
    syncing = false;
  };
  setInterval(sync, 4000);
  document.addEventListener('visibilitychange', sync);

  const show = (x) => {
    const kind = x.ok ? 'ok' : ['pending', 'early', 'net'].includes(x.state) ? 'warn' : 'bad';
    const box = el('section', `scan-res glass is-${kind}`);
    box.append(svg(kind), el('h2', '', x.title));
    if (x.name) box.append(el('p', 'scan-name', x.name));
    box.append(el('p', '', x.text));
    if (x.course) box.append(el('p', 'hint', [x.course, x.grade].filter(Boolean).join('، ')));
    const btns = el('div', 'btns');
    if (stream) { const b = el('button', 'btn', 'امسح التالي'); b.type = 'button'; b.addEventListener('click', resume); btns.append(b); }
    if (x.id && !x.ok && root.dataset.owner) { const a = el('a', 'btn soft', 'افتح الطلب'); a.href = `/hawa-school-preview/admin/requests/${x.id}`; btns.append(a); }
    if (btns.children.length) box.append(btns);
    result.replaceChildren(box);
    if (innerWidth < 1060 && stream) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    view.dataset.flash = kind; setTimeout(() => delete view.dataset.flash, 900);
    beep(kind);
    if (x.count) counts(x.count);
    if (x.ok) sync();
    clearTimeout(timer);
    if (x.ok && stream) timer = setTimeout(resume, 2400); // a warning stays until someone reads it
  };
  const resume = () => { clearTimeout(timer); paused = false; if (stream && innerWidth < 1060) view.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

  const check = async (text) => {
    if (busy) return;
    busy = true; paused = true; view.classList.add('checking');
    const d = new FormData(); d.set('_csrf', form.elements._csrf.value); d.set('code', text); 
    if (pending?.text !== text) pending = { text, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
    d.set('attempt', pending.id);
    try {
      const r = await fetch(form.action, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      const x = await r.json(); pending = null;
      show(x);
    } catch (e) {
      lastText = '';
      show({ state: 'net', title: 'لم تفحص التذكرة', text: ['401', '403', '404'].includes(e.message) ? 'انتهت جلستك. حدث الصفحة وادخل من جديد.' : 'راجع الإنترنت ثم امسح التذكرة مرة أخرى.' });
    }
    busy = false; view.classList.remove('checking');
  };

  const read = async (source, w, h) => {
    if (detector) { try { const [c] = await detector.detect(source); if (c) return c.rawValue; } catch { detector = null; } }
    const k = Math.min(1, 900 / Math.max(w, h));
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return window.jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
  };
  const loop = async () => {
    if (!stream) return;
    if (!paused && !busy && video.readyState >= 2) {
      const text = await read(video, video.videoWidth, video.videoHeight);
      // The same ticket held in front of the camera must not turn its own green into "already used".
      if (text && stream && !(text === lastText && Date.now() - lastAt < 6000)) { lastText = text; await check(text); }
      if (text) lastAt = Date.now();
    }
    setTimeout(loop, 140);
  };

  const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; video.hidden = true; view.classList.remove('live'); camBtn.querySelector('span').textContent = 'شغل الكاميرا'; };
  camBtn.addEventListener('click', async () => {
    if (stream) return stop();
    camErr.hidden = true;
    audio ||= window.AudioContext ? new AudioContext() : null; audio?.resume();
    if (!navigator.mediaDevices?.getUserMedia) { camErr.textContent = 'الكاميرا تحتاج رابطا آمنا (https). استعمل «من صورة» أو الكود الاحتياطي.'; camErr.hidden = false; return; }
    camBtn.disabled = true; camBtn.setAttribute('aria-busy', 'true');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
      video.srcObject = stream; await video.play();
      video.hidden = false; view.classList.add('live'); paused = false; camBtn.querySelector('span').textContent = 'أوقف الكاميرا';
      loop();
    } catch (e) {
      stop();
      camErr.textContent = e.name === 'NotAllowedError' ? 'اسمح للمتصفح باستعمال الكاميرا ثم أعد المحاولة.' : 'لم نجد كاميرا في هذا الجهاز. استعمل «من صورة» أو الكود الاحتياطي.';
      camErr.hidden = false;
    }
    camBtn.disabled = false; camBtn.removeAttribute('aria-busy');
  });
  addEventListener('pagehide', stop);

  fileLabel.querySelector('input').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    let text;
    try { const b = await createImageBitmap(f); text = await read(b, b.width, b.height); } catch { /* not an image */ }
    if (text) check(text); else show({ state: 'net', title: 'لم نجد رمز QR', text: 'اختر صورة أوضح تظهر الرمز كاملا.' });
  });
  // Five characters are a whole code: check at once, no button needed.
  form.elements.code.addEventListener('input', (e) => { if (/^[0-9a-z]{5}$/i.test(e.target.value.trim())) form.requestSubmit(); });
  form.addEventListener('submit', async (e) => { e.preventDefault(); const i = form.elements.code; if (!i.value.trim()) return i.focus(); await check(i.value); i.value = ''; });
})();
