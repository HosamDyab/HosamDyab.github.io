(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const root = document.documentElement;
  const base = root.dataset.base || '';
  const de = root.lang === 'de';

  // Theme. Storage can be blocked, so the site must work without it.
  const THEMES = { dark: 'moon', light: 'sun', matrix: 'matrix' };
  const motion = root.classList.contains('motion');
  const apply = (theme) => {
    root.dataset.theme = theme;
    $('#theme use').setAttribute('href', `${base}assets/icons.svg#i-${THEMES[theme]}`);
  };
  apply(root.dataset.theme);
  window.setTheme = (theme) => {
    if (!Object.hasOwn(THEMES, theme || '')) return false;
    if (motion && document.startViewTransition) document.startViewTransition(() => apply(theme));
    else apply(theme);
    try { localStorage.setItem('look', theme); } catch { /* not remembered */ }
    return true;
  };
  $('#theme').addEventListener('click', () => {
    const names = Object.keys(THEMES);
    window.setTheme(names[(names.indexOf(root.dataset.theme) + 1) % names.length]);
  });

  // Navigation
  const menu = $('#menu');
  const burger = $('#burger');
  const toggle = (open) => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => toggle(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
  const read = $('#read');
  const onScroll = () => {
    $('#nav').classList.toggle('on', scrollY > 10);
    read.style.transform = `scaleX(${scrollY / Math.max(1, root.scrollHeight - innerHeight)})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // The menu lights up the part of the page that is on the screen. Parts without
  // their own menu entry keep the entry before them.
  const links = $$('#menu a');
  const parts = $$('[data-c]');
  const here = $('#here');
  const locate = () => {
    let part = parts[0];
    let link = null;
    for (const p of parts) {
      if (p.getBoundingClientRect().top > innerHeight * 0.45) break;
      part = p;
      link = links.find((a) => a.hash === (p.id === 'home' ? '#classtrack' : `#${p.id}`)) || link;
    }
    if (scrollY + innerHeight > root.scrollHeight - 4) link = links.at(-1);
    links.forEach((a) => { a.classList.toggle('at', a === link); if (a === link) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (here.textContent !== part.dataset.c) here.textContent = part.dataset.c;
  };
  addEventListener('scroll', locate, { passive: true });
  locate();

  // Tabs show one group at a time.
  $$('.tabs').forEach((bar) => {
    const key = bar.dataset.for;
    const tabs = $$('button', bar);
    const groups = $$(`[data-${key}]`);
    const choose = (tab) => {
      const change = () => {
        tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
        groups.forEach((g) => {
          g.hidden = g.dataset[key] !== tab.dataset.f;
          if (!g.hidden) $$('.rv', g).forEach((c) => c.classList.add('in'));
        });
      };
      if (motion && document.startViewTransition) document.startViewTransition(change);
      else change();
    };
    tabs.forEach((tab) => tab.addEventListener('click', () => choose(tab)));
    window.openTab = window.openTab || {};
    window.openTab[key] = (name) => choose(tabs.find((t) => t.dataset.f === name));
  });

  // Enlarge pictures
  const box = $('#box');
  document.addEventListener('click', (e) => {
    const button = e.target.closest('.zoom');
    if (!button) return;
    const image = $('img', box);
    image.src = button.dataset.full;
    image.alt = $('img', button).alt;
    $('p', box).textContent = button.dataset.cap;
    box.showModal();
  });
  box.addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') box.close(); });

  // Copy email
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    const label = $('span', copy);
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      label.textContent = de ? 'Kopiert' : 'Copied';
    } catch {
      label.textContent = de ? 'Strg+C drücken' : 'Press Ctrl+C';
    }
    setTimeout(() => { label.textContent = de ? 'Kopieren' : 'Copy'; }, 2000);
  });

  // Reveal on scroll
  const items = $$('.card, .browser, .flow li, .vid, .term');
  const show = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      show.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach((el) => {
    el.classList.add('rv');
    el.style.setProperty('--i', [...el.parentElement.children].indexOf(el) % 6);
    show.observe(el);
  });

  if (!motion) return;

  // Numbers count to their value each time they come into view.
  const count = (el) => {
    const end = Number(el.dataset.n);
    const from = Number(el.dataset.from);
    const digits = (el.dataset.n.split('.')[1] || '').length;
    const start = performance.now();
    const id = String(start);
    el.dataset.run = id;
    const step = (now) => {
      if (el.dataset.run !== id) return;
      const t = Math.min(1, (now - start) / 1500);
      const v = from + (end - from) * (1 - (1 - t) ** 4);
      el.textContent = v.toLocaleString(de ? 'de-DE' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  window.countNumbers = (box) => $$('[data-n]', box).forEach(count);
  const numbers = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) count(entry.target);
  }, { threshold: 0.6 });
  $$('.facts [data-n], .nums [data-n], .pn-s [data-n]').forEach((el) => numbers.observe(el));

  // Cards lean towards the mouse.
  if (matchMedia('(pointer: fine)').matches) {
    $$('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const b = card.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width;
        const y = (e.clientY - b.top) / b.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 5}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
