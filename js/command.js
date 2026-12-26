// Search and commands: Ctrl K or / anywhere, plus the terminal in the About section.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const base = document.documentElement.dataset.base || '';
  const de = document.documentElement.lang === 'de';
  const DE = { Section: 'Kapitel', Action: 'Aktion', Project: 'Projekt', Certificate: 'Zertifikat', Command: 'Befehl', Theme: 'Farben', Languages: 'Sprachen', 'Play my story': 'Geschichte abspielen', 'Play my CTF': 'Mein CTF spielen', 'View CV (English)': 'CV (Englisch)', 'View Lebenslauf (German)': 'Lebenslauf (Deutsch)', 'Write an email': 'E-Mail schreiben', 'ClassTrack website': 'Website von ClassTrack', 'YouTube channel': 'YouTube-Kanal' };
  const text = (el) => el.textContent.trim();
  const open = (url) => { window.open(url, '_blank', 'noopener'); };
  const jump = (hash) => { $(hash).scrollIntoView(); history.replaceState(null, '', hash); };

  const LINKS = {
    github: 'https://github.com/HosamDyab',
    linkedin: 'https://www.linkedin.com/in/hosamdyab',
    youtube: 'https://www.youtube.com/@hosam-dyab.cybersecurity',
  };
  const cv = () => window.showCv('en');
  const lebenslauf = () => window.showCv('de');
  const story = () => (window.playStory ? window.playStory() : jump('#projects'));

  // Each command returns lines to print. "leave" closes the search first, then acts.
  const COMMANDS = {
    help: () => ['whoami       who I am', 'story        play my story', 'ctf          play my CTF in the browser', 'projects     list all projects', 'certs        list certificates', 'skills       tools and languages', 'cv           read my CV (English)', 'lebenslauf   read my CV (German)', 'contact      email and phone', 'github | linkedin | youtube', 'theme dark | light | matrix', 'clear        empty the screen'],
    whoami: () => ['Hosam Dyab, junior penetration tester in Vienna', 'eJPT certified. Computer Science graduate with distinction.', 'Works on security and artificial intelligence.'],
    status: () => ['Open to work in Vienna and remote'],
    projects: () => $$('.card h4').map((h) => `- ${text(h)}`),
    certs: () => $$('.cert').map((c) => c.dataset.name).toSpliced(1, 0, 'eJPT, Junior Penetration Tester').map((c) => `+ ${c}`),
    skills: () => $$('.mt-l li').map((d) => `${text($('h3', d))}: ${$$('.tags span', d).map(text).join(', ')}`),
    languages: () => ['Arabic: first language', 'German: second language', 'English: very good'],
    contact: () => ['dyabhosamm@gmail.com', '+43 688 645 80147', 'linkedin.com/in/hosamdyab'],
    'nmap hosam': () => ['Host is up. Location: Vienna, Austria', 'PORT     STATE  SERVICE', '22/tcp   open   penetration-testing', '80/tcp   open   web-security', '443/tcp  open   ai-security', '8080/tcp open   new-job', 'Host seems ready for an interview'],
    ls: () => $$('main section[id]').map((s) => s.id),
    sudo: () => ['hosam is already root here. Try: contact'],
    story: { leave: story },
    ctf: { leave: () => { location.href = `${base}play/`; } },
    cv: { leave: cv },
    lebenslauf: { leave: lebenslauf },
    github: { leave: () => open(LINKS.github) },
    linkedin: { leave: () => open(LINKS.linkedin) },
    youtube: { leave: () => open(LINKS.youtube) },
  };

  const run = (raw) => {
    const input = raw.trim().toLowerCase();
    const theme = input.match(/^theme(?:\s+(\w+))?$/);
    if (theme) {
      if (!window.setTheme(theme[1])) return { lines: ['Usage: theme dark | light | matrix'] };
      return { lines: [`Theme: ${theme[1]}`] };
    }
    if (input.startsWith('nmap')) return { lines: COMMANDS['nmap hosam']() };
    if (input.startsWith('sudo')) return { lines: COMMANDS.sudo() };
    const command = Object.hasOwn(COMMANDS, input) ? COMMANDS[input] : null;
    if (!command) return null;
    return typeof command === 'function' ? { lines: command() } : command;
  };

  const print = (el, raw, lines) => {
    const add = (value, name) => { const p = document.createElement('p'); p.textContent = value; if (name) p.className = name; el.append(p); };
    add(`$ ${raw}`, 'c');
    lines.forEach((l) => add(l));
    el.scrollTop = el.scrollHeight;
  };

  // Terminal
  const term = $('#term');
  const out = $('.term-o', term);
  const line = $('input', term);
  $('form', term).addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = line.value.trim();
    line.value = '';
    if (!raw) return;
    if (raw.toLowerCase() === 'clear') { out.replaceChildren(); return; }
    const result = run(raw);
    if (result?.leave) { print(out, raw, ['Opening']); result.leave(); return; }
    print(out, raw, result ? result.lines : [`Unknown command: ${raw}`, 'Type help to see what works.']);
  });
  out.addEventListener('click', () => { if (!String(getSelection())) line.focus({ preventScroll: true }); });

  // Search
  const box = $('#cmd');
  const input = $('#cmd-i');
  const list = $('#cmd-l');
  const log = $('#cmd-o');
  const items = [
    ...$$('#menu a').map((a) => ({ name: text(a), kind: 'Section', more: '', act: () => jump(a.hash) })),
    { name: 'Languages', kind: 'Section', more: 'german deutsch arabic english', act: () => jump('#languages') },
    { name: 'Play my story', kind: 'Action', more: 'intro film vienna cairo', act: story },
    { name: 'Play my CTF', kind: 'Action', more: 'capture the flag puzzles challenges ctf-lab', act: () => { location.href = `${base}play/`; } },
    { name: 'View CV (English)', kind: 'Action', more: 'resume pdf', act: cv },
    { name: 'View Lebenslauf (German)', kind: 'Action', more: 'cv deutsch pdf', act: lebenslauf },
    { name: 'Write an email', kind: 'Action', more: 'contact hire job', act: () => { location.href = 'mailto:dyabhosamm@gmail.com'; } },
    ...$$('.card').map((c) => ({ name: text($('h4', c)), kind: 'Project', more: `${text($('p', c))} ${text($('.card-f span', c))}`, act: () => open($('h4 a', c).href) })),
    { name: 'ClassTrack website', kind: 'Project', more: 'graduation flutter face qr', act: () => open('https://hosamdyab.github.io/ClassTrack/') },
    ...$$('.cert').map((c) => ({ name: c.dataset.name, kind: 'Certificate', more: c.dataset.info, act: () => $('.zoom', c).click() })),
    { name: 'eJPT, Junior Penetration Tester', kind: 'Certificate', more: 'ine', act: () => jump('#certificates') },
    ...$$('.vid').map((v) => ({ name: text($('b', v)), kind: 'Video', more: 'youtube', act: () => open(v.href) })),
    ...Object.entries(LINKS).map(([k, url]) => ({ name: { github: 'GitHub', linkedin: 'LinkedIn', youtube: 'YouTube channel' }[k], kind: 'Link', more: k, act: () => open(url) })),
    ...['dark', 'light', 'matrix'].map((t) => ({ name: `Theme: ${t}`, kind: 'Theme', more: '', act: () => window.setTheme(t) })),
  ].map((i) => (de ? { ...i, more: `${i.more} ${i.name}`, name: DE[i.name] || i.name, label: DE[i.kind] || i.kind } : i));
  let found = [];
  let active = 0;

  const score = (item, q) => {
    const name = item.name.toLowerCase();
    if (name.startsWith(q)) return 4;
    if (name.includes(q)) return 3;
    if (`${item.more} ${item.kind}`.toLowerCase().includes(q)) return 2;
    return q.split(/\s+/).every((w) => `${name} ${item.more} ${item.kind}`.toLowerCase().includes(w)) ? 1 : 0;
  };
  const mark = () => {
    $$('[role=option]', list).forEach((el, i) => {
      el.setAttribute('aria-selected', String(i === active));
      if (i === active) { el.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', el.id); }
    });
  };
  const render = () => {
    const q = input.value.trim().toLowerCase();
    log.hidden = true;
    list.hidden = false;
    found = q ? items.map((item) => ({ item, s: score(item, q) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.item) : items.slice(0, 14);
    if (q && run.known(q)) found.unshift({ name: q, kind: 'Command', act: null });
    active = 0;
    list.replaceChildren(...found.slice(0, 40).map((item, i) => {
      const row = document.createElement('div');
      const name = document.createElement('span');
      const kind = document.createElement('span');
      row.id = `cmd-${i}`;
      row.setAttribute('role', 'option');
      name.textContent = item.kind === 'Command' ? `$ ${item.name}` : item.name;
      kind.textContent = item.label || (de && DE[item.kind]) || item.kind;
      row.append(name, kind);
      row.addEventListener('click', () => pick(item));
      row.addEventListener('pointermove', () => { if (active !== i) { active = i; mark(); } });
      return row;
    }));
    if (!found.length) {
      const p = document.createElement('p');
      p.textContent = de ? 'Nichts gefunden. Mit help sehen Sie die Befehle.' : 'Nothing found. Type help to see the commands.';
      list.append(p);
    }
    mark();
  };
  run.known = (q) => /^(theme\s+(dark|light|matrix)|nmap.*|sudo.*)$/.test(q) || Object.hasOwn(COMMANDS, q);

  const execute = (raw) => {
    const result = run(raw);
    if (result.leave) { box.close(); result.leave(); return; }
    log.replaceChildren();
    print(log, raw, result.lines);
    log.scrollTop = 0;
    list.hidden = true;
    log.hidden = false;
    input.value = '';
  };
  function pick(item) {
    if (item.kind === 'Command') { execute(item.name); return; }
    box.close();
    item.act();
  }
  const show = () => { if (box.open) return; input.value = ''; box.showModal(); render(); input.focus(); };

  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!found.length || list.hidden) return;
      const n = Math.min(found.length, 40);
      active = (active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!list.hidden && found[active]) pick(found[active]);
    }
  });
  box.addEventListener('click', (e) => {
    if (e.target === box) box.close();
    const b = e.target.closest('[data-run]');
    if (b) { execute(b.dataset.run); input.focus(); }
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-cmd]')) show(); });
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (box.open) box.close(); else show(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); show(); }
  });

  // The prompt in the hero types examples.
  const typed = $('#typed');
  if (document.documentElement.classList.contains('motion')) {
    const samples = ['whoami', 'nmap hosam', 'search phishing', 'certs', 'story', 'theme matrix'];
    let s = 0;
    let n = 0;
    let hold = 12;
    typed.textContent = '';
    setInterval(() => {
      if (hold > 0) { hold -= 1; return; }
      if (n < samples[s].length) { n += 1; typed.textContent = samples[s].slice(0, n); if (n === samples[s].length) hold = 20; return; }
      typed.textContent = '';
      n = 0;
      s = (s + 1) % samples.length;
      hold = 4;
    }, 90);
  }
})();
