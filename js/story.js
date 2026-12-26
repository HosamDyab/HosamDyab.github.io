// The opening and the scroll story.
(() => {
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);

  // Opening: the logo draws itself, then flies into the navigation bar.
  const intro = $('#intro');
  if (root.classList.contains('opening')) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const tile = $('.in-t');
      const from = tile.getBoundingClientRect();
      const to = $('.brand img').getBoundingClientRect();
      const move = `translate(${to.x + to.width / 2 - from.x - from.width / 2}px, ${to.y + to.height / 2 - from.y - from.height / 2}px) scale(${to.width / from.width})`;
      intro.classList.add('out');
      root.classList.add('landed');
      tile.animate([{ transform: 'none' }, { transform: move }], { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => {
        root.classList.remove('opening');
        intro.remove();
      };
    };
    setTimeout(finish, 2700);
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((t) => addEventListener(t, finish, { once: true, passive: true }));
  } else {
    root.classList.add('landed');
    intro.remove();
  }

  const story = $('#story');
  const chapters = [...document.querySelectorAll('.ch')];
  const ticks = [...document.querySelectorAll('.ticks button')];
  const play = $('#play');
  const calm = !root.classList.contains('motion');
  if (calm) return;

  // Words rise one after the other.
  chapters.forEach((ch) => {
    const h = ch.querySelector('h3');
    const text = h.textContent;
    h.setAttribute('aria-label', text);
    h.replaceChildren(...text.split(' ').flatMap((word, i) => {
      const outer = document.createElement('span');
      const inner = document.createElement('span');
      outer.setAttribute('aria-hidden', 'true');
      outer.className = 'word';
      inner.textContent = word;
      inner.style.transitionDelay = `${120 + i * 70}ms`;
      outer.append(inner);
      return [outer, ' '];
    }));
  });

  const N = chapters.length;
  const map = $('.map');
  const [, , W, H] = map.getAttribute('viewBox').split(' ').map(Number);
  const cam = $('#cam');
  const go = $('#go');
  const back = $('#back');
  const dot = $('#dot');
  const lenGo = go.getTotalLength();
  const lenBack = back.getTotalLength();
  const at = (path, t) => path.getPointAtLength(t * (path === go ? lenGo : lenBack));
  const vienna = at(go, 0);
  const cairo = at(go, 1);
  let current = -1;

  const select = (i) => {
    if (i === current) return;
    current = i;
    chapters.forEach((c, n) => { c.classList.toggle('on', n === i); c.classList.toggle('past', n < i); });
    ticks.forEach((t, n) => { t.classList.toggle('done', n <= i); if (n === i) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
    story.classList.toggle('photo', !chapters[i].classList.contains('solo'));
  };

  const range = () => story.offsetHeight - innerHeight;
  const update = () => {
    const top = story.getBoundingClientRect().top;
    if (top > innerHeight || top < -story.offsetHeight) return;
    const p = clamp(-top / range()) * (N - 1);
    select(Math.round(p));
    // Travel: Vienna to Cairo at the start, back again at the end.
    const out = ease(clamp((p - 0.15) / 0.8));
    const home = ease(clamp((p - (N - 2) - 0.1) / 0.8));
    go.style.strokeDashoffset = 1 - out;
    back.style.strokeDashoffset = 1 - home;
    const pos = home > 0 ? at(back, home) : at(go, out);
    dot.setAttribute('cx', pos.x);
    dot.setAttribute('cy', pos.y);
    const trip = home > 0 ? home : out;
    const zoom = 2.5 - 1.15 * Math.sin(Math.PI * trip) + 0.1 * p;
    const mid = Math.sin(Math.PI * trip) * 0.6;
    const cx = pos.x + ((vienna.x + cairo.x) / 2 - pos.x) * mid;
    const cy = pos.y + ((vienna.y + cairo.y) / 2 - pos.y) * mid;
    // Keep the traveller right of the text on wide screens, above it on phones.
    const wide = innerWidth > 860;
    const scale = Math.max(innerWidth / W, innerHeight / H);
    const px = W / 2 + ((wide ? 0.2 : 0.05) * innerWidth) / scale;
    const py = H / 2 - ((wide ? 0 : 0.2) * innerHeight) / scale;
    cam.setAttribute('transform', `translate(${px - cx * zoom} ${py - cy * zoom}) scale(${zoom})`);
  };

  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });
  update();
  if (current < 0) select(0);

  const goTo = (i) => scrollTo({ top: story.offsetTop + (range() * i) / (N - 1), behavior: 'smooth' });
  ticks.forEach((t, i) => t.addEventListener('click', () => { stop(); goTo(i); }));

  // Hands-free mode. Any touch of the page gives control back.
  let timer = 0;
  function stop() {
    clearInterval(timer);
    timer = 0;
    play.textContent = 'Play my story';
    play.setAttribute('aria-pressed', 'false');
  }
  const start = (from) => {
    stop();
    let i = from;
    goTo(i);
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => {
      i += 1;
      if (i >= N) { stop(); return; }
      goTo(i);
    }, 4800);
  };
  play.addEventListener('click', () => { if (timer) stop(); else start(current >= N - 1 ? 0 : current); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-play]')) { e.preventDefault(); start(0); } });
  window.playStory = () => start(0);
  ['wheel', 'touchmove'].forEach((t) => addEventListener(t, () => { if (timer) stop(); }, { passive: true }));
  addEventListener('keydown', (e) => { if (timer && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Escape', 'Home', 'End'].includes(e.key)) stop(); });
})();
