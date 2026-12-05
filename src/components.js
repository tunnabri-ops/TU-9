// Components are pure functions: data in, array of styled lines out.
// Compose them with row()/stack() and hand the lines to the app runtime.
import { pad, truncate, visibleWidth, wrap } from './text.js';
import { style, themes } from './style.js';

const BORDERS = {
  rounded: ['╭', '╮', '╰', '╯', '─', '│'],
  square: ['┌', '┐', '└', '┘', '─', '│'],
  double: ['╔', '╗', '╚', '╝', '═', '║'],
  bold: ['┏', '┓', '┗', '┛', '━', '┃'],
};

/** Bordered box around lines (string = wrapped text). width includes borders. */
export function box(content, { title = '', width = 40, border = 'rounded', theme = themes.default, padding = 1 } = {}) {
  const [tl, tr, bl, br, h, v] = BORDERS[border] ?? BORDERS.rounded;
  const inner = Math.max(1, width - 2 - padding * 2);
  const raw = Array.isArray(content) ? content : wrap(content, inner);
  const bc = (s) => style(s, { fg: theme.border });
  const titleText = title ? ` ${truncate(title, Math.max(0, width - 6))} ` : '';
  const topFill = Math.max(0, width - 2 - visibleWidth(titleText));
  const lines = [bc(tl + h) + (title ? style(titleText, { fg: theme.accent, bold: true }) : '') + bc(h.repeat(Math.max(0, topFill - 1)) + tr)];
  for (const line of raw) {
    lines.push(bc(v) + ' '.repeat(padding) + pad(line, inner) + ' '.repeat(padding) + bc(v));
  }
  lines.push(bc(bl + h.repeat(width - 2) + br));
  return lines;
}

/** Horizontal bar: progressBar(0.42, { width: 24 }) -> '██████████░░░░░░░░░░░░░░ 42%' */
export function progressBar(ratio, { width = 24, theme = themes.default, showPercent = true, label = '' } = {}) {
  const r = Math.min(1, Math.max(0, Number(ratio) || 0));
  const filled = Math.round(r * width);
  const bar = style('█'.repeat(filled), { fg: theme.accent }) + style('░'.repeat(width - filled), { fg: theme.muted });
  const pct = showPercent ? ` ${String(Math.round(r * 100)).padStart(3)}%` : '';
  return (label ? pad(label, 12) + ' ' : '') + bar + pct;
}

/** Vertical-ish bar chart from [{label, value}] using horizontal bars. */
export function barChart(data, { width = 30, theme = themes.default } = {}) {
  if (!data.length) return [];
  const max = Math.max(...data.map((d) => d.value), 1);
  const labelW = Math.max(...data.map((d) => visibleWidth(d.label)));
  return data.map((d) => {
    const filled = Math.max(d.value > 0 ? 1 : 0, Math.round((d.value / max) * width));
    return pad(d.label, labelW, 'right') + ' ' +
      style('█'.repeat(filled), { fg: theme.accent }) + ' ' + d.value;
  });
}

const SPARK = '▁▂▃▄▅▆▇█';
export function sparkline(values, { theme = themes.default } = {}) {
  if (!values.length) return '';
  const max = Math.max(...values), min = Math.min(...values);
  const span = max - min || 1;
  return style(values.map((v) => SPARK[Math.min(7, Math.floor(((v - min) / span) * 8))]).join(''), { fg: theme.accent });
}

/** Table from headers + rows (arrays of strings/numbers). */
export function table(headers, rows, { theme = themes.default } = {}) {
  const cols = headers.length;
  const widths = headers.map((h, i) =>
    Math.max(visibleWidth(String(h)), ...rows.map((r) => visibleWidth(String(r[i] ?? '')))));
  const fmt = (cells, styler) => cells.map((cell, i) => {
    const s = pad(String(cell ?? ''), widths[i], typeof cell === 'number' ? 'right' : 'left');
    return styler ? styler(s) : s;
  }).join(style(' │ ', { fg: theme.border }));
  const sep = widths.map((w) => '─'.repeat(w)).join(style('─┼─', { fg: theme.border }));
  return [fmt(headers, (s) => style(s, { fg: theme.accent, bold: true })),
    style(sep, { fg: theme.border }), ...rows.map((r) => fmt(r))];
}

/** Selectable list; `selected` index is highlighted with a cursor. */
export function list(items, { selected = 0, theme = themes.default, marker = '❯' } = {}) {
  return items.map((item, i) => i === selected
    ? style(`${marker} ${item}`, { fg: theme.accent, bold: true })
    : `  ${item}`);
}

export const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
export function spinner(tick, label = '', { theme = themes.default } = {}) {
  const frame = SPINNER_FRAMES[Math.abs(tick) % SPINNER_FRAMES.length];
  return style(frame, { fg: theme.accent }) + (label ? ' ' + label : '');
}

export function badge(text, { theme = themes.default, tone = 'accent' } = {}) {
  return style(` ${text} `, { bg: theme[tone] ?? theme.accent, fg: 'black', bold: true });
}

export function divider(width = 40, { label = '', theme = themes.default } = {}) {
  if (!label) return style('─'.repeat(width), { fg: theme.border });
  const text = ` ${label} `;
  const left = Math.max(0, Math.floor((width - visibleWidth(text)) / 2));
  return style('─'.repeat(left), { fg: theme.border }) +
    style(text, { fg: theme.muted }) +
    style('─'.repeat(Math.max(0, width - left - visibleWidth(text))), { fg: theme.border });
}

/** Place blocks side by side. Each block: { lines, width }. gap spaces between. */
export function row(blocks, { gap = 2 } = {}) {
  const height = Math.max(0, ...blocks.map((b) => b.lines.length));
  const out = [];
  for (let y = 0; y < height; y++) {
    out.push(blocks.map((b) => pad(b.lines[y] ?? '', b.width)).join(' '.repeat(gap)).trimEnd());
  }
  return out;
}

/** Stack blocks vertically with `gap` blank lines between. */
export function stack(blocks, { gap = 1 } = {}) {
  const out = [];
  blocks.forEach((lines, i) => {
    if (i > 0) for (let g = 0; g < gap; g++) out.push('');
    out.push(...lines);
  });
  return out;
}
