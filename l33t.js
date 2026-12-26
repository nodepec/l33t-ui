/** l33t-ui: the behaviour behind l33t.css. Import what you need, and call start() once. */

// ---- Small helpers ----

/** Finds an element. A missing one is a mistake in the page, so it fails loudly. */
export function $(selector, scope = document) {
  const element = scope.querySelector(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

/** Writes text only when it changes. */
export function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

/** Makes text safe to put inside HTML. */
export const escape = value => String(value).replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);

/** Settings saved in the visitor's browser. Pages still work when storage is blocked. */
export const prefs = {
  get(key) { try { return localStorage.getItem(`nodepec:${key}`); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(`nodepec:${key}`, value); } catch { /* Lasts until the page closes. */ } },
};

// ---- Theme and motion ----

export const themes = ['blue', 'cobalt', 'ice'];

const root = () => document.documentElement;
const listeners = new Set();
const announce = () => listeners.forEach(listener => listener(look));

function showMotion(on) {
  root().dataset.motion = on ? 'on' : 'off';
  for (const button of document.querySelectorAll('[data-toggle="motion"]')) {
    button.setAttribute('aria-pressed', String(on));
    const label = button.querySelector('span');
    if (label) setText(label, on ? 'on' : 'off');
  }
  announce();
}

/** The current theme and motion setting. Setting either one shows it, saves it and tells onChange. */
export const look = {
  get theme() { return root().dataset.theme ?? themes[0]; },
  set theme(name) {
    if (!themes.includes(name)) throw new RangeError(`Unknown theme: ${name}`);
    root().dataset.theme = name;
    prefs.set('theme', name);
    announce();
  },
  get motion() { return root().dataset.motion === 'on'; },
  set motion(on) {
    prefs.set('effects', String(Boolean(on)));
    showMotion(Boolean(on));
  },
  /** Calls back after every change, so a canvas can redraw. Returns a function that stops it. */
  onChange(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** Reads a colour or size from the stylesheet: token('accent'). */
export const token = name => getComputedStyle(root()).getPropertyValue(`--${name}`).trim();

// ---- Messages ----

let toastTimer;

function toastElement() {
  let element = document.getElementById('toast');
  if (!element) {
    element = document.createElement('div');
    element.id = 'toast';
    element.className = 'toast';
    element.setAttribute('role', 'status');
    element.hidden = true;
    document.body.append(element);
  }
  return element;
}

/** Shows a short message at the foot of the window. */
export function toast(message, seconds = 3.5) {
  const element = toastElement();
  clearTimeout(toastTimer);
  element.textContent = message;
  element.hidden = false;
  toastTimer = setTimeout(() => { element.hidden = true; }, seconds * 1000);
}

/** Copies text and says so. */
export async function copy(text, message = 'Copied.') {
  try { await navigator.clipboard.writeText(text); toast(message); }
  catch { toast('The clipboard is blocked. Select the text and copy it.'); }
}

// ---- Tabs ----

/** Where an arrow, Home or End key leads in a list that wraps round, or -1. */
export function step(key, at, count) {
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': return (at + 1) % count;
    case 'ArrowLeft': case 'ArrowUp': return (at - 1 + count) % count;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return -1;
  }
}

/** Makes a role="tablist" work. Each tab shows the element named in its aria-controls. */
export function tabs(list, onChange = () => {}) {
  const all = [...list.querySelectorAll('[role="tab"]')];

  function show(id, focus = false) {
    const next = all.find(tab => tab.id === id);
    if (!next) throw new Error(`No such tab: ${id}`);
    for (const tab of all) {
      tab.setAttribute('aria-selected', String(tab === next));
      tab.tabIndex = tab === next ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      if (panel) panel.hidden = tab !== next;
    }
    if (focus) next.focus();
    onChange(id);
  }

  list.addEventListener('click', event => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) show(tab.id);
  });
  list.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') return;
    const next = step(event.key, all.indexOf(document.activeElement), all.length);
    if (next < 0) return;
    event.preventDefault();
    show(all[next].id, true);
  });
  return { show };
}

// ---- Command palette ----

/** Every word typed must start a word in the text, so "th" finds "theme" but not "python". */
export function matches(text, query) {
  const words = ` ${text.toLowerCase().replace(/[^\p{L}\d+]+/gu, ' ')}`;
  return query.trim().toLowerCase().split(/\s+/).every(term => words.includes(` ${term}`));
}

/**
 * Adds a command palette, opened with Ctrl K or any [data-open="palette"] button.
 * Each item is { title, detail, keywords, select }.
 */
export function palette(items, { canOpen = () => true, placeholder = 'Go to a page, link or command', empty = 'Nothing matches.' } = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'pop palette';
  dialog.setAttribute('aria-label', 'Command palette');
  dialog.innerHTML = `<div class="palette-panel">
    <input type="search" autocomplete="off" spellcheck="false" role="combobox" aria-label="Search" aria-expanded="true" aria-autocomplete="list" aria-controls="palette-results">
    <ul id="palette-results" role="listbox" aria-label="Results"></ul>
    <p role="status" hidden></p>
  </div>`;
  const search = $('input', dialog), list = $('ul', dialog), none = $('p', dialog);
  search.placeholder = placeholder;
  none.textContent = empty;

  const rows = items.map(({ title, detail = '' }, index) => {
    const row = document.createElement('li');
    row.id = `palette-option-${index}`;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', 'false');
    row.innerHTML = `<span>${escape(title)}</span><small>${escape(detail)}</small>`;
    return row;
  });
  const texts = items.map(({ title, detail = '', keywords = '' }) => `${title} ${detail} ${keywords}`);
  list.append(...rows);
  document.body.append(dialog);

  let visible = [];
  let active;

  // Focus stays in the search box. The highlighted row is announced from there.
  function highlight(row, scroll = true) {
    active?.setAttribute('aria-selected', 'false');
    active = row;
    if (!row) { search.removeAttribute('aria-activedescendant'); return; }
    row.setAttribute('aria-selected', 'true');
    search.setAttribute('aria-activedescendant', row.id);
    if (scroll) row.scrollIntoView({ block: 'nearest' });
  }

  function filter() {
    rows.forEach((row, index) => { row.hidden = !matches(texts[index], search.value); });
    visible = rows.filter(row => !row.hidden);
    none.hidden = visible.length > 0;
    highlight(visible[0]);
  }

  function choose(row) {
    if (!row) return;
    dialog.close();
    items[rows.indexOf(row)].select();
  }

  const close = () => dialog.close();
  function open() {
    if (dialog.open || !canOpen()) return;
    search.value = '';
    dialog.showModal();
    filter();
    search.focus();
  }
  const toggle = () => { if (dialog.open) close(); else open(); };

  search.addEventListener('input', filter);
  search.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (visible.length) highlight(visible[step(event.key, visible.indexOf(active), visible.length)]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Escape') {
      // A search field would spend the first Escape on clearing itself.
      event.preventDefault();
      close();
    }
  });
  const rowAt = event => event.target.closest('[role="option"]');
  list.addEventListener('click', event => choose(rowAt(event)));
  list.addEventListener('pointermove', event => { const row = rowAt(event); if (row && row !== active) highlight(row, false); });
  // The content fills the dialog, so a click on the dialog itself came from the backdrop.
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });

  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); toggle(); }
  });
  for (const button of document.querySelectorAll('[data-open="palette"]')) {
    button.addEventListener('click', open);
    const key = button.querySelector('kbd');
    if (key && /Mac|iPhone|iPad/.test(navigator.userAgent)) key.textContent = '⌘ k';
  }

  return { open, close, toggle, get isOpen() { return dialog.open; } };
}

// ---- Sliders and sheets ----

/** Writes each slider's value into the <output> beside it, followed by its data-unit. */
export function showValues(scope = document) {
  for (const input of scope.querySelectorAll('.slider input')) {
    const output = input.parentElement.querySelector('output');
    if (output) output.value = input.value + (input.dataset.unit ?? '');
  }
}

/** Opens or folds a .sheet panel. Only small screens show the difference. */
export function openSheet(sheet, open = true) {
  sheet.classList.toggle('open', open);
  sheet.querySelector('.sheet-toggle')?.setAttribute('aria-expanded', String(open));
}

// ---- Start ----

/** Applies the saved theme and motion setting, and brings the page's toggles, sheets and sliders to life. */
export function start() {
  const theme = prefs.get('theme');
  root().dataset.theme = themes.includes(theme) ? theme : look.theme;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const followSystem = () => {
    const choice = prefs.get('effects');
    showMotion(choice ? choice === 'true' : !reduced.matches);
  };
  reduced.addEventListener('change', followSystem);
  followSystem();

  document.addEventListener('click', event => {
    if (event.target.closest('[data-toggle="motion"]')) look.motion = !look.motion;
    const toggle = event.target.closest('.sheet-toggle');
    if (toggle) openSheet(toggle.closest('.sheet'), !toggle.closest('.sheet').classList.contains('open'));
  });
  document.addEventListener('input', event => {
    if (event.target.matches('.slider input')) showValues(event.target.closest('.slider').parentElement);
  });
  showValues();
  toastElement();
}
