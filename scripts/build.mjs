#!/usr/bin/env node
/**
 * Build script — Sou. S.M. Lohia Junior College
 * ---------------------------------------------------------------
 * Assembles the shared chrome (head / header / drawer / footer /
 * search) with each page body in src/pages/, renders the content
 * lists from content/*.json at build time, and writes
 * assets/js/data.js + search-index.js for the browser.
 *
 *   node scripts/build.mjs
 *
 * No dependencies. Output is plain static HTML in the repo root.
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFile(path.join(ROOT, p), 'utf8');
const readJSON = async (p) => JSON.parse(await read(p));

const site = await readJSON('content/site.json');
const noticesFile = await readJSON('content/notices.json');
const results = await readJSON('content/results.json');
const events = await readJSON('content/events.json');
const sports = await readJSON('content/sports.json');
const faculty = await readJSON('content/faculty.json');

const notices = noticesFile.notices.slice();
const MESSAGE = 'Hello, I would like to know about admission to S.M. Lohia Junior College.';
const waNumber = (site.whatsappNumber || '').replace(/[^0-9]/g, '');
const WHATSAPP_HREF = `https://wa.me/${waNumber ? waNumber : ''}?text=${encodeURIComponent(MESSAGE)}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const pad = (n) => String(n).padStart(2, '0');
function dateParts(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { day: pad(d), month: MONTHS[m - 1], year: y, long: `${d} ${MONTHS_LONG[m - 1]} ${y}` };
}
const categoryClass = {
  exam: 'tag--exam',
  event: 'tag--event',
  general: 'tag--general',
  urgent: 'tag--urgent',
  admission: 'tag--admission'
};

/* ------------------------------------------------------------------ *
 * Renderers
 * ------------------------------------------------------------------ */
const PDF_ICON = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 1.5h5.2L13 5.3V14.5H4z" stroke="currentColor" stroke-width="1.1"/><path d="M9 1.7V5.4h3.6" stroke="currentColor" stroke-width="1.1"/><path d="M6 11.6h4" stroke="currentColor" stroke-width="1.1"/></svg>';

function noticeItem(notice, index) {
  const d = dateParts(notice.date);
  const category = (notice.category || 'General').toLowerCase();
  const tagClass = categoryClass[category] || 'tag--general';
  const sample = notice.demo ? '<span class="tag tag--sample">Sample</span>' : '';
  const haystack = `${notice.title} ${notice.summary || ''} ${notice.category} ${d.long}`.toLowerCase();
  const file = notice.file
    ? `<a class="notice__file" href="${esc(notice.file)}" download>${PDF_ICON}<span>Download PDF</span>${notice.pages ? `<small>${esc(notice.pages)}</small>` : ''}</a>`
    : `<span class="caption">PDF available at the college office.</span>`;
  return `
      <li class="notice" data-category="${esc(category)}" data-text="${esc(haystack)}">
        <p class="notice__date"><strong>${d.day}</strong><span>${d.month} ${d.year}</span></p>
        <div class="notice__body">
          <div class="notice__head"><span class="tag ${tagClass}">${esc(notice.category)}</span>${sample}</div>
          <h3 class="notice__title">${esc(notice.title)}</h3>
          ${notice.summary ? `<p class="notice__summary">${esc(notice.summary)}</p>` : ''}
          ${file}
        </div>
      </li>`;
}

function renderNotices(list, limit) {
  const subset = limit ? list.slice(0, limit) : list;
  return `<ol class="notice-list" data-notice-list>${subset.map(noticeItem).join('')}</ol>`;
}

function renderLatestStrip(list) {
  return `<ul>${list.slice(0, 3).map((n) => {
    const d = dateParts(n.date);
    return `<li><a href="notices.html"><time datetime="${n.date}">${d.day} ${d.month}</time>${esc(n.title)}</a></li>`;
  }).join('')}</ul>`;
}

function renderResultsRows() {
  return results.toppers.map((t) => {
    const name = t.published ? t.name : '[TO BE PROVIDED]';
    const pct = t.percentage == null ? '[TO BE PROVIDED]' : `${t.percentage.toFixed(2)}%`;
    return `<tr data-year="${t.year}" data-stream="${esc(t.stream)}" data-name="${esc(name)}">
              <td data-label="Year" class="num">${t.year}</td>
              <td data-label="Stream">${esc(t.stream)}</td>
              <td data-label="Topper"><span class="name">${esc(name)}</span></td>
              <td data-label="Percentage" class="num">${pct}</td>
              <td data-label="Distinction">${esc(t.distinction || '')}</td>
            </tr>`;
  }).join('');
}

function renderPassRates() {
  return results.pass_rates.map((p) => `<tr>
              <td data-label="Year" class="num">${p.year}</td>
              <td data-label="Stream">${esc(p.stream)}</td>
              <td data-label="HSC pass rate" class="num">${esc(p.pass)}</td>
              <td data-label="Note">${esc(p.note || '')}</td>
            </tr>`).join('');
}

function renderResultsYears() {
  const years = [...new Set(results.toppers.map((t) => t.year))].sort((a, b) => b - a);
  const streams = [...new Set(results.toppers.map((t) => t.stream))];
  return {
    years: years.map((y) => `<option value="${y}">${y}</option>`).join(''),
    streams: streams.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('')
  };
}

const KIND_CLASS = {
  Exam: 'tag--exam', PTM: 'tag--event', Sports: 'tag--event',
  Cultural: 'tag--event', Admission: 'tag--admission', Holiday: 'tag--general', General: 'tag--general'
};

function renderCalendar() {
  return events.months.map((month) => {
    const d = dateParts(`${month.month}-01`);
    const items = month.events.map((event) => {
      const when = event.date ? dateParts(event.date).long : 'Date to be announced';
      return `<li data-kind="${esc(event.kind)}">
          <p class="month__date"><span class="dot dot--blue" aria-hidden="true"></span>${esc(when)}</p>
          <p class="month__title">${esc(event.title)}</p>
          ${event.detail ? `<p class="month__detail">${esc(event.detail)}</p>` : ''}
        </li>`;
    }).join('');
    return `<section class="month">
        <header class="month__head">
          <h2 class="month__name">${esc(month.label || `${MONTHS_LONG[d.year && 0]} ${d.year}`)}</h2>
          <p class="month__count">${month.events.length} ${month.events.length === 1 ? 'date' : 'dates'}</p>
        </header>
        <ul class="month__list">${items}</ul>
      </section>`;
  }).join('');
}

function renderSports() {
  return sports.timeline.map((row) => `<div class="sport-row">
        <p class="sport-row__period">${esc(row.period)}</p>
        <p class="sport-row__meta"><span class="tag ${row.level === 'National' ? 'tag--admission' : 'tag--event'}">${esc(row.level)}</span>${esc(row.sport)}</p>
        <p class="sport-row__result">${esc(row.result)}</p>
      </div>`).join('');
}

function initials(name) {
  if (!name || name.indexOf('TO BE PROVIDED') > -1) return '';
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/* Placeholder portrait: initials when a name is known, silhouette when not */
function portraitPlaceholder(name, label) {
  const known = initials(name);
  const inner = known
    ? `<span class="portrait-ph__initials" aria-hidden="true">${esc(known)}</span>`
    : `<svg class="portrait-ph__figure" viewBox="0 0 64 64" fill="none" aria-hidden="true">
         <circle cx="32" cy="24" r="10.5" stroke="currentColor" stroke-width="1.4"/>
         <path d="M12 55c2.5-11.5 10.3-18 20-18s17.5 6.5 20 18" stroke="currentColor" stroke-width="1.4"/>
       </svg>`;
  return `<div class="portrait-ph" role="img" aria-label="${esc(label)}">
      ${inner}
      <span class="portrait-ph__note">Portrait pending</span>
    </div>`;
}

function renderFaculty() {
  return faculty.faculty.map((person, i) => {
    const known = person.name && person.name.indexOf('TO BE PROVIDED') === -1;
    const media = person.photo
      ? `<img src="${esc(person.photo)}" alt="Portrait of ${esc(person.name)}" width="300" height="400" loading="lazy">`
      : portraitPlaceholder(person.name, `Portrait of the ${person.department} faculty member, to be provided`);
    return `<article class="faculty-card">
        <div class="faculty-card__media">${media}</div>
        <p class="faculty-card__dept">${esc(person.department)}</p>
        <h3 class="faculty-card__name">${known ? esc(person.name) : '<span class="tbc">Name to be provided</span>'}</h3>
        <p class="faculty-card__meta">${esc(person.role)}${person.qualification && known ? `<br>${esc(person.qualification)}` : ''}</p>
      </article>`;
  }).join('');
}

function renderAlumniInitials(name) {
  return esc(initials(name));
}

/* ------------------------------------------------------------------ *
 * Front matter:  ---\n{ "title": "..." }\n---\n<body html>
 * ------------------------------------------------------------------ */
function parsePage(raw, file) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing JSON front matter`);
  return { meta: JSON.parse(match[1]), body: match[2].trim() };
}

function textOnly(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&mdash;/g, '—')
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;|&rdquo;/g, '“')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function headings(html) {
  const out = [];
  const re = /<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi;
  let m;
  while ((m = re.exec(html))) {
    const t = textOnly(m[1]);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

const partial = async (name) => read(`src/partials/${name}.html`);
const fill = (template, values) => template.replace(/\{\{\s*([A-Z0-9_]+)\s*\}\}/g, (m, key) =>
  Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : m);

/* ------------------------------------------------------------------ *
 * Page inventory
 * ------------------------------------------------------------------ */
const PAGES = [
  'index', 'about', 'academics', 'admissions', 'campus-life',
  'achievements', 'contact', 'mcvc', 'notices', 'results',
  'faculty', 'events', 'disclosures', 'accessibility'
];

const head = await partial('head');
const header = await partial('header');
const drawer = await partial('drawer');
const footer = await partial('footer');
const search = await partial('search');
const scripts = await partial('scripts');
const infoBar = await partial('info-bar');
const waFloat = await partial('wa-float');

const resultsOptions = renderResultsYears();

const CONTENT = {
  NOTICE_LIST: renderNotices(notices),
  NOTICE_COUNT: String(notices.length),
  LATEST_NOTICES: renderLatestStrip(notices),
  RESULTS_ROWS: renderResultsRows(),
  PASS_RATE_ROWS: renderPassRates(),
  RESULT_YEARS: resultsOptions.years,
  RESULT_STREAMS: resultsOptions.streams,
  EVENTS_CALENDAR: renderCalendar(),
  SPORTS_TIMELINE: renderSports(),
  NATIONAL_SELECTIONS: sports.national_selections,
  FACULTY_CARDS: renderFaculty(),
  PRINCIPAL_NAME: faculty.principal.name,
  PRINCIPAL_QUALIFICATION: faculty.principal.qualification,
  PRINCIPAL_MESSAGE: faculty.principal.message,
  PRINCIPAL_INITIALS: initials(faculty.principal.name),
  PRINCIPAL_PORTRAIT: portraitPlaceholder(faculty.principal.name, 'Portrait of the Principal, to be provided')
};

const built = [];

for (const slug of PAGES) {
  const source = slug === 'index' ? 'home' : slug;
  const raw = await read(`src/pages/${source}.html`);
  const { meta, body } = parsePage(raw, source);
  const url = slug === 'index' ? 'index.html' : `${slug}.html`;
  const mode = meta.mode || 'explore';

  const chrome = {
    SITE_NAME: site.name,
    SHORT_NAME: site.shortName,
    BRAND_SHORT: site.brandShort || site.shortName,
    SOCIETY: site.society,
    PHONE: site.phone,
    PHONE_HREF: site.phoneHref,
    ADDRESS_LINE1: site.address.line1,
    ADDRESS_LINE2: site.address.line2,
    ADDRESS_CITY: site.address.city,
    ADDRESS_STATE: site.address.state,
    ADDRESS_PIN: site.address.pin,
    SOCIETY_SITE: site.societyWebsite,
    CAP_PORTAL: site.capPortal,
    MAP_LINK: site.mapLink,
    MAP_EMBED: site.mapEmbed,
    ADMISSION_YEAR: site.admissionYear,
    YEAR: new Date().getFullYear(),
    URL: url,
    TITLE: meta.title,
    DESCRIPTION: meta.description,
    OG_IMAGE: meta.image || 'assets/img/web/hero-campus-1100.webp',
    MODE: mode,
    HEADER_MOD: meta.overlayHeader ? 'site-head--over' : '',
    BODY_CLASS: [mode === 'info' ? 'is-info' : 'is-explore', meta.bodyClass || ''].filter(Boolean).join(' '),
    WHATSAPP_HREF,
    WHATSAPP_MESSAGE: MESSAGE,
    ...CONTENT
  };

  const bodyRendered = fill(body, chrome);

  let headerHTML = fill(header, chrome);
  if (meta.nav) {
    headerHTML = headerHTML.replace(
      new RegExp(`(<a[^>]*data-nav="${meta.nav}"[^>]*)>`),
      '$1 aria-current="page">'
    );
  }

  let infoBarHTML = '';
  if (mode === 'info') {
    infoBarHTML = fill(infoBar, chrome).replace(
      new RegExp(`(<a href="${url}")`),
      '$1 aria-current="page"'
    );
  }

  const html = `<!doctype html>
<html lang="en-IN">
${fill(head, chrome)}
<body class="${chrome.BODY_CLASS}">
<a class="skip-link" href="#main">Skip to content</a>
${headerHTML}
${infoBarHTML}
${fill(drawer, chrome)}
<main id="main" tabindex="-1">
${bodyRendered}
</main>
${fill(waFloat, chrome)}
${fill(footer, chrome)}
${fill(search, chrome)}
${fill(scripts, chrome)}
</body>
</html>
`;

  await writeFile(path.join(ROOT, url), html, 'utf8');
  built.push({
    url,
    title: meta.title,
    mode,
    text: textOnly(bodyRendered),
    headings: headings(bodyRendered)
  });
  console.log(`  ✓ ${url.padEnd(20)} ${meta.title}`);
}

/* ------------------------------------------------------------------ *
 * Runtime data bundle (used by forms and enhancements only)
 * ------------------------------------------------------------------ */
const data = {
  site,
  notices,
  results: { toppers: results.toppers, pass_rates: results.pass_rates },
  events: events.months,
  sports,
  faculty
};

await writeFile(
  path.join(ROOT, 'assets/js/data.js'),
  `/* Generated by scripts/build.mjs — edit the files in content/ instead. */\nwindow.SITE_DATA = ${JSON.stringify(data, null, 2)};\n`,
  'utf8'
);

const index = built.map((page, i) => ({
  id: i,
  url: page.url,
  title: page.title.split(/\s+[|—]\s+/)[0],
  mode: page.mode,
  headings: page.headings,
  excerpt: page.text.slice(0, 700),
  search: `${page.title} ${page.headings.join(' ')} ${page.text}`.slice(0, 4000).toLowerCase()
}));

await writeFile(
  path.join(ROOT, 'assets/js/search-index.js'),
  `/* Generated by scripts/build.mjs */\nwindow.SEARCH_INDEX = ${JSON.stringify(index)};\n`,
  'utf8'
);

console.log(`\nBuilt ${built.length} pages · ${index.length} search entries · ${notices.length} notices`);
