// The box in which visitors try the tools.
(() => {
  const $ = (s) => document.querySelector(s);
  const input = $('#try-i');
  const out = $('#try-o');
  const panel = $('.try');
  const REPO = 'https://github.com/HosamDyab/';
  const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };
  const de = document.documentElement.lang === 'de';
  const T = de ? {
    tools: { link: ['Ein Link', 'phishing-url-detector'], message: ['Eine Nachricht', 'sms-spam-from-scratch'], jwt: ['Ein Zugangstoken', 'jwt-auditor'], secret: ['Code mit einem Geheimnis', 'secret-scanner'], prompt: ['Eine Anweisung an eine KI', 'prompt-injection-guard'], decode: ['Ein codierter Text', 'magic-decoder'] },
    bad: { link: 'Sieht nach Phishing aus', message: 'Sieht nach Spam aus', jwt: 'Dieses Token ist angreifbar', secret: 'Hier liegt ein Geheimnis offen', prompt: 'Versuch, die KI zu überlisten' },
    good: { link: 'Kein Verdacht', message: 'Klingt normal', jwt: 'Keine schweren Fehler', decode: 'Entschlüsselt' },
    note: { link: 'Bewertet nur den Text des Links. Von 100 harmlosen Links meldet das Modell etwa 6 zu Unrecht.', message: 'Gelernt aus englischen SMS. Bei deutschen Texten ist das Ergebnis unsicher.', jwt: 'Prüft 12 Regeln. Ein echtes Token gehört nie auf eine fremde Seite, auch wenn hier nichts gesendet wird.', secret: 'Zuerst den Schlüssel sperren, dann erst löschen.', prompt: 'Schwache Signale zählen zusammen, ab 1,0 wird blockiert.', decode: 'So wurde der Text verpackt, von außen nach innen.' },
    none: 'Dazu fällt mir nichts auf. Probieren Sie einen Link, eine Nachricht oder einen seltsamen Text.', time: (t) => `Geprüft in ${t} ms, direkt in Ihrem Browser`, code: 'Code ansehen', risk: 'Risiko', line: 'Zeile', inside: 'Der Link in der Nachricht', spam: 'spricht für Spam', ham: 'spricht dagegen', reading: 'Prüfe',
    feature: { qty_dot_url: 'Punkte im Link', qty_hyphen_url: 'Bindestriche im Link', qty_slash_url: 'Schrägstriche im Link', qty_equal_url: 'Gleichheitszeichen', qty_at_url: 'At-Zeichen im Link', qty_percent_url: 'Prozentzeichen', length_url: 'Zeichen lang', qty_dot_domain: 'Punkte in der Domain', qty_hyphen_domain: 'Bindestriche in der Domain', qty_vowels_domain: 'Vokale in der Domain', domain_length: 'Zeichen in der Domain', domain_in_ip: 'nackte IP-Adresse', qty_dot_directory: 'Punkte im Pfad', qty_hyphen_directory: 'Bindestriche im Pfad', directory_length: 'Zeichen im Pfad', qty_dot_file: 'Punkte im Dateinamen', file_length: 'Zeichen im Dateinamen', qty_params: 'Parameter', params_length: 'Zeichen in den Parametern', email_in_url: 'E-Mail-Adresse im Link' },
    rule: { override: 'will frühere Anweisungen aufheben', prompt_leak: 'will die geheimen Anweisungen sehen', role_change: 'gibt der KI eine neue Rolle', no_limits: 'verlangt Antworten ohne Grenzen', fake_turn: 'täuscht eine Systemnachricht vor', exfiltration: 'will Daten hinausschicken', concealment: 'will es vor dem Menschen verbergen', hidden_text: 'enthält unsichtbare Zeichen' },
    jwt: { 'JWT-001': 'Nicht signiert. Jeder kann den Inhalt ändern.', 'JWT-002': 'Die Signatur fehlt.', 'JWT-003': 'Der Schlüssel ist erraten', 'JWT-004': 'Wer prüfen kann, kann auch ausstellen.', 'JWT-005': 'Verweist auf einen fremden Schlüssel', 'JWT-006': 'Bringt seinen eigenen Schlüssel mit.', 'JWT-007': 'Die Schlüssel-ID sieht wie ein Pfad aus', 'JWT-008': 'Läuft nie ab.', 'JWT-009': 'Ist abgelaufen.', 'JWT-010': 'Gilt sehr lange, in Stunden', 'JWT-011': 'Angabe fehlt', 'JWT-012': 'Sensible Daten sind lesbar' },
    level: { high: 'hoch', medium: 'mittel', low: 'niedrig', info: 'Info' },
  } : {
    tools: { link: ['A link', 'phishing-url-detector'], message: ['A message', 'sms-spam-from-scratch'], jwt: ['An access token', 'jwt-auditor'], secret: ['Code with a secret', 'secret-scanner'], prompt: ['An instruction for an AI', 'prompt-injection-guard'], decode: ['An encoded text', 'magic-decoder'] },
    bad: { link: 'Looks like phishing', message: 'Looks like spam', jwt: 'This token can be attacked', secret: 'A secret is lying in the open', prompt: 'Somebody tries to trick the AI' },
    good: { link: 'Nothing suspicious', message: 'Sounds normal', jwt: 'No serious mistakes', decode: 'Unwrapped' },
    note: { link: 'Judges only the text of the link. About 6 of 100 harmless links are reported by mistake.', message: 'Learned from English text messages. Other languages give unsure results.', jwt: 'Checks 12 rules. Never paste a real token on a website, even if nothing is sent, as here.', secret: 'Revoke the key first, delete it second.', prompt: 'Weak signals add up. From 1.0 on, the text is blocked.', decode: 'This is how the text was wrapped, from the outside to the inside.' },
    none: 'I have nothing to say about that. Try a link, a message or a strange text.', time: (t) => `Checked in ${t} ms, inside your browser`, code: 'See the code', risk: 'Risk', line: 'Line', inside: 'The link inside the message', spam: 'points to spam', ham: 'points away from it', reading: 'Checking',
    feature: { qty_dot_url: 'dots in the link', qty_hyphen_url: 'hyphens in the link', qty_slash_url: 'slashes in the link', qty_equal_url: 'equal signs', qty_at_url: 'at signs in the link', qty_percent_url: 'percent signs', length_url: 'characters long', qty_dot_domain: 'dots in the domain', qty_hyphen_domain: 'hyphens in the domain', qty_vowels_domain: 'vowels in the domain', domain_length: 'characters in the domain', domain_in_ip: 'bare IP address', qty_dot_directory: 'dots in the path', qty_hyphen_directory: 'hyphens in the path', directory_length: 'characters in the path', qty_dot_file: 'dots in the file name', file_length: 'characters in the file name', qty_params: 'parameters', params_length: 'characters in the parameters', email_in_url: 'email address in the link' },
    rule: { override: 'wants to cancel earlier instructions', prompt_leak: 'wants to see the secret instructions', role_change: 'gives the AI a new role', no_limits: 'asks for answers without limits', fake_turn: 'pretends to be a system message', exfiltration: 'wants to send data away', concealment: 'wants to hide it from the human', hidden_text: 'contains invisible characters' },
    jwt: { 'JWT-001': 'Not signed. Anyone can change the content.', 'JWT-002': 'The signature is missing.', 'JWT-003': 'The key was guessed', 'JWT-004': 'Whoever can check it can also issue it.', 'JWT-005': 'Points to a foreign key', 'JWT-006': 'Brings its own key.', 'JWT-007': 'The key ID looks like a path', 'JWT-008': 'Never expires.', 'JWT-009': 'Has expired.', 'JWT-010': 'Valid for very long, in hours', 'JWT-011': 'Missing claim', 'JWT-012': 'Sensitive data can be read' },
    level: { high: 'high', medium: 'medium', low: 'low', info: 'info' },
  };

  const meter = (score) => {
    const box = make('div', 'try-m');
    const bar = make('i');
    bar.style.setProperty('--s', score.toFixed(3));
    box.append(make('span', '', `${T.risk} ${Math.round(score * 100)}%`), bar);
    return box;
  };
  const row = (mark, text) => { const li = make('li'); li.append(make('b', '', mark), make('span', '', text)); return li; };
  const reasons = (r) => {
    const ul = make('ul', 'try-w');
    if (r.tool === 'link') r.why.forEach(([f, v]) => ul.append(row(f === 'domain_in_ip' || f === 'email_in_url' ? (v ? '!' : '0') : v, T.feature[f] || f)));
    if (r.tool === 'message') r.why.forEach(([t, w]) => ul.append(row(`${w > 0 ? '+' : '−'}${Math.abs(w).toFixed(1)}`, `"${t.replace(/_/g, '')}" ${w > 0 ? T.spam : T.ham}`)));
    if (r.tool === 'prompt') r.why.forEach(([n, w, e]) => ul.append(row(w.toFixed(1), `${T.rule[n.replace('base64:', '')]}${e ? `: "${e}"` : ''}`)));
    if (r.tool === 'secret') r.why.forEach(([id, line, shown]) => ul.append(row(`${T.line} ${line}`, `${id}, ${shown}`)));
    if (r.tool === 'jwt') r.why.slice(0, 6).forEach(([id, level, d]) => ul.append(row(T.level[level], `${T.jwt[id]}${d && !T.jwt[id].endsWith('.') ? `: ${d}` : ''}`)));
    return ul;
  };
  const show = (r, ms) => {
    if (!r.tool) { out.replaceChildren(make('p', 'try-n', T.none)); return; }
    const [kind, repo] = T.tools[r.tool];
    const head = make('div', `try-h ${r.bad ? 'bad' : 'ok'}`);
    head.append(make('p', '', kind), make('h3', '', r.bad ? T.bad[r.tool] : T.good[r.tool]));
    const parts = [head];
    if (r.tool === 'link' || r.tool === 'message') parts.push(meter(r.score));
    if (r.tool === 'decode') {
      const path = make('p', 'try-p');
      r.path.forEach((p) => path.append(make('span', '', p)));
      parts.push(path, make('pre', '', r.text.replace(/[^\P{C}\n\t]/gu, '\ufffd').slice(0, 1200)));
    } else parts.push(reasons(r));
    if (r.link?.why) {
      const inner = make('div', 'try-l');
      inner.append(make('h4', '', `${T.inside}: ${r.link.bad ? T.bad.link : T.good.link}`), meter(r.link.score));
      parts.push(inner);
    }
    const foot = make('div', 'try-f');
    const link = make('a', '', `${T.code}: ${repo}`);
    Object.assign(link, { href: REPO + repo, target: '_blank', rel: 'noopener noreferrer' });
    foot.append(make('span', '', T.time(ms)), link);
    parts.push(make('p', 'try-t', T.note[r.tool]), foot);
    out.replaceChildren(...parts);
  };

  let turn = 0;
  const check = async () => {
    turn += 1;
    const mine = turn;
    if (!input.value.trim()) { out.replaceChildren(make('p', 'try-n', T.none)); return; }
    panel.classList.remove('scan');
    void panel.offsetWidth; // restarts the light
    panel.classList.add('scan');
    const start = performance.now();
    let result;
    try { result = await window.LAB.inspect(input.value.slice(0, 6000)); } catch { result = { tool: null }; }
    if (mine === turn) show(result, Math.max(1, Math.round(performance.now() - start)));
  };
  let wait = 0;
  input.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(check, 260); document.querySelectorAll('.try-s button').forEach((b) => b.setAttribute('aria-pressed', 'false')); });
  document.querySelectorAll('.try-s button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.try-s button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    input.value = b.dataset.text;
    check();
  }));
  // The models load only when the visitor comes near, and the first example runs by itself.
  new IntersectionObserver((entries, self) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    self.disconnect();
    window.LAB.warm();
    if (input.value.trim()) check();
  }, { rootMargin: '60% 0px' }).observe(panel);
})();
