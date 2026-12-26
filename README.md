# l33t-ui

The look of [l33t.ing](https://www.l33t.ing/) as one stylesheet and one small script, so each site only writes what is its own.

[See every part, with the code to copy](https://nodepec.github.io/l33t-ui/)

## Use it

**A plain page:** link to it. There is nothing to install or build.

```html
<link rel="stylesheet" href="https://nodepec.github.io/l33t-ui/l33t.css">
<script type="module">
  import { start } from 'https://nodepec.github.io/l33t-ui/l33t.js';
  start();
</script>
```

A linked page picks up every change made here within about ten minutes.

**A project with a build step,** or a security policy that only allows its own files, like l33t.ing: copy `l33t.css`, `l33t.js`, `l33t.d.ts` and `fonts/` into it, for example as `src/l33t-ui/`. The copy stays as it is until you replace it.

```css
@import './l33t-ui/l33t.css';
```

```js
import { start, toast } from './l33t-ui/l33t.js';
```

## Styles

| Classes | For |
|---|---|
| `app` `bar` `tabs` `tab` `bar-tools` `workspace` | the page frame. Add `full` to the workspace to run it under the bar |
| `panel` `panel-bar` `panel-body` `panel-foot` | the blue panel. Add `sheet` to fold it on small screens |
| `display` `title` `subtitle` `tagline` `lead` `muted` `small` `prose` `code` | text |
| `button` `outline` `text-link` `actions` | buttons and links |
| `band` `split` `rows` `facts` | sections and lists |
| `deep` `bright` | the two blue backgrounds. Buttons, lines and text inside adjust to them |
| `choices` `slider` `check` `text-field` | form controls |

Everything is in a cascade layer called `l33t`, so any rule you write wins without `!important`. Colours and sizes are variables, such as `--accent` and `--panel`, listed at the top of [`l33t.css`](l33t.css).

## Script

| Function | What it does |
|---|---|
| `start()` | applies the saved theme and motion setting, and makes sheets, sliders and the effects button work. Call it once |
| `look.theme` `look.motion` `look.onChange(fn)` | read, change or follow those two settings |
| `palette(items)` | a Ctrl K menu |
| `toast(text)` `copy(text)` | a short message, and copying to the clipboard |
| `tabs(list)` | arrow keys and panels for a `role="tablist"` |
| `$` `setText` `escape` `token` `prefs` `openSheet` `showValues` | small helpers |

## Test

```sh
npm test
```

Checks the contrast of every theme, among other things. Needs Node.js 22 or newer.

Typeface: [Martian Mono](https://github.com/evilmartians/mono), SIL Open Font License.
