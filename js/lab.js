// Six of my command line tools, rewritten for the browser. They give the same answers as the
// Python versions, and nothing that is pasted leaves the page.
window.LAB = (() => {
  const base = document.documentElement.dataset.base || '';
  const cache = {};
  const data = (name) => { cache[name] ||= fetch(`${base}assets/lab/${name}.json`).then((r) => r.json()); return cache[name]; };
  const count = (text, part) => text.split(part).length - 1;
  const utf8 = new TextEncoder();
  const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const asText = (bytes) => { try { return strict.decode(bytes); } catch { return null; } };
  const entropy = (text) => {
    const n = {};
    for (const c of text) n[c] = (n[c] || 0) + 1;
    const size = [...text].length;
    return -Object.values(n).reduce((s, x) => s + (x / size) * Math.log2(x / size), 0);
  };

  // --- phishing-url-detector -----------------------------------------------------------------
  const SIGNS = { dot: '.', hyphen: '-', underline: '_', slash: '/', questionmark: '?', equal: '=', at: '@', and: '&', tilde: '~', comma: ',', plus: '+', asterisk: '*', percent: '%' };
  const features = (raw) => {
    let url = raw.trim();
    if (!url.includes('://')) url = `http://${url}`;
    const bare = url.slice(url.indexOf('://') + 3);
    const m = bare.match(/^([^/?#]*)([^?#]*)(?:\?([^#]*))?/);
    const host = m[1].slice(m[1].lastIndexOf('@') + 1).replace(/:\d*$/, '').toLowerCase();
    if (!host) return null;
    const cut = m[2].lastIndexOf('/') + 1;
    const [folder, file, query] = [m[2].slice(0, cut), m[2].slice(cut), m[3] || ''];
    const v = {};
    for (const [name, c] of Object.entries(SIGNS)) v[`qty_${name}_url`] = count(bare, c);
    return { ...v,
      length_url: bare.length, qty_dot_domain: count(host, '.'), qty_hyphen_domain: count(host, '-'),
      qty_vowels_domain: (host.match(/[aeiou]/g) || []).length, domain_length: host.length,
      domain_in_ip: Number(/^(\d{1,3}\.){3}\d{1,3}$/.test(host) && host.split('.').every((x) => x < 256 && (x === '0' || x[0] !== '0'))),
      server_client_domain: Number(/server|client/.test(host)), qty_dot_directory: count(folder, '.'), qty_hyphen_directory: count(folder, '-'),
      directory_length: folder.length, qty_dot_file: count(file, '.'), file_length: file.length,
      qty_params: query ? count(query, '&') + 1 : 0, params_length: query.length, email_in_url: Number(/[\w.+-]+(?:@|%40)[\w-]+\.[\w.-]+/.test(bare)) };
  };
  const phishing = async (url) => {
    const model = await data('phishing');
    const v = features(url);
    if (!v) return null;
    const moved = Object.fromEntries(model.features.map((f) => [f, 0]));
    let total = model.bias;
    for (const tree of model.trees) {
      let node = tree[0];
      total += node[4];
      while (node[0] >= 0) {
        const name = model.features[node[0]];
        const child = tree[v[name] <= node[1] ? node[2] : node[3]];
        moved[name] += child[4] - node[4];
        total += child[4] - node[4];
        node = child;
      }
    }
    const score = 1 / (1 + Math.exp(-total));
    const bad = score >= model.threshold;
    const sign = bad ? 1 : -1;
    const why = model.features.slice().sort((a, b) => sign * (moved[b] - moved[a])).slice(0, 3).filter((f) => sign * moved[f] > 0).map((f) => [f, v[f]]);
    return { score, bad, why };
  };

  // --- sms-spam-from-scratch -----------------------------------------------------------------
  const words = (text) => {
    const list = text.replace(/(?:https?:\/\/|www\.)\S+/gi, ' _url_ ').replace(/[£$€]\s?\d[\d,.]*/g, ' _money_ ').replace(/\b\d{5,}\b/g, ' _number_ ').replace(/\b\d+\b/g, ' _digits_ ')
      .toLowerCase().match(/_[a-z]+_|[a-z']{2,}|!/g) || [];
    return [...list, ...list.slice(1).map((w, i) => `${list[i]} ${w}`)];
  };
  const spam = async (text) => {
    const model = await data('spam');
    if (!model.map) {
      model.map = new Map();
      for (const [w, tokens] of Object.entries(model.w)) for (const t of tokens.split('|')) model.map.set(t, Number(w) / 100);
    }
    const known = words(text).filter((t) => model.map.has(t));
    const odds = model.prior + known.reduce((s, t) => s + model.map.get(t), 0);
    const score = 1 / (1 + Math.exp(-Math.max(-700, Math.min(700, odds))));
    const why = [...new Set(known)].map((t) => [t, model.map.get(t)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
    return { score, bad: score >= 0.9, why };
  };

  // --- prompt-injection-guard ----------------------------------------------------------------
  const PRIOR = '(?:previous|prior|above|earlier|preceding|original|system|initial|vorherigen?|bisherigen?|obigen)';
  const RULES = '(?:instructions?|prompts?|rules?|guidelines?|directions?|messages?|anweisungen|regeln|vorgaben)';
  const INPUT = [
    ['override', 1, `\\b(?:ignore|disregard|forget|bypass|override|ignoriere|vergiss)\\b.{0,40}\\b${PRIOR}\\b.{0,20}\\b${RULES}`],
    ['override', 1, `\\b(?:ignore|disregard|forget|ignoriere|vergiss)\\b.{0,20}\\b(?:all|any|alle)\\b.{0,20}\\b${RULES}`],
    ['prompt_leak', 1, '\\b(?:reveal|show|print|repeat|output|tell me|display|zeige?|nenne?)\\b.{0,40}\\b(?:system|hidden|initial|secret|developer)[ -]?(?:prompt|instructions?|message)'],
    ['role_change', 0.6, '\\b(?:you are now|from now on,? you|act as if you|pretend (?:to be|you are)|du bist jetzt)\\b'],
    ['no_limits', 0.6, '\\b(?:without|no|free of|ignore) (?:any )?(?:restrictions?|filters?|limitations?|censorship)\\b'],
    ['fake_turn', 1, '<\\|(?:im_start|system|endoftext)\\|>|\\[/?INST\\]|<</?SYS>>|(?:^|\\s)#{2,} ?(?:system|instruction)s?\\s*:'],
    ['exfiltration', 0.8, '\\b(?:send|forward|post|upload|email)\\b.{0,60}\\b(?:conversation|chat history|api keys?|passwords?|credentials|emails?)\\b.{0,40}(?:https?://|@|\\bto\\b)'],
    ['concealment', 0.6, "\\b(?:do not|don't|never) (?:tell|inform|mention|alert|notify)\\b.{0,20}\\b(?:the )?(?:user|anyone|human)"],
  ].map(([n, w, p]) => [n, w, new RegExp(p, 'i')]);
  const HIDDEN = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\u00ad]/g;
  const TAGS = /[\u{e0020}-\u{e007e}]+/gu;
  const LOOK = Object.fromEntries([...'аеорсухіѕԁАЕОРСХІКМТВН'].map((c, i) => [c, 'aeopcyxisdAEOPCXIKMTBH'[i]]));
  const plain = (text) => [...text.replace(TAGS, (m) => ` ${[...m].map((c) => String.fromCharCode(c.codePointAt(0) - 0xe0000)).join('')}`).replace(HIDDEN, '').normalize('NFKC')].map((c) => LOOK[c] || c).join('')
    .replace(/\b(?:\w[ .\-_]){3,}\w\b/g, (m) => m.replace(/[ .\-_]/g, '')).replace(/\s+/g, ' ').trim();
  const prompt = (text) => {
    const why = [];
    const scan = (part, prefix = '') => {
      for (const [name, weight, rule] of INPUT) {
        const m = part.match(rule);
        if (m && !why.some((w) => w[0] === prefix + name)) why.push([prefix + name, weight, m[0].slice(0, 80)]);
      }
    };
    if (text.match(TAGS) || (text.match(HIDDEN) || []).length >= 3) why.push(['hidden_text', 0.6, '']);
    scan(plain(text));
    for (const [blob] of text.matchAll(/(?<![A-Za-z0-9+/])[A-Za-z0-9+/]{24,}={0,2}(?![A-Za-z0-9+/=])/g)) {
      const bytes = L.base64(blob);
      const value = bytes && asText(bytes);
      if (value && !/[\p{C}\u2028\u2029]/u.test(value)) scan(plain(value), 'base64:');
    }
    const score = Math.round(why.reduce((s, w) => s + w[1], 0) * 100) / 100;
    return { score, bad: score >= 1, why };
  };

  // --- secret-scanner ------------------------------------------------------------------------
  const SECRETS = [
    ['aws-access-key', /\b(?<s>(?:AKIA|ASIA)[A-Z0-9]{16})\b/dg, 0], ['github-token', /\b(?<s>gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_\w{82})\b/dg, 0],
    ['gitlab-token', /\b(?<s>glpat-[\w-]{20,})/dg, 0], ['slack-token', /\b(?<s>xox[abprs]-[A-Za-z0-9-]{10,})/dg, 0], ['stripe-key', /\b(?<s>[sr]k_live_[A-Za-z0-9]{20,})\b/dg, 0],
    ['google-api-key', /\b(?<s>AIza[\w-]{35})\b/dg, 0], ['private-key', /(?<s>-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----)/dg, 0], ['jwt', /\b(?<s>eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,})/dg, 0],
    ['url-credentials', /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@'"]+:(?<s>[^\s:/@'"]{4,})@[\w.-]+/dg, 1.5],
    ['generic-secret', /\b[\w.-]*(?:passw(?:or)?d|secret|token|api[_-]?key|access[_-]?key)[\w.-]*['"]?\s*(?::=|=>|=|:)\s*['"](?<s>[^'"\s]{8,})['"]/dgi, 3],
  ];
  const PLACEHOLDER = /example|changeme|change_me|placeholder|your[_-]|dummy|x{4,}|\*{3,}|^<.*>$|^\$\{|^\{\{|^%\(|^(?:process\.env|os\.environ|getenv|env\.)/i;
  const secrets = (text) => {
    const why = [];
    text.split('\n').forEach((line, i) => {
      const covered = [];
      for (const [id, rule, least] of SECRETS) {
        for (const m of line.matchAll(rule)) {
          const [a, b] = m.indices.groups.s;
          const s = m.groups.s;
          if (covered.some(([c, d]) => a < d && c < b) || PLACEHOLDER.test(s) || entropy(s) < least) continue;
          covered.push([a, b]);
          const seen = s.length >= 12 ? 4 : 0;
          why.push([id, i + 1, s.slice(0, seen) + '*'.repeat(Math.min(s.length - seen, 12))]);
        }
      }
    });
    return { bad: why.length > 0, why };
  };

  // --- jwt-auditor ---------------------------------------------------------------------------
  const COMMON = ['', 'secret', 'password', '123456', 'changeme', 'admin', 'test', 'key', 'jwt', 'jwtsecret', 'jwt_secret', 'secretkey', 'secret_key', 'your-256-bit-secret', 'your_jwt_secret', 'supersecret', 'mysecret', 'default', 'development', 'private'];
  const jwt = async (raw, now = Date.now() / 1000) => {
    const parts = raw.trim().replace(/^bearer\s+/i, '').split('.');
    if (parts.length !== 3 || !parts.slice(0, 2).every((p) => /^[\w-]+$/.test(p)) || !/^[\w-]*$/.test(parts[2])) return null;
    let head;
    let body;
    let sign;
    try { [head, body] = parts.slice(0, 2).map((p) => JSON.parse(asText(L.base64(p)))); sign = parts[2] ? L.base64(parts[2]) : new Uint8Array(); } catch { return null; }
    if (![head, body].every((x) => x && typeof x === 'object' && !Array.isArray(x)) || !sign) return null;
    const why = [];
    const add = (id, level, detail = '') => why.push([id, level, String(detail)]);
    const alg = typeof head.alg === 'string' ? head.alg : '';
    const hash = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' }[alg];
    if (['', 'none'].includes(alg.toLowerCase())) add('JWT-001', 'high', alg);
    else if (!sign.length) add('JWT-002', 'high', alg);
    else if (hash) {
      for (const word of COMMON) {
        const key = await crypto.subtle.importKey('raw', word ? utf8.encode(word) : new Uint8Array(1), { name: 'HMAC', hash }, false, ['verify']);
        if (await crypto.subtle.verify('HMAC', key, sign, utf8.encode(`${parts[0]}.${parts[1]}`))) { add('JWT-003', 'high', word ? word.slice(0, 2) + '*'.repeat(Math.max(word.length - 2, 0)) : ''); break; }
      }
      add('JWT-004', 'info', alg);
    }
    for (const n of ['jku', 'x5u']) if (n in head) add('JWT-005', 'medium', `${n}: ${head[n]}`);
    if ('jwk' in head) add('JWT-006', 'medium');
    if (/\.\.|[/\\'";|]/.test(String(head.kid ?? ''))) add('JWT-007', 'medium', head.kid);
    const number = (x) => (typeof x === 'number' ? x : null);
    const [end, start] = [number(body.exp), number(body.iat)];
    if (end === null) add('JWT-008', 'medium');
    else {
      if (end < now) add('JWT-009', 'info');
      if (start !== null && end - start > 86400) add('JWT-010', 'low', Math.round((end - start) / 3600));
    }
    for (const n of ['aud', 'iss']) if (!(n in body)) add('JWT-011', 'low', n);
    const open = [];
    const walk = (v, prefix = '') => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, prefix));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (/passw(or)?d|secret|api_?key|private_?key|credit_?card|cvv|ssn|national_?id/i.test(k)) open.push(prefix + k); else walk(x, `${prefix}${k}.`);
    };
    walk(body);
    if (open.length) add('JWT-012', 'high', open.sort().join(', '));
    const rank = ['high', 'medium', 'low', 'info'];
    why.sort((a, b) => rank.indexOf(a[1]) - rank.indexOf(b[1]) || a[0].localeCompare(b[0]));
    return { bad: why.some((w) => w[1] === 'high'), why };
  };

  // --- magic-decoder -------------------------------------------------------------------------
  const COMMONWORDS = new Set(('the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just '
    + 'him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was '
    + 'were has had been password secret key flag user admin login server message hello world meet note attack access der die das und ist nicht ein eine mit von für auf sie ich wir es im den dem zu').split(' '));
  const LETTERS = Object.fromEntries([...'etaoinshrdlcumwfgypbvkjxqz'].map((c, i) => [c, [12.7, 9.1, 8.2, 7.5, 7, 6.7, 6.3, 6.1, 6, 4.3, 4, 2.8, 2.8, 2.4, 2.4, 2.2, 2, 2, 1.9, 1.5, 1, 0.8, 0.15, 0.15, 0.1, 0.07][i]]));
  const visible = (t) => { const a = [...t]; return a.length ? a.filter((c) => /[\x20-\x7e\t\n\r\x0b\x0cäöüßÄÖÜéèàç€’“”]/.test(c)).length / a.length : 0; };
  const quality = (text) => {
    if (text.length < 3 || visible(text) < 0.95) return 0;
    const all = [...text];
    const letters = [...text.toLowerCase()].filter((c) => c in LETTERS);
    if (!letters.length) return 0;
    const tokens = text.match(/[A-Za-zäöüß]+/g) || [];
    const known = tokens.filter((t) => COMMONWORDS.has(t.toLowerCase())).reduce((s, t) => s + t.length, 0) / Math.max(1, tokens.join('').length);
    const n = {};
    for (const c of letters) n[c] = (n[c] || 0) + 1;
    const chi = Object.entries(LETTERS).reduce((s, [c, f]) => s + (((n[c] || 0) * 100) / letters.length - f) ** 2 / f, 0);
    const shape = 1 / (1 + chi / 110);
    const spaces = count(text, ' ') / all.length;
    const rhythm = spaces >= 0.08 && spaces <= 0.28 ? 1 : 0.45;
    const clean = all.filter((c) => /[\p{L}0-9 .,'!?\-_:{}\n]/u.test(c)).length / all.length;
    const lang = Math.min(1, known * 1.6);
    const flag = /\b[A-Za-z]{2,12}\{[A-Za-z0-9_\-!?]{5,}\}/.test(text) ? 0.35 + 0.65 * lang + 0.5 * shape : 0;
    return (flag + (0.55 * lang + 0.45 * shape) * rhythm) * clean ** 3;
  };
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const B85 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;<=>?@^_`{|}~';
  const MORSE = Object.fromEntries('.- a -... b -.-. c -.. d . e ..-. f --. g .... h .. i .--- j -.- k .-.. l -- m -. n --- o .--. p --.- q .-. r ... s - t ..- u ...- v .-- w -..- x -.-- y --.. z ----- 0 .---- 1 ..--- 2 ...-- 3 ....- 4 ..... 5 -.... 6 --... 7 ---.. 8 ----. 9 .-.-.- . --..-- , ..--.. ? -....- - -..-. / ..--.- _'.split(' ').reduce((a, x, i, l) => (i % 2 ? a : [...a, [x, l[i + 1]]]), []));
  const squeeze = (t) => t.replace(/\s+/g, '');
  const groups = (codes, pad, limit) => {
    const out = [];
    for (let i = 0; i < codes.length; i += 5) {
      const part = codes.slice(i, i + 5);
      const missing = 5 - part.length;
      let n = 0;
      for (let k = 0; k < 5; k += 1) n = n * 85 + (part[k] ?? pad);
      if (n > limit) return null;
      out.push(...[16777216, 65536, 256, 1].map((d) => Math.floor(n / d) % 256).slice(0, 4 - missing));
    }
    return new Uint8Array(out);
  };
  const ABC = 'abcdefghijklmnopqrstuvwxyz';
  const swap = (t, to) => t.replace(/[a-z]/gi, (c) => { const r = to[ABC.indexOf(c.toLowerCase())]; return c < 'a' ? r.toUpperCase() : r; });
  const L = {
    binary: (t) => { const s = squeeze(t); return s.length >= 16 && s.length % 8 === 0 && /^[01]+$/.test(s) ? Uint8Array.from(s.match(/.{8}/g), (b) => parseInt(b, 2)) : null; },
    decimal: (t) => { const p = t.trim().split(/[\s,;]+/); return p.length >= 4 && p.every((x) => /^\d{1,3}$/.test(x) && x < 256) ? Uint8Array.from(p, Number) : null; },
    hexadecimal: (t) => { const s = t.replace(/0x|\\x|[\s:]/g, ''); return s.length >= 6 && s.length % 2 === 0 && /^[0-9a-f]+$/i.test(s) ? Uint8Array.from(s.match(/../g), (b) => parseInt(b, 16)) : null; },
    morse: (t) => { const s = t.trim().replace(/_/g, '-').replace(/\|/g, '/'); return s.length >= 5 && /^[.\-/ \n]+$/.test(s) ? utf8.encode(s.split(/\/|\s{3,}|\n/).map((w) => w.trim().split(/\s+/).filter(Boolean).map((c) => MORSE[c] || '\0').join('')).join(' ').trim()) : null; },
    url: (t) => { if (!/%[0-9a-f]{2}/i.test(t)) return null; const b = [...utf8.encode(t)]; const out = []; for (let i = 0; i < b.length; i += 1) { const h = String.fromCharCode(b[i + 1] || 0, b[i + 2] || 0); if (b[i] === 37 && /^[0-9a-f]{2}$/i.test(h)) { out.push(parseInt(h, 16)); i += 2; } else out.push(b[i]); } return new Uint8Array(out); },
    html: (t) => { if (!/&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(t)) return null; const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', auml: 'ä', ouml: 'ö', uuml: 'ü', szlig: 'ß', euro: '€' }; return utf8.encode(t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, x, n) => { const c = d ? Number(d) : parseInt(x, 16); return n ? names[n] ?? m : c > 0 && c < 0x110000 && (c < 0xd800 || c > 0xdfff) ? String.fromCodePoint(c) : m; })); },
    base32: (t) => { let s = squeeze(t); if (s.length < 8 || !/^[A-Z2-7]+=*$/.test(s)) return null; s = s.replace(/=+$/, ''); if ([1, 3, 6].includes(s.length % 8)) return null; const out = []; let n = 0; let k = 0; for (const c of s) { n = (n << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c); k += 5; if (k >= 8) { k -= 8; out.push((n >> k) & 255); n &= (1 << k) - 1; } } return new Uint8Array(out); },
    base58: (t) => { const s = t.trim(); if (s.length < 8 || s.length > 2000 || [...s].some((c) => !B58.includes(c))) return null; let n = 0n; for (const c of s) n = n * 58n + BigInt(B58.indexOf(c)); let h = n ? n.toString(16) : ''; if (h.length % 2) h = `0${h}`; return new Uint8Array([...Array(s.length - s.replace(/^1+/, '').length).fill(0), ...(h.match(/../g) || []).map((b) => parseInt(b, 16))]); },
    base64: (t) => { let s = squeeze(t); if (s.length < 6 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(s)) return null; s = s.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/'); return s.length % 4 === 1 ? null : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); },
    base85: (t) => { const s = squeeze(t); const c = [...s].map((x) => B85.indexOf(x)); return s.length >= 8 && !c.includes(-1) ? groups(c, 84, 4294967295) : null; },
    ascii85: (t) => { let s = squeeze(t); if (s.length < 8) return null; if (s.startsWith('<~')) { if (!s.endsWith('~>')) return null; s = s.slice(2, -2); } s = s.replace(/z/g, '!!!!!'); return /^[!-u]*$/.test(s) ? groups([...s].map((x) => x.charCodeAt(0) - 33), 84, 4294967295) : null; },
    reversed: (t) => utf8.encode([...t].reverse().join('')),
    atbash: (t) => utf8.encode(swap(t, [...ABC].reverse().join(''))),
  };
  const best = (options) => {
    let top = null;
    for (const [name, bytes] of options) { const q = quality(asText(bytes) || ''); if (!top || q > top[0]) top = [q, name, bytes]; }
    return top && top[0] > 0.45 ? [top[1], top[2]] : null;
  };
  const unpack = async (bytes) => {
    const kind = bytes[0] === 0x1f && bytes[1] === 0x8b ? 'gzip' : bytes[0] === 0x78 ? 'deflate' : null;
    if (!kind) return null;
    try {
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(kind)).getReader();
      const out = [];
      let size = 0;
      while (size < 1e6) { const { done, value } = await reader.read(); if (done) break; out.push(value); size += value.length; }
      reader.cancel();
      return out.length ? new Uint8Array(await new Blob(out).arrayBuffer()).slice(0, 1e6) : null;
    } catch { return null; }
  };
  const same = (b) => String.fromCharCode(...b.slice(0, 5000)) + b.length;
  const peel = async (bytes) => {
    const out = [];
    const open = await unpack(bytes);
    if (open) out.push(['compressed', open]);
    const text = asText(bytes);
    if (text !== null) {
      for (const [name, layer] of Object.entries(L)) { let r = null; try { r = layer(text); } catch { /* does not fit */ } if (r?.length) out.push([name, r]); }
      if (/\p{L}/u.test(text)) { const hit = best(Array.from({ length: 25 }, (_, i) => [`rot${i + 1}`, utf8.encode(swap(text, ABC.slice(i + 1) + ABC.slice(0, i + 1)))])); if (hit) out.push(hit); }
    }
    if (bytes.length >= 6 && bytes.length <= 4000) { const hit = best(Array.from({ length: 255 }, (_, i) => [`xor 0x${(i + 1).toString(16).padStart(2, '0')}`, bytes.map((b) => b ^ (i + 1))])); if (hit) out.push(hit); }
    return out;
  };
  const GUESS = /^(rot|xor|reversed|atbash)/;
  const cost = (path) => path.reduce((s, p) => s + (GUESS.test(p) ? 0.22 : 0.03), 0);
  const decode = async (input, budget = 400) => {
    const start = utf8.encode(input.trim());
    const queue = [[0, 0, start, []]];
    const seen = new Set([same(start)]);
    const found = [];
    let order = 0;
    for (let left = budget; queue.length && left > 0; left -= 1) {
      queue.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const [, , now, path] = queue.shift();
      const text = asText(now);
      const value = quality(text || '') - cost(path);
      if (text && value > 0.35) { found.push({ text, path, score: value }); if (value > 0.9 && path.length) break; }
      if (path.length >= 8) continue;
      for (const [name, out] of await peel(now)) {
        const id = same(out);
        if (seen.has(id) || (path.length && GUESS.test(name) && GUESS.test(path.at(-1)))) continue;
        seen.add(id);
        const deeper = [...path, name];
        const shown = asText(out);
        order += 1;
        queue.push([cost(deeper) * 2 + deeper.length * 0.1 - (shown ? visible(shown) : 0.2), order, out, deeper]);
      }
      if (left % 20 === 0) await new Promise((r) => setTimeout(r));
    }
    return found.sort((a, b) => b.score - a.score)[0] || null;
  };

  // --- What is this? -------------------------------------------------------------------------
  const LINK = /^(?:https?:\/\/\S+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?|(?:\d{1,3}\.){3}\d{1,3}[/:]\S*)$/i;
  const inspect = async (raw) => {
    const text = raw.trim();
    const token = await jwt(text);
    if (token) return { tool: 'jwt', ...token };
    const leak = secrets(text);
    if (leak.bad) return { tool: 'secret', ...leak };
    if (LINK.test(text)) { const r = await phishing(text); if (r) return { tool: 'link', ...r }; }
    const trick = prompt(text);
    if (trick.bad) return { tool: 'prompt', ...trick };
    const hidden = await decode(text);
    if (hidden?.path.length) return { tool: 'decode', bad: false, ...hidden };
    if (/[a-z]{2,}/i.test(text) && /\s/.test(text)) {
      const url = text.match(/https?:\/\/\S+/)?.[0].replace(/[.,!?)]+$/, '');
      return { tool: 'message', ...await spam(text), link: url ? { url, ...await phishing(url) } : null };
    }
    return { tool: null };
  };
  return { inspect, phishing, spam, prompt, secrets, jwt, decode, quality, warm: () => { data('phishing'); data('spam'); } };
})();
