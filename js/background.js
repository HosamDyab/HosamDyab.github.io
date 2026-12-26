// Moving network and short commands that type themselves behind the page.
(() => {
  const root = document.documentElement;
  const canvas = document.getElementById('bg');
  const ctx = canvas.getContext('2d');
  if (!ctx || !root.classList.contains('motion')) return;

  const WORDS = ['nmap -sV', 'whoami', 'GET /login', "' OR 1=1 --", 'alg: none', '403 Forbidden', 'model.fit(X, y)', 'recon', 'CWE-79', 'ssh root@', 'T1110', 'sha256sum', 'git log -p', 'eJPT', 'Set-Cookie', 'patched'];
  const LINK = 140;
  let w = 0;
  let h = 0;
  let nodes = [];
  let words = [];
  let colors = {};
  let last = 0;
  const mouse = { x: -999, y: -999 };
  const rand = (a, b) => a + Math.random() * (b - a);

  const paint = () => {
    const css = getComputedStyle(root);
    colors = { a: css.getPropertyValue('--blue').trim(), b: css.getPropertyValue('--gold').trim() };
  };
  const word = () => ({ text: WORDS[Math.floor(Math.random() * WORDS.length)], x: rand(0, w - 130), y: rand(90, h - 20), age: -rand(0, 7), gold: Math.random() < 0.3 });
  const resize = () => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    nodes = Array.from({ length: Math.min(70, Math.round((w * h) / 17000)) }, (_, i) => ({ x: rand(0, w), y: rand(0, h), vx: rand(-0.35, 0.35), vy: rand(-0.35, 0.35), r: rand(1.2, 2.6), gold: i % 4 === 0 }));
    words = Array.from({ length: w < 720 ? 2 : 7 }, word);
  };

  const line = (a, b, reach, strength) => {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > reach) return;
    ctx.globalAlpha = (1 - d / reach) * strength;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  const frame = (now) => {
    requestAnimationFrame(frame);
    if (now - last < 30) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (const n of nodes) {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    }
    nodes.forEach((n, i) => {
      ctx.strokeStyle = ctx.fillStyle = n.gold ? colors.b : colors.a;
      for (let j = i + 1; j < nodes.length; j += 1) line(n, nodes[j], LINK, 0.26);
      line(n, mouse, 190, 0.6);
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, 7);
      ctx.fill();
    });
    ctx.font = '14px "IBM Plex Mono", monospace';
    words.forEach((t, i) => {
      t.age += dt;
      if (t.age > 7) { words[i] = word(); return; }
      if (t.age < 0) return;
      const shown = t.text.slice(0, Math.floor(t.age * 9));
      ctx.globalAlpha = (w < 720 ? 0.18 : 0.3) * Math.min(1, (7 - t.age) / 1.5);
      ctx.fillStyle = t.gold ? colors.b : colors.a;
      ctx.fillText(shown + (t.age < 3 && t.age % 0.8 < 0.4 ? '_' : ''), t.x, t.y);
    });
  };

  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.x = -999; });
  let width = innerWidth;
  addEventListener('resize', () => {
    // Phone browsers resize when the address bar hides. Only react to real changes.
    if (innerWidth !== width || innerHeight > h) { width = innerWidth; resize(); }
  }, { passive: true });
  new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  paint();
  resize();
  requestAnimationFrame(frame);
})();
