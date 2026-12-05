// Visible-width aware text helpers. ANSI escape sequences occupy no cells;
// East-Asian wide ranges and most emoji occupy two.
const ANSI_RE = /\x1b\[[0-9;]*m/g;

export function stripAnsi(s) {
  return String(s).replace(ANSI_RE, '');
}

function charWidth(cp) {
  if (cp === 0) return 0;
  if (cp < 32 || (cp >= 0x7f && cp < 0xa0)) return 0;
  if (
    (cp >= 0x1100 && cp <= 0x115f) || // Hangul Jamo
    (cp >= 0x2e80 && cp <= 0xa4cf) || // CJK radicals..Yi
    (cp >= 0xac00 && cp <= 0xd7a3) || // Hangul syllables
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK compat ideographs
    (cp >= 0xfe30 && cp <= 0xfe6f) || // CJK compat forms
    (cp >= 0xff00 && cp <= 0xff60) || // fullwidth forms
    (cp >= 0x1f300 && cp <= 0x1f9ff) || // emoji
    (cp >= 0x20000 && cp <= 0x3fffd)
  ) return 2;
  return 1;
}

export function visibleWidth(s) {
  let w = 0;
  for (const ch of stripAnsi(s)) w += charWidth(ch.codePointAt(0));
  return w;
}

/** Truncate to `width` visible cells, appending `ellipsis` when cut. ANSI-safe. */
export function truncate(s, width, ellipsis = '…') {
  s = String(s);
  if (width <= 0) return '';
  if (visibleWidth(s) <= width) return s;
  const budget = Math.max(0, width - visibleWidth(ellipsis));
  let out = '', used = 0, i = 0;
  while (i < s.length) {
    const m = /^\x1b\[[0-9;]*m/.exec(s.slice(i));
    if (m) { out += m[0]; i += m[0].length; continue; }
    const ch = String.fromCodePoint(s.codePointAt(i));
    const cw = charWidth(ch.codePointAt(0));
    if (used + cw > budget) break;
    out += ch; used += cw; i += ch.length;
  }
  return out + ellipsis + (s.includes('\x1b[') ? '\x1b[0m' : '');
}

/** Pad (or truncate) to exactly `width` visible cells. align: left|right|center */
export function pad(s, width, align = 'left') {
  s = truncate(s, width);
  const gap = width - visibleWidth(s);
  if (gap <= 0) return s;
  if (align === 'right') return ' '.repeat(gap) + s;
  if (align === 'center') {
    const l = Math.floor(gap / 2);
    return ' '.repeat(l) + s + ' '.repeat(gap - l);
  }
  return s + ' '.repeat(gap);
}

/** Word-wrap plain or styled text to `width` visible cells. Returns lines. */
export function wrap(s, width) {
  if (width <= 0) return [];
  const lines = [];
  for (const para of String(s).split('\n')) {
    if (para === '') { lines.push(''); continue; }
    let line = '';
    for (const word of para.split(/ +/)) {
      if (word === '') continue;
      if (visibleWidth(word) > width) { // hard-split overlong words
        if (line) { lines.push(line); line = ''; }
        let rest = word;
        while (visibleWidth(rest) > width) {
          lines.push(truncate(rest, width, ''));
          rest = stripAnsi(rest).slice(width);
        }
        line = rest;
        continue;
      }
      const next = line ? line + ' ' + word : word;
      if (visibleWidth(next) > width) { lines.push(line); line = word; }
      else line = next;
    }
    lines.push(line);
  }
  return lines;
}
