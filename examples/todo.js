// Interactive todo list — run: node examples/todo.js
// ↑/↓ or j/k move · space toggles · a adds (type, Enter saves) · d deletes · q quits
import { createApp, box, list, style, themes } from '../index.js';

const theme = themes.sunset;
const initial = {
  items: [
    { text: 'Ship the thing', done: true },
    { text: 'Write tests', done: true },
    { text: 'Star TU-9', done: false },
    { text: 'Build a terminal app', done: false },
  ],
  selected: 0,
  adding: null, // string while typing a new item
};

function render(state, width) {
  const w = Math.min(56, Math.max(36, width - 4));
  const lines = list(
    state.items.map((it) => (it.done ? style(`✓ ${it.text}`, { fg: theme.muted, strikethrough: true }) : `○ ${it.text}`)),
    { selected: state.selected, theme },
  );
  const done = state.items.filter((i) => i.done).length;
  const footer = state.adding !== null
    ? style(`new: ${state.adding}▌`, { fg: theme.accent })
    : style('↑↓ move · space toggle · a add · d delete · q quit', { fg: theme.muted });
  return ['', ...box([...lines, '', footer], {
    title: `Todo ${done}/${state.items.length}`, width: w, theme,
  })];
}

function onKey(key, state) {
  if (state.adding !== null) {
    if (key.name === 'enter') {
      const text = state.adding.trim();
      return { ...state, adding: null,
        items: text ? [...state.items, { text, done: false }] : state.items,
        selected: text ? state.items.length : state.selected };
    }
    if (key.name === 'escape') return { ...state, adding: null };
    if (key.name === 'backspace') return { ...state, adding: state.adding.slice(0, -1) };
    if (key.char) return { ...state, adding: state.adding + key.char };
    return undefined;
  }
  const n = state.items.length;
  if (key.char === 'q' || key.name === 'escape') return false;
  if ((key.name === 'down' || key.char === 'j') && n) return { ...state, selected: (state.selected + 1) % n };
  if ((key.name === 'up' || key.char === 'k') && n) return { ...state, selected: (state.selected - 1 + n) % n };
  if (key.name === 'space' && n) {
    const items = state.items.map((it, i) => i === state.selected ? { ...it, done: !it.done } : it);
    return { ...state, items };
  }
  if (key.char === 'a') return { ...state, adding: '' };
  if (key.char === 'd' && n) {
    const items = state.items.filter((_, i) => i !== state.selected);
    return { ...state, items, selected: Math.max(0, Math.min(state.selected, items.length - 1)) };
  }
  return undefined;
}

createApp({ render, onKey, initialState: initial }).start();
