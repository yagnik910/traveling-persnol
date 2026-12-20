// Reads travel records out of PDF and Word (.docx) files.
//
// Step 1 - turn the file into "rows" (each row is a list of cell strings).
// Step 2 - turn rows into record candidates (name, dates, days, flight) and validate them.
//
// Steps are separate so they can be tested without a browser.

import { validateMobile } from '../utils/phone';
import { addDaysISO, diffDaysISO, parseISODate, toISODate } from '../utils/dates';

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const MAX_RECORDS = 500;

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const STATUS_WORDS = /\b(upcoming|ongoing|completed)\b/gi;

// ---------------------------------------------------------------- dates

const DATE_PATTERNS = [
  // 2026-12-06
  { re: /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g, pick: (m) => [+m[1], +m[2], +m[3]] },
  // 06/12/2026, 06-12-2026, 06.12.2026  (day first, like the rest of the app)
  {
    re: /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g,
    pick: (m) => {
      let d = +m[1];
      let mo = +m[2];
      if (mo > 12 && d <= 12) [d, mo] = [mo, d];
      return [+m[3], mo, d];
    },
  },
  // 06 Dec 2026, 6th December 2026, 06-Dec-2026
  {
    re: /\b(\d{1,2})(?:st|nd|rd|th)?[\s.,-]+([A-Za-z]{3,9})\.?,?[\s-]+(\d{4})\b/g,
    pick: (m) => [+m[3], MONTHS[m[2].slice(0, 3).toLowerCase()], +m[1]],
    ok: (m) => MONTHS[m[2].slice(0, 3).toLowerCase()],
  },
  // Dec 6, 2026
  {
    re: /\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/g,
    pick: (m) => [+m[3], MONTHS[m[1].slice(0, 3).toLowerCase()], +m[2]],
    ok: (m) => MONTHS[m[1].slice(0, 3).toLowerCase()],
  },
];

function pad(n) {
  return String(n).padStart(2, '0');
}

function toIso([y, m, d]) {
  if (!y || !m || !d || y < 1900 || y > 2100) return '';
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  return parseISODate(iso) ? iso : '';
}

// Every date found in a piece of text, in order, with its position.
export function findDates(text) {
  const found = [];
  for (const { re, pick, ok } of DATE_PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      if (ok && !ok(m)) continue;
      const iso = toIso(pick(m));
      if (!iso) continue;
      const start = m.index;
      const end = start + m[0].length;
      if (found.some((f) => start < f.end && end > f.start)) continue; // overlaps an earlier match
      found.push({ iso, start, end });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------- rows from files

function clean(text) {
  return String(text ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Rows from a .docx file. `parseHtml` is DOMParser-compatible so tests can inject one. */
export function rowsFromDocxHtml(html, parseHtml = (h) => new DOMParser().parseFromString(h, 'text/html')) {
  const doc = parseHtml(html);
  const rows = [];
  const walk = (node) => {
    for (const el of Array.from(node.children)) {
      const tag = el.tagName.toLowerCase();
      if (tag === 'table') {
        for (const tr of Array.from(el.querySelectorAll('tr'))) {
          const cells = Array.from(tr.children).map((c) => clean(c.textContent));
          if (cells.some(Boolean)) rows.push(cells);
        }
      } else if (tag === 'p' || tag === 'li' || /^h[1-6]$/.test(tag)) {
        // A paragraph can hold a tab / pipe separated line.
        const text = (el.textContent || '').replace(/\u00a0/g, ' ');
        const parts = text.includes('\t') || text.includes('|') ? text.split(/\t|\|/).map(clean) : [clean(text)];
        if (parts.some(Boolean)) rows.push(parts.filter((p, i) => p || parts.length === 1 || i === 0));
      } else {
        walk(el);
      }
    }
  };
  walk(doc.body);
  return rows;
}

/** Rows from a PDF. `pdfjs` is the pdf.js module, `data` an ArrayBuffer / Uint8Array. */
export async function rowsFromPdf(pdfjs, data) {
  const pdf = await pdfjs.getDocument({ data, useSystemFonts: true }).promise;
  const rows = [];
  let chars = 0;
  for (let p = 1; p <= pdf.numPages; p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items
      .filter((i) => typeof i.str === 'string' && i.str.trim() !== '')
      .map((i) => ({ x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.height || i.transform[3] || 10), s: i.str }));
    chars += items.reduce((n, i) => n + i.s.length, 0);

    // Group text pieces into lines by their vertical position.
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const it of items) {
      const line = lines.find((l) => Math.abs(l.y - it.y) <= Math.max(2.5, it.h * 0.35));
      if (line) line.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    }
    lines.sort((a, b) => b.y - a.y);

    for (const line of lines) {
      line.items.sort((a, b) => a.x - b.x);
      const cells = [];
      let cur = '';
      let prevEnd = null;
      for (const it of line.items) {
        const gap = prevEnd === null ? 0 : it.x - prevEnd;
        const bigGap = prevEnd !== null && gap > Math.max(6, it.h * 0.9);
        if (bigGap) {
          cells.push(clean(cur));
          cur = it.s;
        } else {
          cur += (prevEnd !== null && gap > it.h * 0.15 && !cur.endsWith(' ') && !it.s.startsWith(' ') ? ' ' : '') + it.s;
        }
        prevEnd = it.x + it.w;
      }
      cells.push(clean(cur));
      if (cells.some(Boolean)) rows.push(cells.filter(Boolean));
    }
  }
  if (chars === 0) {
    const err = new Error('This PDF has no readable text (it may be a scanned image).');
    err.code = 'NO_TEXT';
    throw err;
  }
  return rows;
}

// ---------------------------------------------------------------- rows -> candidates

function headerMap(cells) {
  const map = {};
  cells.forEach((raw, i) => {
    const c = raw.toLowerCase();
    let f = null;
    if (/mobile|phone|whatsapp|contact\s*(no|num)|\bcell\b/.test(c)) f = 'mobile_number';
    else if (/(from|depart|origin|source).*airport|airport.*(from|depart|origin)|^origin$/.test(c)) f = 'from_airport';
    else if (/(to|arriv|dest).*airport|airport.*(to|arriv|dest)|^destination$/.test(c)) f = 'to_airport';
    else if (/airport|route|sector|^from\s*(->|→|to\b)/.test(c)) f = 'route';
    else if (/flight|airline|carrier/.test(c)) f = 'flight_name';
    else if (/going|depart|start|from/.test(c)) f = 'going_date';
    else if (/coming|return|arriv|^end|to date/.test(c)) f = 'coming_date';
    else if (/stay|days|duration|night/.test(c)) f = 'staying_days';
    else if (/name|travell?er|person|passenger/.test(c)) f = 'name';
    else if (/status/.test(c)) f = 'status';
    else if (/^(#|no\.?|sr\.?( no\.?)?|s\.?no\.?|sl\.?( no\.?)?)$/.test(c)) f = 'index';
    if (f && !(f in map)) map[f] = i;
  });
  const needed = ['name', 'going_date'];
  return needed.every((k) => k in map) && Object.keys(map).length >= 3 ? map : null;
}

function parseDays(text) {
  const m = String(text ?? '').match(/\b(\d{1,4})\b/);
  return m ? Number(m[1]) : null;
}

// A single "Airport" / "Route" cell like "DXB → DEL" is split into From and To.
function splitRoute(route, from, to) {
  if (from || to || !route) return { from_airport: from, to_airport: to };
  const parts = String(route).split(/\s*(?:→|->|–>|=>|>|\sto\s)\s*/i);
  if (parts.length === 2) return { from_airport: clean(parts[0]), to_airport: clean(parts[1]) };
  return { from_airport: clean(route), to_airport: '' };
}

function fromHeaderCells(cells, map) {
  const get = (k) => (k in map ? cells[map[k]] ?? '' : '');
  const going = findDates(get('going_date'))[0]?.iso || '';
  const coming = findDates(get('coming_date'))[0]?.iso || '';
  return {
    name: clean(get('name')),
    mobile_number: clean(get('mobile_number')),
    going_date: going,
    coming_date: coming,
    staying_days: parseDays(get('staying_days')),
    flight_name: clean(get('flight_name')),
    ...splitRoute(get('route'), clean(get('from_airport')), clean(get('to_airport'))),
  };
}

function fromLine(cells) {
  const text = cells.join(' ').replace(/\s+/g, ' ').trim();
  const dates = findDates(text);
  if (dates.length === 0) return null;

  const first = dates[0];
  const last = dates[dates.length - 1];
  let before = text.slice(0, first.start).trim();
  const between = dates.length > 1 ? text.slice(first.end, last.start) : '';
  let after = text.slice(last.end).replace(STATUS_WORDS, ' ').trim();

  // Leading "1" / "1." / "1)" row number.
  before = before.replace(/^\d{1,3}[.)]?\s+(?=\S)/, '').trim();

  // A phone number written next to the name.
  let mobile = '';
  let nameOnly = before;
  const ph = before.match(/\+?\d[\d\s().-]{5,}\d/);
  if (ph && ph[0].replace(/\D/g, '').length >= 7) {
    mobile = ph[0].trim();
    nameOnly = (before.slice(0, ph.index) + ' ' + before.slice(ph.index + ph[0].length)).replace(/\s+/g, ' ');
  }

  let days = null;
  if (dates.length > 1) {
    days = parseDays(between);
  } else {
    after = after.replace(/^[\s,:;|-]+/, '');
    const m = after.match(/^(\d{1,4})\b\s*(?:days?|nights?)?\s*/i);
    if (m) {
      days = Number(m[1]);
      after = after.slice(m[0].length).trim();
    }
  }

  // Not a travel row: a lone date with no days (title lines, "Generated on ...", footers).
  if (dates.length < 2 && days === null) return null;

  return {
    name: nameOnly.replace(/[\s,:;|-]+$/, '').trim(),
    mobile_number: mobile,
    going_date: first.iso,
    coming_date: dates.length > 1 ? last.iso : '',
    staying_days: days,
    flight_name: after.replace(/^[\s,:;|-]+/, '').trim(),
    from_airport: '',
    to_airport: '',
  };
}

export function normaliseKey(r) {
  return `${r.name.trim().toLowerCase()}|${r.going_date}|${r.flight_name.trim().toLowerCase()}`;
}

// Same rules as the Add / Edit form.
function finalise(raw) {
  const blank = (v) => {
    const c = clean(v);
    return c === '-' || c === '—' ? '' : c;
  };
  const r = { ...raw, name: clean(raw.name), mobile_number: blank(raw.mobile_number), flight_name: clean(raw.flight_name), from_airport: blank(raw.from_airport), to_airport: blank(raw.to_airport), note: '' };
  const errors = [];

  let { going_date: going, coming_date: coming, staying_days: days } = r;

  if (going && coming && days != null) {
    const diff = diffDaysISO(going, coming);
    if (diff !== null && diff > 0 && diff !== days) {
      r.note = `Staying days changed from ${days} to ${diff} to match the dates.`;
      days = diff;
    }
  } else if (going && coming && days == null) {
    const diff = diffDaysISO(going, coming);
    if (diff !== null && diff > 0) days = diff;
  } else if (going && !coming && days != null && Number.isInteger(days) && days > 0) {
    coming = addDaysISO(going, days);
  }

  if (!r.name) errors.push('Name is missing');
  else if (r.name.length > 120) errors.push('Name is longer than 120 characters');
  if (!going) errors.push('Going date is missing');
  if (days == null || !Number.isInteger(days) || days < 1) errors.push('Staying days is missing');
  else if (days > 3650) errors.push('Staying days is above 3650');
  if (!coming) errors.push('Coming date is missing');
  else if (going && coming <= going) errors.push('Coming date must be after going date');
  if (!r.flight_name) errors.push('Flight name is missing');
  else if (r.flight_name.length > 120) errors.push('Flight name is longer than 120 characters');
  const mobileErr = validateMobile(r.mobile_number);
  if (mobileErr) errors.push(`Mobile number: ${mobileErr}`);
  if (r.from_airport.length > 120) errors.push('From airport is longer than 120 characters');
  if (r.to_airport.length > 120) errors.push('To airport is longer than 120 characters');

  return { ...r, going_date: going, coming_date: coming, staying_days: days, errors };
}

/**
 * @param {string[][]} rows
 * @returns {Array} candidates: { name, going_date, staying_days, coming_date, flight_name, errors[], note }
 */
export function candidatesFromRows(rows) {
  const out = [];
  let map = null;
  for (const cells of rows) {
    const asHeader = headerMap(cells);
    if (asHeader) {
      map = asHeader;
      continue;
    }
    let raw = null;
    if (map && cells.length > Math.max(...Object.values(map))) {
      const viaHeader = fromHeaderCells(cells, map);
      // Keep rows with a name and flight even if the date is unreadable, so the person sees them flagged.
      if (viaHeader.going_date || (viaHeader.name && viaHeader.flight_name)) raw = viaHeader;
    }
    if (!raw) raw = fromLine(cells);
    if (!raw) continue;
    out.push(finalise(raw));
  }
  return out;
}

// ---------------------------------------------------------------- entry point (browser)

export async function readRecordsFromFile(file) {
  const name = file.name || 'file';
  const lower = name.toLowerCase();
  if (file.size > MAX_FILE_BYTES) throw new Error(`${name} is too large (limit ${MAX_FILE_BYTES / 1024 / 1024} MB).`);

  let rows;
  if (lower.endsWith('.docx')) {
    const mammoth = (await import('mammoth/mammoth.browser')).default;
    const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
    rows = rowsFromDocxHtml(value);
  } else if (lower.endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const worker = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
    pdfjs.GlobalWorkerOptions.workerSrc = worker;
    rows = await rowsFromPdf(pdfjs, new Uint8Array(await file.arrayBuffer()));
  } else if (lower.endsWith('.doc')) {
    throw new Error(`${name}: old .doc files are not supported. Save it as .docx or PDF and try again.`);
  } else {
    throw new Error(`${name}: only PDF and Word (.docx) files are supported.`);
  }
  return candidatesFromRows(rows);
}

export { toISODate };
