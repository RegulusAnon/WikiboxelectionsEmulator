# Wikibox Elections Emulator

**English** · [Português (BR)](README.pt-BR.md) · [Español](README.es.md) · [Français](README.fr.md) · [Русский](README.ru.md)

A visual editor for **Wikipedia-style election infoboxes** (Vector 2022, classic Vector, MonoBook and dark mode). It runs 100% client-side: plain HTML + CSS + JavaScript, with no backend, no external dependencies and no build step. It works offline and can be published directly on **GitHub Pages**.

Powered by Pantheon Team

## Features

- **Templates:** first round (unlimited candidates), runoff, vote projection / opinion poll, **primaries**, **parliamentary** (party table per chamber), **referendum** and start from scratch.
- **3 infobox layouts** (General → Infobox layout), picked automatically from the election type:
  - *Candidates* — `{{Infobox election}}` (presidential and primaries: delegate count, contests won, centered lines such as "N delegates at stake / M needed to win").
  - *Party table* — `{{Infobox legislative election}}`: one or more chambers, each with seats up for election, majority (automatic), turnout and a Party | Leader | Votes | % | Seats | +/– table (+/– is calculated from the previous seats).
  - *Referendum* — `{{Infobox referendum}}`: question, options (Yes/No or more), ✔/✘ icons, valid/invalid/total/turnout rows and a results bar with a 50% marker (or any other threshold).
- **Live preview** that follows Wikipedia's look, with an `{{Election box}}`-style results table and an optional article frame.
- **Full control over every field:** name, dates (one or two rounds), country, flag, type, previous/next election, registered voters, turnout, blank and invalid votes, abstention, majority, swing, seats, electoral votes, running mate, alliance, previous office, custom fields and rows, "before/after the election", maps and multiple images.
- **Automatic calculations** (percentages, totals, turnout, abstention, majority) that you can override by hand.
- **Appearance:** colors, font, sizes, alignment, width, candidates per row, photo shape/aspect ratio/border, party color bar.
- **Export:** PNG (1×–4×, transparent or white background), SVG, HTML with embedded CSS, wikitext and JSON.
- **Library** of party colors (Brazil, USA, UK, France, Spain, Portugal, Germany, Russia, Argentina, Mexico + a neutral palette), built-in flags, and your own parties/flags (import/export the library).
- **Undo/Redo**, new, open/save, autosave in the browser, drag-and-drop a `.json` file to open it.
- **5 complete languages:** Português (BR), English, Español, Français, Русский — both the interface and the labels inside the box. The box language can differ from the interface language.

## Project structure

```
/
├── index.html          ← root: detects the browser language (or ?lang=xx)
├── pt/index.html       ← Portuguese version
├── en/index.html       ← English version
├── es/index.html       ← Spanish version
├── fr/index.html       ← French version
├── ru/index.html       ← Russian version
├── css/app.css         ← editor interface styles
├── js/
│   ├── i18n.js         ← all translations (interface + box labels)
│   ├── render.js       ← builds the HTML/CSS of the boxes (preview and exports)
│   ├── state.js        ← data model, undo/redo, autosave
│   ├── templates.js    ← the built-in templates
│   ├── library.js      ← party colors and flags
│   ├── editor.js       ← editing panel
│   ├── export.js       ← PNG, SVG, HTML, wikitext, JSON
│   └── app.js          ← layout, toolbar, dialogs, shortcuts
├── README*.md          ← this file in 5 languages
└── .nojekyll           ← makes GitHub Pages serve the files as they are
```

The language pages are only a few lines long: they set `window.WBE_LANG` and load the same files from `css/` and `js/`. There is no duplicated code — a fix in `js/` applies to every language.

## Publishing on GitHub Pages

1. Create a repository on GitHub (for example `wikibox-elections-emulator`).
2. Upload **the contents** of this folder to the root of the repository (`index.html` must be at the root):
   ```bash
   cd wikibox-elections-emulator
   git init
   git add .
   git commit -m "Wikibox Elections Emulator"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/wikibox-elections-emulator.git
   git push -u origin main
   ```
   Or, on the website: **Add file → Upload files** and drag in every file and folder.
3. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose `main` and the `/ (root)` folder, then click **Save**.
4. After a minute or two the site will be live at:
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/` (automatic language detection)
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/pt/`
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/en/`
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/es/`
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/fr/`
   - `https://YOUR-USERNAME.github.io/wikibox-elections-emulator/ru/`

Custom domain: **Settings → Pages → Custom domain**. Per-language subdomains (e.g. `en.yourdomain.com`) also work: publish each folder as a separate site, copy `css/` and `js/` along with it, and in the page change `window.WBE_BASE` to `'./'` and the `../` paths to `./`.

## Using it offline / locally

Just open `index.html` (or `en/index.html`, etc.) in your browser — no server needed. The scripts are classic scripts (not ES modules) precisely so that they work over `file://`.

## Languages

- The language switcher is in the top-right corner; each button opens that language's folder.
- The root page picks a language in this order: `?lang=xx` → last language used → browser language → Portuguese.
- The project you are editing is kept when you switch languages (local autosave).
- Under **General → Box language** you can produce the infobox/wikitext in a different language from the interface.

**Adding a language:** copy the `D.en` block in `js/i18n.js` (and its `Object.assign(D.en, …)` addition further down), translate it, add the code to `WBE.LANGS`, `WBE.LANG_NAMES`, `WBE.LANG_HTML` and to `WBE.LOCALES` (`js/render.js`), then create an `xx/index.html` folder by copying an existing one with `window.WBE_LANG = 'xx'`.

## Notes on exporting

- **PNG/SVG** are generated with `<foreignObject>` (no libraries). External images are only included if their server allows CORS; to be safe, use **Upload** (the image becomes part of the project). Safari may block PNG export; in that case use Chrome/Firefox/Edge or export SVG.
- **Wikitext** uses English Wikipedia parameter names (`nominee1`, `colour1`, `popular_vote1`, `1blank`/`1data1`, `delegate_count1`, `party1`/`leader1`/`seats1`/`last_election1`, `yes`/`no`/`electorate` …). Candidate elections export `{{Infobox election}}` + `{{Election box …}}`; parliamentary elections export `{{Infobox legislative election}}` + one results wikitable per chamber; referendums export `{{Infobox referendum}}` + `{{Referendum}}`. Other Wikipedias have their own templates (Info/Eleição, Ficha de elección, Infobox Élection…), so parameter names may need adapting; labels and numbers already follow the box language. Images must be on Wikimedia Commons: fill in the "File name on Commons (wikitext)" field of each image. Wikipedia's election infobox accepts at most 9 candidates; the `{{Election box}}` table includes all of them.
- Built-in party colors are approximations and can be adjusted.

## Keyboard shortcuts

`Ctrl+Z` undo · `Ctrl+Y` / `Ctrl+Shift+Z` redo · `Ctrl+S` save JSON · `Ctrl+O` open · `Ctrl+E` export · `Esc` closes dialogs · `Ctrl + mouse wheel` zooms the preview.

## Formatting in text fields

`'''bold'''` · `''italic''` · `[[Article|text]]` (link color) · `<br>` or Enter for a line break.

---

Powered by Pantheon Team
