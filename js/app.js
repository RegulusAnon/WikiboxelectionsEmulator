/* =========================================================================
 * app.js — Inicialização, layout, barra de ferramentas, preview ao vivo,
 * modais (novo, exportar, biblioteca, ajuda), atalhos e idiomas.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});
  const t = (k, v) => WBE.t(k, v);
  const A = (s) => WBE.escAttr(s);
  const H = (s) => WBE.escText(s);
  const P = () => WBE.store.project;
  const $ = (s, r) => (r || document).querySelector(s);
  const LS_VIEW = 'wbe.view.v1';

  /* Preferências de visualização (não fazem parte do projeto) */
  const view = Object.assign({ which: 'infobox', article: false, zoom: 100, bg: 'checker', tab: 'edit' }, (() => {
    try { return JSON.parse(localStorage.getItem(LS_VIEW) || '{}'); } catch (e) { return {}; }
  })());
  const saveView = () => { try { localStorage.setItem(LS_VIEW, JSON.stringify(view)); } catch (e) { /* ignora */ } };

  /* ---------- Ícones (SVG inline, sem dependências) ---------- */
  const I = {
    new: '<path d="M6 2h8l4 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm7 1.5V7h3.5M12 11v6m-3-3h6"/>',
    undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="m15 14 5-5-5-5m5 5H10a6 6 0 0 0 0 12h3"/>',
    open: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    save: '<path d="M5 3h11l4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 1-2zm3 0v5h7V3M7 21v-7h10v7"/>',
    export: '<path d="M12 3v12m0-12-4 4m4-4 4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
    lib: '<path d="M4 4h4v16H4zm6 0h4v16h-4zm6.5.5 3.8 1-4 15.5-3.8-1z"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 0 1 5 1c0 2-2.5 2.3-2.5 4m0 3h.01"/>',
    code: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4m-6 3 4-14"/>'
  };
  const icon = (n) => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';

  /* ---------- Layout ---------- */
  function buildLayout() {
    const lang = WBE.uiLang;
    const base = W.WBE_BASE || './';
    document.documentElement.lang = WBE.LANG_HTML[lang];
    document.title = WBE.APP_NAME + ' — ' + t('app.title');
    const app = document.getElementById('app');
    app.innerHTML =
      '<header class="topbar">' +
      '<div class="brand"><svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="3" fill="#f8f9fa" stroke="#a2a9b1"/>' +
      '<rect x="7" y="16" width="4" height="9" fill="#3366cc"/><rect x="14" y="10" width="4" height="15" fill="#dd3333"/><rect x="21" y="19" width="4" height="6" fill="#2e9e4f"/>' +
      '<rect x="7" y="6.5" width="18" height="2.5" rx="1" fill="#202122"/></svg>' +
      '<div><div class="brand-name">Wikibox <b>Elections Emulator</b></div><div class="brand-sub">' + H(t('app.subtitle')) + '</div></div></div>' +
      '<nav class="langs" aria-label="' + A(t('ui.language')) + '">' + WBE.LANGS.map((l) =>
        '<a href="' + A(base + l + '/index.html') + '" data-lang="' + l + '" class="' + (l === lang ? 'on' : '') + '" hreflang="' + WBE.LANG_HTML[l] + '" title="' + A(WBE.LANG_NAMES[l]) + '">' + l.toUpperCase() + '</a>').join('') + '</nav>' +
      '</header>' +
      '<div class="toolbar" role="toolbar">' +
      tb('new', 'new', 'tb.new') + tb('undo', 'undo', 'tb.undo') + tb('redo', 'redo', 'tb.redo') + '<span class="sep"></span>' +
      tb('open', 'open', 'tb.open') + tb('save', 'save', 'tb.save') + '<span class="sep"></span>' +
      tb('export', 'export', 'tb.export', 'primary') + tb('png', 'image', 'tb.png') + tb('wikitext', 'code', 'tb.wikitext') + '<span class="sep"></span>' +
      tb('library', 'lib', 'tb.library') + tb('help', 'help', 'tb.help') +
      '</div>' +
      '<div class="mtabs"><button data-tab="edit">' + H(t('ui.tabEdit')) + '</button><button data-tab="preview">' + H(t('ui.tabPreview')) + '</button></div>' +
      '<main class="layout" data-tab="' + view.tab + '">' +
      '<section class="panel editor-panel"><div id="editor" class="editor"></div></section>' +
      '<section class="panel preview-panel">' +
      '<div class="pv-bar">' +
      '<div class="seg" role="group">' + ['infobox', 'ebox', 'both'].map((w) => '<button data-which="' + w + '">' + H(t('pv.' + w)) + '</button>').join('') + '</div>' +
      '<label class="pv-chk"><input type="checkbox" id="pv-article"> ' + H(t('pv.article')) + '</label>' +
      '<div class="seg small" role="group" title="' + A(t('pv.bg')) + '">' + ['checker', 'white', 'dark'].map((b) => '<button data-bg="' + b + '" title="' + A(t('pv.bg.' + b)) + '"><span class="bgsw ' + b + '"></span></button>').join('') + '</div>' +
      '<div class="zoom"><button data-zoom="-1" title="' + A(t('pv.zoomOut')) + '">−</button><button data-zoom="0" id="zoomval" title="' + A(t('pv.zoomReset')) + '">100%</button><button data-zoom="1" title="' + A(t('pv.zoomIn')) + '">+</button></div>' +
      '</div>' +
      '<div class="pv-stage" id="stage"><div class="pv-scale" id="pv-scale"><div id="pv-content"></div></div></div>' +
      '</section>' +
      '</main>' +
      '<footer class="app-footer">Powered by Pantheon Team</footer>' +
      '<div id="modal-root"></div><div id="toasts" aria-live="polite"></div>';

    // estilos das caixas (fonte única, compartilhada com as exportações)
    let st = document.getElementById('wbe-box-css');
    if (!st) { st = document.createElement('style'); st.id = 'wbe-box-css'; document.head.appendChild(st); }
    st.textContent = WBE.BOX_CSS;
  }
  function tb(action, ico, key, cls) {
    return '<button type="button" class="tbtn ' + (cls || '') + '" data-tb="' + action + '" title="' + A(t(key + '.tip', null, true) || t(key)) + '">' + icon(ico) + '<span>' + H(t(key)) + '</span></button>';
  }

  /* ---------- Preview ---------- */
  let raf = 0;
  function renderPreview() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const p = P();
      const box = $('#pv-content');
      if (!box) return;
      if (view.article) {
        const L = WBE.contentLang(p);
        const T = (k) => WBE.tc(L, k);
        const skel = (n) => Array.from({ length: n }, (_, i) => '<span class="sk" style="width:' + (92 - ((i * 37) % 30)) + '%"></span>').join('');
        box.innerHTML = '<article class="wiki-article">' +
          '<div class="wa-tabs"><span class="on">' + H(T('art.article')) + '</span><span>' + H(T('art.talk')) + '</span><span class="sp"></span>' +
          '<span class="on">' + H(T('art.read')) + '</span><span>' + H(T('art.edit')) + '</span><span>' + H(T('art.history')) + '</span></div>' +
          '<h1 class="wa-title">' + WBE.inline(p.election.name || T('ib.untitled')) + '</h1>' +
          '<div class="wa-from">' + H(T('art.from')) + '</div>' +
          '<div class="wa-body">' +
          (view.which !== 'ebox' ? '<div class="wa-float">' + WBE.renderRoot(p, 'infobox') + '</div>' : '') +
          '<p class="skp">' + skel(5) + '</p><p class="skp">' + skel(7) + '</p><p class="skp">' + skel(4) + '</p>' +
          (view.which !== 'infobox' ? '<h2 class="wa-h2">' + H(T('art.results')) + '</h2><div class="wa-ebox">' + WBE.renderRoot(p, 'ebox') + '</div>' : '<p class="skp">' + skel(6) + '</p>') +
          '<p class="skp">' + skel(5) + '</p>' +
          '</div></article>';
      } else {
        box.innerHTML = WBE.renderRoot(p, view.which);
      }
      applyZoom();
    });
  }
  WBE.renderPreview = renderPreview;

  function applyZoom() {
    const sc = $('#pv-scale');
    if (!sc) return;
    sc.style.transform = 'scale(' + view.zoom / 100 + ')';
    const c = $('#pv-content');
    // reserva o espaço real ocupado após a escala (transform não altera o layout)
    sc.style.width = c.offsetWidth + 'px';
    sc.style.height = c.offsetHeight + 'px';
    sc.parentElement.style.setProperty('--pvw', Math.ceil(c.offsetWidth * view.zoom / 100) + 'px');
    sc.parentElement.style.setProperty('--pvh', Math.ceil(c.offsetHeight * view.zoom / 100) + 'px');
    $('#zoomval').textContent = view.zoom + '%';
  }

  function syncPreviewBar() {
    document.querySelectorAll('[data-which]').forEach((b) => b.classList.toggle('on', b.dataset.which === view.which));
    document.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('on', b.dataset.bg === view.bg));
    $('#pv-article').checked = view.article;
    $('#stage').dataset.bg = view.bg;
    document.querySelectorAll('.mtabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === view.tab));
    $('.layout').dataset.tab = view.tab;
  }

  function syncToolbar() {
    const u = $('[data-tb="undo"]'), r = $('[data-tb="redo"]');
    if (u) u.disabled = !WBE.canUndo();
    if (r) r.disabled = !WBE.canRedo();
  }

  /* ---------- Toasts ---------- */
  WBE.toast = function (msg, kind) {
    const box = $('#toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2600);
    setTimeout(() => el.remove(), 3100);
  };

  /* ---------- Modais ---------- */
  function modal(title, body, opts) {
    opts = opts || {};
    closeModal();
    const root = $('#modal-root');
    root.innerHTML = '<div class="modal-back"><div class="modal ' + (opts.cls || '') + '" role="dialog" aria-modal="true" aria-label="' + A(title) + '">' +
      '<div class="modal-head"><h2>' + H(title) + '</h2><button class="ib close" data-close="1" title="' + A(t('ui.close')) + '">✕</button></div>' +
      '<div class="modal-body">' + body + '</div>' + (opts.foot ? '<div class="modal-foot">' + opts.foot + '</div>' : '') + '</div></div>';
    const back = root.firstElementChild;
    back.addEventListener('mousedown', (e) => { if (e.target === back) closeModal(); });
    back.querySelector('[data-close]').addEventListener('click', closeModal);
    const first = back.querySelector('button:not(.close), input, select, textarea');
    if (first) setTimeout(() => first.focus(), 30);
    return back.querySelector('.modal');
  }
  function closeModal() { const r = $('#modal-root'); if (r) r.innerHTML = ''; }
  WBE.closeModal = closeModal;

  /* Novo projeto a partir de um modelo */
  function openNew() {
    const cards = WBE.TEMPLATES.map((k) =>
      '<button class="tpl" data-tpl="' + k + '"><div class="tpl-prev tpl-' + k + '">' + tplMini(k) + '</div>' +
      '<b>' + H(t('tpl.' + k)) + '</b><small>' + H(t('tpl.' + k + '.desc')) + '</small></button>').join('');
    const m = modal(t('tpl.title'), '<p class="hint">' + H(t('tpl.intro')) + '</p><div class="tpls">' + cards + '</div>', { cls: 'wide' });
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tpl]');
      if (!b) return;
      WBE.editorUI.openCards.clear();
      WBE.setProject(WBE.makeTemplate(b.dataset.tpl, WBE.uiLang));
      closeModal();
      WBE.toast(t('msg.newProject'));
    });
  }
  function tplMini(k) {
    const bar = (c, h) => '<i style="background:' + c + ';height:' + h + '%"></i>';
    if (k === 'first') return '<div class="mini-cands">' + ['#1f5fbf', '#d02c2c', '#2e9e4f'].map((c) => '<span><em></em><u style="background:' + c + '"></u></span>').join('') + '</div><div class="mini-lines"><s></s><s></s><s></s></div>';
    if (k === 'runoff') return '<div class="mini-cands two">' + ['#1f5fbf', '#d02c2c'].map((c) => '<span><em></em><u style="background:' + c + '"></u></span>').join('') + '</div><div class="mini-lines"><s></s><s></s><s></s></div>';
    if (k === 'projection') return '<div class="mini-badge"></div><div class="mini-bars">' + bar('#1f5fbf', 80) + bar('#d02c2c', 70) + bar('#2e9e4f', 30) + bar('#f08a1c', 18) + '</div>';
    if (k === 'primary') return '<div class="mini-cands two">' + ['#283681', '#d4aa00'].map((c) => '<span><em></em><u style="background:' + c + '"></u></span>').join('') + '</div><div class="mini-cands two">' + ['#e01b22', '#2fa84f'].map((c) => '<span><em style="height:14px"></em><u style="background:' + c + '"></u></span>').join('') + '</div>';
    if (k === 'legislative') return '<div class="mini-lines"><s style="width:70%;margin:0 auto 6px"></s></div><div class="mini-ptable">' + ['#1f5fbf', '#d02c2c', '#e0b000', '#f08a1c', '#2e9e4f'].map((c, i) => '<p><b style="background:' + c + '"></b><s style="width:' + (80 - i * 12) + '%"></s></p>').join('') + '</div>';
    if (k === 'referendum') return '<div class="mini-q"></div><div class="mini-lines"><s></s><s></s></div><div class="mini-rbar"><i style="width:88%;background:#4c9a2a"></i><i style="width:12%;background:#d73333"></i></div>';
    return '<div class="mini-blank">＋</div>';
  }

  /* Exportação */
  const ex = { format: 'png', which: 'infobox', scale: 2, bg: 'transparent' };
  function openExport(format) {
    if (format) ex.format = format;
    if (view.which && ex.format !== 'wikitext') ex.which = view.which;
    const fmts = ['png', 'svg', 'html', 'wikitext', 'json'];
    const draw = () => {
      const needsTarget = ex.format !== 'json';
      const isText = ex.format === 'wikitext' || ex.format === 'html';
      let body = '<div class="seg big">' + fmts.map((f) => '<button data-fmt="' + f + '" class="' + (f === ex.format ? 'on' : '') + '">' + t('ex.' + f) + '</button>').join('') + '</div>' +
        '<p class="hint">' + H(t('ex.' + ex.format + '.desc')) + '</p>';
      if (needsTarget) {
        body += '<div class="exrow"><span>' + H(t('ex.target')) + '</span><div class="seg">' + ['infobox', 'ebox', 'both'].map((w) =>
          '<button data-which="' + w + '" class="' + (w === ex.which ? 'on' : '') + '">' + H(t('pv.' + w)) + '</button>').join('') + '</div></div>';
      }
      if (ex.format === 'png') {
        body += '<div class="exrow"><span>' + H(t('ex.scale')) + '</span><div class="seg">' + [1, 2, 3, 4].map((s) => '<button data-scale="' + s + '" class="' + (s === ex.scale ? 'on' : '') + '">' + s + '×</button>').join('') + '</div></div>';
      }
      if (ex.format === 'png' || ex.format === 'svg') {
        body += '<div class="exrow"><span>' + H(t('ex.background')) + '</span><div class="seg">' + ['transparent', 'white'].map((b) => '<button data-exbg="' + b + '" class="' + (b === ex.bg ? 'on' : '') + '">' + H(t('ex.bg.' + b)) + '</button>').join('') + '</div></div>';
      }
      if (isText) {
        const code = ex.format === 'wikitext' ? WBE.buildWikitext(ex.which) : WBE.buildHTML(ex.which);
        body += '<textarea class="code" readonly spellcheck="false">' + H(code) + '</textarea>';
        if (ex.format === 'wikitext') body += '<p class="hint small">' + H(t('ex.wikitext.note')) + '</p>';
      }
      const foot = (isText ? '<button class="btn" data-do="copy">' + H(t('ex.copy')) + '</button>' : '') +
        '<button class="btn primary" data-do="download">' + H(t('ex.download')) + '</button>';
      const m = modal(t('ex.title'), body, { cls: 'wide', foot });
      m.addEventListener('click', async (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.fmt) { ex.format = b.dataset.fmt; return draw(); }
        if (b.dataset.which) { ex.which = b.dataset.which; return draw(); }
        if (b.dataset.scale) { ex.scale = +b.dataset.scale; return draw(); }
        if (b.dataset.exbg) { ex.bg = b.dataset.exbg; return draw(); }
        if (b.dataset.do === 'copy') {
          const ta = m.querySelector('textarea.code');
          copyText(ta.value);
          return;
        }
        if (b.dataset.do === 'download') {
          b.disabled = true;
          try { await runExport(); closeModal(); } catch (err) {
            console.error(err);
            WBE.toast(t(err && err.message === 'tainted' ? 'msg.tainted' : 'msg.exportError'), 'error');
          } finally { b.disabled = false; }
        }
      });
    };
    draw();
  }
  async function runExport() {
    const bg = ex.bg === 'white' ? '#ffffff' : '';
    let failed = 0;
    switch (ex.format) {
      case 'png': failed = await WBE.exportPNG(ex.which, ex.scale, bg); break;
      case 'svg': failed = await WBE.exportSVG(ex.which, bg); break;
      case 'html': WBE.exportHTML(ex.which); break;
      case 'wikitext': WBE.download(WBE.slug(P().election.name) + '.wiki.txt', WBE.buildWikitext(ex.which), 'text/plain;charset=utf-8'); break;
      case 'json': WBE.exportJSON(); break;
      default:
    }
    WBE.toast(failed ? t('msg.imagesFailed', { n: failed }) : t('msg.exported'), failed ? 'warn' : '');
  }
  function copyText(s) {
    const ok = () => WBE.toast(t('msg.copied'));
    if (navigator.clipboard && W.isSecureContext) {
      navigator.clipboard.writeText(s).then(ok, () => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = s; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { WBE.toast(t('msg.copyFail'), 'error'); }
      ta.remove();
    }
  }

  /* Biblioteca de partidos e bandeiras */
  WBE.openLibrary = function (opts) {
    opts = opts || {};
    let tab = opts.tab || 'parties';
    let q = '';
    const lang = WBE.uiLang;
    const draw = () => {
      const lib = WBE.mergedLibrary();
      const user = WBE.userLibrary();
      let body = '<div class="seg big">' + ['parties', 'flags'].map((k) => '<button data-tab="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + H(t('lib.' + k)) + '</button>').join('') + '</div>';
      if (opts.onPick) body += '<p class="hint">' + H(t('lib.pickHint')) + '</p>';
      if (tab === 'parties') {
        body += '<input type="search" class="libsearch" placeholder="' + A(t('lib.search')) + '" value="' + A(q) + '">';
        const match = (n) => !q || n.toLowerCase().indexOf(q.toLowerCase()) >= 0;
        const item = (x, del) => '<div class="libitem" data-pick-party="' + A(JSON.stringify({ name: x.name, color: x.color })) + '">' +
          '<span class="swatch lg" style="background:' + A(x.color) + '"></span><span class="nm">' + H(x.name) + '</span><code>' + H(x.color) + '</code>' +
          (del != null ? '<button class="ib danger" data-del-party="' + del + '" title="' + A(t('ui.remove')) + '">✕</button>' : '') + '</div>';
        // próprios
        const mine = lib.parties.filter((x) => match(x.name));
        body += '<h4 class="subh">' + H(t('lib.mine')) + '</h4><div class="libgrid">' +
          (mine.length ? mine.map((x) => item(x, user.parties.findIndex((u) => u.name === x.name && u.color === x.color))).join('') : '<p class="hint">' + H(t('lib.mineEmpty')) + '</p>') + '</div>' +
          '<div class="addparty"><input type="text" id="np-name" placeholder="' + A(t('lib.newName')) + '"><input type="color" id="np-color" value="#3366cc">' +
          '<button class="btn" data-do="add-party">＋ ' + H(t('lib.addParty')) + '</button></div>';
        Object.keys(WBE.PARTIES).forEach((g) => {
          const items = WBE.PARTIES[g].filter(([n]) => match(n));
          if (!items.length) return;
          body += '<h4 class="subh">' + H(WBE.countryName(g, lang)) + '</h4><div class="libgrid">' + items.map(([name, color]) => item({ name, color })).join('') + '</div>';
        });
        body += '<h4 class="subh">' + H(t('lib.palette')) + '</h4><div class="palette">' + WBE.PALETTE.map((c) =>
          '<button class="swatch lg" style="background:' + c + '" data-pick-party="' + A(JSON.stringify({ name: '', color: c })) + '" title="' + c + '"></button>').join('') + '</div>';
        body += '<p class="hint small">' + H(t('lib.colorsNote')) + '</p>';
      } else {
        body += '<div class="flaggrid">' +
          lib.flags.map((f, i) => '<button class="flag" data-pick-flag="u' + i + '" title="' + A(f.name || '') + '"><img alt="" src="' + A(f.src) + '"><span>' + H(f.name || t('lib.myFlag')) + '</span>' +
            '<i class="del" data-del-flag="' + user.flags.findIndex((u) => u.src === f.src) + '">✕</i></button>').join('') +
          WBE.FLAGS.map(([code], i) => '<button class="flag" data-pick-flag="b' + i + '"><img alt="" src="' + A(WBE.FLAGS[i][1]) + '"><span>' + H(WBE.countryName(code, lang)) + '</span></button>').join('') +
          '</div><div class="btnrow"><button class="btn" data-do="upload-flag">⤒ ' + H(t('lib.uploadFlag')) + '</button></div>';
      }
      const foot = '<button class="btn ghost" data-do="export-lib">' + H(t('lib.export')) + '</button><button class="btn ghost" data-do="import-lib">' + H(t('lib.import')) + '</button>' +
        '<span class="grow"></span><button class="btn" data-close2="1">' + H(t('ui.close')) + '</button>';
      const m = modal(t('lib.title'), body, { cls: 'wide tall', foot });
      const s = m.querySelector('.libsearch');
      if (s) {
        s.addEventListener('input', () => { q = s.value; const pos = s.selectionStart; draw(); const n = $('.libsearch'); n.focus(); n.setSelectionRange(pos, pos); });
      }
      m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab],[data-pick-party],[data-pick-flag],[data-del-party],[data-del-flag],[data-do],[data-close2]');
        if (!b) return;
        const u = WBE.userLibrary();
        if (b.dataset.close2) return closeModal();
        if (b.dataset.tab) { tab = b.dataset.tab; return draw(); }
        if (b.dataset.delParty != null) {
          e.stopPropagation();
          const i = +b.dataset.delParty;
          if (i >= 0) { u.parties.splice(i, 1); WBE.saveUserLibrary(u); }
          const pl = P().library.parties; const x = JSON.parse(b.closest('[data-pick-party]').dataset.pickParty);
          P().library.parties = pl.filter((y) => !(y.name === x.name && y.color === x.color));
          WBE.updatePartyList(); return draw();
        }
        if (b.dataset.delFlag != null) {
          e.stopPropagation();
          const i = +b.dataset.delFlag;
          const src = b.closest('.flag').querySelector('img').getAttribute('src');
          if (i >= 0) { u.flags.splice(i, 1); WBE.saveUserLibrary(u); }
          P().library.flags = P().library.flags.filter((f) => f.src !== src);
          return draw();
        }
        if (b.dataset.pickParty) {
          if (!opts.onPick) return;
          const x = JSON.parse(b.dataset.pickParty);
          closeModal(); opts.onPick(x); return;
        }
        if (b.dataset.pickFlag) {
          if (!opts.onPick) return;
          const k = b.dataset.pickFlag;
          const src = k[0] === 'b' ? WBE.FLAGS[+k.slice(1)][1] : WBE.mergedLibrary().flags[+k.slice(1)].src;
          closeModal(); opts.onPick({ src }); return;
        }
        const d = b.dataset.do;
        if (d === 'add-party') {
          const name = $('#np-name').value.trim();
          if (!name) return;
          const item = { name, color: $('#np-color').value };
          u.parties.unshift(item); WBE.saveUserLibrary(u);
          P().library.parties.unshift(item); WBE.commit();
          WBE.updatePartyList(); WBE.toast(t('msg.partyAdded')); return draw();
        }
        if (d === 'upload-flag') {
          WBE.pickImage(400, (src, name) => {
            const item = { name: (name || '').replace(/\.[a-z0-9]+$/i, ''), src };
            const uu = WBE.userLibrary(); uu.flags.unshift(item); WBE.saveUserLibrary(uu);
            P().library.flags.unshift(item); WBE.commit();
            draw();
          });
          return;
        }
        if (d === 'export-lib') { WBE.download('wikibox-library.json', JSON.stringify(WBE.mergedLibrary(), null, 2), 'application/json'); return; }
        if (d === 'import-lib') {
          pickFile('.json,application/json', (file) => file.text().then((txt) => {
            try {
              const lib = JSON.parse(txt);
              const uu = WBE.userLibrary();
              (lib.parties || []).forEach((x) => { if (x && x.name && x.color) uu.parties.push({ name: String(x.name), color: String(x.color) }); });
              (lib.flags || []).forEach((x) => { if (x && /^data:image\//.test(x.src || '')) uu.flags.push({ name: String(x.name || ''), src: x.src }); });
              WBE.saveUserLibrary(uu); WBE.updatePartyList(); WBE.toast(t('msg.libImported')); draw();
            } catch (err) { WBE.toast(t('msg.invalidFile'), 'error'); }
          }));
        }
      });
    };
    draw();
  };

  /* Paleta rápida de cores */
  WBE.openPalette = function (anchor, cb) {
    closePalette();
    const pop = document.createElement('div');
    pop.className = 'popover';
    pop.innerHTML = '<div class="palette">' + WBE.PALETTE.map((c) => '<button class="swatch lg" style="background:' + c + '" data-c="' + c + '" title="' + c + '"></button>').join('') + '</div>';
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.min(W.innerWidth - 240, r.left) + 'px';
    pop.style.top = (r.bottom + 6 + W.scrollY) + 'px';
    pop.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { cb(b.dataset.c); closePalette(); } });
    setTimeout(() => document.addEventListener('mousedown', outside), 0);
    function outside(e) { if (!pop.contains(e.target)) closePalette(); }
    pop._outside = outside;
  };
  function closePalette() {
    document.querySelectorAll('.popover').forEach((p) => { document.removeEventListener('mousedown', p._outside); p.remove(); });
  }

  /* Ajuda */
  function openHelp() {
    const li = (k) => '<li>' + t(k) + '</li>';
    modal(t('help.title'),
      '<h4 class="subh">' + H(t('help.start')) + '</h4><ol>' + li('help.s1') + li('help.s2') + li('help.s3') + li('help.s4') + '</ol>' +
      '<h4 class="subh">' + H(t('help.markup')) + '</h4><ul class="mono">' +
      "<li><code>'''texto'''</code> → <b>" + H(t('help.bold')) + "</b></li><li><code>''texto''</code> → <i>" + H(t('help.italic')) + '</i></li>' +
      '<li><code>[[Artigo|texto]]</code> → <span style="color:#36c">' + H(t('help.link')) + '</span></li><li><code>&lt;br&gt;</code> / Enter → ' + H(t('help.br')) + '</li></ul>' +
      '<h4 class="subh">' + H(t('help.keys')) + '</h4><ul class="mono">' +
      '<li><kbd>Ctrl</kbd>+<kbd>Z</kbd> — ' + H(t('tb.undo')) + '</li><li><kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> — ' + H(t('tb.redo')) + '</li>' +
      '<li><kbd>Ctrl</kbd>+<kbd>S</kbd> — ' + H(t('tb.save')) + '</li><li><kbd>Ctrl</kbd>+<kbd>O</kbd> — ' + H(t('tb.open')) + '</li><li><kbd>Ctrl</kbd>+<kbd>E</kbd> — ' + H(t('tb.export')) + '</li></ul>' +
      '<h4 class="subh">' + H(t('help.privacy')) + '</h4><p>' + H(t('help.privacyText')) + '</p>',
      { cls: 'wide' });
  }

  /* ---------- Arquivos ---------- */
  function pickFile(accept, cb) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept; inp.style.display = 'none';
    inp.addEventListener('change', () => { if (inp.files[0]) cb(inp.files[0]); inp.remove(); });
    document.body.appendChild(inp);
    inp.click();
  }

  /** Lê uma imagem local, reduz se necessário e devolve data: URL. */
  WBE.pickImage = function (maxDim, cb) {
    pickFile('image/*', (file) => {
      if (file.size > 15 * 1024 * 1024) { WBE.toast(t('msg.imageTooBig'), 'error'); return; }
      const r = new FileReader();
      r.onload = () => {
        const src = r.result;
        if (/svg/.test(file.type) || /gif/.test(file.type)) return cb(src, file.name);
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
          if (k >= 1 && file.size < 400 * 1024) return cb(src, file.name);
          const c = document.createElement('canvas');
          c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const png = /png|webp/.test(file.type);
          cb(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9), file.name);
        };
        im.onerror = () => WBE.toast(t('msg.invalidImage'), 'error');
        im.src = src;
      };
      r.readAsDataURL(file);
    });
  };

  function openProject() {
    pickFile('.json,application/json', (file) => file.text().then((txt) => {
      try {
        const obj = WBE.parseProjectFile(txt);
        WBE.editorUI.openCards.clear();
        WBE.setProject(obj);
        WBE.toast(t('msg.opened'));
      } catch (e) { WBE.toast(t('msg.invalidFile'), 'error'); }
    }));
  }

  /* ---------- Ações da barra de ferramentas ---------- */
  function onToolbar(a) {
    switch (a) {
      case 'new': return openNew();
      case 'undo': return WBE.undo();
      case 'redo': return WBE.redo();
      case 'open': return openProject();
      case 'save': WBE.commit(); WBE.exportJSON(); return WBE.toast(t('msg.saved'));
      case 'export': return openExport();
      case 'png': return openExport('png');
      case 'wikitext': return openExport('wikitext');
      case 'library': return WBE.openLibrary({});
      case 'help': return openHelp();
      default:
    }
  }

  function bind() {
    $('.toolbar').addEventListener('click', (e) => { const b = e.target.closest('[data-tb]'); if (b && !b.disabled) onToolbar(b.dataset.tb); });
    $('.pv-bar').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.which) view.which = b.dataset.which;
      if (b.dataset.bg) view.bg = b.dataset.bg;
      if (b.dataset.zoom != null) {
        const z = +b.dataset.zoom;
        view.zoom = z === 0 ? 100 : Math.max(30, Math.min(300, view.zoom + z * 10));
      }
      saveView(); syncPreviewBar(); renderPreview();
    });
    $('#pv-article').addEventListener('change', (e) => { view.article = e.target.checked; saveView(); renderPreview(); });
    $('.mtabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { view.tab = b.dataset.tab; saveView(); syncPreviewBar(); renderPreview(); } });
    // idioma: guarda preferência ao trocar
    $('.langs').addEventListener('click', (e) => {
      const a = e.target.closest('[data-lang]');
      if (!a) return;
      WBE.commit();
      try { localStorage.setItem('wbe.lang', a.dataset.lang); } catch (err) { /* ignora */ }
    });
    // zoom com Ctrl + roda no preview
    $('#stage').addEventListener('wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      view.zoom = Math.max(30, Math.min(300, view.zoom + (e.deltaY < 0 ? 10 : -10)));
      saveView(); applyZoom();
    }, { passive: false });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeModal(); closePalette(); return; }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      const inField = /^(INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName);
      if (k === 'z' && !e.shiftKey) { if (inField) WBE.commit(); e.preventDefault(); WBE.undo(); }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); WBE.redo(); }
      else if (k === 's') { e.preventDefault(); onToolbar('save'); }
      else if (k === 'o') { e.preventDefault(); onToolbar('open'); }
      else if (k === 'e') { e.preventDefault(); onToolbar('export'); }
    });
    // arrastar e soltar um .json para abrir
    document.addEventListener('dragover', (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types).indexOf('Files') >= 0) e.preventDefault(); });
    document.addEventListener('drop', (e) => {
      const f = e.dataTransfer && e.dataTransfer.files[0];
      if (!f || !/json/.test(f.type + f.name)) return;
      e.preventDefault();
      f.text().then((txt) => { try { WBE.setProject(WBE.parseProjectFile(txt)); WBE.toast(t('msg.opened')); } catch (err) { WBE.toast(t('msg.invalidFile'), 'error'); } });
    });
    W.addEventListener('resize', applyZoom);
  }

  /* ---------- Início ---------- */
  WBE.start = function () {
    WBE.initI18n();
    buildLayout();
    WBE.initEditor();
    bind();
    WBE.onChange((o) => {
      if (o.structural) WBE.renderEditor();
      renderPreview();
      syncToolbar();
    });
    const saved = WBE.loadLocal();
    let proj;
    try { proj = saved ? WBE.normalize(saved) : null; } catch (e) { proj = null; }
    WBE.setProject(proj || WBE.makeTemplate('first', WBE.uiLang), { noHistory: true });
    syncPreviewBar();
    // a fonte pode carregar depois: re-mede o preview
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(applyZoom);
  };

  document.addEventListener('DOMContentLoaded', WBE.start);
})(window);
