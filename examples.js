import { $, copy, look, palette, setText, start, tabs, themes, toast } from './l33t.js';

const workspace = $('#workspace');
const parts = [...document.querySelectorAll('.part')];
const nameOf = part => $('h2', part).textContent;

/** Removes the indentation that every line shares. */
function dedent(text) {
  const lines = text.replace(/^\s*\n|\s+$/g, '').split('\n');
  const indent = Math.min(...lines.filter(line => line.trim()).map(line => line.search(/\S/)));
  return lines.map(line => line.slice(indent)).join('\n');
}

// Read before start() runs, so the code is what you would write. It comes from the page itself and can't go out of date.
const code = new Map(parts.map(part => {
  const markup = part.querySelector('.example')?.innerHTML ?? '';
  const script = (part.querySelector('script')?.textContent ?? '').replaceAll('&lt;', '<');
  return [part, [markup, script].filter(Boolean).map(dedent).join('\n\n').replace(/=""/g, '')];
}));

let shown;
function show(part) {
  if (part === shown) return;
  shown = part;
  setText($('#code-name'), nameOf(part));
  setText($('#code-text'), code.get(part));
  $('#code-body').scrollTop = 0;
}

/** The panel follows the page: the last part to pass a line a third of the way down. */
function follow() {
  const line = workspace.scrollTop + workspace.clientHeight / 3;
  const atEnd = workspace.scrollTop + workspace.clientHeight >= workspace.scrollHeight - 2;
  show(atEnd ? parts.at(-1) : parts.findLast(part => part.offsetTop <= line) ?? parts[0]);
}
workspace.addEventListener('scroll', follow, { passive: true });
addEventListener('resize', follow);
for (const part of parts) for (const type of ['pointerdown', 'focusin']) part.addEventListener(type, () => show(part));

for (const name of themes) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => { look.theme = name; });
  $('#theme-choices').append(button);
}
const showTheme = () => { for (const button of $('#theme-choices').children) button.setAttribute('aria-pressed', String(button.textContent === look.theme)); };
look.onChange(showTheme);

const goTo = part => { part.scrollIntoView({ behavior: look.motion ? 'smooth' : 'auto' }); show(part); };
palette([
  ...parts.map(part => ({ title: nameOf(part), detail: 'part', select: () => goTo(part) })),
  ...themes.map(name => ({ title: `Theme: ${name}`, detail: 'colours', keywords: 'color', select: () => { look.theme = name; } })),
  { title: 'Toggle effects', detail: 'motion', keywords: 'animation', select: () => { look.motion = !look.motion; } },
]);

tabs($('#bench')).show('notes-tab');
$('#say').addEventListener('click', () => toast('Notebook exported.'));
$('#code-copy').addEventListener('click', () => copy(code.get(shown), `Copied the code for ${nameOf(shown).toLowerCase()}.`));
document.addEventListener('submit', event => event.preventDefault());
// The example links lead back to their own part.
document.addEventListener('click', event => { if (event.target.closest('.example a')) event.preventDefault(); });

start();
follow();
