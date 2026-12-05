// ANSI styling: named colours, 256-colour indexes and truecolour hex.
const FG = { black: 30, red: 31, green: 32, yellow: 33, blue: 34, magenta: 35, cyan: 36, white: 37, gray: 90, grey: 90,
  brightRed: 91, brightGreen: 92, brightYellow: 93, brightBlue: 94, brightMagenta: 95, brightCyan: 96, brightWhite: 97 };
const ATTRS = { bold: 1, dim: 2, italic: 3, underline: 4, blink: 5, inverse: 7, hidden: 8, strikethrough: 9 };

function colourCode(value, isBg) {
  if (value == null) return null;
  if (typeof value === 'number') return `${isBg ? 48 : 38};5;${value}`;
  const hex = /^#?([0-9a-f]{6})$/i.exec(String(value));
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `${isBg ? 48 : 38};2;${(n >> 16) & 255};${(n >> 8) & 255};${n & 255}`;
  }
  const base = FG[value];
  if (base == null) throw new Error(`unknown colour: ${value}`);
  return String(isBg ? base + 10 : base);
}

/**
 * style(text, { fg, bg, bold, dim, italic, underline, inverse, ... })
 * fg/bg accept a colour name ('cyan'), a 256-colour index (0-255) or '#rrggbb'.
 */
export function style(text, opts = {}) {
  const codes = [];
  for (const [k, code] of Object.entries(ATTRS)) if (opts[k]) codes.push(code);
  const fg = colourCode(opts.fg, false);
  const bg = colourCode(opts.bg, true);
  if (fg) codes.push(fg);
  if (bg) codes.push(bg);
  if (!codes.length) return String(text);
  return `\x1b[${codes.join(';')}m${text}\x1b[0m`;
}

// Convenience shorthands: c.cyan('hi'), c.bold('hi'), c.bgRed('hi') …
export const c = {};
for (const name of Object.keys(FG)) {
  c[name] = (t) => style(t, { fg: name });
  c['bg' + name[0].toUpperCase() + name.slice(1)] = (t) => style(t, { bg: name });
}
for (const name of Object.keys(ATTRS)) c[name] = (t) => style(t, { [name]: true });

export const themes = {
  default: { accent: 'cyan', ok: 'green', warn: 'yellow', error: 'red', muted: 'gray', border: 'gray' },
  mono: { accent: 'white', ok: 'white', warn: 'white', error: 'white', muted: 'gray', border: 'gray' },
  sunset: { accent: '#ff7a59', ok: '#7bd88f', warn: '#ffc857', error: '#ff5c5c', muted: '#8a8fa3', border: '#5a5f7a' },
  ocean: { accent: '#38bdf8', ok: '#34d399', warn: '#fbbf24', error: '#f87171', muted: '#7d8aa5', border: '#33506e' },
};
