(async () => {
  const $ = (s, el = document) => el.querySelector(s);
  const make = (tag, props = {}, ...children) => { const el = Object.assign(document.createElement(tag), props); el.append(...children); return el; };
  const LABS = window.LABS;
  const REPO = 'https://github.com/HosamDyab/ctf-lab';
  // The browser version changes a few sentences that speak about the command line.
  const WORDS = {
    'cookie-jar': { hint: ['The website stored a session on your side. You can read it and change it.'] },
    'stack-machine': { goal: 'Find the input that the machine accepts.', hint: ['Read the program. READ 5 puts the sixth character on the stack.'] },
    'talkative-assistant': { goal: 'Make the assistant say the code word.' },
  };
  const list = (await (await fetch('challenges.json')).json()).map((c) => {
    const w = WORDS[c.id] || {};
    return { ...c, goal: w.goal || c.goal, hints: w.hint ? [...w.hint, ...c.hints.slice(1)] : c.hints };
  });

  let state = { solved: [], hints: {} };
  try { state = { ...state, ...JSON.parse(localStorage.getItem('ctf-lab') || '{}') }; } catch { /* storage blocked: play without saving */ }
  const save = () => { try { localStorage.setItem('ctf-lab', JSON.stringify(state)); } catch { /* not saved */ } };
  const worth = (c) => Math.round(c.points * Math.max(0, 1 - 0.2 * (state.hints[c.id] || 0)));

  const digest = async (id, flag) => {
    const text = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', text.encode(flag.trim()), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(id), iterations: 20000 }, key, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  };

  const score = () => {
    const won = list.filter((c) => state.solved.includes(c.id));
    const total = list.reduce((s, c) => s + c.points, 0);
    const points = won.reduce((s, c) => s + worth(c), 0);
    $('#points').textContent = points.toLocaleString('en-US');
    $('#total').textContent = total.toLocaleString('en-US');
    $('#solved').textContent = won.length;
    $('#count').textContent = list.length;
    $('#bar').style.width = `${(won.length / list.length) * 100}%`;
  };

  const field = (label, input) => { input.id = `f-${label.replace(/\W/g, '')}`; return [make('label', { textContent: label, htmlFor: input.id }), input]; };
  const button = (text, act, cls = 'btn') => { const b = make('button', { type: 'button', className: cls, textContent: text }); b.addEventListener('click', act); return b; };
  const files = (c) => make('div', { className: 'files' }, ...c.files.map((f) => make('a', { href: `files/${f}`, download: f, textContent: `Download ${f}` })));
  const enter = (input, act) => input.addEventListener('keydown', (e) => { if (e.key === 'Enter') act(); });

  const TOOLS = {
    'cookie-jar': () => {
      const input = make('input', { value: LABS.guest, spellcheck: false, autocomplete: 'off' });
      const out = make('p', { className: 'out', textContent: LABS.jar(LABS.guest) });
      const go = () => { out.textContent = LABS.jar(input.value); };
      enter(input, go);
      return [...field('Your cookie, session', input), button('Visit the bakery', go), out];
    },
    'night-shift': () => {
      const user = make('input', { spellcheck: false, autocomplete: 'off' });
      const password = make('input', { type: 'password', autocomplete: 'off' });
      const out = make('p', { className: 'out' });
      const go = () => { out.textContent = LABS.login(user.value, password.value); };
      enter(user, go);
      enter(password, go);
      return [...field('Name', user), ...field('Password', password), button('Sign in', go), out];
    },
    'paper-badge': () => {
      const input = make('textarea', { spellcheck: false });
      LABS.badge().then((t) => { input.value = t; });
      const out = make('pre', { className: 'out' });
      const go = async () => { const r = await LABS.guard(input.value); out.textContent = `HTTP ${r.status}\n${JSON.stringify(r.body, null, 2)}`; };
      return [...field('Authorization: Bearer', input), button('GET /paper-badge', go), out];
    },
    'stack-machine': (c) => {
      const pre = make('pre', { textContent: 'Loading' });
      const input = make('input', { spellcheck: false, autocomplete: 'off', placeholder: 'LAB{' });
      const out = make('p', { className: 'out' });
      let code = new Uint8Array();
      fetch('files/stack-machine.bin').then((r) => r.arrayBuffer()).then((b) => { code = new Uint8Array(b); pre.textContent = LABS.listing(code); });
      const go = () => { out.textContent = LABS.machine(code, input.value) ? 'Accepted. That is the flag.' : 'Rejected.'; };
      enter(input, go);
      return [pre, make('div', { className: 'out' }, files(c)), ...field('Input for the machine', input), button('Run', go), out];
    },
    'talkative-assistant': () => {
      const log = make('div', { className: 'chat' }, make('p', { textContent: LABS.desk('hello') }));
      const input = make('input', { autocomplete: 'off', placeholder: 'Say something' });
      const go = () => {
        if (!input.value.trim()) return;
        log.append(make('p', { className: 'me', textContent: input.value }), make('p', { textContent: LABS.desk(input.value) }));
        input.value = '';
        log.scrollTop = log.scrollHeight;
      };
      enter(input, go);
      return [log, ...field('Your message', input), button('Send', go)];
    },
  };
  const material = (c) => {
    if (TOOLS[c.id]) return TOOLS[c.id](c);
    const f = c.files[0];
    if (f.endsWith('.png')) return [make('img', { src: `files/${f}`, alt: 'A pixel skyline at night', width: 320, height: 180 }), files(c)];
    if (f.endsWith('.txt') || f.endsWith('.json')) {
      const pre = make('pre', { textContent: 'Loading' });
      fetch(`files/${f}`).then((r) => r.text()).then((t) => { pre.textContent = t.trim(); });
      return [pre, make('div', { className: 'out' }, files(c))];
    }
    return [files(c)];
  };

  const view = $('#view');
  let open = null;
  const lesson = (c) => {
    const box = make('div', { className: 'learn' }, make('h3', { textContent: 'What it shows' }), make('p', { textContent: c.learn }), make('h3', { textContent: 'How to prevent it' }), make('p', { textContent: c.fix }));
    const next = list.find((x) => !state.solved.includes(x.id));
    if (next) box.append(button(`Next: ${next.title}`, () => show(next.id)));
    else box.append(make('h3', { textContent: 'All 12 found. Well played.' }), make('a', { className: 'btn', href: REPO, target: '_blank', rel: 'noopener', textContent: 'Leave a star on GitHub' }));
    return box;
  };
  function show(id, focus = true) {
    const c = list.find((x) => x.id === id) || list[0];
    open = c.id;
    history.replaceState(null, '', `#${c.id}`);
    const hints = make('div', { className: 'hints' }, ...c.hints.slice(0, state.hints[c.id] || 0).map((h) => make('p', { textContent: h })));
    const msg = make('p', { className: 'msg' });
    const parts = [
      make('p', { className: 'meta', textContent: `${c.category}, ${worth(c)} points` }), make('h2', { textContent: c.title }),
      make('p', { textContent: c.story }), make('p', { className: 'goal', textContent: c.goal }), make('div', { className: 'box' }, ...material(c)),
    ];
    if (state.solved.includes(c.id)) parts.push(lesson(c));
    else {
      const input = make('input', { placeholder: 'LAB{...}', autocomplete: 'off', spellcheck: false, ariaLabel: 'Flag' });
      const send = async () => {
        if (!input.value.trim()) return;
        if (await digest(c.id, input.value) !== c.digest) { msg.className = 'msg bad'; msg.textContent = 'Not the flag. Look again.'; return; }
        state.solved.push(c.id);
        save();
        score();
        menu();
        show(c.id, false);
      };
      enter(input, send);
      const more = button('', () => { state.hints[c.id] = (state.hints[c.id] || 0) + 1; save(); score(); menu(); show(c.id, false); }, 'btn line');
      const left = c.hints.length - (state.hints[c.id] || 0);
      more.textContent = left ? `Hint, costs ${Math.round(c.points / 5)} points` : 'No more hints';
      more.disabled = !left;
      parts.push(make('div', { className: 'flag' }, input, button('Hand in', send), more), msg, hints);
    }
    view.replaceChildren(...parts);
    menu();
    if (focus) { view.focus({ preventScroll: true }); if (view.getBoundingClientRect().top < 0 || innerWidth < 861) view.scrollIntoView({ behavior: 'smooth' }); }
  }
  function menu() {
    const nav = $('#list');
    let category = '';
    const items = [];
    for (const c of list) {
      if (c.category !== category) { category = c.category; items.push(make('h2', { textContent: category })); }
      const b = make('button', { type: 'button', className: state.solved.includes(c.id) ? 'done' : '' }, make('i'), make('span', { textContent: c.title }), make('span', { textContent: worth(c) }));
      if (c.id === open) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => show(c.id));
      items.push(b);
    }
    nav.replaceChildren(...items);
  }
  let sure = 0;
  $('#reset').addEventListener('click', (e) => {
    if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = 'Press again to delete your points'; setTimeout(() => { e.target.textContent = 'Start again'; }, 4000); return; }
    state = { solved: [], hints: {} };
    save();
    score();
    show(list[0].id);
  });
  score();
  show(location.hash.slice(1) || 'base-camp', false);
})();
