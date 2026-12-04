/* =========================================================================
 * editor.js — Painel de edição (formulário). Gera o HTML do formulário a
 * partir do projeto e liga os campos por "data-path" (delegação de eventos).
 * Mudanças de digitação atualizam só o preview; mudanças estruturais
 * (adicionar/remover/reordenar) redesenham o formulário.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});
  const t = (k, v) => WBE.t(k, v);
  const A = (s) => WBE.escAttr(s);
  const P = () => WBE.store.project;

  /* Estado da UI do editor (não vai para o projeto) */
  const ui = { open: new Set(['general', 'cands']), openCards: new Set(), openMore: new Set() };
  WBE.editorUI = ui;

  /* ---------- Construtores de campos ---------- */
  function tip(key) {
    const s = WBE.t(key + '.tip', null, true);
    return s ? ' title="' + A(s) + '"' : '';
  }
  /** Campo de texto/número/área. */
  function fld(labelKey, path, o) {
    o = o || {};
    const v = WBE.getPath(P(), path);
    const ph = o.ph != null ? ' placeholder="' + A(o.ph) + '"' : '';
    const st = o.struct ? ' data-struct="1"' : '';
    const kind = o.kind ? ' data-kind="' + o.kind + '"' : '';
    let input;
    if (o.type === 'textarea') {
      input = '<textarea rows="' + (o.rows || 2) + '" data-path="' + path + '"' + ph + st + '>' + WBE.escText(v == null ? '' : v) + '</textarea>';
    } else if (o.type === 'select') {
      input = '<select data-path="' + path + '"' + st + kind + '>' + o.options.map(([val, lab]) =>
        '<option value="' + A(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + WBE.escText(lab) + '</option>').join('') + '</select>';
    } else {
      const type = o.type || 'text';
      const extra = (o.min != null ? ' min="' + o.min + '"' : '') + (o.max != null ? ' max="' + o.max + '"' : '') + (o.step != null ? ' step="' + o.step + '"' : '') +
        (o.list ? ' list="' + o.list + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '');
      input = '<input type="' + type + '" data-path="' + path + '" value="' + A(v == null ? '' : v) + '"' + ph + st + kind + extra + '>';
    }
    return '<label class="fld' + (o.wide ? ' wide' : '') + '"' + tip(labelKey) + '><span>' + t(labelKey) + '</span>' + input + '</label>';
  }
  /** Caixa de seleção. */
  function chk(labelKey, path, o) {
    o = o || {};
    const v = !!WBE.getPath(P(), path);
    return '<label class="chk' + (o.wide ? ' wide' : '') + '"' + tip(labelKey) + '><input type="checkbox" data-path="' + path + '"' + (v ? ' checked' : '') +
      (o.struct ? ' data-struct="1"' : '') + '><span>' + t(labelKey) + '</span></label>';
  }
  /** Normaliza cor para #rrggbb (exigido por <input type=color>). */
  function hex6(c) {
    c = String(c || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map((x) => x + x).join('').toLowerCase();
    return '#ffffff';
  }
  WBE.hex6 = hex6;
  /** Seletor de cor (amostra + hexadecimal), opcionalmente com "transparente". */
  function color(labelKey, path, o) {
    o = o || {};
    const v = WBE.getPath(P(), path) || '';
    const transp = v === 'transparent';
    return '<label class="fld color' + (o.wide ? ' wide' : '') + '"><span>' + t(labelKey) + '</span><div class="colorrow">' +
      '<input type="color" data-path="' + path + '" data-sync="1" value="' + hex6(transp ? '#ffffff' : v) + '"' + (transp ? ' disabled' : '') + '>' +
      '<input type="text" class="hex" data-path="' + path + '" data-sync="1" value="' + A(v) + '" maxlength="24" spellcheck="false">' +
      (o.transparent ? '<button type="button" class="mini' + (transp ? ' on' : '') + '" data-action="transparent" data-path="' + path + '" title="' + A(t('ui.transparent')) + '">∅</button>' : '') +
      (o.palette ? '<button type="button" class="mini" data-action="palette" data-path="' + path + '" title="' + A(t('ui.palette')) + '">🎨</button>' : '') +
      '</div></label>';
  }
  /** Campo de imagem: miniatura, URL, envio local, biblioteca e nome de arquivo para wikitext. */
  function img(labelKey, path, o) {
    o = o || {};
    const im = WBE.getPath(P(), path) || {};
    const isData = im.src && im.src.indexOf('data:') === 0;
    return '<div class="fld imgf' + (o.wide !== false ? ' wide' : '') + '"><span>' + t(labelKey) + '</span><div class="imgf-row">' +
      '<div class="imgf-thumb' + (o.flag ? ' flag' : '') + '">' + (im.src ? '<img alt="" src="' + A(im.src) + '">' : '<i>' + t('img.none') + '</i>') + '</div>' +
      '<div class="imgf-body">' +
      '<input type="text" data-path="' + path + '.src" data-struct-blur="1" value="' + A(isData ? '' : im.src || '') + '" placeholder="' + A(isData ? t('img.uploaded') : t('img.url')) + '">' +
      '<div class="imgf-btns">' +
      '<button type="button" class="btn sm" data-action="img-upload" data-path="' + path + '" data-max="' + (o.max || 800) + '">⤒ ' + t('img.upload') + '</button>' +
      (o.flag ? '<button type="button" class="btn sm" data-action="img-lib" data-path="' + path + '">⚑ ' + t('img.library') + '</button>' : '') +
      (im.src ? '<button type="button" class="btn sm ghost" data-action="img-clear" data-path="' + path + '">✕</button>' : '') +
      '</div>' +
      '<input type="text" class="filefld" data-path="' + path + '.file" value="' + A(im.file || '') + '" placeholder="' + A(t('img.file')) + '"' + tip('img.file') + '>' +
      '</div></div></div>';
  }
  const grid = (html, cls) => '<div class="grid' + (cls ? ' ' + cls : '') + '">' + html + '</div>';
  const hint = (key) => '<p class="hint">' + t(key) + '</p>';

  function section(id, titleKey, icon, body, extraHead) {
    const open = ui.open.has(id);
    return '<details class="sec" data-sec="' + id + '"' + (open ? ' open' : '') + '><summary><span class="ico">' + icon + '</span>' + t(titleKey) +
      (extraHead || '') + '</summary><div class="sec-body">' + body + '</div></details>';
  }

  /* ---------- Seções ---------- */
  const LANGS = ['pt', 'en', 'es', 'fr', 'ru'];
  const TYPES = ['presidential', 'parliamentary', 'legislative', 'local', 'primary', 'referendum', 'other'];

  function secGeneral() {
    const p = P();
    return grid(
      fld('f.name', 'election.name', { wide: true, ph: t('ib.untitled') }) +
      fld('f.country', 'election.country') +
      fld('f.type', 'election.type', { type: 'select', struct: true, options: TYPES.map((k) => [k, t('type.' + k)]) }) +
      fld('f.layout', 'layout', { type: 'select', struct: true, options: WBE.LAYOUTS.map((k) => [k, t('lay.' + k)]) }) +
      fld('f.typeLabel', 'election.typeLabel', { ph: t('type.' + p.election.type) }) +
      chk('f.showType', 'election.showType') +
      img('f.flag', 'election.flag', { flag: true, max: 300 }) +
      fld('f.contentLang', 'contentLang', { type: 'select', struct: true, options: [['', t('f.langAuto')]].concat(LANGS.map((l) => [l, WBE.LANG_NAMES[l]])) }) +
      chk('f.ongoing', 'election.ongoing', { struct: true }) +
      (p.election.ongoing ? fld('f.counted', 'election.counted', { ph: '87%' }) : '')
    );
  }

  function secDates() {
    const p = P();
    return grid(
      fld('f.rounds', 'election.rounds', { type: 'select', struct: true, kind: 'int', options: [['1', t('f.rounds1')], ['2', t('f.rounds2')]] }) +
      fld('f.date', 'election.date', { ph: t('demo.date1') }) +
      (p.election.rounds === 2 ? fld('f.date2', 'election.date2', { ph: t('demo.date2') }) : '') +
      fld('f.previous', 'election.previous', { ph: '2022' }) +
      fld('f.next', 'election.next', { ph: '2030' })
    ) + hint('hint.markup');
  }

  function secProjection() {
    const p = P(), on = p.election.projection.enabled;
    return grid(
      chk('f.projEnabled', 'election.projection.enabled', { struct: true, wide: true }) +
      (on ? fld('f.projBadge', 'election.projection.badge', { ph: t('proj.badge') }) +
        fld('f.projSource', 'election.projection.source') +
        fld('f.projFieldwork', 'election.projection.fieldwork') +
        fld('f.projSample', 'election.projection.sample', { mode: 'numeric' }) +
        fld('f.projMargin', 'election.projection.margin', { ph: '±2 p.p.' }) +
        chk('f.projShowNote', 'election.projection.showNote') +
        fld('f.projNote', 'election.projection.note', { type: 'textarea', wide: true, ph: t('proj.noteDefault') }) : '')
    ) + (on ? '' : hint('hint.projection'));
  }

  function secTotals() {
    const p = P(), two = p.election.rounds === 2, d = WBE.compute(p), L = WBE.contentLang(p);
    const auto = (n) => (n != null ? t('f.autoValue', { v: WBE.fmtInt(n, L) }) : t('f.auto'));
    const autoP = (n) => (n != null ? t('f.autoValue', { v: WBE.fmtPct(n, L, p.totals.decimals) }) : t('f.auto'));
    return grid(
      fld('f.votesFor', 'election.votesFor', { wide: true, ph: t('f.votesFor.ph') }) +
      fld('f.neededVotes', 'election.neededVotes', { wide: true, ph: t('f.neededVotes.ph') }) +
      fld('f.registered', 'election.registered', { mode: 'numeric' }) +
      fld('f.seatsFor', 'election.seatsFor') +
      fld('f.majoritySeats', 'election.majoritySeats') +
      chk('f.autoPct', 'totals.autoPct', { struct: true }) +
      fld('f.pctBase', 'totals.pctBase', { type: 'select', options: [['valid', t('f.pctValid')], ['total', t('f.pctTotal')]] }) +
      fld('f.decimals', 'totals.decimals', { type: 'select', kind: 'int', struct: true, options: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] }) +
      chk('f.showTurnout', 'totals.showTurnout') +
      chk('f.autoTurnout', 'totals.autoTurnout') +
      fld('f.turnout', 'totals.turnout', { ph: autoP(d.turnout1) }) +
      (two ? fld('f.turnout2', 'totals.turnout2', { ph: autoP(d.turnout2) }) : '') +
      fld('f.blank', 'totals.blank', { mode: 'numeric' }) +
      fld('f.null', 'totals.null', { mode: 'numeric' }) +
      (two ? fld('f.blank2', 'totals.blank2', { mode: 'numeric' }) + fld('f.null2', 'totals.null2', { mode: 'numeric' }) : '') +
      fld('f.total', 'totals.total', { ph: auto(d.total1) }) +
      (two ? fld('f.total2', 'totals.total2', { ph: auto(d.total2) }) : '') +
      fld('f.abstention', 'totals.abstention', { ph: auto(d.abst1) }) +
      (two ? fld('f.abstention2', 'totals.abstention2', { ph: auto(d.abst2) }) : '') +
      fld('f.majority', 'totals.majority', { ph: auto(d.maj1) }) +
      (two ? fld('f.majority2', 'totals.majority2', { ph: auto(d.maj2) }) : '') +
      fld('f.swingTotal', 'totals.swing', { ph: '+3,2 p.p.' })
    ) + '<h4 class="subh">' + t('f.summaryRows') + '</h4>' + grid(
      chk('f.showSummary', 'totals.showSummary', { wide: true }) +
      chk('f.showValid', 'totals.showValid') + chk('f.showBlank', 'totals.showBlank') +
      chk('f.showNull', 'totals.showNull') + chk('f.showTotal', 'totals.showTotal') +
      chk('f.showAbstention', 'totals.showAbstention') + chk('f.showMajority', 'totals.showMajority'), 'tight');
  }

  function candCard(c, i, n) {
    const p = P(), two = p.election.rounds === 2, d = WBE.compute(p), L = WBE.contentLang(p);
    const base = 'candidates.' + i;
    const open = ui.openCards.has(c.id);
    const more = ui.openMore.has(c.id);
    const pctPh = p.totals.autoPct && d.pct1[i] != null ? WBE.fmtPct(d.pct1[i], L, p.totals.decimals) : '';
    const pct2Ph = p.totals.autoPct && d.pct2[i] != null ? WBE.fmtPct(d.pct2[i], L, p.totals.decimals) : '';
    const summary = d.pct1[i] != null ? WBE.fmtPct(d.pct1[i], L, 1) : '';
    const customRows = p.rows.filter((r) => r.key.indexOf('custom:') === 0);
    const head = '<div class="card-head" data-action="toggle-card" data-id="' + c.id + '">' +
      '<span class="swatch" style="background:' + A(c.color) + '"></span>' +
      '<span class="card-title" data-head="' + c.id + '">' + (WBE.escText(WBE.plain(c.name)) || '<i>' + t('c.unnamed') + '</i>') + '</span>' +
      (c.elected ? '<span class="tag win">✓</span>' : '') +
      '<span class="card-sum">' + summary + '</span>' +
      '<span class="card-tools">' +
      '<button type="button" class="ib" data-action="cand-up" data-i="' + i + '" title="' + A(t('ui.moveUp')) + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
      '<button type="button" class="ib" data-action="cand-down" data-i="' + i + '" title="' + A(t('ui.moveDown')) + '"' + (i === n - 1 ? ' disabled' : '') + '>↓</button>' +
      '<button type="button" class="ib" data-action="cand-dup" data-i="' + i + '" title="' + A(t('ui.duplicate')) + '">⧉</button>' +
      '<button type="button" class="ib danger" data-action="cand-del" data-i="' + i + '" title="' + A(t('ui.remove')) + '">✕</button>' +
      '</span><span class="chev">' + (open ? '▾' : '▸') + '</span></div>';
    if (!open) return '<div class="card" data-card="' + c.id + '">' + head + '</div>';
    const body =
      grid(
        fld('c.name', base + '.name', { wide: true }) +
        '<label class="fld wide"><span>' + t('c.party') + '</span><div class="colorrow">' +
        '<input type="text" data-path="' + base + '.party" value="' + A(c.party) + '" list="party-list" data-partypath="' + base + '">' +
        '<button type="button" class="btn sm" data-action="party-lib" data-i="' + i + '">📚 ' + t('c.fromLibrary') + '</button></div></label>' +
        color('c.color', base + '.color', { palette: true }) +
        chk('c.elected', base + '.elected', { struct: true }) +
        img('c.photo', base + '.image') +
        fld('c.runningMate', base + '.runningMate') +
        fld('c.alliance', base + '.alliance') +
        fld('c.homeState', base + '.homeState') +
        fld('c.previousOffice', base + '.previousOffice')
      ) +
      '<h4 class="subh">' + t('c.votesHead') + '</h4>' +
      grid(
        (p.election.type === 'primary' ? fld('c.delegates', base + '.delegates', { mode: 'numeric' }) + fld('c.contestsWon', base + '.contestsWon', { mode: 'numeric' }) : '') +
        fld(two ? 'c.votesR1' : 'c.votes', base + '.votes', { mode: 'numeric' }) +
        fld(two ? 'c.pctR1' : 'c.pct', base + '.pct', { ph: pctPh || (p.totals.autoPct ? t('f.auto') : '45.6'), mode: 'decimal' }) +
        (two ? fld('c.votesR2', base + '.votes2', { mode: 'numeric' }) + fld('c.pctR2', base + '.pct2', { ph: pct2Ph || t('f.auto'), mode: 'decimal' }) : '') +
        fld('c.range', base + '.range', { ph: '36–41%' }) +
        fld('c.swing', base + '.swing', { ph: '+2.1' })
      ) +
      '<details class="more" data-more="' + c.id + '"' + (more ? ' open' : '') + '><summary>' + t('c.moreFields') + '</summary>' +
      grid(
        fld('c.seatsBefore', base + '.seatsBefore') + fld('c.seats', base + '.seats') +
        fld('c.seatChange', base + '.seatChange', { ph: '▲12' }) + fld('c.electoralVotes', base + '.electoralVotes') +
        fld('c.statesCarried', base + '.statesCarried') + fld('c.leaderSince', base + '.leaderSince') +
        fld('c.leadersSeat', base + '.leadersSeat') + fld('c.lastElection', base + '.lastElection') +
        (p.election.type !== 'primary' ? fld('c.delegates', base + '.delegates', { mode: 'numeric' }) + fld('c.contestsWon', base + '.contestsWon', { mode: 'numeric' }) : '') +
        customRows.map((r) => '<label class="fld"><span>' + WBE.escText(r.label || t('rows.customDefault')) + '</span><input type="text" data-path="' +
          base + '.custom.' + r.key.slice(7) + '" value="' + A((c.custom || {})[r.key.slice(7)] || '') + '"></label>').join('')
      ) + '</details>';
    return '<div class="card open" data-card="' + c.id + '">' + head + '<div class="card-body">' + body + '</div></div>';
  }

  function secCandidates() {
    const p = P();
    const two = p.election.rounds === 2;
    return '<div class="btnrow">' +
      '<button type="button" class="btn primary" data-action="cand-add">＋ ' + t('c.add') + '</button>' +
      '<button type="button" class="btn" data-action="cand-sort" data-r="1">⇅ ' + t(two ? 'c.sortR1' : 'c.sort') + '</button>' +
      (two ? '<button type="button" class="btn" data-action="cand-sort" data-r="2">⇅ ' + t('c.sortR2') + '</button>' : '') +
      '<button type="button" class="btn ghost" data-action="cand-expand">' + t('c.expandAll') + '</button>' +
      '</div>' +
      '<div class="cards">' + p.candidates.map((c, i) => candCard(c, i, p.candidates.length)).join('') + '</div>' +
      (p.candidates.length > 9 ? hint('hint.moreThan9') : '');
  }

  function secRows() {
    const p = P(), L = WBE.contentLang(p);
    const rows = p.rows.map((r, i) => {
      const custom = r.key.indexOf('custom:') === 0;
      const def = custom ? t('rows.customDefault') : WBE.tc(L, 'row.' + r.key);
      return '<div class="rowcfg' + (r.visible ? '' : ' off') + '">' +
        '<input type="checkbox" data-path="rows.' + i + '.visible" data-struct="1"' + (r.visible ? ' checked' : '') + ' title="' + A(t('rows.visible')) + '">' +
        '<span class="rowname">' + (custom ? '✎ ' : '') + WBE.escText(custom ? (r.label || def) : t('rowname.' + r.key)) + '</span>' +
        '<input type="text" data-path="rows.' + i + '.label" value="' + A(r.label) + '" placeholder="' + A(def) + '">' +
        '<button type="button" class="ib" data-action="row-up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="ib" data-action="row-down" data-i="' + i + '"' + (i === p.rows.length - 1 ? ' disabled' : '') + '>↓</button>' +
        (custom ? '<button type="button" class="ib danger" data-action="row-del" data-i="' + i + '">✕</button>' : '<span class="ib-sp"></span>') +
        '</div>';
    }).join('');
    return hint('hint.rows') + '<div class="btnrow"><button type="button" class="btn" data-action="row-add">＋ ' + t('rows.add') + '</button>' +
      '<button type="button" class="btn ghost" data-action="rows-hide-empty">' + t('rows.onlyVisible') + '</button></div>' +
      '<div class="rowlist' + (ui.rowsCompact ? ' compact' : '') + '">' + rows + '</div>';
  }

  function secImages() {
    const p = P();
    return hint('hint.images') + p.images.map((im, i) =>
      '<div class="card open"><div class="card-head static"><span class="card-title">' + t('im.title', { n: i + 1 }) + '</span><span class="card-tools">' +
      '<button type="button" class="ib" data-action="img-up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
      '<button type="button" class="ib" data-action="img-down" data-i="' + i + '"' + (i === p.images.length - 1 ? ' disabled' : '') + '>↓</button>' +
      '<button type="button" class="ib danger" data-action="img-del" data-i="' + i + '">✕</button></span></div><div class="card-body">' +
      grid(img('im.image', 'images.' + i, { max: 1400 }) +
        fld('im.caption', 'images.' + i + '.caption', { type: 'textarea', wide: true }) +
        fld('im.width', 'images.' + i + '.width', { type: 'number', kind: 'int', min: 0, max: 900, ph: t('f.auto') })) +
      '</div></div>').join('') +
      '<div class="btnrow"><button type="button" class="btn" data-action="img-add">＋ ' + t('im.add') + '</button></div>';
  }

  function secBeforeAfter() {
    const on = P().beforeAfter.enabled;
    return grid(
      chk('ba.enabled', 'beforeAfter.enabled', { struct: true, wide: true }) +
      (on ? fld('ba.office', 'beforeAfter.office', { ph: t('ba.officeDefault') }) +
        fld('ba.beforeLabel', 'beforeAfter.beforeLabel', { ph: WBE.tc(WBE.contentLang(P()), 'ba.before', { office: P().beforeAfter.office || t('ba.officeDefault') }) }) +
        fld('ba.afterLabel', 'beforeAfter.afterLabel', { ph: WBE.tc(WBE.contentLang(P()), 'ba.after', { office: P().beforeAfter.office || t('ba.officeDefault') }) }) +
        '<h4 class="subh wide">' + t('ba.beforeHead') + '</h4>' +
        fld('ba.name', 'beforeAfter.beforeName') + fld('ba.party', 'beforeAfter.beforeParty', { list: 'party-list' }) +
        color('ba.color', 'beforeAfter.beforeColor', { palette: true }) +
        '<h4 class="subh wide">' + t('ba.afterHead') + '</h4>' +
        fld('ba.name', 'beforeAfter.afterName') + fld('ba.party', 'beforeAfter.afterParty', { list: 'party-list' }) +
        color('ba.color', 'beforeAfter.afterColor', { palette: true }) +
        '<div class="btnrow wide"><button type="button" class="btn sm" data-action="ba-fill">' + t('ba.fill') + '</button></div>' : '')
    );
  }

  function secFields() {
    const p = P();
    return hint('hint.fields') + p.customFields.map((f, i) =>
      '<div class="fieldrow">' +
      '<input type="text" data-path="customFields.' + i + '.label" value="' + A(f.label) + '" placeholder="' + A(t('cf.label')) + '">' +
      '<input type="text" data-path="customFields.' + i + '.value" value="' + A(f.value) + '" placeholder="' + A(t('cf.value')) + '">' +
      '<select data-path="customFields.' + i + '.pos"><option value="top"' + (f.pos !== 'bottom' ? ' selected' : '') + '>' + t('cf.top') + '</option>' +
      '<option value="bottom"' + (f.pos === 'bottom' ? ' selected' : '') + '>' + t('cf.bottom') + '</option></select>' +
      '<button type="button" class="ib danger" data-action="cf-del" data-i="' + i + '">✕</button></div>').join('') +
      '<div class="btnrow"><button type="button" class="btn" data-action="cf-add">＋ ' + t('cf.add') + '</button></div>';
  }

  function secEbox() {
    return grid(
      fld('eb.title', 'ebox.title', { wide: true, ph: P().election.name }) +
      fld('eb.sourceF', 'ebox.source', { wide: true }) +
      chk('eb.showTotals', 'ebox.showTotals') +
      chk('eb.showRunningMate', 'ebox.showRunningMate') +
      fld('st.eboxWidth', 'style.eboxWidth', { type: 'number', kind: 'int', min: 0, max: 1200, ph: t('f.auto') }) +
      chk('eb.useColorTemplate', 'ebox.useColorTemplate', { wide: true })
    );
  }

  const FONTS = [
    ['sans-serif', 'Wikipedia (sans-serif)'], ['Arial, Helvetica, sans-serif', 'Arial / Helvetica'],
    ["'Linux Libertine','Georgia','Times',serif", 'Linux Libertine / Georgia'], ['Georgia, serif', 'Georgia'],
    ["'Times New Roman', Times, serif", 'Times New Roman'], ['Verdana, sans-serif', 'Verdana'],
    ['Tahoma, sans-serif', 'Tahoma'], ["'Trebuchet MS', sans-serif", 'Trebuchet MS'],
    ['system-ui, -apple-system, Segoe UI, Roboto, sans-serif', 'System UI'], ['monospace', 'Monospace'], ['custom', '…']
  ];

  function secStyle() {
    const s = P().style;
    const range = (labelKey, path, min, max, step, unit) => {
      const v = WBE.getPath(P(), path);
      return '<label class="fld range"><span>' + t(labelKey) + ' <output>' + (v === 0 && path.match(/idth$/) ? t('f.auto') : v + (unit || '')) + '</output></span>' +
        '<input type="range" data-path="' + path + '" data-kind="num" data-unit="' + (unit || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
    };
    return '<div class="btnrow">' + Object.keys(WBE.THEMES).map((k) =>
      '<button type="button" class="btn sm' + (s.theme === k ? ' active' : '') + '" data-action="theme" data-theme="' + k + '">' + t('theme.' + k) + '</button>').join('') + '</div>' +
      '<h4 class="subh">' + t('st.colors') + '</h4>' +
      grid(color('st.bg', 'style.bg') + color('st.border', 'style.border') + color('st.text', 'style.text') +
        color('st.label', 'style.label') + color('st.titleColor', 'style.titleColor') + color('st.titleBg', 'style.titleBg', { transparent: true }) +
        color('st.headerBg', 'style.headerBg') + color('st.headerColor', 'style.headerColor') + color('st.link', 'style.link')) +
      '<h4 class="subh">' + t('st.typo') + '</h4>' +
      grid(fld('st.font', 'style.font', { type: 'select', struct: true, options: FONTS.map(([v, l]) => [v, l === '…' ? t('st.fontCustom') : l]) }) +
        (s.font === 'custom' ? fld('st.fontCustom', 'style.fontCustom', { ph: "'Noto Sans', sans-serif" }) : '') +
        range('st.fontSize', 'style.fontSize', 9, 18, 0.1, 'px') + range('st.titleSize', 'style.titleSize', 90, 200, 5, '%') +
        range('st.lineHeight', 'style.lineHeight', 1.1, 2, 0.05, '') +
        fld('st.align', 'style.align', { type: 'select', options: [['center', t('al.center')], ['left', t('al.left')], ['right', t('al.right')]] }) +
        fld('st.labelAlign', 'style.labelAlign', { type: 'select', options: [['left', t('al.left')], ['right', t('al.right')], ['center', t('al.center')]] })) +
      '<h4 class="subh">' + t('st.layout') + '</h4>' +
      grid(range('st.width', 'style.width', 0, 900, 10, 'px') + range('st.perRow', 'style.perRow', 1, 6, 1, '') +
        range('st.radius', 'style.radius', 0, 16, 1, 'px') + chk('st.balanceRows', 'style.balanceRows') +
        chk('st.showLabels', 'style.showLabels') + chk('st.linkNames', 'style.linkNames') + chk('st.winnerBold', 'style.winnerBold')) +
      '<h4 class="subh">' + t('st.images') + '</h4>' +
      grid(chk('st.showImages', 'style.showImages') + chk('st.placeholder', 'style.placeholder') +
        range('st.imgWidth', 'style.imgWidth', 50, 260, 2, 'px') +
        fld('st.imgAspect', 'style.imgAspect', { type: 'select', options: [['3:4', '3:4'], ['2:3', '2:3'], ['4:5', '4:5'], ['1:1', '1:1'], ['auto', t('f.auto')]] }) +
        fld('st.imgShape', 'style.imgShape', { type: 'select', options: [['rect', t('shape.rect')], ['rounded', t('shape.rounded')], ['circle', t('shape.circle')]] }) +
        chk('st.imgBorder', 'style.imgBorder') +
        range('st.barHeight', 'style.barHeight', 0, 16, 1, 'px') +
        fld('st.barPos', 'style.barPos', { type: 'select', options: [['below', t('bar.below')], ['above', t('bar.above')], ['none', t('bar.none')]] }));
  }

  /* ---------- Layout "tabela de partidos" (parlamentares) ---------- */
  const DEC = () => fld('f.decimals', 'totals.decimals', { type: 'select', kind: 'int', struct: true, options: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] });

  function secChambers() {
    const p = P(), L = WBE.contentLang(p);
    const n = p.chambers.length;
    return hint('hint.chambers') + p.chambers.map((ch, ci) => {
      const base = 'chambers.' + ci;
      const tx = WBE.chamberTexts(Object.assign({}, ch, { seatsText: '', majorityText: '' }), L);
      const cols = ['leader', 'votes', 'pct', 'seats', 'change'].map((k) => chk('ch.col.' + k, base + '.cols.' + k)).join('');
      const head = '<div class="ptable-head"><span></span><span>' + t('pt.name') + '</span><span>' + t('pt.leader') + '</span><span></span></div>' +
        '<div class="ptable-head b"><span>' + t('pt.votes') + '</span><span>%</span><span>' + t('pt.seats') + '</span><span>' + t('pt.before') + '</span><span>+/–</span></div>';
      const pcts = WBE.chamberPcts(ch);
      const rows = ch.parties.map((x, j) => {
        const pb = base + '.parties.' + j;
        const auto = WBE.partyChange(Object.assign({}, x, { change: '' }));
        return '<div class="prow">' +
          '<div class="prow-a"><input type="color" data-path="' + pb + '.color" data-sync="1" value="' + hex6(x.color) + '" title="' + A(t('c.color')) + '">' +
          '<input type="text" data-path="' + pb + '.name" value="' + A(x.name) + '" list="party-list" data-partypath="' + pb + '" placeholder="' + A(t('pt.name')) + '">' +
          '<input type="text" data-path="' + pb + '.leader" value="' + A(x.leader) + '" placeholder="' + A(t('pt.leader')) + '">' +
          '<span class="prow-tools"><button type="button" class="ib" data-action="pt-lib" data-c="' + ci + '" data-i="' + j + '" title="' + A(t('c.fromLibrary')) + '">📚</button>' +
          '<button type="button" class="ib" data-action="pt-up" data-c="' + ci + '" data-i="' + j + '"' + (j === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" class="ib" data-action="pt-down" data-c="' + ci + '" data-i="' + j + '"' + (j === ch.parties.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button type="button" class="ib danger" data-action="pt-del" data-c="' + ci + '" data-i="' + j + '">✕</button></span></div>' +
          '<div class="prow-b">' +
          '<input type="text" inputmode="numeric" data-path="' + pb + '.votes" value="' + A(x.votes) + '" placeholder="—">' +
          '<input type="text" inputmode="decimal" data-path="' + pb + '.pct" value="' + A(x.pct) + '" placeholder="' + A(pcts[j] != null && x.pct === '' ? WBE.fmtDec(pcts[j], L, p.totals.decimals) : '—') + '">' +
          '<input type="text" inputmode="numeric" data-path="' + pb + '.seats" value="' + A(x.seats) + '" placeholder="—">' +
          '<input type="text" inputmode="numeric" data-path="' + pb + '.before" value="' + A(x.before) + '" placeholder="—">' +
          '<input type="text" data-path="' + pb + '.change" value="' + A(x.change) + '" placeholder="' + A(auto || t('f.auto')) + '">' +
          '</div></div>';
      }).join('');
      return '<div class="card open"><div class="card-head static"><span class="card-title">' + (WBE.escText(WBE.plain(ch.name)) || t('ch.title', { n: ci + 1 })) + '</span>' +
        '<span class="card-sum">' + ch.parties.length + '</span><span class="card-tools">' +
        '<button type="button" class="ib" data-action="ch-up" data-i="' + ci + '"' + (ci === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="ib" data-action="ch-down" data-i="' + ci + '"' + (ci === n - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" class="ib danger" data-action="ch-del" data-i="' + ci + '">✕</button></span></div><div class="card-body">' +
        grid(
          fld('ch.name', base + '.name', { ph: t('ch.namePh') }) + chk('ch.showName', base + '.showName') +
          fld('ch.seats', base + '.seats', { mode: 'numeric' }) +
          fld('ch.majority', base + '.majority', { mode: 'numeric', ph: tx.majority != null ? t('f.autoValue', { v: tx.majority }) : t('f.auto') }) +
          fld('ch.seatsText', base + '.seatsText', { wide: true, ph: tx.seatsTxt || t('f.auto') }) +
          fld('ch.majorityText', base + '.majorityText', { wide: true, ph: tx.majTxt || t('f.auto') }) +
          chk('ch.showMajority', base + '.showMajority') +
          fld('ch.turnout', base + '.turnout', { ph: '46.6% (▲1.5 pp)' }) +
          chk('ch.showNote', base + '.showNote') +
          fld('ch.note', base + '.note', { ph: WBE.tc(L, 'leg.note') })
        ) +
        '<h4 class="subh">' + t('ch.cols') + '</h4>' + grid(cols, 'tight cols3') +
        '<h4 class="subh">' + t('ch.parties') + '</h4>' + head + '<div class="plist">' + rows + '</div>' +
        '<div class="btnrow">' +
        '<button type="button" class="btn sm" data-action="pt-add" data-c="' + ci + '">＋ ' + t('ch.addParty') + '</button>' +
        '<button type="button" class="btn sm" data-action="pt-sort" data-c="' + ci + '" data-by="seats">⇅ ' + t('ch.sortSeats') + '</button>' +
        '<button type="button" class="btn sm" data-action="pt-sort" data-c="' + ci + '" data-by="pct">⇅ ' + t('ch.sortPct') + '</button>' +
        '</div></div></div>';
    }).join('') +
      '<div class="btnrow"><button type="button" class="btn" data-action="ch-add">＋ ' + t('ch.add') + '</button></div>' +
      grid(DEC());
  }

  /* ---------- Layout "referendo" ---------- */
  function secReferendum() {
    const p = P(), r = p.referendum, L = WBE.contentLang(p), d = WBE.computeRef(p);
    const ops = r.options.map((o, i) => {
      const b = 'referendum.options.' + i;
      return '<div class="orow">' +
        '<input type="color" data-path="' + b + '.color" data-sync="1" value="' + hex6(o.color) + '">' +
        '<input type="text" data-path="' + b + '.label" value="' + A(o.label) + '" placeholder="' + A(t('ref.label')) + '">' +
        '<input type="text" inputmode="numeric" data-path="' + b + '.votes" value="' + A(o.votes) + '" placeholder="' + A(t('pt.votes')) + '">' +
        '<input type="text" inputmode="decimal" data-path="' + b + '.pct" value="' + A(o.pct) + '" placeholder="' + A(d.pct[i] != null && o.votes !== '' ? WBE.fmtPct(d.pct[i], L, 1) : '%') + '">' +
        '<label class="chk mini-chk" title="' + A(t('ref.winner.tip')) + '"><input type="checkbox" data-path="' + b + '.winner" data-struct="1"' + (o.winner ? ' checked' : '') + '>✔</label>' +
        '<span class="prow-tools"><button type="button" class="ib" data-action="op-up" data-i="' + i + '"' + (i === 0 ? ' disabled' : '') + '>↑</button>' +
        '<button type="button" class="ib" data-action="op-down" data-i="' + i + '"' + (i === r.options.length - 1 ? ' disabled' : '') + '>↓</button>' +
        '<button type="button" class="ib danger" data-action="op-del" data-i="' + i + '">✕</button></span></div>';
    }).join('');
    const fi = (n) => (n != null ? t('f.autoValue', { v: WBE.fmtInt(n, L) }) : t('f.auto'));
    return grid(
      fld('ref.question', 'referendum.question', { type: 'textarea', wide: true, rows: 3 }) +
      fld('ref.votingSystem', 'referendum.votingSystem', { ph: t('ref.votingSystem.ph') }) +
      fld('ref.majorityNeeded', 'referendum.majorityNeeded') +
      fld('ref.outcome', 'referendum.outcome', { wide: true })
    ) + '<h4 class="subh">' + t('ref.options') + '</h4>' +
      '<div class="ohead"><span></span><span>' + t('ref.label') + '</span><span>' + t('pt.votes') + '</span><span>%</span><span>' + t('ref.winner') + '</span><span></span></div>' +
      '<div class="plist">' + ops + '</div>' +
      '<div class="btnrow"><button type="button" class="btn sm" data-action="op-add">＋ ' + t('ref.addOption') + '</button></div>' +
      '<h4 class="subh">' + t('sec.totals') + '</h4>' +
      grid(
        fld('ref.electorate', 'election.registered', { mode: 'numeric' }) +
        fld('ref.invalid', 'referendum.invalid', { mode: 'numeric' }) +
        fld('ref.total', 'referendum.total', { mode: 'numeric', ph: fi(d.total) }) + DEC() +
        chk('ref.showIcons', 'referendum.showIcons') + chk('ref.showBar', 'referendum.showBar') +
        chk('ref.showMark', 'referendum.showMark') + fld('ref.markAt', 'referendum.markAt', { ph: '50', mode: 'decimal' })
      ) + hint('hint.referendum');
  }

  /* ---------- Render do editor ---------- */
  WBE.renderEditor = function () {
    const root = document.getElementById('editor');
    if (!root) return;
    const scroll = root.scrollTop;
    const p = P();
    const lay = p.layout || 'candidates';
    if (lay === 'parties') ui.open.add('chambers');
    if (lay === 'referendum') ui.open.add('referendum');
    root.innerHTML =
      section('general', 'sec.general', '🗳️', secGeneral()) +
      section('dates', 'sec.dates', '📅', secDates()) +
      (lay === 'candidates' ? section('cands', 'sec.candidates', '👥', secCandidates(), '<span class="count">' + p.candidates.length + '</span>') +
        section('totals', 'sec.totals', '🧮', secTotals()) : '') +
      (lay === 'parties' ? section('chambers', 'sec.chambers', '🏛️', secChambers(), '<span class="count">' + p.chambers.length + '</span>') : '') +
      (lay === 'referendum' ? section('referendum', 'sec.referendum', '☑️', secReferendum(), '<span class="count">' + p.referendum.options.length + '</span>') : '') +
      section('projection', 'sec.projection', '📊', secProjection(), p.election.projection.enabled ? '<span class="count on">ON</span>' : '') +
      (lay === 'candidates' ? section('rows', 'sec.rows', '☰', secRows()) : '') +
      section('images', 'sec.images', '🗺️', secImages(), p.images.length ? '<span class="count">' + p.images.length + '</span>' : '') +
      (lay !== 'referendum' ? section('ba', 'sec.beforeAfter', '⇄', secBeforeAfter()) : '') +
      section('fields', 'sec.fields', '✚', secFields()) +
      section('ebox', 'sec.ebox', '▤', secEbox()) +
      section('style', 'sec.style', '🎨', secStyle());
    root.scrollTop = scroll;
    updatePartyList();
  };

  function updatePartyList() {
    let dl = document.getElementById('party-list');
    if (!dl) { dl = document.createElement('datalist'); dl.id = 'party-list'; document.body.appendChild(dl); }
    dl.innerHTML = WBE.allParties().map((x) => '<option value="' + A(x.name) + '"></option>').join('');
  }
  WBE.updatePartyList = updatePartyList;

  /* ---------- Eventos ---------- */
  function readValue(el) {
    if (el.type === 'checkbox') return el.checked;
    const k = el.dataset.kind;
    if (k === 'int') return parseInt(el.value, 10) || 0;
    if (k === 'num') return parseFloat(el.value) || 0;
    return el.value;
  }

  function onField(ev) {
    const el = ev.target;
    const path = el.dataset && el.dataset.path;
    if (!path) return;
    const isText = (el.tagName === 'INPUT' && /^(text|url|number|search)$/.test(el.type)) || el.tagName === 'TEXTAREA';
    // texto: 'input' atualiza; 'change' (blur) só confirma no histórico
    if (isText && ev.type === 'change') {
      WBE.commit();
      if (el.dataset.partypath) applyPartyColor(el.dataset.partypath, el.value);
      if (el.dataset.structBlur) WBE.renderEditor();
      return;
    }
    if (!isText && ev.type === 'input' && el.type !== 'range' && el.type !== 'color') return;
    let v = readValue(el);
    if (el.classList.contains('hex')) v = v.trim();
    WBE.setPath(P(), path, v);
    // mantém sincronizados os pares cor/hex
    if (el.dataset.sync) {
      document.querySelectorAll('[data-path="' + path + '"]').forEach((o) => {
        if (o === el) return;
        if (o.type === 'color') { if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) o.value = hex6(v); } else o.value = v;
      });
      const m = path.match(/^candidates\.(\d+)\.color$/);
      if (m) { const sw = el.closest('.card') && el.closest('.card').querySelector('.swatch'); if (sw) sw.style.background = v; }
    }
    if (el.type === 'range') {
      const o = el.parentElement.querySelector('output');
      if (o) o.textContent = v === 0 && /idth$/.test(path) ? t('f.auto') : v + (el.dataset.unit || '');
    }
    const nm = path.match(/^candidates\.\d+\.name$/);
    if (nm) {
      const card = el.closest('.card');
      const head = card && card.querySelector('.card-title');
      if (head) head.textContent = WBE.plain(v) || t('c.unnamed');
    }
    if (/^style\.(bg|border|text|label|titleBg|titleColor|headerBg|headerColor|link|font)$/.test(path)) P().style.theme = 'custom';
    // ao mudar para dois turnos, garante que a linha do 2º turno apareça
    if (path === 'election.rounds' && v === 2) {
      const rows = P().rows;
      if (!rows.some((r) => r.visible && /^(round2|votes2|pct2)$/.test(r.key))) {
        const r2 = rows.findIndex((r) => r.key === 'round2');
        const row = rows.splice(r2, 1)[0];
        row.visible = true;
        rows.splice(rows.map((r) => r.visible).lastIndexOf(true) + 1, 0, row);
      }
    }
    if (path === 'election.type' && WBE.LAYOUT_FOR_TYPE[v] && WBE.LAYOUT_FOR_TYPE[v] !== P().layout) {
      P().layout = WBE.LAYOUT_FOR_TYPE[v];
      WBE.toast(t('msg.layoutSwitched', { name: t('lay.' + P().layout) }));
    }
    if (path === 'election.type' || path === 'layout') WBE.ensureLayoutData(P(), WBE.contentLang(P()));
    const structural = !!el.dataset.struct;
    WBE.changed({ structural, immediate: !isText && ev.type === 'change' });
  }

  /** Se o nome do partido existir na biblioteca, aplica a cor. */
  function applyPartyColor(basePath, name) {
    const c = WBE.getPath(P(), basePath);
    if (!c) return;
    const found = WBE.findParty(name);
    if (found && found.color && found.color.toLowerCase() !== (c.color || '').toLowerCase()) {
      c.color = found.color;
      WBE.changed({ structural: true, immediate: true });
    }
  }

  function move(arr, i, d) {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    const x = arr[i]; arr[i] = arr[j]; arr[j] = x;
  }

  function onClick(ev) {
    const sum = ev.target.closest('summary');
    if (sum && sum.parentElement.matches('details.sec')) {
      const id = sum.parentElement.dataset.sec;
      // o toggle acontece depois do clique
      setTimeout(() => { if (sum.parentElement.open) ui.open.add(id); else ui.open.delete(id); }, 0);
    }
    if (sum && sum.parentElement.matches('details.more')) {
      const id = sum.parentElement.dataset.more;
      setTimeout(() => { if (sum.parentElement.open) ui.openMore.add(id); else ui.openMore.delete(id); }, 0);
    }
    const btn = ev.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    const a = btn.dataset.action;
    const p = P();
    const i = btn.dataset.i != null ? +btn.dataset.i : -1;
    const done = () => WBE.changed({ structural: true, immediate: true });
    switch (a) {
      case 'toggle-card':
        if (ev.target.closest('.card-tools')) return;
        if (ui.openCards.has(btn.dataset.id)) ui.openCards.delete(btn.dataset.id); else ui.openCards.add(btn.dataset.id);
        WBE.renderEditor();
        return;
      case 'cand-add': {
        const c = WBE.newCandidate({ color: WBE.PALETTE[p.candidates.length % WBE.PALETTE.length], name: t('demo.candidate', { n: p.candidates.length + 1 }) });
        p.candidates.push(c); ui.openCards.add(c.id); ui.open.add('cands');
        return done();
      }
      case 'cand-del': p.candidates.splice(i, 1); return done();
      case 'cand-up': move(p.candidates, i, -1); return done();
      case 'cand-down': move(p.candidates, i, 1); return done();
      case 'cand-dup': {
        const c = JSON.parse(JSON.stringify(p.candidates[i]));
        c.id = WBE.newId(); c.elected = false;
        p.candidates.splice(i + 1, 0, c); ui.openCards.add(c.id);
        return done();
      }
      case 'cand-sort': {
        const k = btn.dataset.r === '2' ? 'votes2' : 'votes';
        const pk = btn.dataset.r === '2' ? 'pct2' : 'pct';
        const val = (c) => { const n = WBE.int(c[k]); return n != null ? n : (WBE.float(c[pk]) || -1); };
        p.candidates.sort((x, y) => val(y) - val(x));
        return done();
      }
      case 'cand-expand': {
        const all = p.candidates.every((c) => ui.openCards.has(c.id));
        p.candidates.forEach((c) => (all ? ui.openCards.delete(c.id) : ui.openCards.add(c.id)));
        WBE.renderEditor();
        return;
      }
      case 'party-lib':
        WBE.openLibrary({ tab: 'parties', onPick: (x) => { p.candidates[i].party = x.name; p.candidates[i].color = x.color; done(); } });
        return;
      case 'palette': {
        const path = btn.dataset.path;
        WBE.openPalette(btn, (col) => { WBE.setPath(p, path, col); done(); });
        return;
      }
      case 'transparent': {
        const path = btn.dataset.path;
        WBE.setPath(p, path, WBE.getPath(p, path) === 'transparent' ? '#eaecf0' : 'transparent');
        p.style.theme = 'custom';
        return done();
      }
      case 'img-upload': {
        const path = btn.dataset.path;
        WBE.pickImage(+btn.dataset.max || 800, (src, name) => {
          WBE.setPath(p, path + '.src', src);
          const cur = WBE.getPath(p, path + '.file');
          if (!cur && name) WBE.setPath(p, path + '.file', name);
          done();
        });
        return;
      }
      case 'img-clear': WBE.setPath(p, btn.dataset.path + '.src', ''); return done();
      case 'img-lib':
        WBE.openLibrary({ tab: 'flags', onPick: (x) => { WBE.setPath(p, btn.dataset.path + '.src', x.src); done(); } });
        return;
      case 'img-add': p.images.push({ src: '', file: '', caption: '', width: 0 }); ui.open.add('images'); return done();
      case 'img-del': p.images.splice(i, 1); return done();
      case 'img-up': move(p.images, i, -1); return done();
      case 'img-down': move(p.images, i, 1); return done();
      case 'row-up': move(p.rows, i, -1); return done();
      case 'row-down': move(p.rows, i, 1); return done();
      case 'row-del': p.rows.splice(i, 1); return done();
      case 'row-add': {
        const lastVis = p.rows.map((r) => r.visible).lastIndexOf(true);
        p.rows.splice(lastVis + 1, 0, { key: 'custom:' + WBE.newId(), visible: true, label: t('rows.customDefault') });
        return done();
      }
      case 'rows-hide-empty': ui.rowsCompact = !ui.rowsCompact; WBE.renderEditor(); return;
      case 'cf-add': p.customFields.push({ label: '', value: '', pos: 'top' }); return done();
      case 'cf-del': p.customFields.splice(i, 1); return done();
      case 'ba-fill': {
        const w = p.candidates.find((c) => c.elected) || p.candidates[0];
        if (w) { p.beforeAfter.afterName = w.name; p.beforeAfter.afterParty = w.party; p.beforeAfter.afterColor = w.color; }
        return done();
      }
      case 'ch-add': {
        p.chambers.push(WBE.newChamber({ parties: [WBE.newParty({ name: t('demo.party', { n: 1 }), color: WBE.PALETTE[0] })] }));
        return done();
      }
      case 'ch-del': p.chambers.splice(i, 1); return done();
      case 'ch-up': move(p.chambers, i, -1); return done();
      case 'ch-down': move(p.chambers, i, 1); return done();
      case 'pt-add': {
        const ch = p.chambers[+btn.dataset.c];
        ch.parties.push(WBE.newParty({ name: t('demo.party', { n: ch.parties.length + 1 }), color: WBE.PALETTE[ch.parties.length % WBE.PALETTE.length] }));
        return done();
      }
      case 'pt-del': p.chambers[+btn.dataset.c].parties.splice(i, 1); return done();
      case 'pt-up': move(p.chambers[+btn.dataset.c].parties, i, -1); return done();
      case 'pt-down': move(p.chambers[+btn.dataset.c].parties, i, 1); return done();
      case 'pt-sort': {
        const ch = p.chambers[+btn.dataset.c];
        const pc = WBE.chamberPcts(ch);
        const key = (x, k) => (btn.dataset.by === 'seats' ? (WBE.int(x.seats) || 0) * 1e4 + (pc[k] || 0) : (pc[k] || 0) * 1e4 + (WBE.int(x.seats) || 0));
        const order = ch.parties.map((x, k) => [key(x, k), x]).sort((a, b) => b[0] - a[0]).map((z) => z[1]);
        ch.parties = order;
        return done();
      }
      case 'pt-lib': {
        const x = p.chambers[+btn.dataset.c].parties[i];
        WBE.openLibrary({ tab: 'parties', onPick: (y) => { if (y.name) x.name = y.name; x.color = y.color; done(); } });
        return;
      }
      case 'op-add': p.referendum.options.push(WBE.newOption({ label: t('ref.option', { n: p.referendum.options.length + 1 }), color: WBE.PALETTE[p.referendum.options.length % WBE.PALETTE.length] })); return done();
      case 'op-del': p.referendum.options.splice(i, 1); return done();
      case 'op-up': move(p.referendum.options, i, -1); return done();
      case 'op-down': move(p.referendum.options, i, 1); return done();
      case 'theme': {
        const k = btn.dataset.theme;
        Object.assign(p.style, WBE.THEMES[k], { theme: k });
        return done();
      }
      default:
    }
  }

  WBE.initEditor = function () {
    const root = document.getElementById('editor');
    root.addEventListener('input', onField);
    root.addEventListener('change', onField);
    root.addEventListener('click', onClick);
  };
})(window);
