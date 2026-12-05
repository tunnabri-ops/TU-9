import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  stripAnsi, visibleWidth, truncate, pad, wrap,
  style, c, themes, box, progressBar, barChart, sparkline, table, list,
  spinner, badge, divider, row, stack,
  createBuffer, drawText, diffFrames, parseKeys, renderFrame,
} from '../index.js';

test('visibleWidth ignores ANSI and counts wide chars as 2', () => {
  assert.equal(visibleWidth('hello'), 5);
  assert.equal(visibleWidth(style('hello', { fg: 'red', bold: true })), 5);
  assert.equal(visibleWidth('中文'), 4);
  assert.equal(visibleWidth('a中b'), 4);
});

test('truncate and pad hit exact visible widths', () => {
  assert.equal(visibleWidth(truncate('hello world', 8)), 8);
  assert.equal(truncate('hi', 8), 'hi');
  assert.equal(visibleWidth(pad('hi', 6)), 6);
  assert.equal(pad('hi', 6, 'right'), '    hi');
  assert.equal(pad('hi', 6, 'center'), '  hi  ');
  assert.equal(visibleWidth(pad(style('hi', { fg: 'cyan' }), 6)), 6);
});

test('wrap breaks on words and hard-splits long words', () => {
  assert.deepEqual(wrap('one two three four', 7), ['one two', 'three', 'four']);
  assert.deepEqual(wrap('abcdefghij', 4), ['abcd', 'efgh', 'ij']);
  assert.deepEqual(wrap('a\n\nb', 10), ['a', '', 'b']);
});

test('style emits named, 256 and truecolour codes', () => {
  assert.match(style('x', { fg: 'red' }), /\x1b\[31m/);
  assert.match(style('x', { fg: 208 }), /\x1b\[38;5;208m/);
  assert.match(style('x', { fg: '#ff7a59' }), /\x1b\[38;2;255;122;89m/);
  assert.match(style('x', { bg: 'blue', bold: true }), /\x1b\[1;44m/);
  assert.equal(style('x'), 'x');
  assert.throws(() => style('x', { fg: 'nope' }), /unknown colour/);
  assert.equal(stripAnsi(c.cyan('hi')), 'hi');
});

test('box has exact width, title and borders', () => {
  const lines = box(['hello', 'world!'], { title: 'Hi', width: 20 });
  assert.equal(lines.length, 4);
  for (const line of lines) assert.equal(visibleWidth(line), 20);
  assert.match(stripAnsi(lines[0]), /Hi/);
  assert.match(stripAnsi(lines[1]), /│ hello/);
  const wrapped = box('one two three four five six', { width: 16 });
  for (const line of wrapped) assert.equal(visibleWidth(line), 16);
});

test('progressBar clamps and reports percent', () => {
  assert.match(stripAnsi(progressBar(0.5, { width: 10 })), /█████░░░░░\s+50%/);
  assert.match(stripAnsi(progressBar(2, { width: 4 })), /100%/);
  assert.match(stripAnsi(progressBar(-1, { width: 4 })), /0%/);
  assert.match(stripAnsi(progressBar(0.25, { width: 8, label: 'CPU' })), /^CPU\s+/);
});

test('barChart scales to the max value', () => {
  const lines = barChart([{ label: 'a', value: 10 }, { label: 'bb', value: 5 }], { width: 10 });
  assert.equal(lines.length, 2);
  assert.match(stripAnsi(lines[0]), /█{10} 10/);
  assert.match(stripAnsi(lines[1]), /█{5} 5/);
  assert.deepEqual(barChart([]), []);
});

test('sparkline maps min..max onto block levels', () => {
  assert.equal(stripAnsi(sparkline([0, 5, 10])).length, 3);
  assert.equal(stripAnsi(sparkline([1, 1, 1])).length, 3);
  assert.equal(sparkline([]), '');
});

test('table aligns columns and right-aligns numbers', () => {
  const lines = table(['Name', 'Stars'], [['tu9', 1200], ['px7', 42]]);
  assert.equal(lines.length, 4);
  assert.match(stripAnsi(lines[0]), /Name │ Stars/);
  assert.match(stripAnsi(lines[2]), /tu9 {2}│ {2}1200/);
  assert.match(stripAnsi(lines[3]), /px7 {2}│ {4}42/);
});

test('list highlights the selected row only', () => {
  const lines = list(['a', 'b', 'c'], { selected: 1 });
  assert.match(stripAnsi(lines[1]), /^❯ b/);
  assert.match(stripAnsi(lines[0]), /^ {2}a/);
  assert.notEqual(lines[1], stripAnsi(lines[1])); // styled
});

test('spinner, badge and divider render', () => {
  assert.match(stripAnsi(spinner(0, 'loading')), /loading/);
  assert.notEqual(spinner(0), spinner(1));
  assert.match(stripAnsi(badge('NEW')), / NEW /);
  assert.equal(visibleWidth(divider(20)), 20);
  assert.equal(visibleWidth(divider(21, { label: 'x' })), 21);
});

test('row and stack compose blocks', () => {
  const lines = row([{ lines: ['a', 'b'], width: 3 }, { lines: ['x'], width: 3 }], { gap: 1 });
  assert.deepEqual(lines, ['a   x', 'b']);
  assert.deepEqual(stack([['a'], ['b', 'c']], { gap: 1 }), ['a', '', 'b', 'c']);
});

test('buffer drawText and diffFrames repaint only changed lines', () => {
  const a = createBuffer(10, 3);
  drawText(a, 0, 0, 'hello');
  drawText(a, 2, 1, 'world');
  assert.equal(a.lines[1], '  world');
  const b = createBuffer(10, 3);
  drawText(b, 0, 0, 'hello');
  drawText(b, 2, 1, 'there');
  const diff = diffFrames(a, b);
  assert.match(diff, /\x1b\[2;1H/); // row 2 repainted
  assert.doesNotMatch(diff, /\x1b\[1;1H/); // row 1 untouched
  assert.equal(diffFrames(b, b), '');
  assert.match(diffFrames(null, b), /\x1b\[1;1H/);
});

test('parseKeys handles arrows, ctrl, alt, text and specials', () => {
  assert.deepEqual(parseKeys('\x1b[A').map((k) => k.name), ['up']);
  assert.deepEqual(parseKeys('\x1b[B\x1b[C').map((k) => k.name), ['down', 'right']);
  const ctrlC = parseKeys('\x03')[0];
  assert.equal(ctrlC.name, 'c'); assert.equal(ctrlC.ctrl, true);
  assert.equal(parseKeys('\r')[0].name, 'enter');
  assert.equal(parseKeys('\x7f')[0].name, 'backspace');
  assert.equal(parseKeys(' ')[0].name, 'space');
  assert.deepEqual(parseKeys('ab').map((k) => k.char), ['a', 'b']);
  const alt = parseKeys('\x1bx')[0];
  assert.equal(alt.alt, true); assert.equal(alt.char, 'x');
  assert.equal(parseKeys('\x1b')[0].name, 'escape');
  assert.equal(parseKeys('\x1b[5~')[0].name, 'pageup');
});

test('renderFrame builds a fixed-size frame headlessly', () => {
  const frame = renderFrame((s) => [`count ${s.n}`, 'second'], { n: 3 }, 20, 5);
  assert.equal(frame.height, 5);
  assert.equal(frame.lines[0], 'count 3');
  assert.equal(frame.lines[4], '');
});

test('themes expose the documented tones', () => {
  for (const theme of Object.values(themes)) {
    for (const tone of ['accent', 'ok', 'warn', 'error', 'muted', 'border']) {
      assert.ok(theme[tone], tone);
    }
  }
});
