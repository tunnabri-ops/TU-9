// A cell buffer with diff rendering: only changed lines are repainted,
// each positioned absolutely, so frames never flicker or scroll.
import { stripAnsi, visibleWidth } from './text.js';

export function createBuffer(width, height) {
  return { width, height, lines: Array.from({ length: height }, () => '') };
}

/** Write `text` (may contain ANSI) at column x, row y (0-based). */
export function drawText(buf, x, y, text) {
  if (y < 0 || y >= buf.height || x >= buf.width) return buf;
  const plain = stripAnsi(buf.lines[y]);
  const before = plain.slice(0, Math.max(0, x)).padEnd(Math.max(0, x), ' ');
  // Keep existing styled prefix only when writing at column 0 of an empty line;
  // otherwise rebuild from plain text to avoid broken escape sequences.
  const afterStart = x + visibleWidth(text);
  const after = plain.length > afterStart ? plain.slice(afterStart) : '';
  buf.lines[y] = before + text + after;
  return buf;
}

/** Draw an array of lines starting at (x, y). */
export function drawLines(buf, x, y, lines) {
  lines.forEach((line, i) => drawText(buf, x, y + i, line));
  return buf;
}

export function bufferToLines(buf) {
  return buf.lines.slice();
}

/**
 * ANSI string that turns `prev` into `next` on screen.
 * Pass prev=null for a full first paint. Returns '' when nothing changed.
 */
export function diffFrames(prev, next) {
  let out = '';
  for (let y = 0; y < next.height; y++) {
    const line = next.lines[y] ?? '';
    if (prev && prev.lines[y] === line) continue;
    out += `\x1b[${y + 1};1H\x1b[2K${line}`;
  }
  return out;
}

export const ansi = {
  enterAltScreen: '\x1b[?1049h',
  exitAltScreen: '\x1b[?1049l',
  hideCursor: '\x1b[?25l',
  showCursor: '\x1b[?25h',
  clear: '\x1b[2J\x1b[H',
  home: '\x1b[H',
};
