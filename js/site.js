(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add('js');

  // Theme. Storage can be blocked, so the site must work without it.
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* not remembered */ } },
  };
  const setTheme = (theme) => {
    root.dataset.theme = theme;
    $('#theme use').setAttribute('href', `assets/icons.svg#i-${theme === 'dark' ? 'sun' : 'moon'}`);
  };
  setTheme(store.get('site-theme') === 'light' ? 'light' : 'dark');
  $('#theme').addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    store.set('site-theme', next);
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
  const onScroll = () => $('#nav').classList.toggle('on', scrollY > 10);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const links = new Map($$('#menu a:not(.btn)').map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) links.get(entry.target.id)?.classList.toggle('at', entry.isIntersecting);
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach((s) => spy.observe(s));

  // Project filter
  const tabs = $$('.tabs button');
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
    $$('.group').forEach((g) => { g.hidden = tab.dataset.f !== 'all' && g.dataset.group !== tab.dataset.f; });
  }));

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
      label.textContent = 'Copied';
    } catch {
      label.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => { label.textContent = 'Copy'; }, 2000);
  });

  // Reveal on scroll
  const items = $$('.card, .ev, .cert, .gal .zoom, .browser, .phones, .vid');
  const show = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      show.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach((el) => { el.classList.add('rv'); show.observe(el); });
})();
