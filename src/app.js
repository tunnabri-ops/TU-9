// App runtime: alternate screen, raw-mode keyboard, resize handling and
// diff repainting. Your render(state, width, height) returns an array of
// lines; onKey(key, state) returns the next state (or false to quit).
import { createBuffer, diffFrames, ansi } from './screen.js';
import { parseKeys } from './input.js';

/** Render one frame headlessly (tests, --once output, snapshots). */
export function renderFrame(render, state, width = 80, height = 24) {
  const buf = createBuffer(width, height);
  const lines = render(state, width, height) ?? [];
  lines.slice(0, height).forEach((line, y) => { buf.lines[y] = String(line); });
  return buf;
}

export function createApp({ render, onKey, initialState = {}, tickMs = 0, onTick = null,
  input = process.stdin, output = process.stdout } = {}) {
  if (typeof render !== 'function') throw new Error('createApp: render(state, w, h) is required');
  let state = initialState;
  let prev = null;
  let running = false;
  let timer = null;

  const size = () => ({ width: output.columns || 80, height: output.rows || 24 });

  function paint(force = false) {
    const { width, height } = size();
    const frame = renderFrame(render, state, width, height);
    const out = diffFrames(force ? null : prev, frame);
    if (out) output.write(out);
    prev = frame;
  }

  function stop() {
    if (!running) return;
    running = false;
    if (timer) clearInterval(timer);
    input.off?.('data', handleData);
    output.off?.('resize', handleResize);
    if (input.isTTY && input.setRawMode) input.setRawMode(false);
    output.write(ansi.showCursor + ansi.exitAltScreen);
    input.pause?.();
  }

  function handleResize() { prev = null; output.write(ansi.clear); paint(true); }

  function handleData(data) {
    for (const key of parseKeys(data)) {
      if (key.ctrl && key.name === 'c') { stop(); return; }
      if (onKey) {
        const next = onKey(key, state);
        if (next === false) { stop(); return; }
        if (next !== undefined) state = next;
      }
    }
    paint();
  }

  function start() {
    if (!output.isTTY || !input.isTTY) {
      // Headless: print a single frame instead of taking over the terminal.
      const { width, height } = size();
      const frame = renderFrame(render, state, width, height);
      output.write(frame.lines.filter((l) => l !== '').join('\n') + '\n');
      return { stop() {}, getState: () => state, headless: true };
    }
    running = true;
    output.write(ansi.enterAltScreen + ansi.hideCursor + ansi.clear);
    input.setRawMode(true);
    input.resume();
    input.on('data', handleData);
    output.on?.('resize', handleResize);
    paint(true);
    if (tickMs > 0 && onTick) {
      timer = setInterval(() => {
        const next = onTick(state);
        if (next === false) { stop(); return; }
        if (next !== undefined) state = next;
        paint();
      }, tickMs);
    }
    process.once('exit', stop);
    return { stop, getState: () => state, repaint: () => paint(true) };
  }

  return { start, stop, getState: () => state };
}
