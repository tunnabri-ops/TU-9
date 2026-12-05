# TU-9

**A zero-dependency terminal UI toolkit for Node.js.** Build fast,
flicker-free terminal apps — dashboards, todo lists, monitors, menus — from
pure components, with no build step and nothing to install.

Inspired by [vercel-labs/tui](https://github.com/vercel-labs/tui); TU-9 is an
original implementation that runs anywhere Node 18+ runs.

```text
╭─ Load ──────────────────────────────╮  ╭─ System ────────────────────────────╮
│ CPU          ████████░░░░░░░░░  47% │  │ Host     │ my-machine               │
│ Memory       ████████████████░  96% │  │ Cores    │                8          │
│ history  ▁▄▃█▆▅▄▃                   │  │ Uptime   │ 3h 12m                   │
╰─────────────────────────────────────╯  ╰─────────────────────────────────────╯
```

## Quick start

```bash
git clone https://github.com/tunnabri-ops/TU-9.git
cd TU-9
node examples/dashboard.js   # live CPU/memory dashboard, q to quit
node examples/todo.js        # interactive todo list
npm test                     # 16 tests, zero dependencies
```

No TTY? Both examples still work: they print a single frame instead of
taking over the terminal (`node examples/dashboard.js --once`).

## Build your own app

Your app is two pure functions: `render(state, width, height)` returns an
array of lines, and `onKey(key, state)` returns the next state (or `false`
to quit). TU-9 handles the alternate screen, raw-mode keyboard, terminal
resizes and diff repainting — only changed lines are redrawn, so frames
never flicker or scroll.

```js
import { createApp, box, list, progressBar } from './index.js';

createApp({
  initialState: { selected: 0, items: ['Deploy', 'Test', 'Ship'] },
  render: (s, width) => box([
    ...list(s.items, { selected: s.selected }),
    '',
    progressBar(0.66, { label: 'Progress' }),
  ], { title: 'Menu', width: Math.min(48, width - 2) }),
  onKey: (key, s) => {
    if (key.char === 'q') return false;
    if (key.name === 'down') return { ...s, selected: (s.selected + 1) % s.items.length };
    if (key.name === 'up') return { ...s, selected: (s.selected - 1 + s.items.length) % s.items.length };
  },
}).start();
```

Add `tickMs` + `onTick(state)` for live-updating apps (see the dashboard).

## Components

All components are pure functions: data in, styled lines out. Compose them
with `row()` and `stack()`.

| Component | What it does |
|---|---|
| `box(content, { title, width, border })` | Bordered panel (`rounded`/`square`/`double`/`bold`), wraps text |
| `progressBar(ratio, { width, label })` | `████████░░░░ 66%`, clamped 0–1 |
| `barChart([{ label, value }])` | Horizontal bars scaled to the max |
| `sparkline(values)` | `▁▄▃█▆` inline trend |
| `table(headers, rows)` | Aligned columns, numbers right-aligned |
| `list(items, { selected })` | Cursor-highlighted selectable list |
| `spinner(tick, label)` | Braille spinner frame |
| `badge(text, { tone })` | Coloured label |
| `divider(width, { label })` | Horizontal rule with optional label |
| `row(blocks)` / `stack(blocks)` | Side-by-side / vertical layout |

## Styling & themes

`style(text, { fg, bg, bold, italic, underline, … })` accepts colour names
(`'cyan'`), 256-colour indexes (`208`) and truecolour hex (`'#ff7a59'`).
Shorthands live on `c` (`c.cyan('hi')`, `c.bold('hi')`). Four themes ship
built in — `default`, `mono`, `sunset`, `ocean` — and every component takes
a `theme` option; a theme is just `{ accent, ok, warn, error, muted, border }`.

## Input

`parseKeys(data)` turns raw stdin bytes into events:
`{ name, char?, ctrl, alt }` — arrows, `enter`, `escape`, `tab`,
`backspace`, `home`/`end`, `pageup`/`pagedown`, ctrl+letters, alt+key and
plain text (including multi-byte characters). Ctrl+C always quits cleanly
and restores the terminal.

## Text that measures correctly

`visibleWidth`, `truncate`, `pad` and `wrap` are ANSI-aware and count
East-Asian wide characters and emoji as two cells, so styled and
international text still aligns.

## Honest limits

- TU-9 is a line-based renderer, not a full cell compositor: overlapping
  absolutely-positioned widgets are out of scope (use `row`/`stack`).
- No mouse support and no image protocols (sixel/kitty) — keyboard only.
- It targets Node 18+; there is no compiled native binary. Rendering is
  diff-based and easily fast enough for dashboards and menus.

## License

MIT — see [LICENSE](LICENSE).
