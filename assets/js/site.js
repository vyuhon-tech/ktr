/* =============================================================================
   SITE RUNTIME — shared across every page
   No dependencies. ~11KB unminified. Progressive: everything degrades to
   working HTML if JS fails.
   ========================================================================== */
(function () {
'use strict';

var RM   = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var HOVER= window.matchMedia('(hover: hover)').matches;
var $    = function (s, c) { return (c || document).querySelector(s); };
var $$   = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
var M    = window.KTR_MEDIA;

/* ---------------------------------------------------------------------------
   1. PHOTOGRAPHY
   src and alt are written into the HTML by build.js, so images render without
   JavaScript and never race the first paint. This pass only:
     · attaches the error handler that swaps in the branded fallback
     · fills in anything injected dynamically after load
--------------------------------------------------------------------------- */
function hydrate(scope) {
  if (!M) return;
  $$('.ph[data-img]', scope).forEach(function (ph) {
    var key = ph.getAttribute('data-img');
    if (!M.map[key]) return;
    var img = ph.querySelector('img');
    if (!img) { img = document.createElement('img'); ph.appendChild(img); }
    if (img.dataset.bound) return;
    img.dataset.bound = '1';

    var onFail = function () { ph.classList.add('fallback'); };
    img.addEventListener('error', onFail);

    if (img.getAttribute('src')) {
      // already server-rendered — catch images that failed before JS parsed
      if (img.complete && img.naturalWidth === 0) onFail();
      return;
    }
    img.decoding = 'async';
    if (!img.hasAttribute('loading')) img.loading = 'lazy';
    if (!img.alt) img.alt = M.alt(key);
    img.src = M.url(key);
  });
}
hydrate();

/* Captions and filter tags are derived from the media library rather than
   duplicated into the markup, so a photograph is described in exactly one
   place. Frame numbers are stable per key. */
if (M) {
  $$('[data-cap-for]').forEach(function (el) {
    var k = el.getAttribute('data-cap-for');
    if (!M.map[k]) return;
    var n = String(M.keys.indexOf(k) + 1).padStart(4, '0');
    el.innerHTML = M.cap(k) + '<em>' + M.place(k) + ' · ' + M.year(k) + ' · frame ' + n + '</em>';
  });
  $$('[data-tags-for]').forEach(function (el) {
    var k = el.getAttribute('data-tags-for');
    if (!M.map[k]) return;
    el.setAttribute('data-tags', M.tags(k).join(' '));
    el.setAttribute('data-search-item', M.cap(k) + ' ' + M.place(k) + ' ' + M.year(k));
  });
}

/* ---------------------------------------------------------------------------
   2. PAGE TRANSITIONS
--------------------------------------------------------------------------- */
var veil = document.createElement('div');
veil.id = 'veil';
document.body.appendChild(veil);
document.body.classList.add('booting');
requestAnimationFrame(function () {
  requestAnimationFrame(function () { document.body.classList.remove('booting'); });
});

if (!RM) {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    if (!href || href.charAt(0) === '#' || /^(https?:|mailto:|tel:)/.test(href)) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    veil.classList.add('on');
    setTimeout(function () { window.location.href = href; }, 300);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) veil.classList.remove('on'); });
}

/* ---------------------------------------------------------------------------
   3. HEADER, DRAWER, SCROLL PROGRESS, BACK TO TOP
--------------------------------------------------------------------------- */
var header = $('.site-header');
var prog   = document.createElement('div'); prog.id = 'progress'; document.body.appendChild(prog);
var toTop  = document.createElement('button');
toTop.id = 'toTop'; toTop.type = 'button';
toTop.setAttribute('aria-label', 'Back to top');
toTop.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
document.body.appendChild(toTop);

var ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(function () {
    var y = window.scrollY;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    if (header) header.classList.toggle('stuck', y > 8);
    toTop.classList.toggle('on', y > 700);
    ticking = false;
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

var drawer = $('#drawer'), burger = $('#burger');
function setDrawer(open) {
  if (!drawer || !burger) return;
  drawer.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) { var f = drawer.querySelector('a,button'); if (f) f.focus(); }
}
if (burger) burger.addEventListener('click', function () {
  setDrawer(burger.getAttribute('aria-expanded') !== 'true');
});
if (drawer) {
  $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
  var dc = $('#drawerClose'); if (dc) dc.addEventListener('click', function () { setDrawer(false); });
}

/* ---------------------------------------------------------------------------
   4. SCROLL REVEAL
--------------------------------------------------------------------------- */
var revealTargets = $$('[data-r],[data-clip]');
if ('IntersectionObserver' in window) {
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
  revealTargets.forEach(function (el) { io.observe(el); });
} else {
  revealTargets.forEach(function (el) { el.classList.add('in'); });
}
/* Safety net: a decorative animation must never be the reason content stays
   invisible. If anything above misfires, reveal everything. */
setTimeout(function () {
  revealTargets.forEach(function (el) { el.classList.add('in'); });
}, 2500);

/* ---------------------------------------------------------------------------
   5. COUNTERS
--------------------------------------------------------------------------- */
var cio = new IntersectionObserver(function (es) {
  es.forEach(function (e) {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    var el = e.target;
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = (el.getAttribute('data-dec') | 0);
    var pre = el.getAttribute('data-pre') || '';
    var suf = el.getAttribute('data-suffix') || '';
    var out = function (v) {
      el.innerHTML = pre + v.toFixed(dec) + '<span class="u">' + suf + '</span>';
    };
    if (RM) { out(target); return; }
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 1600);
      out(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  });
}, { threshold: 0.45 });
$$('[data-count]').forEach(function (el) { cio.observe(el); });

/* ---------------------------------------------------------------------------
   6. PROGRESS BARS
--------------------------------------------------------------------------- */
var bio = new IntersectionObserver(function (es) {
  es.forEach(function (e) {
    if (!e.isIntersecting) return;
    bio.unobserve(e.target);
    e.target.style.width = e.target.getAttribute('data-fill') + '%';
  });
}, { threshold: 0.4 });
$$('[data-fill]').forEach(function (el) { bio.observe(el); });

/* ---------------------------------------------------------------------------
   7. HERO SLIDESHOW
--------------------------------------------------------------------------- */
var stage = $('#heroStage');
if (stage) {
  var slides = $$('.hero__slide', stage);
  var dots   = $$('.hdot', $('#heroDots'));
  var credit = $('#heroCredit');
  var idx = 0, timer;
  function go(n) {
    if (!slides.length) return;
    slides[idx].classList.remove('on');
    if (dots[idx]) dots[idx].classList.remove('on');
    idx = ((n % slides.length) + slides.length) % slides.length;
    slides[idx].classList.add('on');
    if (dots[idx]) { var d = dots[idx]; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
    if (credit) credit.textContent = slides[idx].getAttribute('data-credit') || '';
    clearTimeout(timer);
    if (!RM) timer = setTimeout(function () { go(idx + 1); }, 6000);
  }
  dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); }); });
  if (credit && slides[0]) credit.textContent = slides[0].getAttribute('data-credit') || '';
  if (!RM && slides.length > 1) timer = setTimeout(function () { go(1); }, 6000);
}

/* ---------------------------------------------------------------------------
   8. LIGHTBOX (any .shot / [data-lb] inside a [data-gallery])
--------------------------------------------------------------------------- */
var lb = $('#lb');
if (lb) {
  var lbImg = $('#lbImg'), lbCap = $('#lbCap');
  var group = [], gi = 0;

  function open(list, i) {
    group = list; gi = ((i % list.length) + list.length) % list.length;
    var it = group[gi];
    lbImg.src = it.src; lbImg.alt = it.cap;
    lbCap.innerHTML = it.cap + '<em>' + it.meta + '</em>';
    lb.classList.add('on');
    document.body.style.overflow = 'hidden';
    $('#lbClose').focus();
  }
  function close() { lb.classList.remove('on'); document.body.style.overflow = ''; }

  function collect(container) {
    return $$('[data-lb]', container).map(function (el) {
      var k = el.getAttribute('data-lb');
      return {
        src:  M ? M.url(k) : '',
        cap:  el.getAttribute('data-cap') || (M ? M.cap(k) : ''),
        meta: el.getAttribute('data-meta') || (M ? (M.place(k) + ' · ' + M.year(k)) : '')
      };
    });
  }

  $$('[data-gallery]').forEach(function (g) {
    var items = collect(g);
    $$('[data-lb]', g).forEach(function (el, i) {
      el.addEventListener('click', function () { open(items, i); });
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(items, i); }
      });
    });
  });

  $('#lbClose').addEventListener('click', close);
  $('#lbPrev').addEventListener('click', function () { open(group, gi - 1); });
  $('#lbNext').addEventListener('click', function () { open(group, gi + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') open(group, gi + 1);
    if (e.key === 'ArrowLeft')  open(group, gi - 1);
  });
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDrawer(false); });

/* ---------------------------------------------------------------------------
   9. FILTERS  — [data-filter-group] + [data-filter] + [data-tags]
--------------------------------------------------------------------------- */
$$('[data-filter-group]').forEach(function (group) {
  var targetSel = group.getAttribute('data-filter-group');
  var items = $$(targetSel + ' [data-tags]');
  var countEl = $(group.getAttribute('data-count-target') || '#filterCount');
  $$('[data-filter]', group).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      $$('[data-filter]', group).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var shown = 0;
      items.forEach(function (it) {
        var ok = (f === 'all') || (it.getAttribute('data-tags') || '').split(' ').indexOf(f) > -1;
        it.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = shown;
    });
  });
});

/* ---------------------------------------------------------------------------
   10. LIVE LIST SEARCH — [data-search-input] filters [data-search-item]
--------------------------------------------------------------------------- */
$$('[data-search-input]').forEach(function (input) {
  var scope = $(input.getAttribute('data-search-input'));
  if (!scope) return;
  var empty = $(input.getAttribute('data-empty-target') || '#searchEmpty');
  var count = $(input.getAttribute('data-count-target') || '#searchCount');
  function run() {
    var q = input.value.trim().toLowerCase();
    var n = 0;
    $$('[data-search-item]', scope).forEach(function (it) {
      var hay = (it.getAttribute('data-search-item') + ' ' + it.textContent).toLowerCase();
      var ok = !q || hay.indexOf(q) > -1;
      it.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    if (count) count.textContent = n;
    if (empty) empty.hidden = n !== 0;
  }
  input.addEventListener('input', run);
  run();
});

/* ---------------------------------------------------------------------------
   11. ACCORDIONS
--------------------------------------------------------------------------- */
$$('.acc__h').forEach(function (h) {
  h.addEventListener('click', function () {
    var open = h.getAttribute('aria-expanded') === 'true';
    var panel = document.getElementById(h.getAttribute('aria-controls'));
    h.setAttribute('aria-expanded', String(!open));
    if (panel) panel.style.maxHeight = open ? '0px' : panel.scrollHeight + 'px';
  });
});

/* ---------------------------------------------------------------------------
   12. TABS
--------------------------------------------------------------------------- */
$$('[role="tablist"]').forEach(function (list) {
  var tabs = $$('[role="tab"]', list);
  function select(t) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      var p = document.getElementById(x.getAttribute('aria-controls'));
      if (p) p.hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
      if (n === null) return;
      e.preventDefault();
      var next = tabs[(n + tabs.length) % tabs.length];
      next.focus(); select(next);
    });
  });
});

/* ---------------------------------------------------------------------------
   13. WORD-BY-WORD PULL QUOTE
--------------------------------------------------------------------------- */
$$('[data-words]').forEach(function (q) {
  var words = q.textContent.trim().split(/\s+/);
  q.innerHTML = words.map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
  var spans = $$('.w', q);
  if (RM) { spans.forEach(function (s) { s.classList.add('lit'); }); return; }
  window.addEventListener('scroll', function () {
    var r = q.getBoundingClientRect();
    var start = window.innerHeight * 0.9, end = window.innerHeight * 0.3;
    var k = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
    var n = Math.round(k * spans.length);
    spans.forEach(function (s, i) { s.classList.toggle('lit', i < n); });
  }, { passive: true });
});

/* ---------------------------------------------------------------------------
   14. DRAG RAILS
--------------------------------------------------------------------------- */
$$('.rail').forEach(function (rail) {
  var down = false, sx = 0, sl = 0;
  rail.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button')) return;
    down = true; sx = e.clientX; sl = rail.scrollLeft;
  });
  rail.addEventListener('pointermove', function (e) { if (down) rail.scrollLeft = sl - (e.clientX - sx); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    rail.addEventListener(ev, function () { down = false; });
  });
});

/* ---------------------------------------------------------------------------
   15. IMAGE PARALLAX
--------------------------------------------------------------------------- */
if (!RM) {
  var par = $$('[data-parallax] img');
  if (par.length) {
    window.addEventListener('scroll', function () {
      par.forEach(function (im) {
        var r = im.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var k = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        im.style.transform = 'scale(1.12) translateY(' + (-k * 24).toFixed(2) + 'px)';
      });
    }, { passive: true });
  }
}

/* ---------------------------------------------------------------------------
   16. LANGUAGE TOGGLE (EN / తెలుగు) — swaps any [data-te] element
--------------------------------------------------------------------------- */
var langBtns = $$('[data-lang-toggle]');
if (langBtns.length) {
  var isTe = false;
  try { isTe = localStorage.getItem('ktr-lang') === 'te'; } catch (err) {}
  function applyLang() {
    $$('[data-te]').forEach(function (el) {
      if (!el.dataset.en) el.dataset.en = el.textContent;
      el.textContent = isTe ? el.getAttribute('data-te') : el.dataset.en;
      el.classList.toggle('te', isTe);
      // declare the language of the passage so screen readers switch voice
      if (isTe) el.setAttribute('lang', 'te'); else el.removeAttribute('lang');
    });
    langBtns.forEach(function (b) { b.textContent = isTe ? 'తెలుగు · EN' : 'EN · తెలుగు'; });
    document.documentElement.setAttribute('data-lang', isTe ? 'te' : 'en');
  }
  langBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      isTe = !isTe;
      try { localStorage.setItem('ktr-lang', isTe ? 'te' : 'en'); } catch (err) {}
      applyLang();
    });
  });
  applyLang();
}

/* ---------------------------------------------------------------------------
   17. FORMS — client-side validation, no network in this build
--------------------------------------------------------------------------- */
$$('form[data-validate]').forEach(function (form) {
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    $$('[required]', form).forEach(function (f) {
      var val = (f.value || '').trim();
      var bad = !val ||
        (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) ||
        (f.type === 'tel'   && val.replace(/\D/g, '').length < 10);
      f.setAttribute('aria-invalid', String(bad));
      var err = f.parentElement.querySelector('.err');
      if (err) err.classList.toggle('on', bad);
      if (bad && !first) first = f;
      if (bad) ok = false;
    });
    var note = form.querySelector('[data-form-result]');
    if (!ok) { if (first) first.focus(); return; }
    if (note) {
      var ref = 'KTR-' + new Date().getFullYear() + '-' +
                Math.random().toString(36).slice(2, 7).toUpperCase();
      note.hidden = false;
      note.innerHTML =
        '<div class="notice__ic" aria-hidden="true">✓</div><div><strong>Received.</strong> ' +
        'Your reference is <span class="mono">' + ref + '</span>. ' +
        'You would receive an SMS confirmation and a resolution SLA. ' +
        '<span class="muted">(Design concept — nothing was transmitted.)</span></div>';
      note.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
      form.reset();
    }
  });
});

/* ---------------------------------------------------------------------------
   18. SEARCH PAGE — reads ?q= and renders from the site index
--------------------------------------------------------------------------- */
var results = $('#searchResults');
if (results && window.KTR_INDEX) {
  var params = new URLSearchParams(location.search);
  var q = (params.get('q') || '').trim();
  var box = $('#siteSearchInput');
  if (box) box.value = q;
  var qEcho = $('#queryEcho'); if (qEcho) qEcho.textContent = q || '—';

  var hits = !q ? [] : window.KTR_INDEX.filter(function (r) {
    return (r.t + ' ' + r.d + ' ' + r.k).toLowerCase().indexOf(q.toLowerCase()) > -1;
  });
  var nEl = $('#resultCount'); if (nEl) nEl.textContent = hits.length;

  if (!q) {
    results.innerHTML = '<div class="empty"><p class="lead">Enter a search term above.</p>' +
      '<p class="tiny mt3">Try: Sircilla, TS-iPASS, water grid, Davos, T-Works.</p></div>';
  } else if (!hits.length) {
    results.innerHTML = '<div class="empty"><h3 class="h3">No results for &ldquo;' +
      q.replace(/[<>&]/g, '') + '&rdquo;</h3>' +
      '<p class="lead mt3 muted">Check the spelling, or browse the sitemap.</p>' +
      '<a class="btn btn-primary mt5" href="sitemap.html">Open the sitemap</a></div>';
  } else {
    results.innerHTML = hits.map(function (r) {
      return '<a class="lrow-link" href="' + r.u + '">' +
        '<span class="d">' + r.s + '</span>' +
        '<span><h4>' + r.t + '</h4><p class="small muted mt2" style="margin:0">' + r.d + '</p></span>' +
        '<span class="arw" aria-hidden="true">→</span></a>';
    }).join('');
  }
}

/* Header search form -> search page */
$$('form[data-site-search]').forEach(function (f) {
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = f.querySelector('input').value.trim();
    location.href = 'search.html?q=' + encodeURIComponent(v);
  });
});

/* ---------------------------------------------------------------------------
   19. "ASK THE RECORD" DEMO
--------------------------------------------------------------------------- */
var askBox = $('#askForm');
if (askBox) {
  var A = {
    fallback: { a: 'The public record contains 41 statements on this topic between 2014 and 2023. The consistent position across them: industrial policy should compete on speed of clearance rather than on subsidy. The clearest articulation is the TS-iPASS floor speech of 2015.',
      c: ['Assembly transcript, 12 Jun 2015', 'ITE&C Policy Note 2016', 'Davos panel, 21 Jan 2020'] },
    musi: { a: 'Position stated on six occasions since 2024: supports riverfront restoration in principle, opposes the current displacement-first sequencing and the absence of a published rehabilitation schedule. No statement in the record opposes desilting itself.',
      c: ['Press conference, 14 Sep 2024', 'Assembly Q&A, 03 Feb 2025'] },
    ipass: { a: 'TS-iPASS is a right-to-clearance law: if a department does not act within fifteen days, approval is deemed granted and the officer carries the liability. It reframes clearance from a favour into an entitlement. That inversion is the mechanism worth studying — the numbers are downstream of it.',
      c: ['TS-iPASS Act, 2014', 'Industries Department Annual Report'] },
    sircilla: { a: 'The handloom package combined a power-subsidy tariff, a bulk government order pipeline for worker uniforms, and an apparel park. The record is strongest on the order pipeline and weakest on the promised weaver pension coverage — see the Accountability Ledger.',
      c: ['Handloom & Textiles GO 22/2017', 'Ledger: Sircilla apparel park'] },
    water: { a: 'Mission Bhagiratha laid piped drinking water alongside optical fibre in a shared trench — one excavation, two utilities. The stated target was household tap coverage across roughly eight million homes. Independent verification of the last-mile figure remains partial.',
      c: ['Mission Bhagiratha DPR', 'CAG state report, 2022'] }
  };
  var out = $('#askOut'), inp = $('#askInput');
  function pick(s) {
    s = s.toLowerCase();
    if (/musi|river/.test(s))            return A.musi;
    if (/ipass|clearance|single.window/.test(s)) return A.ipass;
    if (/sircilla|handloom|weaver/.test(s))      return A.sircilla;
    if (/water|bhagiratha|grid/.test(s))         return A.water;
    return A.fallback;
  }
  function cites(r) {
    return r.c.map(function (c) { return '<span class="cite">✓ ' + c + '</span>'; }).join('');
  }
  function ask(s) {
    if (!s.trim()) return;
    var r = pick(s);
    out.classList.add('on');
    if (RM) { out.innerHTML = '<p>' + r.a + '</p><div class="mt3">' + cites(r) + '</div>'; return; }
    out.innerHTML = '<p class="typing muted">Searching 1,240 primary documents</p>';
    setTimeout(function () {
      out.innerHTML = '<p id="askP"></p>';
      var el = $('#askP'), i = 0;
      el.className = 'typing';
      var iv = setInterval(function () {
        el.textContent = r.a.slice(0, i += 2);
        if (i >= r.a.length) {
          clearInterval(iv); el.className = '';
          var d = document.createElement('div');
          d.className = 'mt3'; d.innerHTML = cites(r);
          out.appendChild(d);
        }
      }, 11);
    }, 650);
  }
  askBox.addEventListener('submit', function (e) { e.preventDefault(); ask(inp.value); });
  $$('[data-ask]').forEach(function (c) {
    c.addEventListener('click', function () { inp.value = c.textContent.trim(); ask(inp.value); });
  });

  /* Cycling placeholder — types out example questions so the field advertises
     what it can answer. Stops permanently once the field is engaged. */
  var rot = inp.getAttribute('data-rotate');
  if (rot && !RM) {
    var qs = rot.split('|'), qi = 0, ci = 0, del = false, idle = null, stopped = false;
    var base = inp.getAttribute('placeholder');
    function stop() {
      stopped = true; clearTimeout(idle);
      inp.setAttribute('placeholder', base);
    }
    inp.addEventListener('focus', stop, { once: true });
    inp.addEventListener('input', stop, { once: true });
    (function tick() {
      if (stopped) return;
      var q = qs[qi];
      ci += del ? -1 : 1;
      inp.setAttribute('placeholder', q.slice(0, ci) + (ci < q.length ? '▌' : ''));
      var wait = del ? 22 : 46;
      if (!del && ci === q.length) { wait = 2200; del = true; }
      else if (del && ci === 0) { del = false; qi = (qi + 1) % qs.length; wait = 260; }
      idle = setTimeout(tick, wait);
    })();
  }
}

/* ---------------------------------------------------------------------------
   20. MAGNETIC BUTTONS (pointer devices only)
--------------------------------------------------------------------------- */
if (!RM && HOVER) {
  $$('.btn-primary, .btn-dark').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.14).toFixed(1) +
        'px,' + ((e.clientY - r.top - r.height / 2) * 0.26 - 2).toFixed(1) + 'px)';
    });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });
}

/* ---------------------------------------------------------------------------
   21. CURRENT YEAR
--------------------------------------------------------------------------- */
$$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

})();
