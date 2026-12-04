/* =========================================================================
 * render.js — Renderização das caixas no estilo Wikipedia.
 * Funções puras: projeto (objeto JSON) -> string HTML.
 * Usado pelo preview ao vivo e por todas as exportações (PNG/SVG/HTML).
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});

  /* ---------- Localidades para formatação numérica ---------- */
  WBE.LOCALES = { pt: 'pt-BR', en: 'en-US', es: 'es-ES', fr: 'fr-FR', ru: 'ru-RU' };

  /* ---------- Temas pré-definidos (cores e tipografia) ---------- */
  WBE.THEMES = {
    vector2022: {
      bg: '#f8f9fa', border: '#a2a9b1', text: '#202122', label: '#202122',
      titleBg: 'transparent', titleColor: '#202122', headerBg: '#eaecf0', headerColor: '#202122',
      link: '#3366cc', font: 'sans-serif', fontSize: 12.3
    },
    vectorClassic: {
      bg: '#f8f9fa', border: '#a2a9b1', text: '#202122', label: '#202122',
      titleBg: 'transparent', titleColor: '#000000', headerBg: '#eaecf0', headerColor: '#000000',
      link: '#0645ad', font: 'sans-serif', fontSize: 12.3
    },
    monobook: {
      bg: '#f9f9f9', border: '#aaaaaa', text: '#000000', label: '#000000',
      titleBg: 'transparent', titleColor: '#000000', headerBg: '#dddddd', headerColor: '#000000',
      link: '#002bb8', font: 'sans-serif', fontSize: 11.8
    },
    night: {
      bg: '#202122', border: '#54595d', text: '#eaecf0', label: '#eaecf0',
      titleBg: 'transparent', titleColor: '#f8f9fa', headerBg: '#2c2d30', headerColor: '#f8f9fa',
      link: '#88a3e8', font: 'sans-serif', fontSize: 12.3
    }
  };

  /* ---------- Utilitários de texto ---------- */
  const escText = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escAttr = (s) => escText(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  WBE.escText = escText;
  WBE.escAttr = escAttr;

  /**
   * Marcação inline mínima, inspirada no wikitext:
   * '''negrito''', ''itálico'', [[link]], [[link|texto]], quebra de linha.
   */
  function inline(s) {
    if (s == null || s === '') return '';
    let x = escText(String(s));
    x = x.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    x = x.replace(/'''''(.+?)'''''/g, '<b><i>$1</i></b>')
      .replace(/'''(.+?)'''/g, '<b>$1</b>')
      .replace(/''(.+?)''/g, '<i>$1</i>');
    x = x.replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '<span class="wbe-a">$2</span>')
      .replace(/\[\[([^\]]+)\]\]/g, '<span class="wbe-a">$1</span>');
    return x.replace(/\n/g, '<br>');
  }
  WBE.inline = inline;
  /** Remove a marcação para uso em texto plano (ex.: nome de arquivo). */
  WBE.plain = (s) => String(s || '').replace(/'{2,}/g, '').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1');

  /* ---------- Números ---------- */
  /** Inteiro "tolerante": aceita 1.234.567 / 1,234,567 / 1 234 567. Retorna null se for texto livre. */
  function int(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) ? Math.round(v) : null;
    const s = String(v).trim();
    if (!s || !/^[+-]?[\d\s.,  ']+$/.test(s) || !/\d/.test(s)) return null;
    return parseInt(s.replace(/[^\d-]/g, ''), 10);
  }
  /** Decimal "tolerante": 45,6 / 45.6 / 45.6% */
  function float(v) {
    if (v == null) return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v).replace(/[\s  %]/g, '');
    if (!/^[+-]?\d+([.,]\d+)?$/.test(s)) return null;
    return parseFloat(s.replace(',', '.'));
  }
  WBE.int = int;
  WBE.float = float;

  const nf = {};
  function fmtInt(n, lang) {
    const loc = WBE.LOCALES[lang] || 'en-US';
    nf[loc] = nf[loc] || new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
    return nf[loc].format(n);
  }
  function fmtPct(p, lang, dec) {
    const loc = WBE.LOCALES[lang] || 'en-US';
    return new Intl.NumberFormat(loc, { style: 'percent', minimumFractionDigits: dec, maximumFractionDigits: dec }).format(p / 100);
  }
  WBE.fmtInt = fmtInt;
  WBE.fmtPct = fmtPct;

  /* ---------- Cálculos derivados (totais, %, comparecimento) ---------- */
  function compute(p) {
    const cs = p.candidates || [];
    const t = p.totals || {};
    const two = p.election.rounds === 2;
    const v1 = cs.map((c) => int(c.votes));
    const v2 = cs.map((c) => int(c.votes2));
    const sum = (a) => a.reduce((s, x) => s + (x || 0), 0);
    const valid1 = sum(v1), valid2 = sum(v2);
    const blank1 = int(t.blank), null1 = int(t.null), blank2 = int(t.blank2), null2 = int(t.null2);
    const reg = int(p.election.registered);
    const total1 = int(t.total) != null ? int(t.total) : (valid1 ? valid1 + (blank1 || 0) + (null1 || 0) : null);
    const total2 = int(t.total2) != null ? int(t.total2) : (valid2 ? valid2 + (blank2 || 0) + (null2 || 0) : null);
    const base1 = t.pctBase === 'total' ? total1 : valid1;
    const base2 = t.pctBase === 'total' ? total2 : valid2;
    const pctOf = (v, base, raw) => {
      if (t.autoPct && v != null && base) return (v / base) * 100;
      return float(raw);
    };
    const pct1 = cs.map((c, i) => pctOf(v1[i], base1, c.pct));
    const pct2 = cs.map((c, i) => pctOf(v2[i], base2, c.pct2));
    const turnout1 = reg && total1 ? (total1 / reg) * 100 : null;
    const turnout2 = two && reg && total2 ? (total2 / reg) * 100 : null;
    const abst1 = reg && total1 ? reg - total1 : null;
    const abst2 = two && reg && total2 ? reg - total2 : null;
    const majority = (arr) => {
      const s = arr.filter((x) => x != null).sort((a, b) => b - a);
      return s.length >= 2 ? s[0] - s[1] : null;
    };
    return {
      v1, v2, pct1, pct2, valid1, valid2, blank1, null1, blank2, null2, reg,
      total1, total2, turnout1, turnout2, abst1, abst2,
      maj1: majority(v1), maj2: majority(v2), base1, base2
    };
  }
  WBE.compute = compute;

  /* ---------- Variáveis CSS a partir do estilo do projeto ---------- */
  function styleVars(s) {
    const ar = { '3:4': '3 / 4', '1:1': '1 / 1', '4:5': '4 / 5', '2:3': '2 / 3' }[s.imgAspect] || 'auto';
    const font = s.font === 'custom' ? (s.fontCustom || 'sans-serif') : s.font;
    return [
      ['--ib-bg', s.bg], ['--ib-border', s.border], ['--ib-text', s.text], ['--ib-label', s.label],
      ['--ib-title-bg', s.titleBg], ['--ib-title', s.titleColor], ['--ib-head-bg', s.headerBg],
      ['--ib-head', s.headerColor], ['--ib-link', s.link], ['--ib-font', font],
      ['--ib-fs', s.fontSize + 'px'], ['--ib-ts', s.titleSize + '%'], ['--ib-lh', s.lineHeight],
      ['--ib-align', s.align], ['--ib-lalign', s.labelAlign], ['--ib-w', s.width ? s.width + 'px' : 'auto'],
      ['--ib-iw', s.imgWidth + 'px'], ['--ib-ar', ar], ['--ib-bar', s.barHeight + 'px'],
      ['--ib-radius', s.radius + 'px'], ['--ib-ebw', s.eboxWidth ? s.eboxWidth + 'px' : 'auto']
    ].map(([k, v]) => k + ':' + String(v).replace(/[;"<>]/g, '')).join(';');
  }
  WBE.styleVars = styleVars;

  /** Imagem de silhueta (placeholder) quando o candidato não tem foto. */
  WBE.PLACEHOLDER = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 80'><rect width='60' height='80' fill='#c8ccd1'/>" +
    "<circle cx='30' cy='29' r='13' fill='#eaecf0'/><path d='M7 80c0-17 10.5-27 23-27s23 10 23 27z' fill='#eaecf0'/></svg>");

  /* =======================================================================
   * Definição das linhas de candidato (ordem/visibilidade/rotulagem
   * ficam em project.rows; aqui está só como obter o valor).
   * ======================================================================= */
  WBE.ROW_KEYS = ['nominee', 'party', 'alliance', 'homeState', 'runningMate', 'previousOffice',
    'leaderSince', 'leadersSeat', 'lastElection', 'seatsBefore', 'seats', 'seatChange',
    'electoralVotes', 'statesCarried', 'delegates', 'contestsWon', 'round1', 'round2', 'votes', 'pct', 'votes2', 'pct2',
    'range', 'swing'];
  const NUMERIC_ROWS = new Set(['seats', 'electoralVotes', 'statesCarried', 'delegates', 'contestsWon', 'round1', 'round2', 'votes', 'pct', 'votes2', 'pct2']);

  function cellValue(p, d, c, i, key, L) {
    const dec = p.totals.decimals;
    const votes = (raw, n) => (n != null ? fmtInt(n, L) : inline(raw));
    const pct = (raw, n) => (n != null ? fmtPct(n, L, dec) : inline(raw));
    const numOrText = (raw) => { const n = int(raw); return n != null && String(raw).trim().match(/^\d/) ? fmtInt(n, L) : inline(raw); };
    switch (key) {
      case 'nominee': return c.name ? '<span class="wbe-name">' + inline(c.name) + '</span>' : '';
      case 'party': return c.party ? '<span class="wbe-party">' + inline(c.party) + '</span>' : '';
      case 'votes': return c.votes !== '' ? votes(c.votes, d.v1[i]) : '';
      case 'votes2': return c.votes2 !== '' ? votes(c.votes2, d.v2[i]) : '';
      case 'pct': return d.pct1[i] != null || c.pct ? pct(c.pct, d.pct1[i]) : '';
      case 'pct2': return d.pct2[i] != null || c.pct2 ? pct(c.pct2, d.pct2[i]) : '';
      case 'round1':
      case 'round2': {
        const r2 = key === 'round2';
        const vv = r2 ? c.votes2 : c.votes, nn = r2 ? d.v2[i] : d.v1[i], pp = r2 ? d.pct2[i] : d.pct1[i], pr = r2 ? c.pct2 : c.pct;
        const a = vv !== '' && vv != null ? votes(vv, nn) : '';
        const b = pp != null || pr ? pct(pr, pp) : '';
        return a && b ? a + '<br>' + b : a || b;
      }
      case 'seats': case 'seatsBefore': case 'electoralVotes': case 'statesCarried': case 'delegates': case 'contestsWon':
        return c[key] ? numOrText(c[key]) : '';
      default:
        if (key.indexOf('custom:') === 0) return inline((c.custom || {})[key.slice(7)]);
        return inline(c[key]);
    }
  }

  /* =======================================================================
   * Auxiliares dos layouts "tabela de partidos" e "referendo"
   * ======================================================================= */
  const MINUS = '−';
  /** Variação de cadeiras: texto informado ou (cadeiras − cadeiras antes). */
  function partyChange(pt) {
    if (pt.change !== '' && pt.change != null) return inline(pt.change);
    const a = int(pt.seats), b = int(pt.before);
    if (a == null || b == null) return String(pt.before || '').toLowerCase() === 'new' ? 'new' : '';
    const dlt = a - b;
    return dlt > 0 ? '+' + dlt : dlt < 0 ? MINUS + Math.abs(dlt) : '0';
  }
  WBE.partyChange = partyChange;
  /** Percentuais de uma câmara: informados ou calculados pelos votos. */
  function chamberPcts(ch) {
    const v = ch.parties.map((x) => int(x.votes));
    const tot = int(ch.totalVotes) || v.reduce((a, x) => a + (x || 0), 0);
    return ch.parties.map((x, i) => {
      const f = float(x.pct);
      if (f != null) return f;
      return v[i] != null && tot ? (v[i] / tot) * 100 : null;
    });
  }
  WBE.chamberPcts = chamberPcts;
  const fmtDec = (n, L, dec) => new Intl.NumberFormat(WBE.LOCALES[L] || 'en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);
  WBE.fmtDec = fmtDec;
  /** Textos "Todas as N cadeiras…" e "M necessárias para a maioria" (automáticos ou personalizados). */
  function chamberTexts(ch, L) {
    const T = (k, v) => WBE.tc(L, k, v);
    const n = int(ch.seats);
    const seatsTxt = ch.seatsText || (n != null ? T(ch.name ? 'leg.allSeats' : 'leg.allSeatsPlain', { n: fmtInt(n, L), chamber: WBE.plain(ch.name) }) : '');
    const m = ch.majority !== '' && ch.majority != null ? int(ch.majority) : (n != null ? Math.floor(n / 2) + 1 : null);
    const majTxt = ch.majorityText || (m != null && ch.showMajority !== false ? T('leg.needed', { n: fmtInt(m, L) }) : '');
    return { seatsTxt, majTxt, majority: m };
  }
  WBE.chamberTexts = chamberTexts;

  /** Totais do referendo (válidos, inválidos, total, comparecimento, opção vencedora). */
  function computeRef(p) {
    const r = p.referendum, ops = r.options || [];
    const v = ops.map((o) => int(o.votes));
    const valid = v.some((x) => x != null) ? v.reduce((a, x) => a + (x || 0), 0) : null;
    const invalid = int(r.invalid);
    const total = int(r.total) != null ? int(r.total) : (valid != null ? valid + (invalid || 0) : null);
    const electorate = int(p.election.registered);
    const pct = ops.map((o, i) => (v[i] != null && valid ? (v[i] / valid) * 100 : float(o.pct)));
    let win = ops.findIndex((o) => o.winner);
    if (win < 0 && ops.length) {
      let best = -1;
      pct.forEach((x, i) => { if (x != null && x > best) { best = x; win = i; } });
    }
    return {
      v, pct, valid, invalid, total, electorate, win,
      validPct: valid != null && total ? (valid / total) * 100 : null,
      invalidPct: invalid != null && total ? (invalid / total) * 100 : null,
      turnout: total && electorate ? (total / electorate) * 100 : null
    };
  }
  WBE.computeRef = computeRef;
  const ICON_YES = '<svg class="wbe-ico" viewBox="0 0 20 20" width="14" height="14"><circle cx="10" cy="10" r="10" fill="#14866d"/><path d="M5.5 10.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_NO = '<svg class="wbe-ico" viewBox="0 0 20 20" width="14" height="14"><circle cx="10" cy="10" r="10" fill="#d73333"/><path d="M6.5 6.5l7 7m0-7-7 7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';

  /** Tabela de partidos de uma câmara (dentro da infobox, ou como tabela de resultados). */
  function partiesTable(p, ch, L, opts) {
    const T = (k, v) => WBE.tc(L, k, v);
    const dec = p.totals.decimals;
    const c = ch.cols || {};
    const pcts = chamberPcts(ch);
    const big = opts && opts.ebox;
    const anyVotes = (c.votes || big) && ch.parties.some((x) => int(x.votes) != null);
    const h = ['<table class="' + (big ? 'wbe-ebox' : 'wbe-ptable') + '">'];
    if (big) h.push('<caption>' + inline((opts.title || '') + (ch.name ? (opts.title ? ' — ' : '') + ch.name : '')) + '</caption>');
    h.push('<tr><th colspan="2">' + T('leg.colParty') + '</th>' +
      (c.leader ? '<th>' + T('leg.colLeader') + '</th>' : '') +
      (anyVotes ? '<th>' + T('eb.votes') + '</th>' : '') +
      (c.pct ? '<th>%</th>' : '') +
      (c.seats ? '<th>' + T('leg.colSeats') + '</th>' : '') +
      (c.change ? '<th>+/–</th>' : '') + '</tr>');
    let sumSeats = 0, anySeats = false, sumVotes = 0;
    ch.parties.forEach((x, i) => {
      const seats = int(x.seats);
      if (seats != null) { sumSeats += seats; anySeats = true; }
      if (int(x.votes) != null) sumVotes += int(x.votes);
      h.push('<tr>' +
        '<td class="wbe-pc" style="background-color:' + escAttr(x.color || '#a2a9b1') + '"></td>' +
        '<td class="wbe-pn"><span class="wbe-a">' + inline(x.name) + '</span></td>' +
        (c.leader ? '<td class="wbe-pl">' + inline(x.leader) + '</td>' : '') +
        (anyVotes ? '<td class="wbe-num">' + (int(x.votes) != null ? fmtInt(int(x.votes), L) : inline(x.votes)) + '</td>' : '') +
        (c.pct ? '<td class="wbe-num">' + (pcts[i] != null ? fmtDec(pcts[i], L, dec) : inline(x.pct)) + '</td>' : '') +
        (c.seats ? '<td class="wbe-num">' + (seats != null ? fmtInt(seats, L) : inline(x.seats)) + '</td>' : '') +
        (c.change ? '<td class="wbe-num">' + partyChange(x) + '</td>' : '') + '</tr>');
    });
    if (big) {
      h.push('<tr class="wbe-eb-total"><td colspan="' + (2 + (c.leader ? 1 : 0)) + '">' + T('leg.total') + '</td>' +
        (anyVotes ? '<td class="wbe-num">' + fmtInt(int(ch.totalVotes) || sumVotes, L) + '</td>' : '') +
        (c.pct ? '<td class="wbe-num">' + (anyVotes ? fmtPct(100, L, dec) : '') + '</td>' : '') +
        (c.seats ? '<td class="wbe-num">' + (anySeats ? fmtInt(sumSeats, L) : '') + '</td>' : '') +
        (c.change ? '<td></td>' : '') + '</tr>');
    }
    h.push('</table>');
    return h.join('');
  }

  /** Tabela "Escolha | Votos | %" do referendo. */
  function refTable(p, L, big) {
    const T = (k, v) => WBE.tc(L, k, v);
    const r = p.referendum, d = computeRef(p), dec = p.totals.decimals;
    const fp = (x) => (x != null ? fmtPct(x, L, dec) : '');
    const fi = (x) => (x != null ? fmtInt(x, L) : '');
    const h = ['<table class="' + (big ? 'wbe-ebox' : 'wbe-reftable') + '">'];
    if (big) h.push('<caption>' + inline(p.ebox.title || p.election.name || T('ib.untitled')) + '</caption>');
    h.push('<tr><th>' + T('ref.choice') + '</th><th>' + T('eb.votes') + '</th><th>%</th></tr>');
    (r.options || []).forEach((o, i) => {
      const win = i === d.win;
      const ico = r.showIcons ? (win ? ICON_YES : ICON_NO) + ' ' : '';
      const cell = (x) => (win ? '<b>' + x + '</b>' : x);
      h.push('<tr' + (win ? ' class="wbe-win"' : '') + '><td class="wbe-ropt">' + ico + cell(inline(o.label)) + '</td>' +
        '<td class="wbe-num">' + cell(d.v[i] != null ? fi(d.v[i]) : inline(o.votes)) + '</td>' +
        '<td class="wbe-num">' + cell(fp(d.pct[i])) + '</td></tr>');
    });
    const sum = (label, a, b, cls) => { if (a || b) h.push('<tr class="wbe-rsum ' + (cls || '') + '"><td>' + label + '</td><td class="wbe-num">' + a + '</td><td class="wbe-num">' + b + '</td></tr>'); };
    if (d.invalid != null) sum(T('ref.valid'), fi(d.valid), fp(d.validPct));
    sum(T('ref.invalidRow'), fi(d.invalid), fp(d.invalidPct));
    sum('<b>' + T('ref.totalRow') + '</b>', d.total != null ? '<b>' + fi(d.total) + '</b>' : '', d.total ? '<b>' + fmtPct(100, L, dec) + '</b>' : '', 'wbe-rtotal');
    sum(T('ref.regTurnout'), fi(d.electorate), fp(d.turnout));
    if (big && p.ebox.source) h.push('<tr class="wbe-eb-src"><td colspan="3">' + T('eb.source') + ': ' + inline(p.ebox.source) + '</td></tr>');
    h.push('</table>');
    return h.join('');
  }

  /** Barra horizontal de resultado do referendo, com marcador (padrão 50%). */
  function refBar(p, L) {
    const r = p.referendum, d = computeRef(p), dec = 1;
    const ops = r.options || [];
    if (!ops.length || !d.pct.some((x) => x != null)) return '';
    const lab = (i) => '<span><span class="wbe-rsw" style="background:' + escAttr(ops[i].color || '#a2a9b1') + '"></span>' + inline(ops[i].label) + ': ' +
      (d.v[i] != null ? fmtInt(d.v[i], L) + ' (' + fmtPct(d.pct[i], L, dec) + ')' : (d.pct[i] != null ? fmtPct(d.pct[i], L, dec) : '')) + '</span>';
    const labels = ops.length === 2 ? '<div class="wbe-rbar-lab">' + lab(0) + lab(1) + '</div>' : '<div class="wbe-rbar-lab multi">' + ops.map((_, i) => lab(i)).join('') + '</div>';
    const segs = ops.map((o, i) => '<span style="width:' + Math.max(0, d.pct[i] || 0).toFixed(3) + '%;background:' + escAttr(o.color || '#a2a9b1') + '"></span>').join('');
    const at = float(r.markAt) || 50;
    const mark = r.showMark !== false ? '<i class="wbe-rbar-mark" style="left:' + at + '%"></i>' : '';
    return labels + '<div class="wbe-rbar-track">' + segs + mark + '</div>' +
      (r.showMark !== false ? '<div class="wbe-rbar-50"><span style="position:relative;left:' + (at - 50) + '%">▲ ' + fmtPct(at, L, 0) + '</span></div>' : '');
  }

  /* =======================================================================
   * Infobox (estilo {{Infobox election}})
   * ======================================================================= */
  WBE.renderInfobox = function (p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const s = p.style, e = p.election, t = p.totals, d = compute(p);
    const two = e.rounds === 2;
    const out = [];
    const lbl = (txt) => '<th scope="row" class="wbe-lbl">' + txt + '</th>';
    const row = (label, val) => { if (val !== '' && val != null) out.push('<tr>' + lbl(inline(label)) + '<td class="wbe-data">' + val + '</td></tr>'); };
    const full = (cls, html) => out.push('<tr><td colspan="2" class="' + cls + '">' + html + '</td></tr>');
    const pctOrRaw = (raw) => { const f = float(raw); return f != null ? fmtPct(f, L, t.decimals) : inline(raw); };
    const intOrRaw = (raw) => { const n = int(raw); return n != null ? fmtInt(n, L) : inline(raw); };
    const tworound = (a, b) => {
      if (!two || !b) return a;
      if (!a) return b + ' <small>(' + T('ib.r2short') + ')</small>';
      return a + ' <small>(' + T('ib.r1short') + ')</small><br>' + b + ' <small>(' + T('ib.r2short') + ')</small>';
    };
    const proj = e.projection && e.projection.enabled;
    const layout = p.layout || 'candidates';

    /* Título + selo de projeção */
    let cap = inline(e.name || T('ib.untitled'));
    if (proj) cap += '<div class="wbe-badge">' + inline(e.projection.badge || T('proj.badge')) + '</div>';

    /* Subtítulo: bandeira + país + tipo */
    const subBits = [];
    if (e.flag && e.flag.src) subBits.push('<img class="wbe-flag" alt="" src="' + escAttr(e.flag.src) + '">');
    if (e.country) subBits.push('<span>' + inline(e.country) + '</span>');
    if (e.showType && e.type) subBits.push('<span class="wbe-type">' + inline(e.typeLabel || T('type.' + e.type)) + '</span>');
    if (subBits.length) full('wbe-sub', subBits.join(' '));

    if (e.ongoing) full('wbe-ongoing', T('ib.ongoing') + (e.counted ? ' — ' + T('ib.counted', { n: escText(e.counted) }) : ''));

    /* Navegação ← anterior | datas | próxima → */
    const dates = [];
    if (e.date) dates.push(inline(e.date) + (two ? ' <small>(' + T('ib.r1') + ')</small>' : ''));
    if (two && e.date2) dates.push(inline(e.date2) + ' <small>(' + T('ib.r2') + ')</small>');
    if (layout === 'referendum' && !e.previous && !e.next) {
      if (dates.length) row(T('ref.date'), dates.join('<br>'));
    } else if (e.previous || e.next || dates.length) {
      full('wbe-navcell',
        '<table class="wbe-nav"><tr>' +
        '<td class="wbe-prev">' + (e.previous ? '<span class="wbe-a">← ' + inline(e.previous) + '</span>' : '') + '</td>' +
        '<td class="wbe-dates">' + dates.join('<br>') + '</td>' +
        '<td class="wbe-next">' + (e.next ? '<span class="wbe-a">' + inline(e.next) + ' →</span>' : '') + '</td>' +
        '</tr></table>');
    }

    /* Linhas centralizadas (ex.: "2.472 delegados…" / "1.237 necessários") */
    const centered = [e.votesFor, e.neededVotes].filter(Boolean).map(inline);
    if (centered.length) full('wbe-center', centered.join('<br>'));

    /* Dados gerais */
    if (e.seatsFor) row(T('ib.seatsFor'), intOrRaw(e.seatsFor));
    if (e.majoritySeats) row(T('ib.majoritySeats'), intOrRaw(e.majoritySeats));
    if (e.registered && layout !== 'referendum') row(T('ib.registered'), intOrRaw(e.registered));
    const to1 = t.turnout !== '' ? pctOrRaw(t.turnout) : (t.autoTurnout && d.turnout1 != null ? fmtPct(d.turnout1, L, t.decimals) : '');
    const to2 = t.turnout2 !== '' ? pctOrRaw(t.turnout2) : (t.autoTurnout && d.turnout2 != null ? fmtPct(d.turnout2, L, t.decimals) : '');
    if (t.showTurnout && layout === 'candidates') row(T('ib.turnout'), tworound(to1, to2));
    if (proj) {
      const pr = e.projection;
      if (pr.source) row(T('proj.source'), inline(pr.source));
      if (pr.fieldwork) row(T('proj.fieldwork'), inline(pr.fieldwork));
      if (pr.sample) row(T('proj.sample'), intOrRaw(pr.sample));
      if (pr.margin) row(T('proj.margin'), inline(pr.margin));
    }
    (p.customFields || []).filter((f) => f.pos !== 'bottom').forEach((f) => row(f.label, inline(f.value)));

    /* Referendo: pergunta, dados, tabela de resultados e barra */
    if (layout === 'referendum') {
      const r = p.referendum;
      if (r.question) full('wbe-question', inline(r.question));
      if (r.votingSystem) row(T('ref.votingSystem'), inline(r.votingSystem));
      if (r.majorityNeeded) row(T('ref.majorityNeeded'), inline(r.majorityNeeded));
      if (r.outcome) row(T('ref.outcome'), inline(r.outcome));
      full('wbe-refcell', refTable(p, L, false));
      if (r.showBar) { const b = refBar(p, L); if (b) full('wbe-rbarcell', b); }
    }

    /* Tabela de partidos (estilo {{Infobox legislative election}}), uma por câmara */
    if (layout === 'parties') {
      (p.chambers || []).forEach((ch) => {
        if (ch.name && (p.chambers.length > 1 || ch.showName)) out.push('<tr><th colspan="2" class="wbe-head">' + inline(ch.name) + '</th></tr>');
        const tx = chamberTexts(ch, L);
        const cl = [tx.seatsTxt, tx.majTxt].filter(Boolean).map(inline);
        if (cl.length) full('wbe-center', cl.join('<br>'));
        if (ch.turnout) row(T('ib.turnout'), pctOrRaw(ch.turnout));
        if (ch.parties.length) full('wbe-ptcell', partiesTable(p, ch, L));
        if (ch.showNote) full('wbe-note2', inline(ch.note || T('leg.note')));
      });
    }

    /* Candidatos — em blocos de N por linha (como na Wikipedia) */
    const cands = layout === 'candidates' ? p.candidates || [] : [];
    const per = Math.max(1, s.perRow | 0 || 3);
    const visRows = (p.rows || []).filter((r) => r.visible);
    // tamanhos das linhas: N por linha, ou equilibrados (ex.: 4 → 2+2, 5 → 3+2)
    const sizes = [];
    if (s.balanceRows && cands.length > per) {
      const nrows = Math.ceil(cands.length / per);
      const base = Math.floor(cands.length / nrows), extra = cands.length % nrows;
      for (let r = 0; r < nrows; r++) sizes.push(base + (r < extra ? 1 : 0));
    } else {
      for (let k = 0; k < cands.length; k += per) sizes.push(Math.min(per, cands.length - k));
    }
    for (let r = 0, k = 0; r < sizes.length; k += sizes[r], r++) {
      const chunk = cands.slice(k, k + sizes[r]);
      const idx = chunk.map((_, j) => k + j);
      const w = Math.floor(100 / chunk.length) + '%';
      const lcell = s.showLabels ? '<td class="wbe-lbl"></td>' : '';
      const h = ['<table class="wbe-cands">'];
      const bar = () => h.push('<tr class="wbe-barrow">' + lcell + chunk.map((c) =>
        '<td class="wbe-bar" style="background-color:' + escAttr(c.color || '#a2a9b1') + '"></td>').join('') + '</tr>');
      if (s.barPos === 'above') bar();
      const anyImg = chunk.some((c) => c.image && c.image.src);
      if (s.showImages && (anyImg || s.placeholder)) {
        h.push('<tr>' + lcell + chunk.map((c) => {
          const src = c.image && c.image.src ? c.image.src : (s.placeholder ? WBE.PLACEHOLDER : '');
          const cls = 'wbe-photo wbe-shape-' + s.imgShape + (s.imgBorder ? ' wbe-photo-border' : '');
          return '<td class="wbe-cimg" style="width:' + w + '">' + (src ? '<img class="' + cls + '" alt="" src="' + escAttr(src) + '">' : '') + '</td>';
        }).join('') + '</tr>');
      }
      if (s.barPos === 'below') bar();
      visRows.forEach((r) => {
        const vals = idx.map((i) => cellValue(p, d, cands[i], i, r.key, L));
        if (!vals.some((v) => v !== '' && v != null)) return;
        const label = r.label || (r.key.indexOf('custom:') === 0 ? '' : T('row.' + r.key, { r: '' }));
        const bold = s.winnerBold && NUMERIC_ROWS.has(r.key);
        h.push('<tr>' + (s.showLabels ? lbl(inline(label)) : '') + vals.map((v, j) => {
          const c = chunk[j];
          const val = bold && c.elected && v ? '<b>' + v + '</b>' : v;
          return '<td class="wbe-cv" style="width:' + w + '">' + val + '</td>';
        }).join('') + '</tr>');
      });
      h.push('</table>');
      full('wbe-candcell', h.join(''));
    }

    /* Imagens adicionais (mapas, gráficos de assentos…) */
    (p.images || []).forEach((im) => {
      if (!im.src) return;
      const st = im.width ? 'width:' + (im.width | 0) + 'px;max-width:100%' : 'width:100%';
      full('wbe-imgcell', '<img alt="" src="' + escAttr(im.src) + '" style="' + st + '">' + (im.caption ? '<div class="wbe-cap">' + inline(im.caption) + '</div>' : ''));
    });

    /* Resumo / totais */
    if (t.showSummary && layout === 'candidates') {
      const sm = [];
      const add = (label, a, b) => { const v = tworound(a, b); if (v) sm.push([label, v]); };
      const f = (n) => (n != null && n !== 0 ? fmtInt(n, L) : '');
      if (t.showValid) add(T('sum.valid'), f(d.valid1), f(d.valid2));
      if (t.showBlank) add(T('sum.blank'), f(d.blank1), f(d.blank2));
      if (t.showNull) add(T('sum.null'), f(d.null1), f(d.null2));
      if (t.showTotal) add(T('sum.total'), f(d.total1), f(d.total2));
      if (t.showAbstention) {
        const a1 = t.abstention !== '' ? intOrRaw(t.abstention) : f(d.abst1);
        const a2 = t.abstention2 !== '' ? intOrRaw(t.abstention2) : f(d.abst2);
        add(T('sum.abstention'), a1, a2);
      }
      if (t.showMajority) {
        const m1 = t.majority !== '' ? intOrRaw(t.majority) : f(d.maj1);
        const m2 = t.majority2 !== '' ? intOrRaw(t.majority2) : f(d.maj2);
        add(T('sum.majority'), m1, m2);
      }
      if (t.swing) add(T('sum.swing'), inline(t.swing), '');
      if (sm.length) {
        out.push('<tr><th colspan="2" class="wbe-head">' + T('sum.header') + '</th></tr>');
        sm.forEach(([a, b]) => row(a, b));
      }
    }

    /* Antes / depois da eleição */
    const ba = p.beforeAfter;
    if (ba && ba.enabled && layout !== 'referendum' && (ba.beforeName || ba.afterName)) {
      const office = ba.office || T('ba.officeDefault');
      const cell = (head, name, party, color) =>
        '<td class="wbe-bacell"><div class="wbe-bahead">' + inline(head) + '</div>' +
        '<div class="wbe-baname"><span class="wbe-a">' + inline(name) + '</span></div>' +
        (party ? '<div class="wbe-baparty" style="border-color:' + escAttr(color || '#a2a9b1') + '"><span class="wbe-a">' + inline(party) + '</span></div>' : '') + '</td>';
      full('wbe-bawrap', '<table class="wbe-ba"><tr>' +
        cell(ba.beforeLabel || T('ba.before', { office }), ba.beforeName, ba.beforeParty, ba.beforeColor) +
        cell(ba.afterLabel || T(proj ? 'ba.projected' : 'ba.after', { office }), ba.afterName, ba.afterParty, ba.afterColor) +
        '</tr></table>');
    }

    (p.customFields || []).filter((f) => f.pos === 'bottom').forEach((f) => row(f.label, inline(f.value)));

    if (proj && e.projection.showNote) full('wbe-note', inline(e.projection.note || T('proj.noteDefault')));

    return '<table class="wbe-ib' + (s.linkNames ? ' wbe-links' : '') + '"><caption>' + cap + '</caption><tbody>' + out.join('') + '</tbody></table>';
  };

  /* =======================================================================
   * Tabela de resultados (estilo {{Election box}} / wikitable)
   * ======================================================================= */
  WBE.renderElectionBox = function (p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    if (p.layout === 'referendum') return refTable(p, L, true);
    if (p.layout === 'parties') {
      return '<div class="wbe-ebstack">' + (p.chambers || []).map((ch) => partiesTable(p, ch, L, { ebox: true, title: p.ebox.title || p.election.name })).join('') +
        (p.ebox.source ? '<div class="wbe-ebsrc">' + T('eb.source') + ': ' + inline(p.ebox.source) + '</div>' : '') + '</div>';
    }
    const e = p.election, t = p.totals, d = compute(p), dec = t.decimals;
    const two = e.rounds === 2;
    const cs = p.candidates || [];
    const proj = e.projection && e.projection.enabled;
    const anyV1 = d.v1.some((v) => v != null) || cs.some((c) => c.votes);
    const anyV2 = two && (d.v2.some((v) => v != null) || cs.some((c) => c.votes2 || c.pct2));
    const anySwing = cs.some((c) => c.swing);
    const anyRange = cs.some((c) => c.range);
    const cV = (raw, n) => (n != null ? fmtInt(n, L) : inline(raw));
    const cP = (raw, n) => (n != null ? fmtPct(n, L, dec) : inline(raw));

    // colunas por turno: [votos?, %]
    const r1cols = (anyV1 ? 1 : 0) + 1 + (anyRange && !two ? 1 : 0);
    const r2cols = anyV2 ? 2 : 0;
    const extra = anySwing ? 1 : 0;
    const ncols = 3 + r1cols + r2cols + extra;

    const h = [];
    let caption = inline(p.ebox.title || e.name || T('ib.untitled'));
    if (proj) caption += ' <span class="wbe-badge-inline">(' + inline(e.projection.badge || T('proj.badge')) + ')</span>';
    h.push('<table class="wbe-ebox"><caption>' + caption + '</caption>');

    if (two && anyV2) {
      h.push('<tr><th colspan="2" rowspan="2">' + T('eb.party') + '</th><th rowspan="2">' + T('eb.candidate') + '</th>' +
        '<th colspan="' + r1cols + '">' + T('ib.r1') + '</th><th colspan="2">' + T('ib.r2') + '</th>' +
        (anySwing ? '<th rowspan="2">±</th>' : '') + '</tr><tr>' +
        (anyV1 ? '<th>' + T('eb.votes') + '</th>' : '') + '<th>%</th>' +
        '<th>' + T('eb.votes') + '</th><th>%</th></tr>');
    } else {
      h.push('<tr><th colspan="2">' + T('eb.party') + '</th><th>' + T('eb.candidate') + '</th>' +
        (anyV1 ? '<th>' + T('eb.votes') + '</th>' : '') + '<th>%</th>' +
        (anyRange && !two ? '<th>' + T('row.range') + '</th>' : '') +
        (anySwing ? '<th>±%</th>' : '') + '</tr>');
    }

    cs.forEach((c, i) => {
      const b = c.elected && p.style.winnerBold;
      const wrap = (x) => (b && x ? '<b>' + x + '</b>' : x);
      h.push('<tr' + (b ? ' class="wbe-win"' : '') + '>' +
        '<td class="wbe-eb-color" style="background-color:' + escAttr(c.color || '#a2a9b1') + '"></td>' +
        '<td class="wbe-eb-party"><span class="wbe-a">' + inline(c.party) + '</span></td>' +
        '<td class="wbe-eb-cand">' + wrap(inline(c.name)) + (c.runningMate && p.ebox.showRunningMate ? '<br><small>' + inline(c.runningMate) + '</small>' : '') + '</td>' +
        (anyV1 ? '<td class="wbe-num">' + wrap(c.votes !== '' ? cV(c.votes, d.v1[i]) : '') + '</td>' : '') +
        '<td class="wbe-num">' + wrap(d.pct1[i] != null || c.pct ? cP(c.pct, d.pct1[i]) : '') + '</td>' +
        (anyRange && !two ? '<td class="wbe-num">' + inline(c.range) + '</td>' : '') +
        (anyV2 ? '<td class="wbe-num">' + wrap(c.votes2 !== '' ? cV(c.votes2, d.v2[i]) : '') + '</td>' +
          '<td class="wbe-num">' + wrap(d.pct2[i] != null || c.pct2 ? cP(c.pct2, d.pct2[i]) : '') + '</td>' : '') +
        (anySwing ? '<td class="wbe-num">' + inline(c.swing) + '</td>' : '') +
        '</tr>');
    });

    /* Linhas de totais */
    const f = (n) => (n != null && n !== 0 ? fmtInt(n, L) : '');
    const pctOf = (n, base) => (n != null && base ? fmtPct((n / base) * 100, L, dec) : '');
    const sumRow = (label, a1, p1, a2, p2, cls) => {
      if (!a1 && !a2) return;
      h.push('<tr class="wbe-eb-sum ' + (cls || '') + '"><td colspan="3">' + label + '</td>' +
        (anyV1 ? '<td class="wbe-num">' + a1 + '</td>' : '') + '<td class="wbe-num">' + (p1 || '') + '</td>' +
        (anyRange && !two ? '<td></td>' : '') +
        (anyV2 ? '<td class="wbe-num">' + (a2 || '') + '</td><td class="wbe-num">' + (p2 || '') + '</td>' : '') +
        (anySwing ? '<td></td>' : '') + '</tr>');
    };
    if (anyV1 && p.ebox.showTotals) {
      if (t.showMajority) {
        const m1 = t.majority !== '' ? t.majority : d.maj1, m2 = t.majority2 !== '' ? t.majority2 : d.maj2;
        sumRow(T('sum.majority'), f(int(m1)), pctOf(int(m1), d.valid1), f(int(m2)), pctOf(int(m2), d.valid2), 'wbe-eb-maj');
      }
      sumRow(T('sum.valid'), f(d.valid1), pctOf(d.valid1, d.total1), f(d.valid2), pctOf(d.valid2, d.total2));
      sumRow(T('sum.blank'), f(d.blank1), pctOf(d.blank1, d.total1), f(d.blank2), pctOf(d.blank2, d.total2));
      sumRow(T('sum.null'), f(d.null1), pctOf(d.null1, d.total1), f(d.null2), pctOf(d.null2, d.total2));
      sumRow('<b>' + T('sum.total') + '</b>', f(d.total1), d.total1 ? fmtPct(100, L, dec) : '', f(d.total2), d.total2 ? fmtPct(100, L, dec) : '', 'wbe-eb-total');
      sumRow(T('sum.registered'), f(d.reg), d.turnout1 != null ? fmtPct(d.turnout1, L, dec) : '', two && d.total2 ? f(d.reg) : '', d.turnout2 != null ? fmtPct(d.turnout2, L, dec) : '');
      if (t.showAbstention) {
        const a1 = t.abstention !== '' ? int(t.abstention) : d.abst1, a2 = t.abstention2 !== '' ? int(t.abstention2) : d.abst2;
        sumRow(T('sum.abstention'), f(a1), pctOf(a1, d.reg), f(a2), pctOf(a2, d.reg));
      }
    }
    if (p.ebox.source) h.push('<tr class="wbe-eb-src"><td colspan="' + ncols + '">' + T('eb.source') + ': ' + inline(p.ebox.source) + '</td></tr>');
    h.push('</table>');
    return h.join('');
  };

  /**
   * Bloco completo pronto para preview/exportação.
   * which: 'infobox' | 'ebox' | 'both'
   */
  WBE.renderRoot = function (p, which) {
    const parts = [];
    if (which !== 'ebox') parts.push('<div class="wbe-part wbe-part-ib">' + WBE.renderInfobox(p) + '</div>');
    if (which !== 'infobox') parts.push('<div class="wbe-part wbe-part-eb">' + WBE.renderElectionBox(p) + '</div>');
    return '<div class="wbe-root" style="' + escAttr(styleVars(p.style)) + '">' + parts.join('') + '</div>';
  };

  /* =======================================================================
   * CSS das caixas — fonte única, injetado no preview e nas exportações.
   * ======================================================================= */
  WBE.BOX_CSS = `
.wbe-root{display:inline-flex;flex-direction:column;align-items:flex-start;gap:16px;font-family:var(--ib-font);color:var(--ib-text);line-height:var(--ib-lh)}
.wbe-root *{box-sizing:border-box}
.wbe-ib{width:var(--ib-w);min-width:20em;border:1px solid var(--ib-border);background:var(--ib-bg);color:var(--ib-text);font-family:var(--ib-font);font-size:var(--ib-fs);line-height:var(--ib-lh);border-spacing:3px;border-collapse:separate;padding:.2em;margin:0;text-align:left;border-radius:var(--ib-radius)}
.wbe-ib>caption{caption-side:top;font-size:var(--ib-ts);font-weight:bold;padding:.25em .4em .3em;color:var(--ib-title);background:var(--ib-title-bg);text-align:center;line-height:1.25;border-radius:var(--ib-radius) var(--ib-radius) 0 0}
.wbe-ib td,.wbe-ib th{vertical-align:top;padding:0 .2em}
.wbe-ib td[colspan="2"]{padding:0}
.wbe-a{color:var(--ib-link)}
.wbe-ib:not(.wbe-links) .wbe-name,.wbe-ib:not(.wbe-links) .wbe-party{color:inherit}
.wbe-links .wbe-name,.wbe-links .wbe-party{color:var(--ib-link)}
.wbe-lbl{font-weight:bold;text-align:var(--ib-lalign);color:var(--ib-label);white-space:normal;min-width:4.5em;padding-right:.5em!important}
.wbe-data{text-align:left}
.wbe-badge{display:table;margin:.3em auto 0;padding:.05em .6em;font-size:72%;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:#b32424;border-radius:2px}
.wbe-badge-inline{font-weight:normal;font-style:italic;color:#b32424}
.wbe-sub{text-align:center;padding:.1em 0 .2em!important}
.wbe-sub span+span:before{content:"· ";}
.wbe-flag{height:1.1em;width:auto;vertical-align:-.15em;border:1px solid rgba(0,0,0,.15);margin-right:.25em}
.wbe-type{font-style:italic}
.wbe-ongoing{text-align:center;font-weight:bold;background:#fef6e7;color:#6b4a00;padding:.2em!important;border:1px solid #fc3}
.wbe-nav{width:100%;border-collapse:collapse;font-size:100%}
.wbe-nav td{padding:.15em .2em;vertical-align:middle}
.wbe-prev{text-align:left;white-space:nowrap;width:1%}
.wbe-next{text-align:right;white-space:nowrap;width:1%}
.wbe-dates{text-align:center}
.wbe-candcell{padding:.25em 0!important;border-top:1px solid var(--ib-border)}
.wbe-cands{width:100%;border-collapse:collapse;text-align:var(--ib-align)}
.wbe-cands td,.wbe-cands th{padding:.1em .3em;vertical-align:top}
.wbe-cands .wbe-lbl{width:1%}
.wbe-cimg{text-align:center;padding-bottom:.2em!important;vertical-align:bottom!important}
.wbe-photo{display:block;margin:0 auto;width:var(--ib-iw);height:auto;aspect-ratio:var(--ib-ar);object-fit:cover;object-position:top center}
.wbe-shape-rounded{border-radius:8px}
.wbe-shape-circle{border-radius:50%;aspect-ratio:1 / 1}
.wbe-photo-border{border:1px solid var(--ib-border)}
.wbe-barrow td{padding:0!important}
.wbe-bar{height:var(--ib-bar);font-size:0;line-height:0}
.wbe-barrow td+td.wbe-bar{border-left:3px solid var(--ib-bg)}
.wbe-cv{text-align:var(--ib-align)}
.wbe-imgcell{text-align:center;padding:.4em .2em!important;border-top:1px solid var(--ib-border)}
.wbe-imgcell img{height:auto;display:block;margin:0 auto}
.wbe-cap{font-size:92%;padding-top:.2em;line-height:1.35}
.wbe-head{background:var(--ib-head-bg);color:var(--ib-head);text-align:center;font-weight:bold;padding:.15em .3em!important}
.wbe-bawrap{border-top:1px solid var(--ib-border);padding-top:.2em!important}
.wbe-ba{width:100%;border-collapse:collapse}
.wbe-bacell{width:50%;text-align:center;vertical-align:top;padding:.2em .3em!important}
.wbe-bahead{font-weight:bold}
.wbe-baparty{border-top:4px solid #a2a9b1;margin:.15em auto 0;padding-top:.1em;max-width:90%}
.wbe-note{font-size:90%;font-style:italic;text-align:center;padding:.3em .3em .1em!important;border-top:1px solid var(--ib-border);color:var(--ib-text);opacity:.85}
.wbe-ebox{width:var(--ib-ebw);border-collapse:collapse;background:var(--ib-bg);color:var(--ib-text);font-family:var(--ib-font);font-size:calc(var(--ib-fs) * 1.14);line-height:1.5;border:1px solid var(--ib-border)}
.wbe-ebox>caption{caption-side:top;font-weight:bold;text-align:center;padding:.3em;color:var(--ib-title)}
.wbe-ebox th,.wbe-ebox td{border:1px solid var(--ib-border);padding:.2em .4em}
.wbe-ebox th{background:var(--ib-head-bg);color:var(--ib-head);text-align:center}
.wbe-eb-color{width:5px;padding:0!important}
.wbe-num{text-align:right;white-space:nowrap}
.wbe-eb-sum td{background:var(--ib-bg)}
.wbe-eb-sum td:first-child{text-align:left}
.wbe-eb-total td{font-weight:bold;background:var(--ib-head-bg)}
.wbe-eb-maj td{font-style:italic}
.wbe-eb-src td{font-size:88%;text-align:left}
.wbe-center{text-align:center;padding:.15em .3em!important}
.wbe-ptcell{padding:.15em 0!important;border-top:1px solid var(--ib-border)}
.wbe-ptable{width:100%;border-collapse:collapse}
.wbe-ptable th{font-weight:bold;text-align:center;padding:.1em .3em;border-bottom:1px solid var(--ib-border)}
.wbe-ptable td{padding:.05em .3em;vertical-align:middle}
.wbe-ptable tr+tr td{border-top:1px solid rgba(162,169,177,.35)}
.wbe-pc{width:4px;min-width:4px;padding:0!important}
.wbe-ptable .wbe-num{text-align:center}
.wbe-pl{text-align:center;min-width:7.5em}
.wbe-pn{white-space:nowrap}
.wbe-note2{font-size:88%;text-align:center;padding:.15em .3em .25em!important}
.wbe-ebstack{display:flex;flex-direction:column;gap:14px;align-items:flex-start}
.wbe-ebsrc{font-size:88%}
.wbe-question{text-align:center;font-style:italic;padding:.3em .5em!important;border-top:1px solid var(--ib-border);border-bottom:1px solid var(--ib-border)}
.wbe-refcell{padding:.2em 0!important}
.wbe-reftable{width:100%;border-collapse:collapse}
.wbe-reftable th{text-align:center;padding:.1em .4em;border-bottom:1px solid var(--ib-border)}
.wbe-reftable td{padding:.1em .4em}
.wbe-ropt{white-space:nowrap}
.wbe-ico{vertical-align:-2px}
.wbe-rsum td:first-child{text-align:left}
.wbe-rsum td{border-top:1px solid rgba(162,169,177,.45)}
.wbe-rbarcell{padding:.4em .4em .2em!important;border-top:1px solid var(--ib-border)}
.wbe-rbar-lab{display:flex;justify-content:space-between;gap:.6em;font-size:92%;font-weight:bold;margin-bottom:.2em}
.wbe-rbar-lab.multi{flex-wrap:wrap;justify-content:flex-start}
.wbe-rsw{display:inline-block;width:.75em;height:.75em;margin-right:.3em;vertical-align:-.05em;border:1px solid rgba(0,0,0,.2)}
.wbe-rbar-track{position:relative;display:flex;height:1.4em;border:1px solid var(--ib-border);background:var(--ib-head-bg)}
.wbe-rbar-track>span{display:block;height:100%}
.wbe-rbar-mark{position:absolute;top:-4px;bottom:-4px;border-left:2px solid var(--ib-text)}
.wbe-rbar-50{text-align:center;font-size:85%;line-height:1.3}
`;
})(window);
