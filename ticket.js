// التذكرة كصورة في الهاتف، حتى تظهر بلا إنترنت عند الباب
(() => {
  const t = document.querySelector('[data-ticket]'), save = document.querySelector('[data-save]'), FONT = '"Readex Pro", Tahoma, sans-serif';
  document.querySelector('[data-print]').addEventListener('click', () => print());
  const txt = s => t.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') ?? '', load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  save.addEventListener('click', async () => {
    const label = save.querySelector('span'), old = label.textContent; save.disabled = true;
    try {
      const W = 1080, H = 1920, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), qr = t.querySelector('svg.qr').cloneNode(true); qr.setAttribute('width', 720); qr.setAttribute('height', 720);
      const [logo, code] = await Promise.all([load(t.querySelector('.tk-brand img').src), load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(qr))), ...['700 40px "Readex Pro"', '600 40px "Readex Pro"'].flatMap(f => [document.fonts.load(f, 'ا'), document.fonts.load(f, '0')])]);
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2f7be0'); g.addColorStop(.55, '#1640a8'); g.addColorStop(1, '#0a2264'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const wave = (y, a, color) => { x.beginPath(); x.moveTo(0, y); for (let i = 0; i <= W; i += 20) x.lineTo(i, y + Math.sin(i / 170 + a) * 46); x.lineTo(W, H); x.lineTo(0, H); x.fillStyle = color; x.fill(); };
      wave(1330, 0, 'rgba(111,197,43,.5)'); wave(1450, 1.7, 'rgba(211,34,47,.5)'); wave(1560, 3, 'rgba(10,34,100,.92)');
      x.save(); x.beginPath(); x.arc(W / 2, 150, 88, 0, 7); x.clip(); x.fillStyle = '#fff'; x.fill(); x.drawImage(logo, W / 2 - 88, 62, 176, 176); x.restore();
      const text = (s, y, size, color, font = FONT, weight = 700, max = 940) => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = color; x.textAlign = 'center'; x.direction = 'rtl'; const rows = ['']; for (const w of s.split(' ')) { const n = rows.length - 1, more = rows[n] ? `${rows[n]} ${w}` : w; if (x.measureText(more).width > max && rows[n]) rows.push(w); else rows[n] = more; } rows.forEach((l, i) => x.fillText(l, W / 2, y + i * size * 1.45)); return y + rows.length * size * 1.45; };
      let y = text(txt('.tk-brand b'), 308, 44, '#fff'); y = text(txt('h2'), y + 18, 50, '#fff'); y = text(txt('.tk-name b'), y + 10, 46, '#b6f07c'); for (const d of [...t.querySelectorAll('.tk-main dd')].slice(0, 3)) y = text(d.textContent.trim(), y, 34, '#e3edff', FONT, 600);
      const size = Math.min(800, H - y - 330), top = y + 6; x.beginPath(); x.roundRect(W / 2 - size / 2 - 20, top, size + 40, size + 40, 44); x.fillStyle = '#fff'; x.fill(); x.imageSmoothingEnabled = false; x.drawImage(code, W / 2 - size / 2, top + 20, size, size);
      x.direction = 'ltr'; x.font = `700 84px ${FONT}`; x.fillStyle = '#fff'; x.fillText(txt('.tk-code b'), W / 2, top + size + 142); x.font = `600 34px ${FONT}`; x.fillStyle = '#cfe0ff'; x.fillText(t.dataset.no, W / 2, top + size + 200);
      const blob = await new Promise(r => c.toBlob(r, 'image/png')), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: t.dataset.no + '.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); label.textContent = 'حفظت التذكرة';
    } catch { label.textContent = 'خذ لقطة شاشة للتذكرة'; }
    save.disabled = false; setTimeout(() => { label.textContent = old; }, 3000);
  });
})();
