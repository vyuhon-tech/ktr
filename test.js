/* =============================================================================
   BEHAVIOURAL TEST SUITE
   Loads every built page in a real DOM, executes the actual site.js, and
   asserts on resulting state. Run:  node test.js
   Requires: npm i jsdom
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

let pass = 0, fail = 0;
const results = [];
function ok(name, cond, detail) {
  if (cond) { pass++; results.push('  ✓ ' + name); }
  else { fail++; results.push('  ✗ ' + name + (detail ? '  → ' + detail : '')); }
}

/* Load a page with the real scripts executed. */
function load(file, { reduceMotion = true, search = '' } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => {
    // ignore navigation + CSS parsing noise; we care about script errors
    if (/Not implemented: navigation|Could not parse CSS/.test(e.message)) return;
    errors.push(e.message);
  });

  const html = fs.readFileSync(path.join(__dirname, file), 'utf8')
    // strip the remote font/photo origins: we test logic, not the network
    .replace(/<link[^>]*fonts\.googleapis[^>]*>/g, '');

  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    resources: undefined,
    url: 'https://example.test/' + file + search,
    pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = q => ({
        matches: /reduced-motion/.test(q) ? reduceMotion
               : /hover: hover/.test(q)   ? false
               : false,
        media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}
      });
      // fire immediately so reveal/counter/bar observers resolve synchronously
      w.IntersectionObserver = class {
        constructor(cb) { this.cb = cb; }
        observe(el) { this.cb([{ isIntersecting: true, target: el }], this); }
        unobserve() {} disconnect() {} takeRecords() { return []; }
      };
      w.scrollTo = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLElement.prototype.setPointerCapture = () => {};
      Object.defineProperty(w.HTMLElement.prototype, 'scrollHeight', { configurable: true, get() { return 240; } });
    }
  });

  // inline the local scripts by hand (jsdom won't fetch relative files)
  const w = dom.window, d = w.document;
  ['assets/js/media.js', 'assets/js/search-index.js', 'assets/js/site.js'].forEach(src => {
    const s = d.createElement('script');
    s.textContent = fs.readFileSync(path.join(__dirname, src), 'utf8');
    d.body.appendChild(s);
  });
  return { dom, w, d, errors };
}

const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
const key = (w, el, k) => el.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true }));

const PAGES = fs.readdirSync(__dirname).filter(f => f.endsWith('.html')).sort();

/* ── 1. every page executes cleanly and hydrates its photography ─────────── */
console.log('\n\x1b[1m1. Page load, script execution, image hydration\x1b[0m');
PAGES.forEach(f => {
  const { w, d, errors } = load(f);
  const phs = [...d.querySelectorAll('.ph[data-img]')];
  const hydrated = phs.filter(p => { const i = p.querySelector('img'); return i && i.getAttribute('src'); });
  // decorative backdrops legitimately carry alt="" — they must not be announced
  const DECORATIVE = p => p.closest('[aria-hidden="true"], .band-dark__bg, .hero__slide');
  const meaningful = phs.filter(p => !DECORATIVE(p));
  const alts = meaningful.filter(p => { const i = p.querySelector('img'); return i && i.alt && i.alt.length > 5; });
  ok(f.padEnd(22) + 'no script errors', errors.length === 0, errors[0]);
  const TEXT_ONLY = ['privacy.html', 'terms.html', 'search.html', 'sitemap.html'];
  if (TEXT_ONLY.includes(f)) ok(f.padEnd(22) + 'text-only page, no photography expected', phs.length === 0);
  else ok(f.padEnd(22) + 'all ' + phs.length + ' photos hydrated', phs.length > 0 && hydrated.length === phs.length,
     hydrated.length + '/' + phs.length);
  ok(f.padEnd(22) + 'meaningful photos have alt text', alts.length === meaningful.length,
     alts.length + '/' + meaningful.length);
  ok(f.padEnd(22) + 'decorative photos are silent', phs.filter(DECORATIVE)
     .every(p => p.querySelector('img').getAttribute('alt') === ''));
  w.close();
});

/* ── 1b. NO-JAVASCRIPT RENDERING ─────────────────────────────────────────────
   The regression that produced blank photo panels: every <img> was empty in the
   shipped HTML and depended on site.js to inject a src. These assertions read
   the raw file — no DOM, no scripts — so that can never happen again.
--------------------------------------------------------------------------- */
console.log('\n\x1b[1m1b. Renders without JavaScript (raw HTML)\x1b[0m');
PAGES.forEach(f => {
  const raw = fs.readFileSync(path.join(__dirname, f), 'utf8');
  const imgs = [...raw.matchAll(/<img\b[^>]*>/g)].map(m => m[0])
    .filter(t => !/id="lbImg"/.test(t));           // lightbox target is filled on open
  const withSrc = imgs.filter(t => /\ssrc="(https?:\/\/|assets\/)[^"]+"/.test(t));
  const withAlt = imgs.filter(t => /\salt="/.test(t));
  // photographs come from the media CDN; brand assets are local identity files
  const photos = imgs.filter(t => /src="https?:\/\/[^"]*wp-content/.test(t));
  const brand  = imgs.filter(t => /src="assets\/img\//.test(t));
  const described = photos.filter(t => /\salt="[^"]{10,}"/.test(t));
  ok(f.padEnd(22) + 'every <img> ships a real src', imgs.length === withSrc.length,
     (imgs.length - withSrc.length) + ' of ' + imgs.length + ' empty');
  ok(f.padEnd(22) + 'every <img> ships an alt attribute', imgs.length === withAlt.length);
  ok(f.padEnd(22) + 'identity mark present', brand.length >= 3, brand.length + ' logo refs');
  ok(f.padEnd(22) + 'brand logos carry explicit dimensions',
     brand.every(t => /width="\d+"/.test(t) && /height="\d+"/.test(t)));
  if (photos.length) ok(f.padEnd(22) + 'most photographs are described',
     described.length >= Math.floor(photos.length * 0.6),
     described.length + '/' + photos.length + ' described');
  // reveal animations must be scoped so a JS failure cannot hide content
  ok(f.padEnd(22) + 'declares the .js flag before CSS',
     raw.indexOf('documentElement.className="js"') < raw.indexOf('assets/css/system.css'));
});
{
  const css = fs.readFileSync(path.join(__dirname, 'assets/css/system.css'), 'utf8');
  ok('reveal hide-state is scoped to .js', /\.js \[data-r\]\{opacity:0/.test(css));
  ok('clip hide-state is scoped to .js', /\.js \[data-clip\]\{clip-path:inset/.test(css));
  const unscoped = css.split('\n').filter(l => /\[data-r\]\{opacity:0/.test(l) && !/\.js \[data-r\]/.test(l));
  ok('no unscoped [data-r] hide rule remains', unscoped.length === 0, unscoped.join(' | '));
}
{ // photo essay specifically — the section that broke
  const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const essay = raw.slice(raw.indexOf('<!-- photo essay -->'), raw.indexOf('<!-- pillars bento -->'));
  const imgs = [...essay.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  ok('photo essay contains 4 photographs', imgs.length === 4, String(imgs.length));
  ok('photo essay photographs all have a src', imgs.every(t => /\ssrc="https/.test(t)));
  ok('photo essay photographs all have alt text', imgs.every(t => /\salt="[^"]{10,}"/.test(t)));
}

/* ── 2. captions + gallery filter tags derived from the media library ────── */
console.log('\n\x1b[1m2. Derived captions and filter tags\x1b[0m');
{
  const { w, d } = load('gallery.html');
  const caps = [...d.querySelectorAll('[data-cap-for]')];
  ok('gallery captions populated', caps.length > 0 && caps.every(c => c.textContent.trim().length > 8),
     caps.filter(c => !c.textContent.trim()).length + ' empty');
  ok('caption includes place + year + frame no.', /·.*\d{4}.*frame \d{4}/.test(caps[0].textContent));
  const tagged = [...d.querySelectorAll('[data-tags-for]')];
  ok('gallery items received data-tags', tagged.length > 0 && tagged.every(t => t.getAttribute('data-tags')),
     tagged.filter(t => !t.getAttribute('data-tags')).length + ' untagged');
  w.close();
}

/* ── 3. filters ─────────────────────────────────────────────────────────── */
console.log('\n\x1b[1m3. Filter groups\x1b[0m');
[['gallery.html', '#galleryGrid', 'portrait'],
 ['achievements.html', '#ledgerRows', 'red'],
 ['initiatives.html', '#initGrid', 'tech'],
 ['news.html', '#newsList', 'speech'],
 ['events.html', '#eventList', 'industry'],
 ['social.html', '#wallGrid', 'x'],
 ['testimonials.html', '#quoteGrid', 'critic']].forEach(([f, sel, tag]) => {
  const { w, d } = load(f);
  const items = [...d.querySelectorAll(sel + ' [data-tags]')];
  const btn = d.querySelector('[data-filter="' + tag + '"]');
  ok(f.padEnd(20) + 'has filterable items', items.length > 0, String(items.length));
  if (!btn) { ok(f.padEnd(20) + 'filter "' + tag + '" exists', false); w.close(); return; }
  click(w, btn);
  const shown = items.filter(i => i.style.display !== 'none');
  const correct = shown.every(i => i.getAttribute('data-tags').split(' ').includes(tag));
  ok(f.padEnd(20) + 'filter "' + tag + '" narrows list', shown.length > 0 && shown.length < items.length,
     shown.length + '/' + items.length + ' shown');
  ok(f.padEnd(20) + 'only matching items shown', correct);
  ok(f.padEnd(20) + 'count updates', d.querySelector('#filterCount')?.textContent === String(shown.length),
     'reads ' + d.querySelector('#filterCount')?.textContent);
  const all = d.querySelector('[data-filter="all"]');
  click(w, all);
  ok(f.padEnd(20) + '"all" restores every item',
     items.filter(i => i.style.display !== 'none').length === items.length);
  w.close();
});

/* ── 4. live list search ────────────────────────────────────────────────── */
console.log('\n\x1b[1m4. Live search filtering\x1b[0m');
[['news.html', '#newsSearch', '#newsList', 'Sircilla', '#newsEmpty'],
 ['speeches.html', '#speechSearch', '#speechList', 'Warangal', '#speechEmpty'],
 ['photos-with-ktr.html', '#photoSearch', '#photoGrid', 'Sircilla', '#photoEmpty']].forEach(([f, inp, list, q, empty]) => {
  const { w, d } = load(f);
  const input = d.querySelector(inp);
  const items = [...d.querySelectorAll(list + ' [data-search-item]')];
  const total = items.length;
  input.value = q;
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  const shown = items.filter(i => i.style.display !== 'none').length;
  ok(f.padEnd(22) + 'query "' + q + '" narrows results', shown > 0 && shown < total, shown + '/' + total);
  input.value = 'zzzznotathing';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(f.padEnd(22) + 'empty state appears on no match', d.querySelector(empty).hidden === false);
  input.value = '';
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(f.padEnd(22) + 'clearing restores all', items.filter(i => i.style.display !== 'none').length === total);
  w.close();
});

/* ── 5. site search page reads ?q= ──────────────────────────────────────── */
console.log('\n\x1b[1m5. Search results page\x1b[0m');
{
  let { w, d } = load('search.html', { search: '?q=TS-iPASS' });
  let hits = d.querySelectorAll('#searchResults .lrow-link');
  ok('?q=TS-iPASS returns hits', hits.length > 0, String(hits.length));
  ok('result count reflects hits', d.querySelector('#resultCount').textContent === String(hits.length));
  ok('query echoed back to user', d.querySelector('#queryEcho').textContent === 'TS-iPASS');
  ok('every hit links to a real page',
     [...hits].every(a => fs.existsSync(path.join(__dirname, a.getAttribute('href').split('#')[0]))));
  w.close();

  ({ w, d } = load('search.html', { search: '?q=qqqzzz' }));
  ok('no-match shows recovery UI', /No results/.test(d.querySelector('#searchResults').textContent));
  w.close();

  ({ w, d } = load('search.html'));
  ok('empty query shows prompt', /Enter a search term/.test(d.querySelector('#searchResults').textContent));
  w.close();
}

/* ── 6. forms ───────────────────────────────────────────────────────────── */
console.log('\n\x1b[1m6. Form validation\x1b[0m');
{
  const { w, d } = load('contact.html');
  const form = d.querySelector('form[data-validate]');
  const result = form.querySelector('[data-form-result]');
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const invalid = [...form.querySelectorAll('[required]')].filter(f => f.getAttribute('aria-invalid') === 'true');
  ok('empty submit flags every required field', invalid.length === form.querySelectorAll('[required]').length,
     invalid.length + '/' + form.querySelectorAll('[required]').length);
  ok('empty submit shows inline errors', form.querySelectorAll('.err.on').length > 0);
  ok('empty submit does NOT show success', result.hidden === true);

  form.querySelector('#cname').value = 'Test Person';
  form.querySelector('#cphone').value = '12345';           // too short on purpose
  form.querySelector('#cdist').value = 'Hyderabad';
  form.querySelector('#ccat').value = 'Water supply';
  form.querySelector('#cmsg').value = 'Tap water pressure is low.';
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok('short phone number rejected', form.querySelector('#cphone').getAttribute('aria-invalid') === 'true');
  ok('still no success on invalid phone', result.hidden === true);

  form.querySelector('#cphone').value = '9876543210';
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok('valid submit shows confirmation', result.hidden === false);
  ok('confirmation issues a reference number', /KTR-\d{4}-[A-Z0-9]{5}/.test(result.textContent),
     result.textContent.slice(0, 60));
  ok('form resets after success', form.querySelector('#cname').value === '');
  w.close();
}
{
  const { w, d } = load('index.html');
  const nl = [...d.querySelectorAll('form[data-validate]')].find(f => f.querySelector('#nl'));
  nl.querySelector('#nl').value = 'not-an-email';
  nl.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok('newsletter rejects malformed email', nl.querySelector('#nl').getAttribute('aria-invalid') === 'true');
  nl.querySelector('#nl').value = 'a@b.co';
  nl.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok('newsletter accepts valid email', nl.querySelector('[data-form-result]').hidden === false);
  w.close();
}

/* ── 7. lightbox ────────────────────────────────────────────────────────── */
console.log('\n\x1b[1m7. Lightbox\x1b[0m');
{
  const { w, d } = load('gallery.html');
  const lb = d.querySelector('#lb'), shots = [...d.querySelectorAll('[data-lb]')];
  ok('gallery items are keyboard reachable', shots.every(s => s.getAttribute('tabindex') === '0'));
  ok('gallery items expose a button role', shots.every(s => s.getAttribute('role') === 'button'));
  click(w, shots[2]);
  ok('click opens the lightbox', lb.classList.contains('on'));
  const first = d.querySelector('#lbImg').src;
  ok('lightbox loads an image', !!first && first.includes('ktramarao.com'));
  ok('lightbox shows a caption', d.querySelector('#lbCap').textContent.trim().length > 8);
  ok('body scroll locked while open', d.body.style.overflow === 'hidden');
  key(w, d, 'ArrowRight');
  ok('ArrowRight advances', d.querySelector('#lbImg').src !== first);
  key(w, d, 'ArrowLeft');
  ok('ArrowLeft returns', d.querySelector('#lbImg').src === first);
  key(w, d, 'Escape');
  ok('Escape closes', !lb.classList.contains('on'));
  ok('body scroll released', d.body.style.overflow === '');
  click(w, shots[0]);
  click(w, d.querySelector('#lbPrev'));
  ok('prev from first wraps to last', lb.classList.contains('on') && !!d.querySelector('#lbImg').src);
  w.close();
}

/* ── 8. accordion ───────────────────────────────────────────────────────── */
console.log('\n\x1b[1m8. Accordion\x1b[0m');
{
  const { w, d } = load('contact.html');
  const h = d.querySelector('.acc__h');
  const panel = d.getElementById(h.getAttribute('aria-controls'));
  ok('starts collapsed', h.getAttribute('aria-expanded') === 'false');
  click(w, h);
  ok('opens on click', h.getAttribute('aria-expanded') === 'true');
  ok('panel height set', panel.style.maxHeight === '240px', panel.style.maxHeight);
  click(w, h);
  ok('closes on second click', h.getAttribute('aria-expanded') === 'false' && panel.style.maxHeight === '0px');
  w.close();
}

/* ── 9. navigation drawer ───────────────────────────────────────────────── */
console.log('\n\x1b[1m9. Mobile drawer\x1b[0m');
{
  const { w, d } = load('index.html');
  const b = d.querySelector('#burger'), dr = d.querySelector('#drawer');
  ok('drawer starts closed', !dr.classList.contains('open') && b.getAttribute('aria-expanded') === 'false');
  click(w, b);
  ok('burger opens drawer', dr.classList.contains('open') && b.getAttribute('aria-expanded') === 'true');
  ok('body scroll locked', d.body.style.overflow === 'hidden');
  key(w, d, 'Escape');
  ok('Escape closes drawer', !dr.classList.contains('open'));
  click(w, b);
  click(w, d.querySelector('#drawerClose'));
  ok('close button works', !dr.classList.contains('open'));
  ok('every drawer link resolves',
     [...dr.querySelectorAll('a')].every(a => fs.existsSync(path.join(__dirname, a.getAttribute('href').split('#')[0]))));
  w.close();
}

/* ── 10. language toggle ────────────────────────────────────────────────── */
console.log('\n\x1b[1m10. Language toggle\x1b[0m');
{
  const { w, d } = load('index.html');
  const btn = d.querySelector('[data-lang-toggle]');
  const items = [...d.querySelectorAll('[data-te]')];
  ok('translatable elements present', items.length > 0, String(items.length));
  const before = items.map(i => i.textContent);
  click(w, btn);
  const after = items.map(i => i.textContent);
  ok('toggling switches to Telugu', after.some((t, i) => t !== before[i]));
  ok('Telugu script actually rendered', after.some(t => /[ఀ-౿]/.test(t)));
  ok('lang attribute updated', d.documentElement.getAttribute('data-lang') === 'te');
  ok('translated nodes declare lang="te"', items.every(i => i.getAttribute('lang') === 'te'));
  ok('preference persisted', w.localStorage.getItem('ktr-lang') === 'te');
  click(w, btn);
  ok('toggling back restores English', items.map(i => i.textContent).join() === before.join());
  w.close();
}

/* ── 11. counters and progress bars ─────────────────────────────────────── */
console.log('\n\x1b[1m11. Counters and ledger bars\x1b[0m');
{
  const { w, d } = load('achievements.html');
  const nums = [...d.querySelectorAll('[data-count]')];
  ok('counters reach their target value',
     nums.every(n => n.textContent.replace(/[^\d]/g, '') === String(Math.round(+n.dataset.count))),
     nums.map(n => n.textContent).join(' | '));
  ok('counter suffix preserved', nums.some(n => /×|yrs/.test(n.textContent)));
  const bars = [...d.querySelectorAll('[data-fill]')];
  ok('ledger bars filled to their percentage',
     bars.length > 0 && bars.every(b => b.style.width === b.dataset.fill + '%'));
  w.close();
}

/* ── 12. hero slideshow ─────────────────────────────────────────────────── */
console.log('\n\x1b[1m12. Homepage hero\x1b[0m');
{
  const { w, d } = load('index.html');
  const slides = [...d.querySelectorAll('.hero__slide')];
  const dots = [...d.querySelectorAll('.hdot')];
  ok('slides rendered', slides.length === 4, String(slides.length));
  ok('one slide active', slides.filter(s => s.classList.contains('on')).length === 1);
  ok('dot count matches slides', dots.length === slides.length);
  ok('photo credit populated', d.querySelector('#heroCredit').textContent.length > 10,
     d.querySelector('#heroCredit').textContent);
  click(w, dots[2]);
  ok('clicking a dot changes slide', slides[2].classList.contains('on') && !slides[0].classList.contains('on'));
  ok('credit updates with slide', /Davos/.test(d.querySelector('#heroCredit').textContent),
     d.querySelector('#heroCredit').textContent);
  w.close();
}

/* ── 13. "Ask the Record" ───────────────────────────────────────────────── */
console.log('\n\x1b[1m13. Ask the Record\x1b[0m');
{
  const { w, d } = load('index.html');
  const form = d.querySelector('#askForm'), out = d.querySelector('#askOut');
  d.querySelector('#askInput').value = 'What about the Musi riverfront?';
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  ok('answer panel opens', out.classList.contains('on'));
  ok('routes to the Musi answer', /riverfront restoration/.test(out.textContent));
  ok('answer carries citations', out.querySelectorAll('.cite').length > 0);
  const chip = d.querySelector('[data-ask]');
  click(w, chip);
  ok('suggestion chip populates + answers', d.querySelector('#askInput').value === chip.textContent.trim());
  w.close();
}

/* ── 13b. Ask the Record console + identity mark ────────────────────────── */
console.log('\n\x1b[1m13b. AI console and brand identity\x1b[0m');
{
  const { w, d } = load('index.html');
  ok('console shell rendered', !!d.querySelector('.console .console__in'));
  ok('title bar carries the identity mark', !!d.querySelector('.console__avatar img'));
  ok('live status indicator present', !!d.querySelector('.console__live'));
  ok('trust footer has three metrics', d.querySelectorAll('.console__foot div').length === 3);
  ok('three supporting proof points', d.querySelectorAll('.askx__pt').length === 3);
  ok('ambient layer is hidden from AT', d.querySelector('.askx__amb').getAttribute('aria-hidden') === 'true');
  const inp = d.querySelector('#askInput');
  ok('input still labelled', !!d.querySelector('label[for="askInput"]'));
  ok('rotating placeholder configured', (inp.getAttribute('data-rotate') || '').split('|').length === 4);
  ok('console still wired to the answer engine', !!d.querySelector('#askForm') && !!d.querySelector('#askOut'));
  const chips = d.querySelectorAll('.console__chips [data-ask]');
  ok('four suggestion chips', chips.length === 4);
  click(w, chips[1]);
  ok('chip fires an answer through the new markup', d.querySelector('#askOut').classList.contains('on'));
  w.close();
}
{
  // identity mark: files exist, and every page references it
  ['favicon.ico', 'ktr-logo-32.png', 'ktr-logo-96.png', 'ktr-logo-96.webp',
   'ktr-logo-256.png', 'ktr-logo-512.png'].forEach(fn => {
    ok('logo asset exists: ' + fn, fs.existsSync(path.join(__dirname, 'assets/img', fn)));
  });
  ok('web app manifest emitted', fs.existsSync(path.join(__dirname, 'site.webmanifest')));
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.webmanifest'), 'utf8'));
  ok('manifest icons all resolve',
     man.icons.every(i => fs.existsSync(path.join(__dirname, i.src))));
  ok('manifest theme colour is BRS pink', man.theme_color === '#E6007E');
  PAGES.forEach(f => {
    const raw = fs.readFileSync(path.join(__dirname, f), 'utf8');
    ok(f.padEnd(22) + 'links favicon + apple-touch icon',
       /rel="icon"[^>]*favicon\.ico/.test(raw) && /rel="apple-touch-icon"/.test(raw));
  });
  // logo must be served in a modern format with a raster fallback
  const raw = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  ok('logo served as WebP with PNG fallback',
     /<source srcset="assets\/img\/ktr-logo-\d+\.webp" type="image\/webp">/.test(raw));
}

/* ── 14. reveal animations resolved ─────────────────────────────────────── */
console.log('\n\x1b[1m14. Scroll-reveal + no-JS resilience\x1b[0m');
{
  const { w, d } = load('index.html');
  const r = [...d.querySelectorAll('[data-r]')];
  ok('all reveal elements become visible', r.every(e => e.classList.contains('in')),
     r.filter(e => !e.classList.contains('in')).length + ' stuck hidden');
  const words = d.querySelectorAll('[data-words] .w');
  ok('pull-quote split into words', words.length > 10, String(words.length));
  w.close();
}

/* ── 15. non-reduced-motion pass (animation paths) ──────────────────────── */
console.log('\n\x1b[1m15. Full-motion pass (no reduced-motion)\x1b[0m');
PAGES.forEach(f => {
  const { w, errors } = load(f, { reduceMotion: false });
  ok(f.padEnd(22) + 'runs clean with animations on', errors.length === 0, errors[0]);
  w.close();
});

/* ── report ─────────────────────────────────────────────────────────────── */
console.log(results.join('\n'));
console.log('\n' + '─'.repeat(64));
console.log(fail === 0
  ? `\x1b[32m✓ ALL ${pass} ASSERTIONS PASSED\x1b[0m`
  : `\x1b[31m✗ ${fail} FAILED\x1b[0m, ${pass} passed`);
process.exit(fail ? 1 : 0);
