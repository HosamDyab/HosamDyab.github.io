// Movement inside the chapters. Pictures, lines and lights move, words stay where they are.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  if (!root.classList.contains('motion')) return;

  // Chapter list at the edge of the screen.
  const side = $('#side');
  const stops = $$('[data-c]').map((el) => {
    const a = document.createElement('a');
    a.href = `#${el.id}`;
    const name = document.createElement('span');
    name.textContent = el.dataset.c;
    a.append(document.createElement('i'), name);
    side.append(a);
    return { el, a };
  });

  // --p runs from 0 to 1 while an element crosses the screen, --e while it enters.
  const near = new Set();
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) near.add(target); else near.delete(target);
    ask();
  }, { rootMargin: '30% 0px' });
  $$('[data-p]').forEach((el) => { el.style.setProperty('--e', 0); watch.observe(el); });

  // Sideways walk
  const walk = $('.hz');
  const track = $('.hz-t', walk);
  const panels = $$('.pn', track);
  let way = 0;
  // Winding road
  const road = $('.jr');
  const svg = $('.jr-s', road);
  const [dots, gold] = $$('path', svg);
  const lamp = $('circle', svg);
  const stopsOnRoad = $$('.jr-i', road);
  let roadLength = 0;

  const measure = () => {
    way = Math.max(0, track.scrollWidth - innerWidth);
    walk.style.height = `${innerHeight + way}px`;
    const box = road.getBoundingClientRect();
    const points = $$('.jr-n', road).map((n) => { const b = n.getBoundingClientRect(); return [b.left + b.width / 2 - box.left, b.top + b.height / 2 - box.top]; });
    const x = points[0][0];
    points.unshift([x, 0]);
    points.push([points.at(-1)[0], box.height]);
    const d = points.slice(1).reduce((s, [a, b], i) => {
      const [c, e] = points[i];
      const m = (b - e) / 2;
      return `${s}C${c} ${e + m} ${a} ${b - m} ${a} ${b}`;
    }, `M${x} 0`);
    dots.setAttribute('d', d);
    gold.setAttribute('d', d);
    roadLength = gold.getTotalLength();
  };

  const steps = $$('.mt-l li');
  const arcs = $$('.ring path:not(.r1)');
  const number = $('.ring b');
  let step = -1;

  const update = () => {
    const H = innerHeight;
    for (const el of near) {
      const b = el.getBoundingClientRect();
      el.style.setProperty('--p', clamp((H - b.top) / (H + b.height)).toFixed(3));
      const e = clamp((H - b.top) / Math.min(H * 0.62, b.height + H * 0.25));
      el.style.setProperty('--e', (1 - (1 - e) ** 2).toFixed(3));
    }

    const w = walk.getBoundingClientRect();
    if (w.top < H && w.bottom > 0) {
      const t = way ? clamp(-w.top / way) : 0;
      track.style.transform = `translate3d(${-t * way}px,0,0)`;
      track.style.setProperty('--h', ((t * way + innerWidth * 0.5) / track.scrollWidth).toFixed(4));
      panels.forEach((p) => {
        const b = p.getBoundingClientRect();
        const middle = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
        p.style.setProperty('--q', clamp(middle, -1, 1).toFixed(3));
        p.classList.toggle('lit', b.left < innerWidth * 0.5);
      });
    }

    const r = road.getBoundingClientRect();
    if (r.top < H && r.bottom > 0) {
      const t = clamp((H * 0.58 - r.top) / r.height);
      // Find the point of the road at this height, so the light never runs ahead.
      let lo = 0;
      let hi = roadLength;
      for (let i = 0; i < 14; i += 1) { const m = (lo + hi) / 2; if (gold.getPointAtLength(m).y < t * r.height) lo = m; else hi = m; }
      const at = gold.getPointAtLength(lo);
      gold.style.strokeDashoffset = 1 - lo / roadLength;
      lamp.setAttribute('cx', at.x);
      lamp.setAttribute('cy', at.y);
      stopsOnRoad.forEach((s) => { const b = s.getBoundingClientRect(); s.classList.toggle('lit', b.top + b.height / 2 < H * 0.6); });
    }

    const list = steps[0].getBoundingClientRect();
    if (list.top < H * 1.2 && steps.at(-1).getBoundingClientRect().bottom > 0) {
      let i = 0;
      steps.forEach((s, n) => { if (s.getBoundingClientRect().top < H * 0.55) i = n; });
      if (i !== step) {
        step = i;
        steps.forEach((s, n) => s.classList.toggle('on', n === i));
        arcs.forEach((a, n) => a.classList.toggle('on', n <= i));
        number.textContent = i + 1;
      }
    }

    let here = stops[0];
    stops.forEach((s) => { if (s.el.getBoundingClientRect().top < H * 0.5) here = s; });
    stops.forEach((s) => s.a.classList.toggle('at', s === here));
  };

  let queued = false;
  function ask() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }
  const again = () => { measure(); ask(); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', again, { passive: true });
  addEventListener('load', again);
  if (document.fonts) document.fonts.ready.then(again);
  new ResizeObserver(again).observe(road);
  measure();
  update();

  // Keyboard users: bring the focused panel of the sideways walk into view.
  track.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    const panel = e.target.closest('.pn');
    if (!panel) return;
    const x = panel.offsetLeft + panel.offsetWidth / 2 - innerWidth / 2;
    scrollTo({ top: walk.offsetTop + clamp(x, 0, way), behavior: 'smooth' });
  });

  // One-time moments: the certificate shines, the pictures on the wall swing.
  const once = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) { target.classList.add('lit'); once.unobserve(target); }
  }, { threshold: 0.45 });
  $$('.ex-p, .hg').forEach((el) => once.observe(el.matches('.ex-p') ? el : el));
})();
