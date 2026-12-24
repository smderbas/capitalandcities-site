{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// words: English here, Arabic from ar/ui.js on the Arabic pages
const t = (s, ...v) => ((typeof WORDS === 'undefined' ? 0 : WORDS[s]) || s).replace(/%(\d)/g, (_, i) => v[i - 1]);
const store = { get: k => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { sessionStorage.setItem(k, v) } catch {} } };

// Learning platform: once its address is set in make.py, account buttons go straight there.
$$('[data-lms]').forEach(a => { const to = LMS[a.dataset.lms] || LMS.register; if (to) a.href = to });

// Silent clips: only play when visible, and stop for visitors who prefer less movement.
let motion = !matchMedia('(prefers-reduced-motion:reduce)').matches && store.get('motion') !== 'off';
// phones get their own crop of the opening film, so that every face stays in the picture
const cine = $('.cine');
if (cine && matchMedia('(max-width:560px)').matches) { cine.poster = cine.dataset.phonePoster; cine.src = cine.dataset.phone }
const loops = $$('video.loop'), play = v => motion && v.dataset.seen ? v.play().catch(() => {}) : v.pause();
const seen = new IntersectionObserver(es => es.forEach(e => { e.target.dataset.seen = e.isIntersecting ? '1' : ''; play(e.target) }), { rootMargin: '100px' });
loops.forEach(v => { v.removeAttribute('autoplay'); seen.observe(v) });
const mb = $('[data-motion]'), label = () => { mb.textContent = motion ? t('Pause moving pictures') : t('Play moving pictures'); $$('.pz').forEach(p => p.textContent = motion ? t('Pause the movement') : t('Play the movement')) };
label(); mb.onclick = () => { motion = !motion; store.set('motion', motion ? 'on' : 'off'); label(); loops.forEach(play) };

// One player for the full lesson and the two CREID films (each film has an English and an Arabic version)
const dlg = $('#lesson'), film = $('video', dlg);
let shown = '';
const openFilm = (name, lang) => {
  const lesson = name === 'lesson', at = !lesson && dlg.open ? film.currentTime : 0;
  const src = lesson ? BASE + 'assets/lesson-owned.mp4' : `${BASE}assets/film-${name}-${lang}-${name == 'long' ? 'v3' : 'v2'}.mp4`;
  $('#lt').textContent = lesson ? t('Owned: tokenization') : t('The CREID certification');
  $('#lx').hidden = !lesson; $('#lf').hidden = lesson;
  $$('[data-lang]', dlg).forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  if (shown !== src) {
    shown = src;
    film.replaceChildren();
    film.poster = lesson ? BASE + 'assets/f1.jpg' : `${BASE}assets/film-${name}.poster.jpg`;
    film.src = src;
    if (lesson) {
      const t = film.appendChild(document.createElement('track'));
      Object.assign(t, { kind: 'captions', srclang: 'en', label: 'English', default: true, src: URL.createObjectURL(new Blob([CAPTIONS], { type: 'text/vtt' })) });
    }
    if (at) film.addEventListener('loadedmetadata', () => { film.currentTime = at }, { once: true });
  }
  dlg.dataset.now = name;
  if (!dlg.open) dlg.showModal();
  film.play().catch(() => {});
};
$$('[data-lesson]').forEach(b => b.onclick = () => openFilm('lesson'));
$$('[data-film]').forEach(b => b.onclick = () => openFilm(b.dataset.film, b.dataset.l));
$$('[data-lang]', dlg).forEach(b => b.onclick = () => openFilm(dlg.dataset.now, b.dataset.lang));
$('[data-close]', dlg).onclick = () => { film.pause(); dlg.close() };
dlg.onclose = () => film.pause();
dlg.onclick = e => { if (e.target === dlg || e.target.closest('a')) dlg.close() };

document.addEventListener('click', e => { if (!e.target.closest('.menu') || e.target.closest('.menu a')) $$('.menu').forEach(m => m.open = false) });
addEventListener('keydown', e => { if (e.key === 'Escape') $$('.menu').forEach(m => m.open = false) });

// Moving photo tiles: one opens at a time, by itself, on hover or on tap
$$('.g5t').forEach(g => {
  const tiles = $$('.t5', g), pz = $('.pz'); let i = -1, busy = false;
  const pick = t => tiles.forEach(x => { x.classList.toggle('on', x === t); x.setAttribute('aria-expanded', x === t) });
  setInterval(() => { const r = g.getBoundingClientRect(); if (!motion || busy || !r.height || r.bottom < 100 || r.top > innerHeight - 100) return; i = (i + 1) % tiles.length; pick(tiles[i]) }, 3600);
  g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { busy = true; pick(null) } });
  g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') busy = false });
  tiles.forEach((t, n) => t.onclick = () => { const open = t.classList.contains('on') && !matchMedia('(hover:hover)').matches; busy = !open; i = n; pick(open ? null : t) });
  pz.onclick = () => { busy = false; if (motion) pick(null); mb.click() };
});

// Investment committee calculator: rent collected, less costs, divided by the capitalisation rate
const ic = $('#ic');
if (ic) {
  const RENT = 12, el = k => $('#k-' + k), n = k => +el(k).value, m = v => t('SAR %1m', v.toFixed(1));
  const sum = (occ, opx, cap) => { const got = RENT * occ / 100, cost = got * opx / 100; return { vac: RENT - got, cost, noi: got - cost, val: (got - cost) / cap * 100 } };
  const start = sum(...['occ', 'opx', 'cap'].map(k => +el(k).defaultValue)).val;
  const draw = () => {
    const cap = n('cap'), r = sum(n('occ'), n('opx'), cap), d = r.val - start, drop = r.val - r.noi / (cap + 1) * 100;
    for (const k of ['occ', 'opx', 'cap']) { const e = el(k); el(k + '-o').textContent = (k === 'cap' ? (+e.value).toFixed(2) : e.value) + '%'; e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%') }
    el('val').textContent = m(r.val);
    el('dif').textContent = Math.abs(d) < .05 ? t('This is the starting case.') : t(d > 0 ? '%1 more than the starting case.' : '%1 less than the starting case.', m(Math.abs(d)));
    el('vac').textContent = m(r.vac); el('cost').textContent = m(r.cost); el('noi').textContent = m(r.noi);
    [r.noi, r.cost, r.vac].forEach((v, i) => el('b' + (i + 1)).style.width = v / RENT * 100 + '%');
    el('ask').textContent = t('The committee asks: what if buyers expect one point more? The value falls by %1.', m(drop));
  };
  ic.oninput = draw; ic.onsubmit = e => e.preventDefault(); ic.onreset = () => setTimeout(draw); draw();
}

// Forms: each says what is missing, then saves to FORM_ENDPOINT
// Country and phone code lists: the Gulf first, then every country. Choosing a country also sets the phone code.
const GULF = ['Saudi Arabia', 'Bahrain', 'Kuwait', 'Oman', 'Qatar', 'United Arab Emirates'];
const fill = (s, text) => [[t('Gulf countries'), GULF.map(n => COUNTRIES.find(c => c[0] === n))], [t('Other countries'), COUNTRIES.filter(c => !GULF.includes(c[0]))]].forEach(([label, list]) => {
  const g = document.createElement('optgroup'); g.label = label; list.forEach(c => g.append(new Option(text(c), c[0]))); s.append(g);
});
$$('[data-countries]').forEach(s => fill(s, c => c[2] || c[0]));
$$('[data-codes]').forEach(s => {
  fill(s, c => c[2] ? `\u200E+${c[1]}\u200E ${c[2]}` : `+${c[1]} ${c[0]}`);
  const from = $('[data-countries]', s.form);
  from.addEventListener('change', () => { if (!$('[type=tel]', s.form).value) s.value = from.value });
});
const phoneError = f => {
  const v = f.value.trim(), digits = v.replace(/\D/g, '');
  if (!v) return f.required ? t('Enter your phone number.') : '';
  if (!f.form.elements.phone_code.value) return t('Choose the country code.');
  return /^[\d\s()-]+$/.test(v) && digits.length > 5 && digits.length < 15 ? '' : t('Enter the number without the country code, using digits only.');
};
$$('form[data-form]').forEach(form => {
  // a box that people never see: programs that fill in every box give themselves away
  const trap = Object.assign(document.createElement('input'), { name: 'extra_info', type: 'text', tabIndex: -1, autocomplete: 'off', hidden: true });
  trap.setAttribute('aria-hidden', 'true'); form.append(trap);
  const out = form.nextElementSibling, b = $('button[type=submit]', form);
  form.onsubmit = async e => {
    e.preventDefault();
    const bad = $$('[required],[type=tel]', form).filter(f => {
      const v = f.value.trim(), msg = f.type === 'checkbox' ? (f.checked ? '' : t('Tick this box so that we may write to you.')) : f.type === 'email' ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : t('Enter an email address, such as name@example.com.')) : f.type === 'tel' ? phoneError(f) : v ? '' : f.name === 'country' ? t('Choose your country.') : t(`Enter your ${f.name.replace('_', ' ')}.`);
      document.getElementById(f.id + '-e').textContent = msg; f.setAttribute('aria-invalid', !!msg); return msg;
    });
    if (bad.length) return bad[0].focus();
    const say = (t, ok) => { out.textContent = t; out.hidden = false; if (ok) { form.reset(); form.hidden = true } out.focus() };
    if (!FORM_ENDPOINT) return say(t('This is a preview, so nothing was saved or sent. On the live site you will read: “%1”', form.dataset.done), true);
    b.disabled = true;
    try {
      // keep what the visitor agreed to, word for word, with the time they sent it
      const agreed = $$('.tk', form).filter(l => $('input', l).checked).concat($$('.fn', form)).map(l => l.textContent.trim());
      const data = Object.fromEntries($$('input,select,textarea', form).map(f => [f.name, f.type === 'checkbox' ? f.checked : f.value.trim()]));
      if (data.phone) data.phone = '+' + COUNTRIES.find(c => c[0] === data.phone_code)[1] + data.phone.replace(/\D/g, '').replace(/^0/, '');
      delete data.phone_code;
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form: form.dataset.form, ...data, agreed, took_ms: Math.round(performance.now()), page: location.href }) });
      if (!r.ok) throw 0;
      say(form.dataset.done, true);
    } catch { say(t('Your details were not saved. Check your connection and try again.')) }
    b.disabled = false;
  };
});

// Preview only: every page lives in one document, and #name chooses the page
const pages = $$('.page');
if (pages.length) {
  const show = () => {
    const id = location.hash.slice(1) || 'home'; if (id === 'main') return;
    const el = document.getElementById(id), p = el?.closest('.page') || pages[0];
    pages.forEach(x => x.hidden = x !== p);
    document.title = p.dataset.title;
    $$('.lng').forEach(a => a.href = a.dataset.to + (location.hash.length > 1 ? location.hash : ''));
    $$('.hd nav a').forEach(a => a.getAttribute('href') === '#' + p.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $$('form[data-form]', p).forEach(f => { f.hidden = false; f.nextElementSibling.hidden = true });
    if (el && el !== p) el.scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' });
  };
  addEventListener('hashchange', show); show();
}
}
