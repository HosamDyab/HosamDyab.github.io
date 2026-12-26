// The opening, the two map films and the hands-free mode.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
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
  if (!root.classList.contains('motion')) return;

  const film = (story) => {
    const scenes = $$('.ch', story);
    const ticks = $$('.ticks button', story);
    const N = scenes.length;
    const stage = $('.stage', story);
    const flash = $('.flash', story);
    const [, , W, H] = $('.map', story).getAttribute('viewBox').split(' ').map(Number);
    const cam = $('.cam', story);
    const dot = $('.dot', story);
    const home = story.dataset.trip === 'home';
    const path = $(home ? '.go.back' : '.go.out', story);
    if (home) $('.go.out', story).style.strokeDashoffset = 0;
    const length = path.getTotalLength();
    const at = (t) => path.getPointAtLength(t * length);
    const first = at(0);
    const second = at(1);
    let current = -1;

    const select = (i) => {
      if (i === current) return;
      current = i;
      scenes.forEach((c, n) => { c.classList.toggle('on', n === i); c.classList.toggle('past', n < i); });
      ticks.forEach((t, n) => { t.classList.toggle('done', n <= i); if (n === i) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
      if (i > 0) flash.animate([{ transform: 'translateX(-120%) skewX(-18deg)' }, { transform: 'translateX(320%) skewX(-18deg)' }], { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)' });
      if (window.countNumbers) window.countNumbers(scenes[i]);
      story.classList.toggle('photo', !scenes[i].classList.contains('solo'));
    };

    const range = () => story.offsetHeight - innerHeight;
    const update = () => {
      const top = story.getBoundingClientRect().top;
      if (top > innerHeight || top < -story.offsetHeight) return;
      // The film opens like a curtain while it scrolls in.
      const shut = clamp(top / innerHeight);
      stage.style.clipPath = shut ? `inset(${shut * 8}% ${shut * 12}% 0 round ${shut * 60}px)` : '';
      const p = clamp(-top / range()) * (N - 1);
      select(Math.round(p));
      const trip = home ? ease(clamp((p - (N - 2) - 0.1) / 0.8)) : ease(clamp((p - 0.15) / 0.8));
      path.style.strokeDashoffset = 1 - trip;
      const pos = at(trip);
      dot.setAttribute('cx', pos.x);
      dot.setAttribute('cy', pos.y);
      const zoom = 2.5 - 1.15 * Math.sin(Math.PI * trip) + 0.15 * p;
      const mid = Math.sin(Math.PI * trip) * 0.6;
      const cx = pos.x + ((first.x + second.x) / 2 - pos.x) * mid;
      const cy = pos.y + ((first.y + second.y) / 2 - pos.y) * mid;
      // Keep the traveller right of the text on wide screens, above it on phones.
      const wide = innerWidth > 860;
      const scale = Math.max(innerWidth / W, innerHeight / H);
      const px = W / 2 + ((wide ? 0.2 : 0.05) * innerWidth) / scale;
      const py = H / 2 - ((wide ? 0 : 0.2) * innerHeight) / scale;
      cam.setAttribute('transform', `translate(${px - cx * zoom} ${py - cy * zoom}) scale(${zoom})`);
    };
    ticks.forEach((t, i) => t.addEventListener('click', () => { stop(); scrollTo({ top: story.offsetTop + (range() * i) / (N - 1), behavior: 'smooth' }); }));
    update();
    if (current < 0) select(0);
    return update;
  };

  // Hands-free mode: the page scrolls through the whole story by itself.
  // Any touch of the page gives control back.
  const pill = $('#auto');
  let run = 0;
  function stop() {
    cancelAnimationFrame(run);
    run = 0;
    pill.hidden = true;
    root.classList.remove('auto');
  }
  const start = (from) => {
    stop();
    pill.hidden = false;
    root.classList.add('auto');
    let y = from;
    let last = performance.now();
    const step = (now) => {
      y += (Math.min(60, now - last) / 1000) * (innerHeight / 4.6);
      last = now;
      scrollTo({ top: y, behavior: 'instant' });
      if (y >= root.scrollHeight - innerHeight) { stop(); return; }
      run = requestAnimationFrame(step);
    };
    run = requestAnimationFrame(step);
  };
  const beginning = () => $('#top').nextElementSibling.offsetTop;

  const updates = $$('.story').map(film);
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; updates.forEach((u) => u()); }); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask, { passive: true });

  pill.addEventListener('click', stop);
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-play]');
    if (!button) return;
    e.preventDefault();
    start(button.dataset.play === 'here' ? scrollY : beginning());
  });
  window.playStory = () => start(beginning());
  window.stopStory = stop;
  ['wheel', 'touchmove'].forEach((t) => addEventListener(t, () => { if (run) stop(); }, { passive: true }));
  addEventListener('pointerdown', (e) => { if (run && !e.target.closest('#auto')) stop(); });
  addEventListener('keydown', (e) => { if (run && !['Tab', 'Shift'].includes(e.key) && document.activeElement !== pill) stop(); });
})();
