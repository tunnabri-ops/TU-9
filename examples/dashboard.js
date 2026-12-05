// Live system dashboard — run: node examples/dashboard.js  (q to quit)
// Add --once to print a single frame (works without a TTY).
import os from 'node:os';
import { createApp, box, progressBar, sparkline, table, divider, row, stack, style, themes } from '../index.js';

const theme = themes.ocean;
const history = [];
let lastCpu = os.cpus().map((c) => c.times);

function cpuUsage() {
  const now = os.cpus().map((c) => c.times);
  let idle = 0, total = 0;
  now.forEach((t, i) => {
    const p = lastCpu[i];
    const dIdle = t.idle - p.idle;
    const dTotal = Object.keys(t).reduce((sum, k) => sum + t[k] - p[k], 0);
    idle += dIdle; total += dTotal;
  });
  lastCpu = now;
  return total ? 1 - idle / total : 0;
}

function render(state, width) {
  const cpu = state.cpu;
  const memUsed = 1 - os.freemem() / os.totalmem();
  const up = Math.floor(os.uptime());
  const upText = `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m`;
  const colW = Math.max(34, Math.floor((width - 2) / 2));

  const left = box([
    progressBar(cpu, { width: colW - 22, label: 'CPU', theme }),
    progressBar(memUsed, { width: colW - 22, label: 'Memory', theme }),
    '',
    `history  ${sparkline(history.slice(-(colW - 12)), { theme })}`,
  ], { title: 'Load', width: colW, theme });

  const right = box(table(
    ['Item', 'Value'],
    [['Host', os.hostname()], ['Platform', `${os.type()} ${os.arch()}`],
     ['Cores', os.cpus().length], ['Uptime', upText],
     ['Load avg', os.loadavg().map((n) => n.toFixed(2)).join('  ')]],
    { theme },
  ), { title: 'System', width: colW, theme });

  return stack([
    [style(' TU-9 dashboard', { fg: theme.accent, bold: true }) +
      style(`   ${new Date().toLocaleTimeString()}   q to quit`, { fg: theme.muted })],
    [divider(Math.min(width, colW * 2 + 2), { theme })],
    row([{ lines: left, width: colW }, { lines: right, width: colW }]),
  ], { gap: 1 });
}

const once = process.argv.includes('--once');
const app = createApp({
  render,
  initialState: { cpu: 0 },
  tickMs: once ? 0 : 1000,
  onTick: (s) => { const cpu = cpuUsage(); history.push(cpu); return { cpu }; },
  onKey: (key) => (key.char === 'q' || key.name === 'escape' ? false : undefined),
});
if (once) { history.push(0.2, 0.35, 0.3, 0.5, 0.42); }
app.start();
