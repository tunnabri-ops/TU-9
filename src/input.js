// Keyboard input parsing: raw stdin bytes -> key events.
// { name, char?, ctrl, alt, shift } — name is 'up'|'down'|'left'|'right'|
// 'enter'|'escape'|'tab'|'backspace'|'delete'|'home'|'end'|'pageup'|
// 'pagedown'|'space'|'char' or a ctrl letter like 'ctrl+c' via name 'c', ctrl:true.
const SEQUENCES = {
  '\x1b[A': 'up', '\x1b[B': 'down', '\x1b[C': 'right', '\x1b[D': 'left',
  '\x1b[H': 'home', '\x1b[F': 'end', '\x1bOH': 'home', '\x1bOF': 'end',
  '\x1b[5~': 'pageup', '\x1b[6~': 'pagedown', '\x1b[3~': 'delete',
  '\x1b[2~': 'insert', '\x1b[Z': 'shift+tab',
};

export function parseKeys(data) {
  const s = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
  const keys = [];
  let i = 0;
  while (i < s.length) {
    const rest = s.slice(i);
    const seq = Object.keys(SEQUENCES).find((k) => rest.startsWith(k));
    if (seq) { keys.push({ name: SEQUENCES[seq], ctrl: false, alt: false }); i += seq.length; continue; }
    const ch = s[i];
    if (ch === '\x1b') {
      if (rest.length > 1 && rest[1] !== '[' && rest[1] !== 'O') {
        keys.push({ name: 'char', char: rest[1], ctrl: false, alt: true });
        i += 2;
      } else { keys.push({ name: 'escape', ctrl: false, alt: false }); i += 1; }
    } else if (ch === '\r' || ch === '\n') { keys.push({ name: 'enter', ctrl: false, alt: false }); i += 1; }
    else if (ch === '\t') { keys.push({ name: 'tab', ctrl: false, alt: false }); i += 1; }
    else if (ch === '\x7f' || ch === '\b') { keys.push({ name: 'backspace', ctrl: false, alt: false }); i += 1; }
    else if (ch === ' ') { keys.push({ name: 'space', char: ' ', ctrl: false, alt: false }); i += 1; }
    else if (ch < ' ') { // ctrl+letter (ctrl+c = 3, ctrl+d = 4, ...)
      keys.push({ name: String.fromCharCode(ch.charCodeAt(0) + 96), ctrl: true, alt: false });
      i += 1;
    } else {
      const full = String.fromCodePoint(s.codePointAt(i));
      keys.push({ name: 'char', char: full, ctrl: false, alt: false });
      i += full.length;
    }
  }
  return keys;
}
