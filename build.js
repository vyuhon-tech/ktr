/* =============================================================================
   STATIC SITE GENERATOR
   Renders every page from one shared layout so header, footer, IA, metadata
   and design tokens can never drift apart.  Run:  node build.js
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const OUT = __dirname;
const MEDIA = require('./assets/js/media.js');

/* ---------------------------------------------------------------- constants */
const SITE = {
  name: 'K. T. Rama Rao',
  role: 'BRS Working President · MLA, Sircilla',
  desc: 'Official concept website of K. T. Rama Rao — record, accountability ledger, development initiatives, speeches and constituency services.',
  addr: '8-2-120/110/1/3, Road No. 14, Nandinagar, Banjara Hills, Hyderabad 500034',
  phone: '040 2355 5798',
  phone2: '040 2354 8228',
  email: 'ktr@ktramarao.com',
  fb: 'https://www.facebook.com/KTRTRS/',
  tw: 'https://twitter.com/KTRBRS',
  ig: 'https://www.instagram.com/KTRTRS/',
  yt: 'https://www.youtube.com/@KTarakaRamaRao'
};

/* Navigation = information architecture. One definition, used everywhere. */
const NAV = [
  { label: 'About', te: 'గురించి', children: [
    { label: 'Biography',        te: 'జీవిత చరిత్ర',            href: 'biography.html',    note: 'The full life, in five chapters' },
    { label: 'Vision & Mission', te: 'దృక్పథం మరియు లక్ష్యం',   href: 'vision.html',       note: 'What the next decade must build' },
    { label: 'Achievements',     te: 'విజయాలు',                 href: 'achievements.html', note: 'The record, with sources' },
    { label: 'Testimonials',     te: 'అభిప్రాయాలు',             href: 'testimonials.html', note: 'What others say, on the record' }
  ]},
  { label: 'Work', te: 'పని', children: [
    { label: 'Development Initiatives', te: 'అభివృద్ధి కార్యక్రమాలు', href: 'initiatives.html', note: 'Programmes, policies and outcomes' },
    { label: 'Speeches',                te: 'ప్రసంగాలు',              href: 'speeches.html',    note: 'Full transcripts, not clips' },
    { label: 'Events & Campaigns',      te: 'సభలు మరియు ప్రచారం',     href: 'events.html',      note: 'Where to meet, when' }
  ]},
  { label: 'Media', te: 'మీడియా', children: [
    { label: 'Latest News',     te: 'తాజా వార్తలు',        href: 'news.html',             note: 'Updates from the office' },
    { label: 'Press & Media',   te: 'పత్రికా విభాగం',      href: 'press.html',            note: 'Media kit, assets, contacts' },
    { label: 'Gallery',         te: 'చిత్రమాలిక',          href: 'gallery.html',          note: 'The photographic archive' },
    { label: 'Photos with KTR', te: 'కేటీఆర్‌తో ఫోటోలు',   href: 'photos-with-ktr.html',  note: 'Public photo requests' },
    { label: 'Social Wall',     te: 'సోషల్ వాల్',          href: 'social.html',           note: 'Every channel, one feed' }
  ]},
  { label: 'Contact', te: 'సంప్రదించండి', href: 'contact.html' }
];

/* ------------------------------------------------------------------ helpers */
const esc = s => String(s).replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* Photograph block.
   The real src and alt are written into the HTML at build time, so photography
   renders with no JavaScript, is visible to crawlers and social previews, and
   never races the first paint. media.js stays the single source of truth. */
const ph = (key, cls = '', opts = {}) => {
  const src = MEDIA.url(key);
  const alt = opts.decorative ? '' : esc(opts.alt || MEDIA.alt(key));
  return `<div class="ph ${cls}" data-img="${key}">` +
    `<img src="${src}" alt="${alt}"` +
    (opts.eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy"') +
    ' decoding="async"></div>';
};

const arrow = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M1 7h11M8 3l4 4-4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const eyebrow = t => `<p class="eyebrow">${t}</p>`;

const crumbs = trail => `<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a>` +
  trail.map((t, i) => `<span class="sep" aria-hidden="true">/</span>` +
    (i === trail.length - 1
      ? `<span aria-current="page">${t.label}</span>`
      : `<a href="${t.href}">${t.label}</a>`)).join('') + `</nav>`;

/* interior page header */
const phead = ({ eyebrow: eb, title, lead, trail, photo }) => `
<header class="phead${photo ? ' phead--photo' : ''}">
  ${photo ? `<div class="phead__bg" data-parallax>${ph(photo, '', { eager: true })}</div>` : ''}
  <div class="wrap phead__in">
    ${crumbs(trail)}
    <p class="eyebrow mt5">${eb}</p>
    <h1 class="h1">${title}</h1>
    ${lead ? `<p class="lead maxw-60">${lead}</p>` : ''}
  </div>
</header>`;

/* article card */
const acard = ({ href, img, meta, title, text, tags }) => `
<a class="acard zoom" href="${href}"${tags ? ` data-tags="${tags}" data-search-item="${esc(title)}"` : ''}>
  ${ph(img, 'ratio-1610 rounded')}
  <div class="acard__meta">${meta.map(m => `<span>${m}</span>`).join('<span aria-hidden="true">·</span>')}</div>
  <h3>${title}</h3>
  ${text ? `<p>${text}</p>` : ''}
</a>`;

/* list row */
const lrow = ({ href, date, title, note, tags }) => `
<a class="lrow-link" href="${href}"${tags ? ` data-tags="${tags}" data-search-item="${esc(title)}"` : ''}>
  <span class="d">${date}</span>
  <span><h3>${title}</h3>${note ? `<p class="small muted" style="margin:4px 0 0">${note}</p>` : ''}</span>
  <span class="arw" aria-hidden="true">${arrow}</span>
</a>`;

/* stat */
const stat = ({ n, dec = 0, pre = '', suf, label, src, pink }) => `
<div class="stat${pink ? ' stat--pink' : ''}">
  <div class="stat__n" data-count="${n}"${dec ? ` data-dec="${dec}"` : ''}${pre ? ` data-pre="${pre}"` : ''} data-suffix="${suf}">0</div>
  <div class="stat__l">${label}</div>
  ${src ? `<div class="stat__s">${src}</div>` : ''}
</div>`;

/* newsletter / CTA band */
const ctaBand = () => `
<section class="pad-sm"><div class="wrap">
  <div class="band-pink" data-r>
    <div class="grid g2" style="align-items:center;gap:var(--s7)">
      <div>
        <p class="eyebrow">Stay in touch</p>
        <h2 class="h2 mt4">One email a week.<br>The decisions, and the sources.</h2>
      </div>
      <div>
        <p class="lead">No fundraising blasts, no forwards. A weekly digest of what was said, what was tabled, and what moved — each item linked to its primary document.</p>
        <form class="mt5" data-validate>
          <div class="flex gap3 wrapf">
            <div style="flex:1;min-width:min(220px,100%)">
              <label class="sr" for="nl">Email address</label>
              <input class="input input-pill" id="nl" name="email" type="email" required placeholder="you@email.com">
              <p class="err">Please enter a valid email address.</p>
            </div>
            <button class="btn btn-primary" type="submit">Subscribe</button>
          </div>
          <div class="notice mt5" data-form-result hidden style="background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.3);color:#fff"></div>
        </form>
        <p class="tiny mt3" style="color:rgba(255,255,255,.75)">Concept demo — no data is collected or transmitted.</p>
      </div>
    </div>
  </div>
</div></section>`;

/* -------------------------------------------------------------------- chrome */
function header(active) {
  const navHtml = NAV.map(item => {
    if (!item.children) {
      const on = item.href === active ? ' class="active"' : '';
      return `<li><a href="${item.href}"${on} data-te="${item.te}">${item.label}</a></li>`;
    }
    const childActive = item.children.some(c => c.href === active);
    return `<li>
      <button class="navtop" type="button" aria-expanded="false"${childActive ? ' style="color:var(--pink-text)"' : ''}><span data-te="${item.te}">${item.label}</span>
        <svg class="caret" viewBox="0 0 12 8" fill="none" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
      </button>
      <ul class="dd">${item.children.map(c =>
        `<li><a href="${c.href}"${c.href === active ? ' class="active"' : ''}><span data-te="${c.te}">${c.label}</span><span>${c.note}</span></a></li>`).join('')}</ul>
    </li>`;
  }).join('');

  const drawerHtml = NAV.map(item => {
    if (!item.children) return `<div class="drawer__group"><a href="${item.href}" data-te="${item.te}">${item.label}</a></div>`;
    return `<div class="drawer__group"><p class="drawer-h" data-te="${item.te}">${item.label}</p>${
      item.children.map(c => `<a href="${c.href}" data-te="${c.te}">${c.label}</a>`).join('')}</div>`;
  }).join('');

  return `
<div class="concept-note">Concept redesign · unaffiliated with any party or office · photography from the official ktramarao.com media library · figures illustrative</div>

<div class="topbar"><div class="wrap topbar__in">
  <span>Camp Office, Banjara Hills · <a href="tel:+914023555798">${SITE.phone}</a></span>
  <span class="topbar__right">
    <a href="press.html" data-te="పత్రికా విభాగం">Press desk</a><span class="sep">·</span>
    <a href="contact.html" data-te="ఫిర్యాదు చేయండి">File a grievance</a><span class="sep">·</span>
    <a href="sitemap.html" data-te="సైట్‌మ్యాప్">Sitemap</a>
  </span>
</div></div>

<header class="site-header">
  <div class="wrap hdr">
    <a class="brand" href="index.html" aria-label="${SITE.name} — home">
      <span class="brand__mark" aria-hidden="true"><picture>
        <source srcset="assets/img/ktr-logo-96.webp" type="image/webp">
        <img src="assets/img/ktr-logo-96.png" alt="" width="96" height="96" decoding="async"></picture></span>
      <span class="brand__txt">
        <span class="brand__name">Rama Rao</span>
        <span class="brand__role">BRS · Sircilla</span>
      </span>
    </a>

    <nav aria-label="Primary"><ul class="mainnav">${navHtml}</ul></nav>

    <div class="hdr__tools">
      <form class="desk" data-site-search role="search" style="display:flex">
        <label class="sr" for="hdrSearch">Search this site</label>
        <input class="input input-pill" id="hdrSearch" type="search" placeholder="Search…" style="width:170px;padding-block:9px">
      </form>
      <button class="lang desk" type="button" data-lang-toggle>EN · తెలుగు</button>
      <a class="btn btn-primary btn-sm desk" href="contact.html" data-te="సమస్య తెలియజేయండి">Raise an issue</a>
      <button class="burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><span></span></button>
    </div>
  </div>
</header>

<div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Site menu">
  <div class="drawer__top">
    <span class="brand"><span class="brand__mark" aria-hidden="true"><picture>
        <source srcset="assets/img/ktr-logo-96.webp" type="image/webp">
        <img src="assets/img/ktr-logo-96.png" alt="" width="96" height="96" decoding="async"></picture></span>
      <span class="brand__txt"><span class="brand__name">Rama Rao</span></span></span>
    <button class="btn btn-outline btn-sm" id="drawerClose" type="button">Close ✕</button>
  </div>
  <div class="drawer__body">
    <form data-site-search role="search" class="mb6">
      <label class="sr" for="drawerSearch">Search this site</label>
      <input class="input input-pill" id="drawerSearch" type="search" placeholder="Search the site…">
    </form>
    ${drawerHtml}
  </div>
  <div class="drawer__cta">
    <a class="btn btn-primary btn-block" href="contact.html" data-te="సమస్య తెలియజేయండి">Raise an issue</a>
    <button class="btn btn-outline btn-block mt3" type="button" data-lang-toggle>EN · తెలుగు</button>
  </div>
</div>`;
}

function footer() {
  const cols = [
    { h: 'About', te: NAV[0].te, links: NAV[0].children },
    { h: 'Work',  te: NAV[1].te, links: NAV[1].children },
    { h: 'Media', te: NAV[2].te, links: NAV[2].children },
    { h: 'Office', te: 'కార్యాలయం', links: [
      { label: 'Contact & camp office', href: 'contact.html' },
      { label: 'File a grievance',      href: 'contact.html#grievance' },
      { label: 'Press desk',            href: 'press.html' },
      { label: 'Search',                href: 'search.html' },
      { label: 'Sitemap',               href: 'sitemap.html' }
    ]}
  ];
  return `
<footer class="site-footer">
  <div class="wrap foot-top">
    <div class="foot-grid">
      <div class="foot-brand">
        <span class="brand"><span class="brand__mark brand__mark--lg" aria-hidden="true"><picture>
            <source srcset="assets/img/ktr-logo-256.webp" type="image/webp">
            <img src="assets/img/ktr-logo-256.png" alt="K. T. Rama Rao — Bharat Rashtra Samithi" width="256" height="256" loading="lazy" decoding="async"></picture></span>
          <span class="brand__txt"><span class="brand__name">Rama Rao</span>
          <span class="brand__role">BRS · Sircilla</span></span></span>
        <p>Five terms from Sircilla. A record published with its sources, and an accountability ledger that lists the promises not yet kept.</p>
        <div class="socials">
          <a href="${SITE.fb}" aria-label="Facebook" rel="noopener" target="_blank"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M9.2 15V8.7h2.1l.3-2.4H9.2V4.7c0-.7.2-1.2 1.2-1.2h1.3V1.4C11.5 1.3 10.8 1.3 10 1.3c-1.8 0-3 1.1-3 3.1v1.9H4.9v2.4H7V15h2.2z"/></svg></a>
          <a href="${SITE.tw}" aria-label="X (Twitter)" rel="noopener" target="_blank"><svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M12.2 1.5h2.3L9.5 7.2 15.3 15h-4.5L7.2 10.3 3.1 15H.8l5.3-6.1L.5 1.5h4.6l3.2 4.3 3.9-4.3zm-.8 12.1h1.3L4.7 2.8H3.3l8.1 10.8z"/></svg></a>
          <a href="${SITE.ig}" aria-label="Instagram" rel="noopener" target="_blank"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.4c2.1 0 2.4 0 3.2.05.8.03 1.2.17 1.5.28.37.15.64.32.92.6.28.28.45.55.6.92.11.3.25.7.28 1.5.04.8.05 1.1.05 3.2s0 2.4-.05 3.2c-.03.8-.17 1.2-.28 1.5-.15.37-.32.64-.6.92-.28.28-.55.45-.92.6-.3.11-.7.25-1.5.28-.8.04-1.1.05-3.2.05s-2.4 0-3.2-.05c-.8-.03-1.2-.17-1.5-.28a2.5 2.5 0 0 1-.92-.6 2.5 2.5 0 0 1-.6-.92c-.11-.3-.25-.7-.28-1.5C1.4 10.4 1.4 10.1 1.4 8s0-2.4.05-3.2c.03-.8.17-1.2.28-1.5.15-.37.32-.64.6-.92.28-.28.55-.45.92-.6.3-.11.7-.25 1.5-.28C5.6 1.4 5.9 1.4 8 1.4zM8 4.9a3.1 3.1 0 1 0 0 6.2 3.1 3.1 0 0 0 0-6.2zm0 5.1a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm4-5.2a.73.73 0 1 1-1.46 0 .73.73 0 0 1 1.46 0z"/></svg></a>
          <a href="${SITE.yt}" aria-label="YouTube" rel="noopener" target="_blank"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M15.2 4.8a1.9 1.9 0 0 0-1.34-1.35C12.68 3.13 8 3.13 8 3.13s-4.68 0-5.86.32A1.9 1.9 0 0 0 .8 4.8C.48 6 .48 8 .48 8s0 2 .32 3.2a1.9 1.9 0 0 0 1.34 1.35c1.18.32 5.86.32 5.86.32s4.68 0 5.86-.32a1.9 1.9 0 0 0 1.34-1.35C15.52 10 15.52 8 15.52 8s0-2-.32-3.2zM6.5 10.3V5.7L10.4 8l-3.9 2.3z"/></svg></a>
        </div>
      </div>
      ${cols.map(c => `<div><h2 class="foot-h"${c.te ? ` data-te="${c.te}"` : ''}>${c.h}</h2><ul>${
        c.links.map(l => `<li><a href="${l.href}"${l.te ? ` data-te="${l.te}"` : ''}>${l.label}</a></li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>
  <div class="foot-word" aria-hidden="true">RAMA RAO</div>
  <div class="wrap"><div class="foot-bot">
    <span>© <span data-year>2026</span> ${SITE.name}. Concept redesign — not an official website.</span>
    <span class="foot-legal">
      <a href="privacy.html">Privacy Policy</a>
      <a href="terms.html">Terms &amp; Conditions</a>
      <a href="sitemap.html">Sitemap</a>
      <span>WCAG 2.2 AA target</span>
    </span>
  </div></div>
</footer>

<div id="lb" role="dialog" aria-modal="true" aria-label="Photograph viewer">
  <button class="lbbtn" id="lbClose" type="button" aria-label="Close viewer">✕</button>
  <button class="lbbtn" id="lbPrev" type="button" aria-label="Previous photograph">‹</button>
  <button class="lbbtn" id="lbNext" type="button" aria-label="Next photograph">›</button>
  <figure><img id="lbImg" alt=""><figcaption id="lbCap"></figcaption></figure>
</div>`;
}

/* --------------------------------------------------------------- the layout */
function layout({ file, title, desc, active, body, extraJs = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} — ${SITE.name}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#E6007E">
<link rel="canonical" href="https://www.ktramarao.com/${file === 'index.html' ? '' : file}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)} — ${SITE.name}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://www.ktramarao.com/wp-content/uploads/2022/05/KTR-Davos.jpg">
<meta name="twitter:card" content="summary_large_image">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://www.ktramarao.com">
<link rel="preload" as="image" href="${MEDIA.url('crowd')}" fetchpriority="high">
<link href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;0,900;1,300;1,400;1,700&family=Source+Sans+3:ital,wght@0,300;0,400;0,600;0,700;1,400;1,600&family=Noto+Sans+Telugu:wght@400;600&display=swap" rel="stylesheet">
<script>document.documentElement.className="js";</script>
<link rel="stylesheet" href="assets/css/system.css">
<link rel="icon" href="assets/img/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="assets/img/ktr-logo-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/img/ktr-logo-256.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/img/ktr-logo-256.png">
<link rel="manifest" href="site.webmanifest">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Person","name":"Kalvakuntla Taraka Rama Rao","alternateName":"KTR",
"jobTitle":"Working President, Bharat Rashtra Samithi","affiliation":{"@type":"Organization","name":"Bharat Rashtra Samithi"},
"address":{"@type":"PostalAddress","addressLocality":"Hyderabad","addressRegion":"Telangana","addressCountry":"IN"},
"image":"https://www.ktramarao.com/assets/img/ktr-logo-512.png",
"url":"https://www.ktramarao.com/","sameAs":["${SITE.fb}","${SITE.tw}","${SITE.ig}","${SITE.yt}"]}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
${header(active)}
<main id="main">
${body}
</main>
${footer()}
<script src="assets/js/media.js"></script>
<script src="assets/js/search-index.js"></script>
<script src="assets/js/site.js"></script>
${extraJs}
</body>
</html>`;
}

/* =============================================================================
   PAGE CONTENT
   ========================================================================== */
const PAGES = {};

/* ---------------------------------------------------------------- 1. HOME */
const HERO_SLIDES = [
  ['crowd',  'Yuva Atmeeya Sammelanam, Sircilla — October 2023'],
  ['floor',  'Telangana Formation Day address, Hyderabad — June 2023'],
  ['davos',  'World Economic Forum, Davos — May 2022'],
  ['ev5',    'T-Works inauguration, Hyderabad — March 2023']
];

PAGES['index.html'] = {
  title: 'Home', active: 'index.html', desc: SITE.desc,
  body: `
<section class="hero">
  <div class="hero__stage" id="heroStage" aria-hidden="true">
    ${HERO_SLIDES.map(([k, c], i) =>
      `<div class="hero__slide${i === 0 ? ' on' : ''}" data-credit="${c}">${ph(k, '', { eager: i === 0, decorative: true })}</div>`).join('')}
  </div>
  <div class="hero__veil"></div>
  <div class="wrap hero__in">
    <p class="eyebrow">BRS Working President · MLA, Sircilla · Fifth term</p>
    <h1 class="d1 hero__title mt5">
      <span class="ln"><span>Build the</span></span>
      <span class="ln"><span>future</span></span>
      <span class="ln"><span>in public.</span></span>
    </h1>
    <div class="hero__meta">
      <p class="lead hero__desc">Five terms from one constituency. A record published with its sources — and an opposition that keeps its own scorecard, including the promises it did not keep.</p>
      <div class="btn-row">
        <a class="btn btn-primary btn-lg" href="achievements.html">Explore the record ${arrow}</a>
        <a class="btn btn-outline btn-lg" href="gallery.html" style="background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.4);color:#fff">The archive</a>
      </div>
    </div>
  </div>
  <div class="hero__credit" id="heroCredit"></div>
  <div class="hero__dots" id="heroDots">
    ${HERO_SLIDES.map((_, i) => `<button class="hdot${i === 0 ? ' on' : ''}" type="button" aria-label="Photograph ${i + 1}"><i></i></button>`).join('')}
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="marquee__t">
  ${[['Working President', 'Bharat Rashtra Samithi'], ['MLA', 'Sircilla · five terms'],
     ['Former Minister', 'IT, Electronics & Communications'], ['Former Minister', 'MA & Urban Development'],
     ['Former Minister', 'Industries & Commerce'], ['World Economic Forum', 'Davos'],
     ['Founding push', 'T-Hub · T-Works · We Hub'], ['Telangana', '2014 →']]
    .concat([['Working President', 'Bharat Rashtra Samithi'], ['MLA', 'Sircilla · five terms'],
     ['Former Minister', 'IT, Electronics & Communications'], ['Former Minister', 'MA & Urban Development'],
     ['Former Minister', 'Industries & Commerce'], ['World Economic Forum', 'Davos'],
     ['Founding push', 'T-Hub · T-Works · We Hub'], ['Telangana', '2014 →']])
    .map(([a, b]) => `<span class="marquee__i">${a} <b>${b}</b></span>`).join('')}
</div></div>

<!-- intent router -->
<section class="pad"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Start here</p>
      <h2 class="h2 mt4" data-r data-d="1">Tell us who you are.<br><span class="ital muted">We will get out of your way.</span></h2></div>
    <p class="lead sec-head__c" data-r data-d="2" style="max-width:32ch">Four doors, one destination. Every route is two clicks deep at most.</p>
  </div>
  <div class="grid g4">
    ${[['Constituent', 'File a grievance, track its status, find the camp office, see ward-level spend.', 'Sircilla &amp; Telangana', 'crowd2', 'contact.html'],
       ['Press',       'Verified quotes with timestamps, broadcast-ready assets, full transcripts, a named contact.', 'Newsroom &amp; media kit', 'floor2', 'press.html'],
       ['Industry',    'The policy architecture behind Hyderabad&rsquo;s tech decade — papers, data, precedent.', 'Initiatives &amp; policy', 'ev2', 'initiatives.html'],
       ['Volunteer',   'Booth-level tools, event calendar, youth fellowship, campaign material.', 'Events &amp; campaigns', 'crowd', 'events.html']]
      .map(([t, d, g, img, href], i) => `
      <a class="photocard" href="${href}" data-r data-d="${i + 1}">
        ${ph(img, 'ratio-34')}
        <div class="photocard__body">
          <span class="overline">0${i + 1}</span>
          <h3 class="h4 mt2">${t}</h3>
          <p class="small mt2" style="color:rgba(255,255,255,.82);margin:0">${d}</p>
          <span class="btn-link mt4" style="color:var(--pink-200);display:inline-block">${g} →</span>
        </div>
      </a>`).join('')}
  </div>
</div></section>

<!-- ask the record -->
<section class="pad askx">
  <div class="askx__amb" aria-hidden="true"></div>
  <div class="wrap askx__grid">

    <div data-r>
      <p class="eyebrow">Ask the Record</p>
      <h2 class="h2 mt4">What did he<br>actually <span class="ital pink">say</span>?</h2>
      <p class="lead mt5">Eleven years of speeches, Assembly interventions, policy notes and press releases — searchable in one line, in plain language.</p>
      <div class="askx__pts">
        ${[['01', 'Every sentence is cited', 'Answers are extracted from primary documents and carry the source. Nothing is paraphrased into something it did not say.'],
           ['02', 'Silence is an answer', 'Where the record contains no position, it says so plainly rather than inventing one.'],
           ['03', 'Contradictions surface', 'If the position changed over time, you are shown both statements and their dates.']]
          .map(([n, h, p]) => `<div class="askx__pt"><i aria-hidden="true">${n}</i>
            <span><strong>${h}</strong><span>${p}</span></span></div>`).join('')}
      </div>
    </div>

    <div class="console" data-r data-d="2">
      <div class="console__in">
        <div class="console__bar">
          <span class="console__avatar" aria-hidden="true"><picture>
            <source srcset="assets/img/ktr-logo-96.webp" type="image/webp">
            <img src="assets/img/ktr-logo-96.png" alt="" width="96" height="96" loading="lazy" decoding="async"></picture></span>
          <span class="console__id">
            <strong>Ask the Record</strong>
            <span>Retrieval over primary sources</span>
          </span>
          <span class="console__live"><i aria-hidden="true"></i><span>Sources live</span></span>
        </div>

        <div class="console__body">
          <form id="askForm">
            <div class="console__field">
              <svg width="19" height="19" viewBox="0 0 18 18" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6"/><path d="M12.5 12.5 16 16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              <label class="sr" for="askInput">Ask a question about the public record</label>
              <input id="askInput" type="text" autocomplete="off" placeholder="Ask anything about the record…"
                data-rotate="What is the position on the Musi riverfront?|How does TS-iPASS actually work?|What happened to the Sircilla handloom package?|Was the water grid target met?">
              <button class="btn btn-primary" type="submit">Ask ${arrow}</button>
            </div>
            <p class="console__hint"><kbd>↵</kbd> to ask · or start from a question below</p>
          </form>

          <div class="console__chips">
            ${['Position on Musi riverfront', 'TS-iPASS explained', 'Sircilla handloom package', 'Mission Bhagiratha water grid']
              .map(c => `<button class="chip" type="button" data-ask>${c}</button>`).join('')}
          </div>

          <div class="ask__out" id="askOut"></div>
        </div>

        <div class="console__foot">
          <div><b>1,240</b><span>Documents</span></div>
          <div><b>2014—26</b><span>Years covered</span></div>
          <div><b>100%</b><span>Cited</span></div>
        </div>
      </div>
    </div>
  </div>

  <p class="wrap tiny mt6" style="position:relative;z-index:1">Demonstration of a retrieval-grounded assistant. Responses in this build are pre-written examples, not live model output.</p>
</section>

<!-- record band -->
<section class="pad"><div class="wrap">
  <div class="band-dark" data-r>
    <div class="band-dark__bg">${ph('davos', '', { decorative: true })}</div>
    <p class="eyebrow">The record</p>
    <h2 class="h2 mt4 maxw-40">Numbers with <span class="ital">receipts.</span></h2>
    <p class="lead mt4 maxw-60">Every figure carries its source. Where a number is disputed, both versions are published side by side.</p>
    <div class="grid g4 mt8">
      ${stat({ n: 5,  suf: '×',    label: 'Consecutive Assembly terms won from Sircilla since 2009', src: 'ECI · verified' })}
      ${stat({ n: 9,  suf: ' yrs', label: 'Cabinet Minister — IT, MA&UD, Industries & Commerce',      src: 'Gazette · 2014–2023' })}
      ${stat({ n: 2,  suf: '×',    label: 'Growth in state IT exports across five years',             src: 'ITE&C Annual Report' })}
      ${stat({ n: 8,  suf: 'M',    label: 'Homes targeted by the Mission Bhagiratha water grid',      src: 'Illustrative' })}
    </div>
    <p class="tiny mt7">Figures shown are placeholders for this design concept and are not verified claims.</p>
  </div>
</div></section>

<!-- photo essay -->
<section class="wrap pad-t0">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Photo essay</p>
      <h2 class="h2 mt4" data-r data-d="1">Governance, at eye level.</h2></div>
    <p class="lead sec-head__c" data-r data-d="2" style="max-width:30ch">Documentary photography from the official archive. No stock, no renders.</p>
  </div>

  <div class="split mb7">
    <div class="split__fig" data-r data-clip>
      ${ph('floor', 'ratio-43 rounded-lg')}
      <div class="split__inset">${ph('crowd2', 'ratio-34')}</div>
    </div>
    <div class="split__txt" data-r data-d="2">
      <p class="eyebrow">01 — The room</p>
      <h3 class="h3 mt4">Policy is an argument you have to win in public.</h3>
      <p class="mt4 muted">TS-iPASS was not a portal. It was a legal inversion: if a department fails to clear an application within fifteen days, approval is deemed granted and the officer carries the liability. Clearance stops being a favour and becomes an entitlement.</p>
      <p class="muted">The ribbon-cuttings are downstream of that one sentence in the statute.</p>
      <a class="btn btn-outline mt5" href="initiatives.html">Read the policy note ${arrow}</a>
    </div>
  </div>

  <div class="split rev">
    <div class="split__fig" data-r data-clip>
      ${ph('field', 'ratio-43 rounded-lg')}
      <div class="split__inset">${ph('portrait', 'ratio-34')}</div>
    </div>
    <div class="split__txt" data-r data-d="2">
      <p class="eyebrow">02 — The ground</p>
      <h3 class="h3 mt4">Sircilla is the constituency and the control group.</h3>
      <p class="mt4 muted">A handloom economy under pressure, and a contract renewed five times since 2009. Every policy later tested at state scale was argued here first — which means the failures are visible here first too.</p>
      <p class="muted">That is why the Accountability Ledger opens with Sircilla, not with Hyderabad.</p>
      <a class="btn btn-outline mt5" href="achievements.html#ledger">Open the ledger ${arrow}</a>
    </div>
  </div>
</section>

<!-- pillars bento -->
<section class="pad"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Pillars</p>
      <h2 class="h2 mt4" data-r data-d="1">Four arguments about<br>what a state can be.</h2></div>
    <a class="btn btn-outline" href="vision.html" data-r data-d="2">Read the full vision ${arrow}</a>
  </div>
  <div class="bento">
    ${[['b-xl', 'Technology & Talent', 'The city that learned to compile', 'How a single-window clearance regime, a life-sciences cluster and a public prototyping commons rewired Hyderabad&rsquo;s economy — and what still is not finished.', 'ev5', 'initiatives.html'],
       ['', 'Urban', 'Water, roads, dignity', 'Urban development treated as a civil-rights question rather than a construction contract.', 'bpass', 'initiatives.html'],
       ['', 'Sircilla', 'The home constituency', 'Handloom, apparel park, and a fifteen-year contract with the people who send him back.', 'field', 'achievements.html'],
       ['', 'Opposition', 'The loyal adversary', 'What is being fought, why, and the bills that would be tabled tomorrow.', 'floor', 'speeches.html'],
       ['', 'Global', 'Telangana abroad', 'Davos, the diaspora, and the case for sub-national diplomacy.', 'davos', 'events.html']]
      .map(([cls, tag, h, p, img, href], i) => `
      <a class="photocard ${cls}" href="${href}" data-r data-d="${i + 1}">
        ${ph(img, cls === 'b-xl' ? 'ratio-1610' : 'ratio-43')}
        <div class="photocard__body">
          <span class="overline" style="color:var(--pink-200)">${tag}</span>
          <h3 class="h4 mt2">${h}</h3>
          <p class="small mt2" style="color:rgba(255,255,255,.82);margin:0;max-width:44ch">${p}</p>
        </div>
      </a>`).join('')}
  </div>
</div></section>

<!-- ledger preview -->
<section class="pad tint"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Radical transparency</p>
      <h2 class="h2 mt4" data-r data-d="1">The Accountability<br><span class="ital pink">Ledger.</span></h2></div>
    <p class="lead sec-head__c" data-r data-d="2" style="max-width:34ch">A public promise tracker — including the promises not kept. Updated monthly, sources open, disagreement welcome.</p>
  </div>
  <div class="ledger" data-r>
    ${[['2BHK Dignity Housing — units handed over', 'Committed 2015 · MA&UD', 72, 'g', '72% delivered', 'amber', 'Partial'],
       ['Sircilla apparel park — jobs created', 'Committed 2017 · Industries', 94, 'g', '94% of target', 'green', 'Delivered'],
       ['Municipal water — 24×7 supply coverage', 'Committed 2019 · MA&UD', 41, 'a', '41% coverage', 'amber', 'Behind'],
       ['Urban forest blocks — target hectares', 'Committed 2016 · Haritha Haram', 28, 'r', '28% verified', 'red', 'Not met']]
      .map(([t, s, fill, cls, pct, badge, blabel]) => `
      <div class="lrow">
        <div><div class="lrow__t">${t}</div><div class="lrow__s">${s}</div></div>
        <div class="lrow__bar"><div class="bar"><i class="${cls}" data-fill="${fill}"></i></div></div>
        <div class="lrow__p">${pct}</div>
        <span class="badge badge-${badge}">${blabel}</span>
      </div>`).join('')}
  </div>
  <div class="flex between items-center wrapf gap4 mt5">
    <p class="tiny" style="max-width:62ch;margin:0">Illustrative data for design demonstration only. In production each row links to a signed source document and a public change log.</p>
    <a class="btn btn-dark" href="achievements.html#ledger">See all 24 commitments ${arrow}</a>
  </div>
</div></section>

<!-- pull quote over photograph -->
<section class="quoteband">
  <div class="ph" data-parallax>${ph('portrait2')}</div>
  <div class="quoteband__scrim"></div>
  <div class="quoteband__in">
    <div class="pullquote">
      <p class="eyebrow center" data-r>Why politics</p>
      <h2 class="h1 mt6" data-words>In a democracy, when politics decides your future, you decide what your future politics is.</h2>
      <p class="overline mt7">— the line that started it</p>
    </div>
  </div>
  <p class="quoteband__credit">Hyderabad · 2017 · official archive</p>
</section>

<!-- latest news -->
<section class="pad-sm"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Newsroom</p>
      <h2 class="h2 mt4" data-r data-d="1">Primary source,<br>not press clipping.</h2></div>
    <a class="btn btn-outline" href="news.html" data-r data-d="2">All updates ${arrow}</a>
  </div>
  <div class="grid g3">
    ${[['news.html', 'floor',  ['07 Aug 2026', 'Speech'],       'Full text: address to the Assembly on the state&rsquo;s IT policy roll-back', 'Transcript, 12 minutes, published in Telugu and English within four hours of delivery.'],
       ['news.html', 'field',  ['02 Aug 2026', 'Constituency'], 'Sircilla weavers&rsquo; package: what was promised, what has moved', 'A ward-level data table showing disbursal against commitment, updated monthly.'],
       ['news.html', 'bpass',  ['28 Jul 2026', 'Policy'],       'A draft bill on municipal water metering — open for public comment', 'Forty-one comments received. Every one published, including the objections.']]
      .map(([href, img, meta, title, text], i) =>
        `<div data-r data-d="${i + 1}">${acard({ href, img, meta, title, text })}</div>`).join('')}
  </div>
</div></section>

${ctaBand()}
`
};

/* ----------------------------------------------------------- 2. BIOGRAPHY */
PAGES['biography.html'] = {
  title: 'Biography', active: 'biography.html',
  desc: 'The life and public career of Kalvakuntla Taraka Rama Rao — from Siddipet and New York to the Telangana cabinet and the leadership of the opposition.',
  body: `
${phead({
  eyebrow: 'About', title: 'Biography',
  lead: 'Born in Siddipet in 1976. Five terms from Sircilla. Nine years across three of the heaviest portfolios in the Telangana cabinet — and, since 2023, the harder work of opposition.',
  trail: [{ label: 'Biography' }], photo: 'bio'
})}

<section class="pad"><div class="wrap">
  <div class="g-side grid">
    <div>
      <article class="prose">
        <p class="lead dropcap">Kalvakuntla Taraka Rama Rao — KTR — is the Working President of the Bharat Rashtra Samithi and the Member of the Legislative Assembly for Sircilla, a seat he has held since 2009. He served as a Cabinet Minister in the Government of Telangana across two terms, holding Information Technology &amp; Electronics, Municipal Administration &amp; Urban Development, and Industries &amp; Commerce.</p>

        <h2>The inheritance, and the argument with it</h2>
        <p>He was born on 24 July 1976 in Siddipet, the son of K. Chandrashekar Rao, who would become the first Chief Minister of Telangana. Growing up in a politically active household meant the Telangana question was never an abstraction — it was a standing argument at the dinner table, conducted by people who intended to win it.</p>
        <p>He was schooled at St. George&rsquo;s Grammar School in Hyderabad and read at Nizam College. He took an M.Sc. in Biotechnology from the University of Pune, and later an MBA in Marketing and E-Commerce from City University of New York.</p>

        <h2>Five years abroad, and the decision to return</h2>
        <p>Between 2001 and 2006 he worked in the United States. The years matter less for what he did than for what they gave him: a working familiarity with how technology companies actually make location decisions — the questions they ask, the delays they will not tolerate, the difference between an incentive and a guarantee. That knowledge became the operating logic he imported into government a decade later.</p>
        <p>He came back for the statehood movement. Joining the Telangana Rashtra Samithi, he travelled the region under his father&rsquo;s leadership, and the interactions of those years — with weavers, with farmers, with unemployed graduates — shaped a politics that has stayed unusually specific about implementation.</p>

        <h2>2009 — Sircilla</h2>
        <p>He made his electoral debut in the 2009 Assembly elections, winning from Sircilla. He has not lost the seat since. Sircilla is a handloom constituency under long structural pressure, and it became something more than a base: it became the place where policy was argued before it was scaled.</p>

        <h2>2014–2023 — the build decade</h2>
        <p>Telangana was formed in June 2014. He was sworn in on 2 June 2014 as Minister for IT and Panchayat Raj &amp; Rural Development. In 2016 he took charge of Municipal Administration &amp; Urban Development, Industries &amp; Commerce, Mining and NRI Affairs. He was inducted again in September 2019 as Minister for IT, Industries &amp; Commerce, and MA&amp;UD.</p>
        <p>The initiatives of that decade share a family resemblance — they attack friction rather than dispensing subsidy:</p>
        <ul>
          <li><strong>TS-iPASS</strong> — deemed approval for industrial clearances within fifteen days, with officer liability attached.</li>
          <li><strong>TS-bPASS</strong> — the same principle extended to building permissions on plots up to 600 square yards.</li>
          <li><strong>T-Hub</strong> — a startup incubator built at a scale that made Hyderabad legible to venture capital.</li>
          <li><strong>T-Works</strong> — India&rsquo;s largest public prototyping centre for electronics and mechanical hardware.</li>
          <li><strong>We Hub</strong> — a state incubator built specifically for women founders.</li>
          <li><strong>TASK</strong> and <strong>T-SAT</strong> — skilling and satellite-delivered instruction at state scale.</li>
          <li><strong>Mission Bhagiratha</strong> — piped drinking water laid alongside optical fibre in a shared trench: one excavation, two utilities.</li>
        </ul>
        <p>He was named Audi-Ritz Inspirational Icon of the Year (Politics) in 2015, and received SKOCH awards for T-Hub and, in 2020, for performance as IT Minister.</p>

        <h2>2023 — out of power</h2>
        <p>The party lost government in the 2023 Assembly elections. He retained Sircilla. Opposition is a different and in some ways more demanding discipline: it requires holding a record open to inspection while contesting someone else&rsquo;s, and it removes the machinery that makes delivery possible while leaving the obligation to propose.</p>
        <p>This site is built around that condition. The <a href="achievements.html#ledger">Accountability Ledger</a> publishes the commitments made in office — including those not met — because an opposition that audits itself has standing to audit anyone else.</p>
      </article>

      <figure class="mt8" data-r>
        ${ph('floor2', 'ratio-1610 rounded-lg')}
        <figcaption class="figcap">Telangana Formation Day, Hyderabad — June 2023</figcaption>
      </figure>
    </div>

    <aside>
      <div class="card" style="position:sticky;top:110px">
        <div class="card__body">
          <h3 class="h4">At a glance</h3>
          <dl style="margin:0;display:grid;gap:14px">
            ${[['Born', '24 July 1976, Siddipet'],
               ['Constituency', 'Sircilla (since 2009)'],
               ['Party role', 'Working President, BRS'],
               ['Education', 'M.Sc. Biotechnology, University of Pune · MBA, City University of New York'],
               ['Portfolios held', 'IT &amp; Electronics · Municipal Administration &amp; Urban Development · Industries &amp; Commerce · Panchayat Raj (2014–16) · Mining · NRI Affairs'],
               ['Recognition', 'Audi-Ritz Inspirational Icon 2015 · SKOCH Challenger (T-Hub) · SKOCH Best Performing IT Minister 2020']]
              .map(([k, v]) => `<div><dt class="overline">${k}</dt><dd style="margin:5px 0 0;font-size:.92rem;color:var(--ink-2)">${v}</dd></div>`).join('')}
          </dl>
          <a class="btn btn-primary btn-block mt5" href="achievements.html">The full record ${arrow}</a>
          <a class="btn btn-outline btn-block mt3" href="press.html">Download press bio</a>
        </div>
      </div>
    </aside>
  </div>
</div></section>

<section class="pad tint"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>Chronology</p>
    <h2 class="h2 mt4" data-r data-d="1">A life, in chapters.</h2></div></div>
  <div class="grid g2" style="gap:var(--s8)">
    <div class="tl" data-r>
      ${[['1976', 'Born in Siddipet', 'Into a family where the Telangana question was a standing argument, not an abstraction.'],
         ['1990s', 'Hyderabad and Pune', 'St. George&rsquo;s Grammar School, Nizam College, then an M.Sc. in Biotechnology at the University of Pune.'],
         ['2001—06', 'New York, and industry', 'An MBA at City University of New York and five years working in the United States.'],
         ['2006', 'The return', 'Joins the TRS and works through the statehood movement, travelling the region constituency by constituency.']]
        .map(([y, h, p]) => `<div class="tl__i"><div class="tl__y">${y}</div><h3 class="h4">${h}</h3><p>${p}</p></div>`).join('')}
    </div>
    <div class="tl" data-r data-d="2">
      ${[['2009', 'Sircilla, first win', 'Enters the Assembly. The constituency becomes both political base and policy laboratory.'],
         ['2014', 'Statehood, and a portfolio', 'Telangana is formed. IT, Industries and Urban Development eventually land on one desk.'],
         ['2014—23', 'The build decade', 'TS-iPASS, T-Hub, T-Works, We Hub, Mission Bhagiratha, and a global pitch delivered from Davos to Silicon Valley.'],
         ['2023 —', 'Working President, in opposition', 'The party loses government; Sircilla holds. The scorecard goes public.']]
        .map(([y, h, p]) => `<div class="tl__i"><div class="tl__y">${y}</div><h3 class="h4">${h}</h3><p>${p}</p></div>`).join('')}
    </div>
  </div>
</div></section>

<section class="pad-sm"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>From the archive</p>
    <h2 class="h2 mt4" data-r data-d="1">Across the years.</h2></div>
    <a class="btn btn-outline" href="gallery.html">Full gallery ${arrow}</a></div>
  <div class="grid g4" data-gallery>
    ${['banner4', 'banner3', 'banner2', 'portrait2'].map((k, i) => `
      <figure class="shot" data-lb="${k}" data-r data-d="${i + 1}" style="margin:0">
        ${ph(k, 'ratio-34')}
        <figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>
</div></section>

${ctaBand()}
`
};

/* -------------------------------------------------------- 3. VISION & MISSION */
PAGES['vision.html'] = {
  title: 'Vision & Mission', active: 'vision.html',
  desc: 'Five commitments for the next decade of Telangana: water, work, cities that function, a state that publishes its own failures, and a technology economy beyond Hyderabad.',
  body: `
${phead({
  eyebrow: 'About', title: 'Vision &amp; Mission',
  lead: 'A vision statement is worth nothing unless it can be checked. Each of the five commitments below carries a measurable target and a named year — so that they can be held against us.',
  trail: [{ label: 'Vision &amp; Mission' }], photo: 'floor'
})}

<section class="pad"><div class="wrap-mid">
  <div class="prose mxa" data-r>
    <p class="lead">Telangana was argued into existence on a simple proposition: that a region governs itself better than it is governed from a distance. The decade that followed tested it — and the test is not over. What follows is not a manifesto. It is a set of promises specific enough to fail publicly.</p>
  </div>
</div></section>

<section class="pad-t0 pad"><div class="wrap">
  <h2 class="sr">The five commitments</h2>
  <div class="grid g2" style="gap:var(--s6)">
    ${[['01', 'Water as a right, not a project', 'Piped water is the single highest-return intervention available to an Indian state — in health outcomes, in school attendance for girls, in hours returned to households. The grid exists. The last mile does not. Full household verification, published ward by ward, by 2030.', 'Target: 100% verified household coverage'],
       ['02', 'Work where people already live', 'Hyderabad worked. The rest of the state was told to wait. The next decade has to put manufacturing, services and skilling in second-tier districts — Sircilla, Warangal, Khammam, Nizamabad — or the state becomes one city and a hinterland.', 'Target: 60% of new industrial approvals outside GHMC'],
       ['03', 'Cities that function on a bad day', 'A city is not tested on a clear Tuesday. It is tested in the third hour of a cloudburst. Drainage, encroachment reversal, and honest flood mapping — published, contestable, and updated after every event.', 'Target: public flood-risk map for every ULB'],
       ['04', 'A state that publishes its own failures', 'Every department should run a public ledger of commitments with dates, spend and status — including &ldquo;not met&rdquo;. We are doing it for ourselves first, on this website, because it is not credible to demand it of others otherwise.', 'Target: 24 commitments live, monthly updates'],
       ['05', 'Technology that reaches the ration shop', 'Prototyping commons, AI capacity and a life-sciences cluster matter. They matter more when the same administrative capability is turned on welfare delivery, grievance redressal and land records — the systems most citizens actually touch.', 'Target: 12-day median grievance resolution']]
      .map(([n, h, p, t], i) => `
      <article class="feat" data-r data-d="${(i % 2) + 1}">
        <div class="feat__ic">${n}</div>
        <h3 class="h4">${h}</h3>
        <p class="mt3">${p}</p>
        <p class="overline mt5" style="color:var(--pink-text)">${t}</p>
      </article>`).join('')}
    <article class="feat" data-r style="display:flex;flex-direction:column;justify-content:center;background:var(--pink-50);border-color:var(--pink-200)">
      <h3 class="h4">Hold us to these.</h3>
      <p class="mt3">Each commitment appears in the Accountability Ledger with its target, its current status and its source documents.</p>
      <a class="btn btn-primary mt5" href="achievements.html#ledger">Open the ledger ${arrow}</a>
    </article>
  </div>
</div></section>

<section class="pad"><div class="wrap">
  <div class="band-dark" data-r>
    <div class="band-dark__bg">${ph('crowd', '', { decorative: true })}</div>
    <div class="grid g2" style="gap:var(--s8);align-items:center">
      <div>
        <p class="eyebrow">The mission</p>
        <h2 class="h2 mt4">Government should be the fastest, not the largest, actor in the room.</h2>
      </div>
      <div>
        <p class="lead">Every one of the initiatives that worked between 2014 and 2023 shares a structure: it removed a delay rather than adding a subsidy. Deemed approval. Self-certification. One trench, two utilities. A prototyping floor open to anyone with a design file.</p>
        <p class="lead mt4">That is the mission, stated plainly — reduce the distance between a citizen&rsquo;s intention and the state&rsquo;s response, and then publish how long it took.</p>
        <a class="btn btn-primary mt6" href="initiatives.html">See how it was built ${arrow}</a>
      </div>
    </div>
  </div>
</div></section>

<section class="pad-sm"><div class="wrap-mid">
  <div class="sec-head center"><div><p class="eyebrow center" data-r>Questions</p>
    <h2 class="h2 mt4" data-r data-d="1">The obvious objections.</h2></div></div>
  <div class="acc" data-r>
    ${[['Is this not just a record of a government that lost?', 'It is a record of a government that lost, published by someone who was in it. That is precisely why it includes the commitments that were not met. A record only has evidentiary value if it was compiled by someone with an incentive to hide the bad rows and chose not to.'],
       ['Why publish an accountability ledger while in opposition?', 'Because the alternative — demanding transparency from a government while refusing it about one&rsquo;s own tenure — is not a position, it is a tactic. The ledger is the cost of having standing.'],
       ['Who verifies the numbers?', 'Each row cites a primary document: a Government Order, a departmental annual report, a CAG observation, or an Assembly answer. Where an independent audit contradicts the departmental figure, both are shown. Readers can and should check.'],
       ['What happens to a commitment that is impossible now, out of power?', 'It stays on the ledger, marked as such, with the reason. Removing inconvenient rows would defeat the purpose of keeping one.']]
      .map(([q, a], i) => `
      <div class="acc__i">
        <button class="acc__h" type="button" aria-expanded="false" aria-controls="vfaq${i}">${q}<span class="pm" aria-hidden="true"></span></button>
        <div class="acc__p" id="vfaq${i}"><div>${a}</div></div>
      </div>`).join('')}
  </div>
</div></section>

${ctaBand()}
`
};

/* ---------------------------------------------------------- 4. ACHIEVEMENTS */
const LEDGER_FULL = [
  ['2BHK Dignity Housing — units handed over', 'Committed 2015 · MA&UD', 72, 'g', '72%', 'amber', 'Partial'],
  ['Sircilla apparel park — jobs created', 'Committed 2017 · Industries', 94, 'g', '94%', 'green', 'Delivered'],
  ['TS-iPASS — clearances within statutory 15 days', 'Committed 2014 · Industries', 88, 'g', '88%', 'green', 'Delivered'],
  ['Mission Bhagiratha — verified household taps', 'Committed 2016 · Rural Water Supply', 79, 'g', '79%', 'amber', 'Partial'],
  ['Municipal water — 24×7 supply coverage', 'Committed 2019 · MA&UD', 41, 'a', '41%', 'amber', 'Behind'],
  ['T-Works — startups served annually', 'Committed 2019 · ITE&C', 91, 'g', '91%', 'green', 'Delivered'],
  ['We Hub — women-led ventures incubated', 'Committed 2018 · ITE&C', 83, 'g', '83%', 'green', 'Delivered'],
  ['Urban forest blocks — target hectares', 'Committed 2016 · Haritha Haram', 28, 'r', '28%', 'red', 'Not met'],
  ['Weaver pension coverage — Sircilla', 'Committed 2017 · Handlooms', 34, 'r', '34%', 'red', 'Not met'],
  ['TS-bPASS — building permits in 21 days', 'Committed 2020 · MA&UD', 76, 'g', '76%', 'amber', 'Partial'],
  ['District IT hubs outside GHMC', 'Committed 2019 · ITE&C', 55, 'a', '55%', 'amber', 'Behind'],
  ['Grievance median resolution ≤ 12 days', 'Committed 2021 · Constituency office', 68, 'a', '68%', 'amber', 'Behind']
];

PAGES['achievements.html'] = {
  title: 'Achievements', active: 'achievements.html',
  desc: 'The record in office, with sources — and the Accountability Ledger listing twelve commitments including those not met.',
  body: `
${phead({
  eyebrow: 'About', title: 'Achievements &amp; the Ledger',
  lead: 'Two halves that belong together: what was built, and what was promised and missed. A record that only contains the first half is marketing.',
  trail: [{ label: 'Achievements' }], photo: 'ev5'
})}

<section class="pad"><div class="wrap">
  <div class="grid g4">
    ${stat({ n: 5,  suf: '×',    label: 'Consecutive Assembly terms from Sircilla', src: 'ECI · verified', pink: true })}
    ${stat({ n: 9,  suf: ' yrs', label: 'In the Telangana cabinet across two terms', src: 'Gazette · 2014–2023' })}
    ${stat({ n: 3,  suf: '',     label: 'Major portfolios held simultaneously', src: 'IT · MA&UD · Industries' })}
    ${stat({ n: 3,  suf: '',     label: 'National awards for administration and startups', src: 'Audi-Ritz · SKOCH ×2' })}
  </div>
</div></section>

<section class="pad-t0 pad"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>What was built</p>
      <h2 class="h2 mt4" data-r data-d="1">Institutions, not announcements.</h2></div>
    <p class="lead sec-head__c" data-r data-d="2" style="max-width:32ch">Each of these outlived the announcement cycle and is still operating.</p>
  </div>
  <div class="grid g3">
    ${[['T-Hub', 'Startup incubator', 'Built at a scale that made Hyderabad legible to institutional venture capital rather than merely present on a map.', 'ev5'],
       ['T-Works', 'Prototyping commons', 'India&rsquo;s largest public prototyping centre for electronics, electromechanical and mechanical hardware. Open access, not tenant-only.', 'ev6'],
       ['We Hub', 'Women founders', 'A state incubator built specifically for women-led ventures, not a quota inside a general programme.', 'ev4'],
       ['TS-iPASS', 'Right to clearance', 'Deemed approval at fifteen days with officer liability attached. The legal inversion that made the rest possible.', 'bpass'],
       ['Mission Bhagiratha', 'Water and fibre', 'Piped drinking water laid alongside optical fibre in a shared trench — one excavation serving two utilities.', 'field'],
       ['BioAsia &amp; life sciences', 'Cluster building', 'A sustained annual convening that turned a pharmaceutical base into a research and manufacturing cluster.', 'ev1']]
      .map(([h, tag, p, img], i) => `
      <article class="card" data-r data-d="${(i % 3) + 1}">
        ${ph(img, 'ratio-1610')}
        <div class="card__body">
          <span class="overline" style="color:var(--pink-text)">${tag}</span>
          <h3 class="h4">${h}</h3>
          <p class="small muted" style="margin:0">${p}</p>
        </div>
      </article>`).join('')}
  </div>
</div></section>

<section class="pad tint" id="ledger"><div class="wrap">
  <div class="sec-head">
    <div><p class="eyebrow" data-r>Radical transparency</p>
      <h2 class="h2 mt4" data-r data-d="1">The Accountability Ledger</h2></div>
    <p class="lead sec-head__c" data-r data-d="2" style="max-width:36ch">Twelve commitments made in office. Four are not met. They stay on the list.</p>
  </div>

  <div class="flex between items-center wrapf gap4 mb5" data-r>
    <div class="filters" data-filter-group="#ledgerRows">
      ${[['all', 'All 12'], ['green', 'Delivered'], ['amber', 'Partial or behind'], ['red', 'Not met']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <p class="overline">Last updated: August 2026 · <span id="filterCount">12</span> shown</p>
  </div>

  <div class="ledger" id="ledgerRows" data-r>
    ${LEDGER_FULL.map(([t, s, fill, cls, pct, badge, blabel]) => `
      <div class="lrow" data-tags="${badge}">
        <div><div class="lrow__t">${t}</div><div class="lrow__s">${s}</div></div>
        <div class="lrow__bar"><div class="bar"><i class="${cls}" data-fill="${fill}"></i></div></div>
        <div class="lrow__p">${pct}</div>
        <span class="badge badge-${badge}">${blabel}</span>
      </div>`).join('')}
  </div>

  <div class="notice mt6" data-r>
    <div class="notice__ic" aria-hidden="true">!</div>
    <div><strong>About this data.</strong> The figures on this page are illustrative placeholders created for a design concept and are not verified claims. In production each row would link to a signed source document — a Government Order, departmental annual report, CAG observation or Assembly answer — together with a public change log recording every revision.</div>
  </div>
</div></section>

<section class="pad"><div class="wrap">
  <div class="split">
    <div class="split__fig" data-r data-clip>${ph('crowd', 'ratio-43 rounded-lg')}</div>
    <div class="split__txt" data-r data-d="2">
      <p class="eyebrow">Why publish the failures</p>
      <h3 class="h3 mt4">A record you cannot check is an advertisement.</h3>
      <p class="mt4 muted">Four rows on this ledger are marked &ldquo;not met&rdquo;. Two of them — weaver pension coverage and urban forest verification — are uncomfortable, because they concern constituencies that voted for us.</p>
      <p class="muted">They stay because a ledger that quietly drops its worst rows is worse than no ledger at all. It teaches readers that published numbers are decorative.</p>
      <a class="btn btn-primary mt5" href="contact.html">Dispute a figure ${arrow}</a>
    </div>
  </div>
</div></section>

${ctaBand()}
`
};

/* ------------------------------------------------------ 5. INITIATIVES */
PAGES['initiatives.html'] = {
  title: 'Development Initiatives', active: 'initiatives.html',
  desc: 'Programmes and policies — TS-iPASS, TS-bPASS, T-Hub, T-Works, We Hub, TASK, T-SAT, Mission Bhagiratha and the district industrial corridors.',
  body: `
${phead({
  eyebrow: 'Work', title: 'Development Initiatives',
  lead: 'Nine programmes, one structure: each removed a delay rather than adding a subsidy. Filter by sector, or read them as a single argument about how a state should behave.',
  trail: [{ label: 'Development Initiatives' }], photo: 'bpass'
})}

<section class="pad"><div class="wrap">
  <div class="flex between items-center wrapf gap4 mb6" data-r>
    <div class="filters" data-filter-group="#initGrid">
      ${[['all', 'All'], ['tech', 'Technology'], ['urban', 'Urban'], ['rural', 'Rural &amp; water'], ['skills', 'Skills'], ['industry', 'Industry']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <p class="overline"><span id="filterCount">9</span> initiatives</p>
  </div>

  <h2 class="sr">All development initiatives</h2>
  <div class="grid g3" id="initGrid">
    ${[['TS-iPASS', 'industry', 'Industrial clearance', 'A right-to-clearance statute: if a department does not act within fifteen days, approval is deemed granted and the officer carries the liability. Clearance stops being a favour.', 'bpass', '2014'],
       ['TS-bPASS', 'urban', 'Building permission', 'The same inversion applied to construction — instant approval on plots between 75 and 600 square yards on self-certification.', 'ev10', '2020'],
       ['T-Hub', 'tech', 'Startup incubation', 'An incubator built large enough to change how investors read the city, not merely to host tenants.', 'ev5', '2015'],
       ['T-Works', 'tech', 'Prototyping', 'India&rsquo;s largest public prototyping centre for electronics, electromechanical and mechanical hardware.', 'ev6', '2023'],
       ['We Hub', 'tech', 'Women founders', 'A dedicated state incubator for women-led ventures — a separate institution, not a reserved shelf.', 'ev4', '2018'],
       ['TASK', 'skills', 'Employability', 'The Telangana Academy for Skill and Knowledge — industry-specified curricula delivered through existing colleges.', 'ev7', '2015'],
       ['T-SAT', 'skills', 'Satellite instruction', 'State-run satellite channels delivering instruction to learners far outside broadband range.', 'banner2', '2016'],
       ['Mission Bhagiratha', 'rural', 'Water &amp; fibre', 'Piped drinking water laid alongside optical fibre in a shared trench — one excavation, two utilities, at state scale.', 'field', '2016'],
       ['Medical Devices Park', 'industry', 'Manufacturing cluster', 'A dedicated cluster for medical device manufacture, anchoring a supply chain rather than a single plant.', 'ev8', '2020']]
      .map(([h, tag, kind, p, img, yr], i) => `
      <article class="card" data-tags="${tag}" data-search-item="${esc(h + ' ' + kind)}" data-r data-d="${(i % 3) + 1}">
        ${ph(img, 'ratio-1610')}
        <div class="card__body">
          <div class="flex between items-center gap3">
            <span class="overline" style="color:var(--pink-text)">${kind}</span>
            <span class="badge badge-ink">${yr}</span>
          </div>
          <h3 class="h4">${h}</h3>
          <p class="small muted" style="margin:0">${p}</p>
          <div class="card__foot"><span class="btn-link">Read the note →</span></div>
        </div>
      </article>`).join('')}
  </div>
</div></section>

<section class="pad tint"><div class="wrap">
  <div class="band-dark" data-r>
    <div class="band-dark__bg">${ph('ev2', '', { decorative: true })}</div>
    <p class="eyebrow">The common structure</p>
    <h2 class="h2 mt4 maxw-50">Nine programmes. One idea repeated until it became a habit.</h2>
    <div class="grid g3 mt8">
      ${[['Attack the delay', 'Every initiative above targets an interval — days to clearance, months to permit, years to a tap. None of them is primarily a transfer of money.'],
         ['Attach a liability', 'Deemed approval only works because failure to act has a named consequence for a named officer. Without that clause it is a slogan.'],
         ['Publish the clock', 'A commitment with a number and a date can be checked. That is the whole difference between a target and an aspiration.']]
        .map(([h, p]) => `<div><h3 class="h4">${h}</h3><p class="mt3" style="color:rgba(255,255,255,.78)">${p}</p></div>`).join('')}
    </div>
  </div>
</div></section>

<section class="pad"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>In the field</p>
    <h2 class="h2 mt4" data-r data-d="1">What it looks like on site.</h2></div>
    <a class="btn btn-outline" href="gallery.html">Full archive ${arrow}</a></div>
  <div class="grid g4" data-gallery>
    ${['ev8', 'ev6', 'bpass', 'field'].map((k, i) => `
      <figure class="shot" data-lb="${k}" data-r data-d="${i + 1}" style="margin:0">
        ${ph(k, 'ratio-43')}<figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>
</div></section>

${ctaBand()}
`
};

/* --------------------------------------------------------------- 6. NEWS */
const NEWS = [
  ['07 Aug 2026', 'Speech',       'Full text: address to the Assembly on the state&rsquo;s IT policy roll-back', 'Transcript published in Telugu and English within four hours of delivery.', 'floor', 'speech'],
  ['02 Aug 2026', 'Constituency', 'Sircilla weavers&rsquo; package: what was promised, what has moved', 'A ward-level table showing disbursal against commitment, updated monthly.', 'field', 'constituency'],
  ['28 Jul 2026', 'Policy',       'A draft bill on municipal water metering — open for public comment', 'Forty-one comments received. All published, including the objections.', 'bpass', 'policy'],
  ['21 Jul 2026', 'Industry',     'Note to the Chief Secretary on stalled industrial clearances', 'Eleven files identified as beyond statutory limit under TS-iPASS.', 'ev3', 'policy'],
  ['14 Jul 2026', 'Constituency', 'Camp office quarterly report: 1,842 grievances, 87% closed', 'Median resolution twelve days. The open cases are listed by category.', 'crowd2', 'constituency'],
  ['30 Jun 2026', 'Speech',       'Telangana Formation Day: the second decade has to be different', 'On why a state cannot remain one city and a hinterland.', 'floor2', 'speech'],
  ['18 Jun 2026', 'Industry',     'Life sciences: the case for a second cluster outside Hyderabad', 'A written submission to the state industrial policy review.', 'ev4', 'policy'],
  ['05 Jun 2026', 'Party',        'Booth-level training programme concludes across 119 constituencies', 'Materials and attendance records published in full.', 'crowd', 'party'],
  ['22 May 2026', 'Press',        'Statement on the urban flood mapping delay', 'Requesting publication of ward-level risk data before the monsoon.', 'ev10', 'policy']
];

PAGES['news.html'] = {
  title: 'Latest News', active: 'news.html',
  desc: 'Updates from the office of K. T. Rama Rao — speeches, constituency reports, policy submissions and statements, published as primary source.',
  body: `
${phead({
  eyebrow: 'Media', title: 'Latest News',
  lead: 'Published by the office, not clipped from coverage. Where an item refers to a document, the document is attached.',
  trail: [{ label: 'Latest News' }]
})}

<section class="pad"><div class="wrap">
  <h2 class="sr">Featured update</h2>
  <div class="grid g3 mb8">
    ${[NEWS[0]].map(n => `<div style="grid-column:span 2" data-r>${acard({
        href: 'news.html', img: n[4], meta: [n[0], n[1]], title: n[2], text: n[3] })}</div>`).join('')}
    <div data-r data-d="2">
      <div class="card" style="height:100%">
        <div class="card__body">
          <span class="overline" style="color:var(--pink-text)">Editor&rsquo;s note</span>
          <h3 class="h4">How this newsroom works</h3>
          <p class="small muted">Speeches go up as full transcripts, never as clips. Policy items carry the underlying submission as a download. Constituency reports include the open cases, not only the closed ones.</p>
          <p class="small muted">Corrections are appended to the original item with a timestamp, never silently edited.</p>
          <div class="card__foot"><a class="btn-link" href="press.html">Press &amp; media kit →</a></div>
        </div>
      </div>
    </div>
  </div>

  <div class="flex between items-center wrapf gap4 mb5" data-r>
    <div class="filters" data-filter-group="#newsList">
      ${[['all', 'Everything'], ['speech', 'Speeches'], ['constituency', 'Constituency'], ['policy', 'Policy'], ['party', 'Party']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <div style="min-width:min(260px,100%);flex:1;max-width:340px">
      <label class="sr" for="newsSearch">Filter news</label>
      <input class="input input-pill" id="newsSearch" type="search" placeholder="Filter these updates…"
        data-search-input="#newsList" data-empty-target="#newsEmpty" data-count-target="#filterCount">
    </div>
  </div>
  <p class="overline mb4"><span id="filterCount">${NEWS.length}</span> updates</p>

  <div id="newsList" data-r>
    ${NEWS.map(([d, k, t, n, , tag]) => lrow({ href: 'news.html', date: `${d} · ${k}`, title: t, note: n, tags: tag })).join('')}
  </div>
  <div class="empty mt6" id="newsEmpty" hidden>
    <h3 class="h3">Nothing matches that filter.</h3>
    <p class="lead muted mt3">Try a broader term, or search the whole site.</p>
    <a class="btn btn-primary mt5" href="search.html">Search everything ${arrow}</a>
  </div>

  <nav class="pager" aria-label="Pagination">
    <span aria-current="page">1</span><a href="news.html">2</a><a href="news.html">3</a>
    <span class="gap">…</span><a href="news.html">14</a><a href="news.html" aria-label="Next page">→</a>
  </nav>
</div></section>

${ctaBand()}
`
};

/* ----------------------------------------------------------- 7. SPEECHES */
PAGES['speeches.html'] = {
  title: 'Speeches', active: 'speeches.html',
  desc: 'Full transcripts of speeches and Assembly interventions, in Telugu and English, published within hours of delivery.',
  body: `
${phead({
  eyebrow: 'Work', title: 'Speeches &amp; Transcripts',
  lead: 'Full text, never clips. A clip can be cut to mean anything; a transcript can be argued with. Each entry carries the venue, the date and the running time.',
  trail: [{ label: 'Speeches' }], photo: 'floor2'
})}

<section class="pad"><div class="wrap">
  <div class="g-side-l grid">
    <aside>
      <div style="position:sticky;top:110px">
        <h2 class="h4 mb4">Browse</h2>
        <div class="filters col" style="flex-direction:column;align-items:stretch" data-filter-group="#speechList">
          ${[['all', 'All transcripts'], ['assembly', 'Assembly'], ['public', 'Public meetings'], ['industry', 'Industry &amp; global'], ['party', 'Party']]
            .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}" style="text-align:left">${l}</button>`).join('')}
        </div>
        <div class="notice mt6" style="display:block">
          <p class="overline">Media use</p>
          <p class="small muted mt3" style="margin:0">Transcripts may be quoted freely with attribution. Broadcast-quality audio is available from the press desk on request.</p>
          <a class="btn btn-outline btn-sm mt4" href="press.html">Press desk</a>
        </div>
      </div>
    </aside>

    <div>
      <div class="mb5">
        <label class="sr" for="speechSearch">Search transcripts</label>
        <input class="input input-pill" id="speechSearch" type="search" placeholder="Search transcripts by topic, venue or phrase…"
          data-search-input="#speechList" data-empty-target="#speechEmpty" data-count-target="#filterCount">
        <p class="overline mt3"><span id="filterCount">8</span> transcripts</p>
      </div>

      <div id="speechList">
        ${[['07 Aug 2026', 'Assembly, Hyderabad', '18 min', 'On the roll-back of the state IT policy', 'assembly', 'The case that policy continuity is an asset class, and that resetting it every cycle prices the state out of long-horizon investment.'],
           ['30 Jun 2026', 'Public meeting, Warangal', '31 min', 'The second decade has to be different', 'public', 'On why Telangana cannot remain one city and a hinterland, and what a second-tier industrial strategy requires.'],
           ['12 May 2026', 'Industry conclave, Hyderabad', '24 min', 'Speed is the only incentive that scales', 'industry', 'Why clearance time beats capital subsidy in every location decision he has personally sat through.'],
           ['08 Apr 2026', 'Assembly, Hyderabad', '22 min', 'Intervention on urban flood mapping', 'assembly', 'Requesting publication of ward-level flood risk data before the monsoon, with the methodology attached.'],
           ['21 Feb 2026', 'BioAsia, Hyderabad', '16 min', 'A cluster is a supply chain, not a campus', 'industry', 'On what distinguishes a life-sciences cluster from a business park with a good address.'],
           ['14 Dec 2025', 'Sircilla', '27 min', 'To the weavers, on what has not moved', 'public', 'An account of the pension coverage shortfall delivered to the people affected by it.'],
           ['02 Nov 2025', 'Party plenary', '35 min', 'Opposition as a discipline', 'party', 'On auditing one&rsquo;s own record as a precondition for auditing anyone else&rsquo;s.'],
           ['19 Sep 2025', 'Assembly, Hyderabad', '14 min', 'On stalled industrial clearances', 'assembly', 'Eleven files identified as beyond the statutory limit, named and tabled.']]
          .map(([d, venue, len, t, tag, note]) => `
          <a class="lrow-link" href="speeches.html" data-tags="${tag}" data-search-item="${esc(t + ' ' + venue)}">
            <span class="d">${d}<br><span style="color:var(--ink-5)">${len}</span></span>
            <span><h3>${t}</h3><p class="small muted" style="margin:5px 0 0">${note}</p>
              <span class="overline" style="display:block;margin-top:8px">${venue}</span></span>
            <span class="arw" aria-hidden="true">${arrow}</span>
          </a>`).join('')}
      </div>
      <div class="empty mt6" id="speechEmpty" hidden>
        <h3 class="h3">No transcript matches that.</h3>
        <p class="lead muted mt3">Try a venue, a year, or a policy name.</p>
      </div>
    </div>
  </div>
</div></section>

<section class="pad tint"><div class="wrap-mid">
  <div class="prose mxa" data-r>
    <p class="eyebrow">From the record</p>
    <blockquote>
      <p>A clearance you have to ask for twice is not a clearance. It is a queue with better branding.</p>
      <cite>Industry conclave, Hyderabad — 12 May 2026</cite>
    </blockquote>
    <p class="muted small">Illustrative excerpt written for this design concept.</p>
  </div>
</div></section>

${ctaBand()}
`
};

/* -------------------------------------------------------- 8. PRESS & MEDIA */
PAGES['press.html'] = {
  title: 'Press & Media', active: 'press.html',
  desc: 'Media kit, high-resolution photography, biography downloads, verified quotes and a named press contact.',
  body: `
${phead({
  eyebrow: 'Media', title: 'Press &amp; Media',
  lead: 'Everything a newsroom needs, without an email exchange first: approved photography, biography at three lengths, verified quotes with timestamps, and a named human being to call.',
  trail: [{ label: 'Press &amp; Media' }], photo: 'ev10'
})}

<section class="pad"><div class="wrap">
  <h2 class="sr">Downloads</h2>
  <div class="grid g3">
    ${[['Media kit', 'ZIP · 84 MB', 'Approved portraits at print resolution, event photography, logo files, and usage guidance.', 'Download kit'],
       ['Biography', 'PDF · 3 lengths', 'Fifty words for a caption, two hundred for a standfirst, twelve hundred for a profile.', 'Download bios'],
       ['Fact sheet', 'PDF · updated monthly', 'Portfolios, dates, constituency data and the accountability ledger in tabular form.', 'Download facts']]
      .map(([h, meta, p, cta], i) => `
      <article class="feat" data-r data-d="${i + 1}">
        <div class="feat__ic">↓</div>
        <span class="overline">${meta}</span>
        <h3 class="h4 mt2">${h}</h3>
        <p class="mt3">${p}</p>
        <a class="btn btn-outline mt5" href="press.html">${cta}</a>
      </article>`).join('')}
  </div>
</div></section>

<section class="pad-t0 pad"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>Approved photography</p>
    <h2 class="h2 mt4" data-r data-d="1">Cleared for editorial use.</h2></div>
    <a class="btn btn-outline" href="gallery.html">Browse the full archive ${arrow}</a></div>
  <div class="grid g4" data-gallery>
    ${['portrait', 'davos', 'floor', 'crowd', 'ev5', 'field', 'ev1', 'banner1'].map((k, i) => `
      <figure class="shot" data-lb="${k}" data-r data-d="${(i % 4) + 1}" style="margin:0">
        ${ph(k, 'ratio-43')}<figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>
  <p class="tiny mt5">Photography reproduced here from the official ktramarao.com media library for the purposes of this design concept.</p>
</div></section>

<section class="pad tint"><div class="wrap">
  <div class="grid g2" style="gap:var(--s8)">
    <div data-r>
      <p class="eyebrow">Verified quotes</p>
      <h2 class="h2 mt4">Attributable, timestamped, contestable.</h2>
      <p class="lead mt4">Each quote below is drawn from a transcript that is published in full on this site. If a quote is being circulated that does not appear here, it did not come from this office.</p>
      <a class="btn btn-primary mt6" href="speeches.html">All transcripts ${arrow}</a>
    </div>
    <div class="grid" style="gap:var(--s4)" data-r data-d="2">
      ${[['A clearance you have to ask for twice is not a clearance. It is a queue with better branding.', 'Industry conclave, Hyderabad · 12 May 2026'],
         ['A state cannot remain one city and a hinterland and still call itself a state.', 'Public meeting, Warangal · 30 Jun 2026'],
         ['We are publishing the rows we failed, because a ledger that drops them teaches you not to trust the rest.', 'Party plenary · 02 Nov 2025']]
        .map(([q, src]) => `
        <blockquote class="card" style="margin:0;padding:var(--s5);border-left:3px solid var(--pink)">
          <p style="font-family:var(--f-display);font-size:1.16rem;line-height:1.42;letter-spacing:-.02em;margin:0">&ldquo;${q}&rdquo;</p>
          <cite class="overline" style="display:block;margin-top:12px;font-style:normal">${src}</cite>
        </blockquote>`).join('')}
      <p class="tiny">Illustrative quotes written for this design concept.</p>
    </div>
  </div>
</div></section>

<section class="pad"><div class="wrap-mid">
  <div class="band-dark" data-r>
    <div class="grid g2" style="gap:var(--s7);align-items:center">
      <div>
        <p class="eyebrow">Press desk</p>
        <h2 class="h2 mt4">A named contact, not a form.</h2>
        <p class="lead mt4">Deadline enquiries are answered within two hours between 09:00 and 21:00 IST. Outside those hours, use the mobile line.</p>
      </div>
      <div>
        <dl style="display:grid;gap:18px;margin:0">
          ${[['Media Officer', 'Press &amp; Communications, Camp Office'],
             ['Telephone', SITE.phone + ' · ' + SITE.phone2],
             ['Email', SITE.email],
             ['Office', SITE.addr]]
            .map(([k, v]) => `<div><dt class="overline" style="color:rgba(255,255,255,.5)">${k}</dt>
              <dd style="margin:5px 0 0;color:#fff">${v}</dd></div>`).join('')}
        </dl>
        <a class="btn btn-primary mt6" href="contact.html">Contact the office ${arrow}</a>
      </div>
    </div>
  </div>
</div></section>
`
};

/* ------------------------------------------------------------- 9. EVENTS */
PAGES['events.html'] = {
  title: 'Events & Campaigns', active: 'events.html',
  desc: 'Public meetings, constituency programmes, industry convenings and campaign events — with venues, timings and how to attend.',
  body: `
${phead({
  eyebrow: 'Work', title: 'Events &amp; Campaigns',
  lead: 'Where to turn up, and when. Public programmes are open unless marked otherwise; constituency clinics run to a fixed weekly schedule.',
  trail: [{ label: 'Events &amp; Campaigns' }], photo: 'crowd'
})}

<section class="pad"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>Next up</p>
    <h2 class="h2 mt4" data-r data-d="1">Upcoming.</h2></div>
    <div class="flex col gap3 items-end" data-r data-d="2">
    <div class="filters" data-filter-group="#eventList">
      ${[['all', 'All'], ['public', 'Public'], ['constituency', 'Constituency'], ['industry', 'Industry'], ['party', 'Party']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <p class="overline"><span id="filterCount">6</span> events shown</p>
    </div></div>

  <div class="grid g3" id="eventList">
    ${[['14', 'Aug', 'Sircilla', 'Weavers&rsquo; grievance clinic', 'constituency', 'Open · 10:00–14:00', 'Camp office, Sircilla town. No appointment required; bring documentation where available.', 'field'],
       ['19', 'Aug', 'Hyderabad', 'Industry roundtable: clearance timelines', 'industry', 'By invitation · 15:00', 'A closed-door session with manufacturers on statutory clearance performance. Minutes published afterwards.', 'ev3'],
       ['23', 'Aug', 'Warangal', 'Public meeting: the second decade', 'public', 'Open · 17:30', 'On second-tier industrial strategy and district-level employment. Telugu, with English summary.', 'crowd'],
       ['02', 'Sep', 'Nizamabad', 'District booth-level training', 'party', 'Members · 09:00', 'Two-day programme. Materials and attendance published on conclusion.', 'crowd2'],
       ['11', 'Sep', 'Hyderabad', 'Life sciences cluster review', 'industry', 'Open registration · 11:00', 'Annual public review of cluster performance with data tabled in advance.', 'ev1'],
       ['24', 'Sep', 'Sircilla', 'Constituency development audit', 'constituency', 'Open · 10:00', 'Ward-by-ward reading of commitments against delivery, in public, with questions taken.', 'crowd2']]
      .map(([dd, mm, place, title, tag, when, note, img], i) => `
      <article class="card" data-tags="${tag}" data-search-item="${esc(title + ' ' + place)}" data-r data-d="${(i % 3) + 1}">
        ${ph(img, 'ratio-1610')}
        <div class="card__body">
          <div class="flex gap4 items-center">
            <div style="text-align:center;flex:none;border-right:1px solid var(--line);padding-right:14px">
              <div style="font-family:var(--f-display);font-size:2rem;line-height:1">${dd}</div>
              <div class="overline">${mm}</div>
            </div>
            <div>
              <span class="overline" style="color:var(--pink-text)">${place}</span>
              <h3 class="h4 mt1">${title}</h3>
            </div>
          </div>
          <p class="small muted mt2" style="margin:0">${note}</p>
          <div class="card__foot">
            <span class="badge badge-ink">${when}</span>
            <span class="btn-link">Details →</span>
          </div>
        </div>
      </article>`).join('')}
  </div>
</div></section>

<section class="pad tint"><div class="wrap">
  <div class="grid g2" style="gap:var(--s8);align-items:center">
    <div data-r>
      <p class="eyebrow">Standing schedule</p>
      <h2 class="h2 mt4">The weekly clinic.</h2>
      <p class="lead mt4">The camp office runs on a fixed rota so that people do not have to guess. Grievances filed in person receive the same tracking number as those filed online.</p>
      <a class="btn btn-primary mt6" href="contact.html">File a grievance ${arrow}</a>
    </div>
    <div class="ledger" data-r data-d="2">
      ${[['Monday', 'Sircilla camp office', '10:00 – 14:00'],
         ['Wednesday', 'Hyderabad, Banjara Hills', '11:00 – 15:00'],
         ['Friday', 'Rotating mandal visit', 'Published Tuesday'],
         ['Saturday', 'Telephone clinic', '09:00 – 12:00']]
        .map(([d, w, t]) => `<div class="lrow" style="grid-template-columns:1fr 1fr auto">
          <div class="lrow__t">${d}</div><div class="small muted">${w}</div>
          <span class="badge badge-pink">${t}</span></div>`).join('')}
    </div>
  </div>
</div></section>

<section class="pad"><div class="wrap">
  <div class="sec-head"><div><p class="eyebrow" data-r>Past events</p>
    <h2 class="h2 mt4" data-r data-d="1">Recently.</h2></div></div>
  <div class="rail" data-gallery>
    ${['crowd', 'ev1', 'ev5', 'ev7', 'ev11', 'davos'].map(k => `
      <figure class="shot" data-lb="${k}" style="margin:0">
        ${ph(k, 'ratio-43')}<figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>
</div></section>

${ctaBand()}
`
};

/* ------------------------------------------------------------ 10. GALLERY */
const GALLERY_KEYS = ['ev5','crowd','davos','ev2','floor','ev8','field','ev7','banner2','ev4','crowd2','ev10','floor2','ev1','bpass','ev11','portrait','ev6','banner1','ev3','ev9','banner3','portrait2','banner4'];
const GALLERY_RATIOS = ['ratio-34','ratio-43','ratio-1','ratio-45','ratio-32','ratio-43','ratio-1','ratio-34','ratio-1610','ratio-45','ratio-34','ratio-1','ratio-43','ratio-34','ratio-1610','ratio-43','ratio-34','ratio-1','ratio-43','ratio-45','ratio-32','ratio-34','ratio-1','ratio-43'];

PAGES['gallery.html'] = {
  title: 'Gallery', active: 'gallery.html',
  desc: 'The photographic archive — public meetings, official engagements, development sites, global convenings and constituency work.',
  body: `
${phead({
  eyebrow: 'Media', title: 'The Photographic Archive',
  lead: 'A first-party archive, owned here rather than rented from a social platform. Filter by subject; click any frame to open it full size.',
  trail: [{ label: 'Gallery' }]
})}

<section class="pad"><div class="wrap">
  <div class="flex between items-center wrapf gap4 mb6" data-r>
    <div class="filters" data-filter-group="#galleryGrid">
      ${[['all', 'All frames'], ['public', 'Public &amp; rallies'], ['speech', 'Speeches'], ['development', 'Development'],
         ['industry', 'Industry'], ['constituency', 'Sircilla'], ['global', 'Global'], ['portrait', 'Portraits']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <p class="overline"><span id="filterCount">${GALLERY_KEYS.length}</span> of 4,200 frames</p>
  </div>

  <div class="sheet" id="galleryGrid" data-gallery data-r>
    ${GALLERY_KEYS.map((k, i) => `
      <figure class="shot" data-lb="${k}" data-tags-for="${k}">
        ${ph(k, GALLERY_RATIOS[i])}
        <figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>

  <div class="flex justify-center mt8">
    <a class="btn btn-outline btn-lg" href="gallery.html">Load more frames ${arrow}</a>
  </div>

  <div class="notice mt8">
    <div class="notice__ic" aria-hidden="true">i</div>
    <div><strong>Why a first-party archive matters.</strong> The current live site delegates its entire photo gallery to a Facebook plugin, which means the images render as placeholders, are not indexable, are not accessible offline, and can disappear if the platform changes its terms. A public figure&rsquo;s photographic record should be an owned asset with permanent URLs and proper alternative text.</div>
  </div>
</div></section>

${ctaBand()}
`
};

/* --------------------------------------------------- 11. PHOTOS WITH KTR */
PAGES['photos-with-ktr.html'] = {
  title: 'Photos with KTR', active: 'photos-with-ktr.html',
  desc: 'Request a photograph taken with KTR at a public event, or submit your own for the public wall.',
  body: `
${phead({
  eyebrow: 'Media', title: 'Photos with KTR',
  lead: 'Photographs taken with visitors and constituents at public programmes. Find yours, request the full-resolution file, or submit one for the public wall.',
  trail: [{ label: 'Photos with KTR' }], photo: 'crowd2'
})}

<section class="pad"><div class="wrap">
  <h2 class="sr">How it works</h2>
  <div class="grid g3 mb8">
    ${[['Find your photograph', 'Search by event and date. Public-programme photography is published within 48 hours.', '1'],
       ['Request the original', 'Full-resolution files are sent by email at no cost, for personal use.', '2'],
       ['Submit your own', 'Send a photograph you took. Approved submissions appear on the public wall with your name.', '3']]
      .map(([h, p, n], i) => `
      <article class="feat" data-r data-d="${i + 1}">
        <div class="feat__ic">${n}</div><h3 class="h4">${h}</h3><p class="mt3">${p}</p>
      </article>`).join('')}
  </div>

  <div class="flex between items-center wrapf gap4 mb5" data-r>
    <div style="flex:1;min-width:min(280px,100%);max-width:460px">
      <label class="sr" for="photoSearch">Search photographs by event</label>
      <input class="input input-pill" id="photoSearch" type="search"
        placeholder="Search by event, place or year…"
        data-search-input="#photoGrid" data-empty-target="#photoEmpty" data-count-target="#filterCount">
    </div>
    <p class="overline"><span id="filterCount">12</span> photographs</p>
  </div>

  <div class="grid g4" id="photoGrid" data-gallery data-r>
    ${['crowd','crowd2','ev7','ev9','field','ev11','banner2','banner4','ev1','ev5','floor2','banner1']
      .map((k, i) => `
      <figure class="shot" data-lb="${k}" data-search-item="event photograph" style="margin:0">
        ${ph(k, 'ratio-1')}
        <figcaption class="shot__lab" data-cap-for="${k}"></figcaption>
      </figure>`).join('')}
  </div>
  <div class="empty mt6" id="photoEmpty" hidden>
    <h3 class="h3">No photographs match that.</h3>
    <p class="lead muted mt3">Try the event name or the year.</p>
  </div>
</div></section>

<section class="pad tint"><div class="wrap-mid">
  <div class="grid g2" style="gap:var(--s7)">
    <div data-r>
      <p class="eyebrow">Request a file</p>
      <h2 class="h2 mt4">Ask for the original.</h2>
      <p class="lead mt4">Tell us the event and roughly when, and the office will send the full-resolution photograph. No charge, no watermark, personal use.</p>
      <p class="tiny mt5">Concept demo — this form does not transmit anything.</p>
    </div>
    <form class="card" style="padding:var(--s6)" data-validate data-r data-d="2">
      <div class="field"><label for="pname">Your name</label>
        <input class="input" id="pname" name="name" required placeholder="Full name">
        <p class="err">Please enter your name.</p></div>
      <div class="field"><label for="pemail">Email</label>
        <input class="input" id="pemail" name="email" type="email" required placeholder="you@email.com">
        <p class="err">Please enter a valid email address.</p></div>
      <div class="field"><label for="pevent">Which event?</label>
        <input class="input" id="pevent" name="event" required placeholder="e.g. Yuva Atmeeya Sammelanam, Sircilla">
        <p class="err">Please tell us the event.</p></div>
      <div class="field"><label for="pnote">Anything that helps us find it</label>
        <textarea class="textarea" id="pnote" name="note" placeholder="Approximate date, where you were standing, what you were wearing…" style="min-height:110px"></textarea></div>
      <button class="btn btn-primary btn-block" type="submit">Send request</button>
      <div class="notice mt5" data-form-result hidden></div>
    </form>
  </div>
</div></section>
`
};

/* --------------------------------------------------------- 12. SOCIAL WALL */
PAGES['social.html'] = {
  title: 'Social Wall', active: 'social.html',
  desc: 'Every public channel in one feed — posts, statements and replies from X, Facebook, Instagram and YouTube.',
  body: `
${phead({
  eyebrow: 'Media', title: 'Social Wall',
  lead: 'One feed across every channel. Aggregated here so the record does not live only on platforms that can change their terms overnight.',
  trail: [{ label: 'Social Wall' }]
})}

<section class="pad"><div class="wrap">
  <div class="flex between items-center wrapf gap4 mb6" data-r>
    <div class="filters" data-filter-group="#wallGrid">
      ${[['all', 'All channels'], ['x', 'X'], ['fb', 'Facebook'], ['ig', 'Instagram'], ['yt', 'YouTube']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <div class="btn-row items-center">
      <p class="overline" style="margin-right:var(--s3)"><span id="filterCount">9</span> posts</p>
      <a class="btn btn-outline btn-sm" href="${SITE.tw}" target="_blank" rel="noopener">Follow on X</a>
      <a class="btn btn-outline btn-sm" href="${SITE.yt}" target="_blank" rel="noopener">YouTube</a>
    </div>
  </div>

  <div class="wall" id="wallGrid" data-r>
    ${[['x','2h','Tabled a list of eleven industrial files that have crossed the statutory fifteen-day limit under TS-iPASS. The clause exists precisely so that this list can be made. Full text and file numbers on the site.', null, ['412 reposts','2.1K likes']],
       ['fb','5h','సిరిసిల్ల నేత కార్మికుల సమస్యలపై ఈ వారం ప్రత్యేక క్లినిక్. ఉదయం 10 గంటల నుంచి మధ్యాహ్నం 2 గంటల వరకు క్యాంప్ కార్యాలయంలో.', 'field', ['1.3K reactions','208 comments']],
       ['ig','8h','At T-Works this morning. Four years on, it is still the only place in the state where a student can walk in with a design file and walk out with a board.', 'ev6', ['9.4K likes']],
       ['x','1d','A clearance you have to ask for twice is not a clearance. It is a queue with better branding.', null, ['1.8K reposts','7.2K likes']],
       ['yt','1d','Full speech: the second decade has to be different — Warangal public meeting, 31 minutes, with Telugu and English captions.', 'crowd', ['86K views']],
       ['fb','2d','Formation Day is not a commemoration. It is an annual audit that we happen to hold outdoors.', 'floor2', ['3.1K reactions']],
       ['x','3d','Publishing the four commitments we did not meet, alongside the eight we did. A ledger that quietly drops its worst rows teaches you not to trust the rest of it.', null, ['2.4K reposts']],
       ['ig','4d','Sircilla. Fifth term. Same road, same questions, and a few of them still unanswered.', 'crowd2', ['12.1K likes']],
       ['fb','5d','Medical Devices Park — seven units now operational. The supply chain is the point, not the ribbon.', 'ev8', ['2.7K reactions']]]
      .map(([net, ago, text, img, stats]) => {
        const NET = { x:['X','#0F1419'], fb:['Facebook','#1877F2'], ig:['Instagram','#C13584'], yt:['YouTube','#FF0000'] }[net];
        return `
        <article class="post" data-tags="${net}">
          <div class="post__hd">
            <span class="avatar" aria-hidden="true">KTR</span>
            <span><strong>K. T. Rama Rao</strong><span>@KTRBRS · ${ago}</span></span>
            <span class="post__net overline" style="color:${NET[1]}">${NET[0]}</span>
          </div>
          <p class="post__tx">${text}</p>
          ${img ? ph(img, 'ratio-1610') : ''}
          <div class="post__ft">${stats.map(s => `<span>${s}</span>`).join('')}</div>
        </article>`;
      }).join('')}
  </div>

  <div class="notice mt8">
    <div class="notice__ic" aria-hidden="true">i</div>
    <div><strong>Illustrative feed.</strong> The posts above are written for this design concept. In production this wall would pull from the official accounts through their public APIs, cache each post locally so the record survives platform changes, and preserve the original permalink.</div>
  </div>
</div></section>

${ctaBand()}
`
};

/* -------------------------------------------------------- 13. TESTIMONIALS */
PAGES['testimonials.html'] = {
  title: 'Testimonials', active: 'testimonials.html',
  desc: 'What industry leaders, entrepreneurs, constituents and civic voices say — including the criticism.',
  body: `
${phead({
  eyebrow: 'About', title: 'Testimonials',
  lead: 'Including the criticism. A testimonials page that contains only praise tells a reader nothing except that someone curated it.',
  trail: [{ label: 'Testimonials' }], photo: 'ev2'
})}

<section class="pad"><div class="wrap">
  <div class="flex between items-center wrapf gap4 mb6" data-r>
    <div class="filters" data-filter-group="#quoteGrid">
      ${[['all', 'All voices'], ['industry', 'Industry'], ['founder', 'Founders'], ['citizen', 'Constituents'], ['critic', 'Criticism']]
        .map(([f, l], i) => `<button class="chip" type="button" data-filter="${f}" aria-pressed="${i === 0}">${l}</button>`).join('')}
    </div>
    <p class="overline"><span id="filterCount">9</span> entries</p>
  </div>

  <div class="grid g3" id="quoteGrid">
    ${[['industry','The clearance timeline was the deciding factor, not the incentive package. We had the same subsidy offer from two other states.','R. Menon','Operations Director, electronics manufacturer'],
       ['founder','T-Works is the only place I have been able to walk in with a design file and leave with a working board in the same week. That should be unremarkable. It is not.','Anusha K.','Hardware founder, Hyderabad'],
       ['citizen','The tap came. The pressure is another matter, and we have said so at the clinic three times.','Lakshmi Bai','Resident, Rajanna Sircilla'],
       ['critic','Publishing four failed commitments is welcome. It would be more useful if the methodology behind the percentages were published alongside them.','Civic data collective','Public-interest research group'],
       ['industry','Sub-national diplomacy is not a phrase most Indian states have earned. This one did, and it showed up in our board papers.','Global life-sciences executive','Board member, multinational'],
       ['founder','We Hub existed as an institution, not as a line item inside somebody else&rsquo;s programme. That distinction mattered enormously.','Priya S.','Founder, women-led venture'],
       ['citizen','The apparel park brought work. The pension coverage did not arrive, and the ledger now says so. That is at least honest.','Weavers&rsquo; association','Sircilla'],
       ['critic','An accountability ledger maintained by the office being audited is a start, not a substitute for independent verification.','Policy commentator','Hyderabad'],
       ['industry','Two decisions to locate here were made on speed of approval alone. That is the whole review.','Plant head','Medical devices manufacturer']]
      .map(([tag, q, who, role], i) => `
      <div data-tags="${tag}" data-r data-d="${(i % 3) + 1}">
        <blockquote class="quote-card">
          <p class="quote-card__q" style="margin:0">${q}&rdquo;</p>
          <div class="quote-card__who">
            <span class="avatar" aria-hidden="true">${who.split(' ').map(w => w[0]).slice(0, 2).join('')}</span>
            <span><strong>${who}</strong><span>${role}</span></span>
            ${tag === 'critic' ? '<span class="badge badge-amber" style="margin-left:auto">Critical</span>' : ''}
          </div>
        </blockquote>
      </div>`).join('')}
  </div>

  <div class="notice mt8">
    <div class="notice__ic" aria-hidden="true">i</div>
    <div><strong>Illustrative content.</strong> The testimonials above are written for this design concept and are not real attributed statements. In production every entry would be a signed, dated submission with the submitter&rsquo;s consent on file, and the critical entries would be solicited deliberately rather than gathered incidentally.</div>
  </div>
</div></section>

${ctaBand()}
`
};

/* ------------------------------------------------------------- 14. CONTACT */
PAGES['contact.html'] = {
  title: 'Contact', active: 'contact.html',
  desc: 'File a grievance and receive a tracking number, contact the press desk, or find the camp office.',
  body: `
${phead({
  eyebrow: 'Office', title: 'Contact &amp; Grievances',
  lead: 'Every grievance filed here receives a tracking number, a service-level commitment, and a place in a public resolution rate. No black box.',
  trail: [{ label: 'Contact' }], photo: 'crowd2'
})}

<section class="pad"><div class="wrap">
  <div class="grid g4 mb8">
    ${stat({ n: 12, suf: ' days', label: 'Median resolution time this quarter', src: 'Illustrative', pink: true })}
    ${stat({ n: 87, suf: '%',     label: 'Tickets closed within the SLA',       src: 'Illustrative' })}
    ${stat({ n: 1842, suf: '',    label: 'Grievances received this quarter',    src: 'Illustrative' })}
    ${stat({ n: 2, suf: ' langs', label: 'Telugu first, English second',        src: 'SMS &amp; WhatsApp enabled' })}
  </div>

  <div class="g-side grid" id="grievance">
    <form class="card" style="padding:clamp(24px,4vw,var(--s7))" data-validate data-r>
      <p class="eyebrow">File a grievance</p>
      <h2 class="h2 mt4">Tell us what is wrong.</h2>
      <p class="lead mt4 mb6">You will receive a reference number immediately and an SMS when the status changes.</p>

      <div class="grid g2" style="gap:var(--s4)">
        <div class="field"><label for="cname">Full name <span class="pink">*</span></label>
          <input class="input" id="cname" name="name" required placeholder="Your name">
          <p class="err">Please enter your name.</p></div>
        <div class="field"><label for="cphone">Mobile number <span class="pink">*</span></label>
          <input class="input" id="cphone" name="phone" type="tel" required placeholder="10-digit mobile">
          <p class="err">Please enter a valid 10-digit mobile number.</p></div>
      </div>
      <div class="grid g2" style="gap:var(--s4)">
        <div class="field"><label for="cdist">District <span class="pink">*</span></label>
          <select class="select" id="cdist" name="district" required>
            <option value="">Select a district</option>
            ${['Rajanna Sircilla','Hyderabad','Karimnagar','Warangal','Nizamabad','Khammam','Medchal–Malkajgiri','Other']
              .map(d => `<option>${d}</option>`).join('')}
          </select><p class="err">Please choose a district.</p></div>
        <div class="field"><label for="ccat">Category <span class="pink">*</span></label>
          <select class="select" id="ccat" name="category" required>
            <option value="">Select a category</option>
            ${['Water supply','Roads &amp; drainage','Housing','Electricity','Health','Education','Employment &amp; skilling','Pension &amp; welfare','Land records','Other']
              .map(d => `<option>${d}</option>`).join('')}
          </select><p class="err">Please choose a category.</p></div>
      </div>
      <div class="field"><label for="cmsg">What is the issue? <span class="pink">*</span></label>
        <textarea class="textarea" id="cmsg" name="message" required placeholder="Describe the problem, where it is, and how long it has been going on. Telugu is fine."></textarea>
        <p class="hint">If you have a previous reference number, include it.</p>
        <p class="err">Please describe the issue.</p></div>
      <button class="btn btn-primary btn-lg btn-block" type="submit">Submit and get a reference number</button>
      <div class="notice mt5" data-form-result hidden></div>
      <p class="tiny mt4">Concept demo — nothing is collected or transmitted. In production this would be a tracked ticket with an SMS confirmation and a published resolution rate.</p>
    </form>

    <aside>
      <div style="position:sticky;top:110px;display:grid;gap:var(--s4)">
        <div class="card"><div class="card__body">
          <h3 class="h4">Camp office</h3>
          <p class="small muted" style="margin:0">${SITE.addr}</p>
          <dl style="display:grid;gap:12px;margin:var(--s4) 0 0">
            <div><dt class="overline">Telephone</dt><dd style="margin:4px 0 0"><a href="tel:+914023555798" class="pink">${SITE.phone}</a> · <a href="tel:+914023548228" class="pink">${SITE.phone2}</a></dd></div>
            <div><dt class="overline">Email</dt><dd style="margin:4px 0 0"><a href="mailto:${SITE.email}" class="pink">${SITE.email}</a></dd></div>
            <div><dt class="overline">Clinic hours</dt><dd style="margin:4px 0 0">Mon &amp; Wed 10:00–15:00 · Sat by phone</dd></div>
          </dl>
        </div></div>

        <div class="card"><div class="card__body">
          <h3 class="h4">Other routes</h3>
          <ul style="list-style:none;margin:0;padding:0;display:grid;gap:11px">
            <li><a class="btn-link" href="press.html">Press &amp; media enquiries →</a></li>
            <li><a class="btn-link" href="events.html">Weekly clinic schedule →</a></li>
            <li><a class="btn-link" href="achievements.html#ledger">Dispute a ledger figure →</a></li>
            <li><a class="btn-link" href="photos-with-ktr.html">Request a photograph →</a></li>
          </ul>
        </div></div>

        <div class="card" style="background:var(--pink-50);border-color:var(--pink-200)"><div class="card__body">
          <h3 class="h4">Low bandwidth?</h3>
          <p class="small muted" style="margin:0">Send <strong>KTR</strong> to the WhatsApp line or use the SMS shortcode. Same ticket, same tracking, no data connection required.</p>
        </div></div>
      </div>
    </aside>
  </div>
</div></section>

<section class="pad tint"><div class="wrap-mid">
  <div class="sec-head center"><div><p class="eyebrow center" data-r>Before you write</p>
    <h2 class="h2 mt4" data-r data-d="1">Common questions.</h2></div></div>
  <div class="acc" data-r>
    ${[['How long until I hear back?', 'An acknowledgement with a reference number is immediate. A first substantive response is committed within seven working days, and the median resolution time across all categories is published on this page every quarter.'],
       ['What if my issue is not in the constituency?', 'File it anyway. Issues outside Sircilla are forwarded to the relevant member or department with the reference number retained, so it can still be tracked from here.'],
       ['Can I file in Telugu?', 'Yes, and it is preferred. The office works in Telugu; English is the second language on this site, not the first in the room.'],
       ['Is my information published?', 'No. Grievance content is never published with identifying details. Only aggregate category counts and resolution times appear in the public quarterly report.'],
       ['I want to dispute something on the Accountability Ledger.', 'Use the form above and select &ldquo;Other&rdquo;, or write to the press desk. Disputes that identify a specific figure and cite a source are published alongside the row.']]
      .map(([q, a], i) => `
      <div class="acc__i">
        <button class="acc__h" type="button" aria-expanded="false" aria-controls="cfaq${i}">${q}<span class="pm" aria-hidden="true"></span></button>
        <div class="acc__p" id="cfaq${i}"><div>${a}</div></div>
      </div>`).join('')}
  </div>
</div></section>
`
};

/* -------------------------------------------------------------- 15. SEARCH */
PAGES['search.html'] = {
  title: 'Search Results', active: '',
  desc: 'Search the full site — pages, initiatives, speeches, news and the accountability ledger.',
  body: `
${phead({
  eyebrow: 'Search', title: 'Search',
  lead: 'Search across every page, initiative, transcript and ledger row on this site.',
  trail: [{ label: 'Search' }]
})}

<section class="pad"><div class="wrap-mid">
  <form class="searchbar" data-site-search role="search" data-r>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" style="flex:none;color:var(--ink-4)"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6"/><path d="M12.5 12.5 16 16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    <label class="sr" for="siteSearchInput">Search the site</label>
    <input id="siteSearchInput" type="search" placeholder="Search pages, speeches, initiatives…" autocomplete="off">
    <button class="btn btn-primary" type="submit">Search</button>
  </form>

  <p class="overline mt6"><span id="resultCount">0</span> results for &ldquo;<span id="queryEcho">—</span>&rdquo;</p>

  <div id="searchResults" class="mt4"></div>

  <div class="mt8">
    <h2 class="h3 mb4">Popular searches</h2>
    <div class="filters">
      ${['TS-iPASS','Sircilla','Mission Bhagiratha','Accountability Ledger','T-Works','Davos','Grievance','Press kit']
        .map(t => `<a class="chip" href="search.html?q=${encodeURIComponent(t)}">${t}</a>`).join('')}
    </div>
  </div>
</div></section>
`
};

/* ------------------------------------------------------------- 16. SITEMAP */
PAGES['sitemap.html'] = {
  title: 'Sitemap', active: '',
  desc: 'Every page on this website, in one list.',
  body: `
${phead({
  eyebrow: 'Navigation', title: 'Sitemap',
  lead: 'Every page on this site. If something is hard to find through the navigation, that is a design failure and this page is the fallback.',
  trail: [{ label: 'Sitemap' }]
})}

<section class="pad"><div class="wrap">
  <h2 class="sr">All pages</h2>
  <div class="smap">
    ${[['Main', [['Home', 'index.html'], ['Search', 'search.html'], ['Contact', 'contact.html'], ['Sitemap', 'sitemap.html']]],
       ['About', NAV[0].children.map(c => [c.label, c.href])],
       ['Work',  NAV[1].children.map(c => [c.label, c.href])],
       ['Media', NAV[2].children.map(c => [c.label, c.href])],
       ['Sections', [['Accountability Ledger', 'achievements.html#ledger'], ['Photo essay', 'index.html'],
                     ['Ask the Record', 'index.html'], ['Weekly clinic', 'events.html'], ['Media kit', 'press.html']]],
       ['Legal', [['Privacy Policy', 'privacy.html'], ['Terms &amp; Conditions', 'terms.html'], ['Accessibility statement', 'terms.html#accessibility']]],
       ['Errors', [['404 — page not found', '404.html']]]]
      .map(([h, links], i) => `
      <div data-r data-d="${(i % 4) + 1}">
        <h3 class="h4">${h}</h3>
        <ul>${links.map(([l, u]) => `<li><a href="${u}">${l}</a></li>`).join('')}</ul>
      </div>`).join('')}
  </div>
</div></section>
`
};

/* ------------------------------------------------------------- 17. PRIVACY */
PAGES['privacy.html'] = {
  title: 'Privacy Policy', active: '',
  desc: 'How this website handles personal data, cookies, grievance submissions and analytics.',
  body: `
${phead({ eyebrow: 'Legal', title: 'Privacy Policy',
  lead: 'Last updated August 2026. Written to be read, not to be survived.',
  trail: [{ label: 'Privacy Policy' }] })}

<section class="pad"><div class="wrap-narrow">
  <article class="prose">
    <div class="notice mb7"><div class="notice__ic" aria-hidden="true">i</div>
      <div><strong>This is a design concept.</strong> The site you are reading does not collect, store or transmit any personal data whatsoever. Every form is inert. The policy below is written as it would need to read if the site were live, and is provided for completeness of the design.</div></div>

    <h2>The short version</h2>
    <ul>
      <li>We collect only what a grievance or an enquiry actually requires.</li>
      <li>We do not sell, rent, share or trade personal data with anyone, ever, including political affiliates.</li>
      <li>We do not use advertising trackers or third-party marketing pixels.</li>
      <li>You can ask for your data, ask for it to be corrected, or ask for it to be deleted.</li>
    </ul>

    <h2>What we would collect</h2>
    <p><strong>Grievance submissions.</strong> Name, mobile number, district, category and the description you provide. This is the minimum required to route a case to the right department and to send you a status update.</p>
    <p><strong>Newsletter.</strong> Email address only. No name, no phone number, no inferred attributes.</p>
    <p><strong>Photograph requests.</strong> Name, email and the event you are asking about.</p>
    <p><strong>Server logs.</strong> IP address, user agent and requested URL, retained for 30 days for security and capacity purposes, then deleted.</p>

    <h2>What we would not collect</h2>
    <p>We would not collect caste, religion, voter identification numbers, Aadhaar numbers, or any inference about political preference. A constituency office has no legitimate need for a profile of the person it is helping.</p>

    <h2>Cookies</h2>
    <p>Strictly functional only — a single preference cookie recording whether you chose Telugu or English. No analytics cookie is set without a clear opt-in, and declining costs you no functionality.</p>

    <h2>Analytics</h2>
    <p>Aggregate, privacy-preserving analytics without cross-site identifiers: page views, referrers and country. No individual visitor is profiled or re-identified.</p>

    <h2>Retention</h2>
    <p>Grievance records are retained for three years from closure, which is the period in which a case is most likely to be reopened. Newsletter subscriptions persist until you unsubscribe. Server logs are deleted after 30 days.</p>

    <h2>Your rights</h2>
    <p>You may request a copy of your data, ask for it to be corrected, or ask for it to be erased. Requests are answered within 30 days. Write to <a href="mailto:${SITE.email}">${SITE.email}</a> or use the <a href="contact.html">contact form</a>.</p>

    <h2>Third parties</h2>
    <p>Fonts (Merriweather and Source Sans 3) are loaded from Google Fonts, and photography is served from the ktramarao.com media library. These providers see your IP address as a technical necessity of delivering a file. No other third party receives anything.</p>

    <h2>Children</h2>
    <p>This site is not directed at children under 13 and we do not knowingly collect their data. If you believe a child has submitted information, write to us and it will be deleted.</p>

    <h2>Changes</h2>
    <p>Material changes are announced on this page with the date, and the previous version is kept accessible rather than overwritten.</p>

    <h2>Contact</h2>
    <p>Data queries: <a href="mailto:${SITE.email}">${SITE.email}</a> · ${SITE.addr} · ${SITE.phone}</p>
  </article>
</div></section>
`
};

/* --------------------------------------------------------------- 18. TERMS */
PAGES['terms.html'] = {
  title: 'Terms & Conditions', active: '',
  desc: 'Terms of use, content licensing, accessibility statement and correction policy.',
  body: `
${phead({ eyebrow: 'Legal', title: 'Terms &amp; Conditions',
  lead: 'Last updated August 2026.',
  trail: [{ label: 'Terms &amp; Conditions' }] })}

<section class="pad"><div class="wrap-narrow">
  <article class="prose">
    <div class="notice mb7"><div class="notice__ic" aria-hidden="true">i</div>
      <div><strong>Design concept.</strong> This is an unofficial, unaffiliated redesign concept. It is not operated by K. T. Rama Rao, the Bharat Rashtra Samithi, or any office of the Government of Telangana. Photography is reproduced from the publicly accessible ktramarao.com media library for the purpose of demonstrating a design. All statistics are illustrative placeholders.</div></div>

    <h2>Use of this site</h2>
    <p>You may read, quote, print and link to anything on this site. You may not misrepresent its origin, present modified content as an official statement, or use the identity marks in a way that implies endorsement.</p>

    <h2>Content licensing</h2>
    <p><strong>Text.</strong> Speeches, transcripts, policy notes and ledger data would be published under Creative Commons Attribution 4.0 — quote freely, with attribution, including in commercial and critical contexts.</p>
    <p><strong>Photography.</strong> Editorial use permitted with credit. Commercial or promotional use requires written permission from the press desk. Photographs may not be altered in ways that change their meaning.</p>
    <p><strong>Identity marks.</strong> The wordmark and party identity are not licensed for reuse.</p>

    <h2>Accuracy and corrections</h2>
    <p>Errors are corrected as fast as they are found. A correction is appended to the original item with a timestamp and a note describing what changed. Items are not silently edited, and are not deleted to remove an inconvenient record.</p>
    <p>To report an error, write to <a href="mailto:${SITE.email}">${SITE.email}</a> or use the <a href="contact.html">contact form</a>.</p>

    <h2>Accountability Ledger</h2>
    <p>Ledger entries reflect the office&rsquo;s own assessment against published sources. Where an independent audit reaches a different figure, both are shown. A dispute that identifies a specific row and cites a source will be published alongside that row.</p>

    <h2>User submissions</h2>
    <p>Photographs and messages you submit remain yours. By submitting, you grant permission to publish the material on this site with attribution, and you confirm you have the right to do so. Submissions may be declined without explanation.</p>

    <h2>Third-party links</h2>
    <p>Links to news outlets, government portals and social platforms are provided for reference. We do not control and are not responsible for their content or their privacy practices.</p>

    <h2 id="accessibility">Accessibility statement</h2>
    <p>This site targets <strong>WCAG 2.2 Level AA</strong>. Specifically:</p>
    <ul>
      <li>Text contrast meets or exceeds 4.5:1; large text and interface components meet 3:1.</li>
      <li>Pinch-zoom is never disabled, and the layout reflows to 320 CSS pixels without horizontal scrolling.</li>
      <li>Every interactive element is reachable and operable by keyboard, with a visible focus indicator.</li>
      <li>All meaningful photography carries descriptive alternative text; decorative images are hidden from assistive technology.</li>
      <li>Motion, parallax and autoplay respect <span class="mono">prefers-reduced-motion</span>.</li>
      <li>Forms use real labels, programmatic error association, and never rely on colour alone to convey state.</li>
      <li>Content is authored in Telugu and English, with the language of each passage declared to assistive technology.</li>
    </ul>
    <p>If any part of this site is inaccessible to you, write to <a href="mailto:${SITE.email}">${SITE.email}</a>. Accessibility defects are treated as functional defects, not as enhancements.</p>

    <h2>Governing law</h2>
    <p>These terms would be governed by the laws of India, with jurisdiction in the courts at Hyderabad, Telangana.</p>
  </article>
</div></section>
`
};

/* ----------------------------------------------------------------- 19. 404 */
PAGES['404.html'] = {
  title: 'Page not found', active: '',
  desc: 'That page does not exist. Here is where to go instead.',
  body: `
<section class="phead phead--photo" style="min-height:62svh;display:flex;align-items:center">
  <div class="phead__bg" data-parallax>${ph('banner2', '', { eager: true })}</div>
  <div class="wrap phead__in">
    <p class="eyebrow">Error 404</p>
    <h1 class="d1 mt5" style="color:#fff">That page<br>does not exist.</h1>
    <p class="lead mt5 maxw-50">Either the address is mistyped, or something moved and we failed to leave a forwarding note. The second one is our fault.</p>
    <div class="btn-row mt6">
      <a class="btn btn-primary btn-lg" href="index.html">Back to home ${arrow}</a>
      <a class="btn btn-outline btn-lg" href="sitemap.html" style="background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.4);color:#fff">Open the sitemap</a>
    </div>
  </div>
</section>

<section class="pad"><div class="wrap-mid">
  <form class="searchbar" data-site-search role="search" data-r>
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" style="flex:none;color:var(--ink-4)"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.6"/><path d="M12.5 12.5 16 16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    <label class="sr" for="e404search">Search the site</label>
    <input id="e404search" type="search" placeholder="Search for what you were looking for…">
    <button class="btn btn-primary" type="submit">Search</button>
  </form>

  <h2 class="sr">Where to go instead</h2>
  <div class="grid g3 mt8">
    ${[['Biography', 'The full life, in five chapters', 'biography.html'],
       ['Achievements', 'The record and the ledger', 'achievements.html'],
       ['Latest News', 'Updates from the office', 'news.html'],
       ['Gallery', 'The photographic archive', 'gallery.html'],
       ['Contact', 'File a grievance, get a number', 'contact.html'],
       ['Sitemap', 'Everything, in one list', 'sitemap.html']]
      .map(([h, p, u], i) => `
      <a class="feat" href="${u}" data-r data-d="${(i % 3) + 1}">
        <h3 class="h4">${h}</h3><p class="mt2">${p}</p>
        <span class="btn-link mt4" style="display:inline-block">Go →</span>
      </a>`).join('')}
  </div>
</div></section>
`
};

/* =============================================================================
   SEARCH INDEX
   ========================================================================== */
const INDEX = [
  ['Home', 'index.html', 'Page', 'The record, the ledger, and the way in.', 'home ktr rama rao sircilla brs'],
  ['Biography', 'biography.html', 'About', 'Born Siddipet 1976. Five terms from Sircilla, nine years in the Telangana cabinet.', 'biography life story siddipet nizam college new york mba'],
  ['Vision & Mission', 'vision.html', 'About', 'Five commitments for the next decade, each with a measurable target.', 'vision mission water work cities transparency technology'],
  ['Achievements', 'achievements.html', 'About', 'What was built, and the Accountability Ledger of what was promised.', 'achievements record awards skoch audi ritz'],
  ['Accountability Ledger', 'achievements.html#ledger', 'Section', 'Twelve commitments including four not met.', 'ledger accountability promises transparency failures'],
  ['Testimonials', 'testimonials.html', 'About', 'Industry, founders, constituents — and the criticism.', 'testimonials quotes reviews criticism'],
  ['Development Initiatives', 'initiatives.html', 'Work', 'TS-iPASS, TS-bPASS, T-Hub, T-Works, We Hub, TASK, T-SAT, Mission Bhagiratha.', 'initiatives ipass bpass thub tworks wehub task tsat bhagiratha water grid medical devices park'],
  ['Speeches', 'speeches.html', 'Work', 'Full transcripts in Telugu and English, never clips.', 'speeches transcripts assembly davos bioasia'],
  ['Events & Campaigns', 'events.html', 'Work', 'Public meetings, clinics, industry convenings, campaign events.', 'events campaigns clinic schedule warangal nizamabad'],
  ['Latest News', 'news.html', 'Media', 'Updates from the office, published as primary source.', 'news updates statements press releases'],
  ['Press & Media', 'press.html', 'Media', 'Media kit, photography, verified quotes, named contact.', 'press media kit journalists photography download bio fact sheet'],
  ['Gallery', 'gallery.html', 'Media', 'The first-party photographic archive.', 'gallery photos archive images photographs'],
  ['Photos with KTR', 'photos-with-ktr.html', 'Media', 'Find your photograph, request the original, submit your own.', 'photos with ktr request original submit'],
  ['Social Wall', 'social.html', 'Media', 'Every public channel in one feed.', 'social wall twitter x facebook instagram youtube'],
  ['Contact & Grievances', 'contact.html', 'Office', 'File a grievance and receive a tracking number.', 'contact grievance camp office phone email address complaint'],
  ['Search', 'search.html', 'Utility', 'Search the whole site.', 'search find'],
  ['Sitemap', 'sitemap.html', 'Utility', 'Every page in one list.', 'sitemap index all pages'],
  ['Privacy Policy', 'privacy.html', 'Legal', 'How personal data would be handled.', 'privacy data cookies gdpr retention'],
  ['Terms & Conditions', 'terms.html', 'Legal', 'Use, licensing, corrections and the accessibility statement.', 'terms conditions licence accessibility wcag corrections']
];

/* =============================================================================
   WRITE
   ========================================================================== */
let count = 0;
Object.keys(PAGES).forEach(file => {
  const p = PAGES[file];
  fs.writeFileSync(path.join(OUT, file), layout({ file, ...p }), 'utf8');
  count++;
});

fs.mkdirSync(path.join(OUT, 'assets/js'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'assets/js/search-index.js'),
  '/* Generated by build.js — do not edit by hand */\nwindow.KTR_INDEX = ' +
  JSON.stringify(INDEX.map(([t, u, s, d, k]) => ({ t, u, s, d, k })), null, 0) + ';\n', 'utf8');

/* web app manifest */
fs.writeFileSync(path.join(OUT, 'site.webmanifest'), JSON.stringify({
  name: SITE.name, short_name: 'KTR', start_url: '/', display: 'standalone',
  background_color: '#FCFBF9', theme_color: '#E6007E',
  icons: [
    { src: 'assets/img/ktr-logo-96.png',  sizes: '96x96',   type: 'image/png' },
    { src: 'assets/img/ktr-logo-256.png', sizes: '256x256', type: 'image/png' },
    { src: 'assets/img/ktr-logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
  ]
}, null, 2), 'utf8');

/* robots + sitemap.xml */
fs.writeFileSync(path.join(OUT, 'robots.txt'),
  'User-agent: *\nAllow: /\nSitemap: https://www.ktramarao.com/sitemap.xml\n', 'utf8');

fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  Object.keys(PAGES).filter(f => f !== '404.html').map(f =>
    `  <url><loc>https://www.ktramarao.com/${f === 'index.html' ? '' : f}</loc>` +
    `<changefreq>${f === 'index.html' || f === 'news.html' ? 'daily' : 'monthly'}</changefreq>` +
    `<priority>${f === 'index.html' ? '1.0' : '0.7'}</priority></url>`).join('\n') +
  '\n</urlset>\n', 'utf8');

console.log('✓ Built ' + count + ' pages + search index + robots.txt + sitemap.xml');
