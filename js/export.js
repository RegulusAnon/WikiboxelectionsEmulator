/* =========================================================================
 * export.js — Exportação: PNG, SVG, HTML, Wikitext e JSON.
 * PNG/SVG usam <foreignObject> (sem bibliotecas externas): o HTML da caixa
 * é serializado como XHTML dentro de um SVG e desenhado num <canvas>.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});
  const P = () => WBE.store.project;

  /* ---------- Utilidades ---------- */
  WBE.slug = function (s) {
    const x = WBE.plain(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^\wЀ-ӿ]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
    return (x || 'wikibox').slice(0, 80);
  };

  WBE.download = function (name, data, mime) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  function blobToDataURL(blob) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }

  /** Converte imagens externas em data: URLs (necessário para PNG/SVG autônomos). */
  async function inlineImages(node) {
    const imgs = Array.from(node.querySelectorAll('img'));
    let failed = 0;
    await Promise.all(imgs.map(async (im) => {
      const src = im.getAttribute('src') || '';
      if (!src || src.indexOf('data:') === 0) return;
      try {
        const r = await fetch(src, { mode: 'cors' });
        if (!r.ok) throw new Error(r.status);
        im.setAttribute('src', await blobToDataURL(await r.blob()));
      } catch (e) {
        failed++;
        im.removeAttribute('src');
        im.style.background = '#c8ccd1';
      }
    }));
    return failed;
  }

  /** Monta o bloco fora da tela, mede e devolve dimensões. */
  async function stage(which) {
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;padding:0;margin:0;background:transparent;';
    host.innerHTML = WBE.renderRoot(P(), which);
    document.body.appendChild(host);
    const root = host.firstElementChild;
    const failed = await inlineImages(root);
    await Promise.all(Array.from(root.querySelectorAll('img')).map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
    const w = Math.ceil(root.offsetWidth) + 2;
    const h = Math.ceil(root.offsetHeight) + 2;
    return { host, root, w, h, failed };
  }

  function svgString(root, w, h, bg) {
    const xhtml = new XMLSerializer().serializeToString(root);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      (bg ? '<rect width="100%" height="100%" fill="' + bg + '"/>' : '') +
      '<foreignObject x="0" y="0" width="' + w + '" height="' + h + '">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" style="margin:0;padding:1px;">' +
      '<style><![CDATA[' + WBE.BOX_CSS + ']]></style>' + xhtml + '</div></foreignObject></svg>';
  }

  /**
   * Desenha o bloco num canvas com folga e recorta até a borda real do
   * conteúdo — o texto pode quebrar de forma ligeiramente diferente dentro
   * de uma imagem SVG do que na página, então a medida prévia não basta.
   */
  const PAD = 160;
  async function renderTrimmed(s, scale) {
    const W0 = s.w + PAD, H0 = s.h + PAD;
    const img = new Image();
    img.decoding = 'sync';
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString(s.root, W0, H0, ''));
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('render')); img.src = url; });
    const c = document.createElement('canvas');
    c.width = Math.round(W0 * scale); c.height = Math.round(H0 * scale);
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    let data;
    try { data = ctx.getImageData(0, 0, c.width, c.height).data; } catch (e) { throw new Error('tainted'); }
    let maxX = 0, maxY = 0;
    for (let y = 0; y < c.height; y++) {
      const row = y * c.width * 4;
      for (let x = c.width - 1; x > maxX; x--) {
        if (data[row + x * 4 + 3] > 8) { maxX = x; maxY = y; break; }
      }
      if (maxY < y) { for (let x = 0; x <= maxX; x++) { if (data[row + x * 4 + 3] > 8) { maxY = y; break; } } }
    }
    const tw = Math.ceil((maxX + 2) / scale) + 1, th = Math.ceil((maxY + 2) / scale) + 1;
    return { canvas: c, tw, th };
  }

  WBE.exportSVG = async function (which, bg) {
    const s = await stage(which);
    try {
      let w = s.w + 24, h = s.h + 24;
      try { const r = await renderTrimmed(s, 1); w = r.tw; h = r.th; } catch (e) { /* sem recorte (ex.: Safari) */ }
      WBE.download(WBE.slug(P().election.name) + '.svg', svgString(s.root, w, h, bg), 'image/svg+xml');
      return s.failed;
    } finally { s.host.remove(); }
  };

  WBE.exportPNG = async function (which, scale, bg) {
    const s = await stage(which);
    try {
      const r = await renderTrimmed(s, scale);
      const out = document.createElement('canvas');
      out.width = Math.round(r.tw * scale); out.height = Math.round(r.th * scale);
      const ctx = out.getContext('2d');
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, out.width, out.height); }
      ctx.drawImage(r.canvas, 0, 0, out.width, out.height, 0, 0, out.width, out.height);
      const blob = await new Promise((res, rej) => {
        try { out.toBlob((b) => (b ? res(b) : rej(new Error('tainted'))), 'image/png'); } catch (e) { rej(new Error('tainted')); }
      });
      WBE.download(WBE.slug(P().election.name) + '.png', blob, 'image/png');
      return s.failed;
    } finally { s.host.remove(); }
  };

  /** Documento HTML autônomo com CSS embutido. */
  WBE.buildHTML = function (which) {
    const p = P();
    const lang = WBE.contentLang(p);
    return '<!DOCTYPE html>\n<html lang="' + lang + '">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + WBE.escText(WBE.plain(p.election.name || 'Wikibox')) + '</title>\n' +
      '<style>\nbody{margin:24px;background:#fff;}\n' + WBE.BOX_CSS.trim() + '\n</style>\n</head>\n<body>\n' +
      WBE.renderRoot(p, which) + '\n<!-- ' + WBE.APP_NAME + ' — Powered by Pantheon Team -->\n</body>\n</html>\n';
  };
  WBE.exportHTML = function (which) {
    WBE.download(WBE.slug(P().election.name) + '.html', WBE.buildHTML(which), 'text/html;charset=utf-8');
  };

  WBE.exportJSON = function () {
    const p = JSON.parse(WBE.snapshot());
    p.savedAt = new Date().toISOString();
    WBE.download(WBE.slug(p.election.name) + '.wikibox.json', JSON.stringify(p, null, 2), 'application/json');
  };

  /* =======================================================================
   * Wikitext — {{Infobox election}} e {{Election box …}} (en.wikipedia)
   * Os nomes de parâmetros são os da Wikipedia em inglês; os rótulos e
   * números seguem o idioma do conteúdo.
   * ======================================================================= */
  const WT_TYPES = { presidential: 'presidential', parliamentary: 'parliamentary', legislative: 'legislative', primary: 'primary', local: 'legislative' };

  function wtInfobox(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const e = p.election, tt = p.totals, d = WBE.compute(p), two = e.rounds === 2, dec = tt.decimals;
    const proj = e.projection.enabled;
    const vis = new Set(p.rows.filter((r) => r.visible).map((r) => r.key));
    const lines = ['{{Infobox election'];
    const add = (k, v) => { if (v !== '' && v != null) lines.push('| ' + k.padEnd(19) + ' = ' + v); };
    const comment = (s) => lines.push('<!-- ' + s + ' -->');
    const fi = (raw, n) => (n != null ? WBE.fmtInt(n, L) : raw);
    const fp = (raw, n) => (n != null ? WBE.fmtPct(n, L, dec) : raw);
    const bold = (c, v) => (v && c.elected && p.style.winnerBold ? "'''" + v + "'''" : v);
    const rowLabel = (key) => { const r = p.rows.find((x) => x.key === key); return (r && r.label) || T('row.' + key); };

    add('election_name', e.name + (proj ? ' (' + (e.projection.badge || T('proj.badge')) + ')' : ''));
    add('country', e.country);
    add('type', WT_TYPES[e.type] || 'presidential');
    add('ongoing', e.ongoing ? 'yes' : 'no');
    if (e.previous) { add('previous_election', '<!-- ' + T('wt.articleLink') + ' -->'); add('previous_year', e.previous); }
    if (e.next) { add('next_election', '<!-- ' + T('wt.articleLink') + ' -->'); add('next_year', e.next); }
    add('election_date', two && e.date2 ? e.date + ' (' + T('ib.r1') + ')<br>' + e.date2 + ' (' + T('ib.r2') + ')' : e.date);
    add('votes_for_election', e.votesFor);
    add('needed_votes', e.neededVotes);
    add('seats_for_election', e.seatsFor);
    add('majority_seats', e.majoritySeats);
    const reg = WBE.int(e.registered);
    add('registered', reg != null ? WBE.fmtInt(reg, L) : e.registered);
    if (tt.showTurnout) {
      const to1 = tt.turnout !== '' ? tt.turnout : (tt.autoTurnout && d.turnout1 != null ? WBE.fmtPct(d.turnout1, L, dec) : '');
      const to2 = tt.turnout2 !== '' ? tt.turnout2 : (tt.autoTurnout && d.turnout2 != null ? WBE.fmtPct(d.turnout2, L, dec) : '');
      add('turnout', two && to2 ? to1 + ' (' + T('ib.r1short') + ')<br>' + to2 + ' (' + T('ib.r2short') + ')' : to1);
    }
    if (proj) {
      const pr = e.projection;
      add('opinion_polls', [pr.source, pr.fieldwork, pr.sample ? T('proj.sample') + ': ' + pr.sample : '', pr.margin ? T('proj.margin') + ': ' + pr.margin : ''].filter(Boolean).join(' · '));
    }

    // Linhas extras (1blank…6blank) para dados sem parâmetro próprio
    const blanks = [];
    const combo = (v, n, pr, pn) => [v !== '' ? fi(v, n) : '', pn != null || pr ? fp(pr, pn) : ''].filter(Boolean).join('<br>');
    if (vis.has('round1')) blanks.push({ label: rowLabel('round1'), get: (c, i) => combo(c.votes, d.v1[i], c.pct, d.pct1[i]) });
    if (vis.has('round2') || (two && (vis.has('votes2') || vis.has('pct2')))) {
      blanks.push({ label: rowLabel('round2'), get: (c, i) => combo(vis.has('pct2') && !vis.has('votes2') && !vis.has('round2') ? '' : c.votes2, d.v2[i], c.pct2, d.pct2[i]) });
    }
    if (vis.has('contestsWon')) blanks.push({ label: rowLabel('contestsWon'), get: (c) => fi(c.contestsWon, WBE.int(c.contestsWon)) });
    if (vis.has('previousOffice')) blanks.push({ label: rowLabel('previousOffice'), get: (c) => c.previousOffice });
    if (vis.has('range')) blanks.push({ label: rowLabel('range'), get: (c) => c.range });
    p.rows.filter((r) => r.visible && r.key.indexOf('custom:') === 0)
      .forEach((r) => blanks.push({ label: r.label || T('rows.customDefault'), get: (c) => (c.custom || {})[r.key.slice(7)] }));

    const cands = p.candidates.slice(0, 9);
    if (p.candidates.length > 9) comment(T('wt.tooMany', { n: p.candidates.length }));
    cands.forEach((c, k) => {
      const n = k + 1, i = k;
      lines.push('<!-- ' + (c.name ? WBE.plain(c.name) : '#' + n) + ' -->');
      if (c.image.file) add('image' + n, c.image.file.replace(/^(File|Ficheiro|Arquivo|Archivo|Fichier|Файл):/i, ''));
      else if (c.image.src) add('image' + n, '<!-- ' + T('wt.imageNote') + ' -->');
      add('colour' + n, c.color);
      add('nominee' + n, c.name);
      if (vis.has('party')) add('party' + n, c.party);
      if (vis.has('alliance')) add('alliance' + n, c.alliance);
      if (vis.has('homeState')) add('home_state' + n, c.homeState);
      if (vis.has('runningMate')) add('running_mate' + n, c.runningMate);
      if (vis.has('leaderSince')) add('leader_since' + n, c.leaderSince);
      if (vis.has('leadersSeat')) add('leaders_seat' + n, c.leadersSeat);
      if (vis.has('lastElection')) add('last_election' + n, c.lastElection);
      if (vis.has('seatsBefore')) add('seats_before' + n, c.seatsBefore);
      if (vis.has('seats')) add('seats' + n, bold(c, c.seats));
      if (vis.has('seatChange')) add('seat_change' + n, c.seatChange);
      if (vis.has('electoralVotes')) add('electoral_vote' + n, bold(c, c.electoralVotes));
      if (vis.has('statesCarried')) add('states_carried' + n, bold(c, c.statesCarried));
      if (vis.has('delegates')) add('delegate_count' + n, bold(c, fi(c.delegates, WBE.int(c.delegates))));
      if (vis.has('votes')) add('popular_vote' + n, bold(c, fi(c.votes, d.v1[i])));
      if (vis.has('pct')) add('percentage' + n, bold(c, fp(c.pct, d.pct1[i])));
      if (vis.has('swing')) add('swing' + n, c.swing);
      blanks.slice(0, 6).forEach((b, bi) => add((bi + 1) + 'data' + n, b.get(c, i)));
    });
    if (blanks.length) {
      lines.push('<!-- ' + T('wt.extraRows') + ' -->');
      blanks.slice(0, 6).forEach((b, bi) => add((bi + 1) + 'blank', b.label));
    }

    p.images.forEach((im, k) => {
      if (k === 0) {
        add('map_image', im.file || (im.src ? '<!-- ' + T('wt.imageNote') + ' -->' : ''));
        add('map_caption', im.caption);
      } else if (im.file || im.caption) {
        comment(T('wt.extraImage') + ': ' + (im.file || '') + ' — ' + (im.caption || ''));
      }
    });

    const ba = p.beforeAfter;
    if (ba.enabled) {
      add('title', ba.office || T('ba.officeDefault'));
      add('before_election', ba.beforeName);
      add('before_party', ba.beforeParty);
      add('after_election', ba.afterName);
      add('after_party', ba.afterParty);
    }
    p.customFields.forEach((f) => { if (f.label || f.value) comment(f.label + ': ' + f.value); });
    lines.push('}}');
    return lines.join('\n');
  }

  function wtElectionBox(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const e = p.election, tt = p.totals, d = WBE.compute(p), two = e.rounds === 2;
    const num = (n) => (n != null ? WBE.fmtInt(n, L) : '');
    // percentagem sem o sinal de % (a coluna da predefinição já tem "%")
    const pc = (n, raw) => {
      if (n != null) return new Intl.NumberFormat(WBE.LOCALES[L], { minimumFractionDigits: tt.decimals, maximumFractionDigits: tt.decimals }).format(n);
      return String(raw || '').replace('%', '').trim();
    };
    const box = (round) => {
      const r2 = round === 2;
      const out = [];
      const title = (p.ebox.title || e.name) + (two ? ' — ' + T(r2 ? 'ib.r2' : 'ib.r1') : '') +
        (e.projection.enabled ? ' (' + (e.projection.badge || T('proj.badge')) + ')' : '');
      out.push('{{Election box begin', ' | title = ' + title, '}}');
      const order = p.candidates.map((c, i) => i).filter((i) => !r2 || (p.candidates[i].votes2 || p.candidates[i].pct2));
      order.forEach((i) => {
        const c = p.candidates[i];
        const v = r2 ? d.v2[i] : d.v1[i];
        const pp = r2 ? d.pct2[i] : d.pct1[i];
        const raw = r2 ? c.pct2 : c.pct;
        if (p.ebox.useColorTemplate) {
          out.push('{{Election box candidate no party link color', ' | color      = ' + c.color);
        } else {
          out.push('{{Election box candidate with party link');
        }
        out.push(' | party      = ' + (c.party || ''), ' | candidate  = ' + (c.name || ''),
          ' | votes      = ' + num(v), ' | percentage = ' + pc(pp, raw), ' | change     = ' + (r2 ? '' : c.swing || ''), '}}');
      });
      const valid = r2 ? d.valid2 : d.valid1;
      const total = r2 ? d.total2 : d.total1;
      const maj = r2 ? (tt.majority2 !== '' ? WBE.int(tt.majority2) : d.maj2) : (tt.majority !== '' ? WBE.int(tt.majority) : d.maj1);
      const rej = ((r2 ? d.blank2 : d.blank1) || 0) + ((r2 ? d.null2 : d.null1) || 0);
      const turn = r2 ? d.turnout2 : d.turnout1;
      if (tt.showMajority && maj != null && valid) out.push('{{Election box majority', ' | votes      = ' + num(maj), ' | percentage = ' + pc((maj / valid) * 100), ' | change     = ', '}}');
      if (rej && total) out.push('{{Election box rejected', ' | votes      = ' + num(rej), ' | percentage = ' + pc((rej / total) * 100), '}}');
      if (total) out.push('{{Election box turnout', ' | votes      = ' + num(total), ' | percentage = ' + (turn != null ? pc(turn) : ''), ' | change     = ', '}}');
      out.push('{{Election box end}}');
      return out.join('\n');
    };
    const parts = [box(1)];
    if (two && p.candidates.some((c) => c.votes2 || c.pct2)) parts.push(box(2));
    if (p.ebox.source) parts.push('<!-- ' + T('eb.source') + ': ' + p.ebox.source + ' -->');
    return parts.join('\n\n');
  }


  /* ---------- {{Infobox legislative election}} (layout "partidos") ---------- */
  function wtLegislative(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const e = p.election, dec = p.totals.decimals;
    const lines = ['{{Infobox legislative election'];
    const add = (k, v) => { if (v !== '' && v != null) lines.push('| ' + k.padEnd(19) + ' = ' + v); };
    add('election_name', e.name + (e.projection.enabled ? ' (' + (e.projection.badge || T('proj.badge')) + ')' : ''));
    add('country', e.country);
    if (e.previous) add('previous_election', e.previous + ' <!-- [[' + T('wt.articleLink') + '|' + e.previous + ']] -->');
    if (e.next) add('next_election', e.next + ' <!-- [[' + T('wt.articleLink') + '|' + e.next + ']] -->');
    add('election_date', e.date);
    let n = 0;
    p.chambers.forEach((ch, ci) => {
      const tx = WBE.chamberTexts(ch, L);
      const pcts = WBE.chamberPcts(ch);
      if (ci === 0) {
        add('seats_for_election', tx.seatsTxt);
        add('majority_seats', tx.majority != null ? String(tx.majority) : '');
        add('turnout', ch.turnout);
      } else {
        lines.push('<!-- ' + (ch.name || T('ch.title', { n: ci + 1 })) + ': ' + [tx.seatsTxt, tx.majTxt, ch.turnout].filter(Boolean).join(' · ') + ' -->');
      }
      ch.parties.forEach((x, j) => {
        n++;
        if (j === 0 && (p.chambers.length > 1 || ch.showName) && ch.name) add('heading' + n, ch.name);
        add('party' + n, x.name);
        if (ch.cols.leader) add('leader' + n, x.leader);
        add('colour' + n, x.color);
        if (ch.cols.pct && pcts[j] != null) add('percentage' + n, WBE.fmtDec(pcts[j], L, dec));
        if (ch.cols.seats) add('seats' + n, x.seats);
        // last_election = cadeiras antes (o +/– é calculado pela predefinição)
        let before = x.before;
        if (before === '' && x.change !== '' && WBE.int(x.seats) != null) {
          const ch2 = parseInt(String(x.change).replace('−', '-').replace(/[^\d+-]/g, ''), 10);
          if (!isNaN(ch2)) before = String(WBE.int(x.seats) - ch2);
        }
        if (ch.cols.change) add('last_election' + n, before);
      });
    });
    if (p.images[0] && (p.images[0].file || p.images[0].src)) {
      add('map_image', p.images[0].file || '<!-- ' + T('wt.imageNote') + ' -->');
      add('map_caption', p.images[0].caption);
    }
    const ba = p.beforeAfter;
    if (ba.enabled) {
      add('title', ba.office || T('ba.officeDefault'));
      add('before_election', ba.beforeName); add('before_party', ba.beforeParty);
      add('after_election', ba.afterName); add('after_party', ba.afterParty);
    }
    lines.push('}}');
    return lines.join('\n');
  }

  /** Tabela wikitable de resultados por câmara (sempre válida em qualquer Wikipédia). */
  function wtPartiesTable(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const dec = p.totals.decimals;
    return p.chambers.map((ch) => {
      const c = ch.cols, pcts = WBE.chamberPcts(ch);
      const anyVotes = ch.parties.some((x) => WBE.int(x.votes) != null);
      const out = ['{| class="wikitable" style="text-align:right"', '|+ ' + [p.ebox.title || p.election.name, ch.name].filter(Boolean).join(' — '),
        '! colspan="2" | ' + T('leg.colParty') + (c.leader ? ' !! ' + T('leg.colLeader') : '') + (anyVotes ? ' !! ' + T('eb.votes') : '') +
        (c.pct ? ' !! %' : '') + (c.seats ? ' !! ' + T('leg.colSeats') : '') + (c.change ? ' !! +/–' : '')];
      let sv = 0, ss = 0;
      ch.parties.forEach((x, j) => {
        const v = WBE.int(x.votes), st = WBE.int(x.seats);
        if (v != null) sv += v; if (st != null) ss += st;
        out.push('|-', '| style="background-color:' + x.color + '" | || style="text-align:left" | [[' + x.name + ']]' +
          (c.leader ? ' || style="text-align:left" | ' + x.leader : '') + (anyVotes ? ' || ' + (v != null ? WBE.fmtInt(v, L) : x.votes) : '') +
          (c.pct ? ' || ' + (pcts[j] != null ? WBE.fmtDec(pcts[j], L, dec) : '') : '') + (c.seats ? ' || ' + x.seats : '') +
          (c.change ? ' || ' + WBE.partyChange(x).replace(/<[^>]+>/g, '') : ''));
      });
      out.push('|-', '! colspan="' + (2 + (c.leader ? 1 : 0)) + '" style="text-align:left" | ' + T('leg.total') + (anyVotes ? ' !! ' + WBE.fmtInt(sv, L) : '') +
        (c.pct ? ' !! ' + (anyVotes ? '100' : '') : '') + (c.seats ? ' !! ' + ss : '') + (c.change ? ' !! ' : ''));
      if (p.ebox.source) out.push('|-', '| colspan="7" style="text-align:left" | ' + T('eb.source') + ': ' + p.ebox.source);
      out.push('|}');
      return out.join('\n');
    }).join('\n\n');
  }

  /* ---------- {{Infobox referendum}} + {{Referendum}} ---------- */
  function wtReferendum(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const e = p.election, r = p.referendum, d = WBE.computeRef(p);
    const lines = ['{{Infobox referendum'];
    const add = (k, v) => { if (v !== '' && v != null) lines.push('| ' + k.padEnd(14) + ' = ' + v); };
    const raw = (n) => (n != null ? String(n) : ''); // esta predefinição pede números sem separador
    add('name', e.name + (e.projection.enabled ? ' (' + (e.projection.badge || T('proj.badge')) + ')' : ''));
    add('country', e.country);
    add('date', e.date);
    add('question', r.question);
    add('voting_system', r.votingSystem);
    const ops = r.options;
    if (ops.length !== 2) lines.push('<!-- ' + T('wt.multichoice') + ' -->');
    if (ops[0]) add('yes', raw(d.v[0]));
    if (ops[1]) add('no', raw(d.v[1]));
    add('invalid', raw(d.invalid));
    add('total', raw(d.total));
    add('electorate', raw(d.electorate));
    if (p.images[0]) { add('map', p.images[0].file || (p.images[0].src ? '<!-- ' + T('wt.imageNote') + ' -->' : '')); add('mapdivision', p.images[0].caption); }
    add('notes', p.ebox.source ? T('eb.source') + ': ' + p.ebox.source : '');
    lines.push('}}');
    if (ops.length > 2) ops.slice(2).forEach((o, i) => lines.push('<!-- ' + o.label + ': ' + raw(d.v[i + 2]) + ' -->'));
    return lines.join('\n');
  }
  function wtReferendumTable(p) {
    const L = WBE.contentLang(p);
    const T = (k, v) => WBE.tc(L, k, v);
    const r = p.referendum, d = WBE.computeRef(p), dec = p.totals.decimals;
    const fi = (n) => (n != null ? WBE.fmtInt(n, L) : '');
    const fd = (n) => (n != null ? WBE.fmtDec(n, L, dec) : '');
    const out = ['{{Referendum', '| title          = ' + (p.ebox.title || p.election.name)];
    const add = (k, v) => { if (v !== '' && v != null) out.push('| ' + k.padEnd(14) + ' = ' + v); };
    if (r.options[0]) { add('yes', fi(d.v[0])); add('yespct', fd(d.pct[0])); add('option1', r.options[0].label); }
    if (r.options[1]) { add('no', fi(d.v[1])); add('nopct', fd(d.pct[1])); add('option2', r.options[1].label); }
    if (d.invalid != null) { add('valid', fi(d.valid)); add('validpct', fd(d.validPct)); add('invalid', fi(d.invalid)); add('invalidpct', fd(d.invalidPct)); }
    add('total', fi(d.total));
    add('turnoutpct', fd(d.turnout));
    add('electorate', fi(d.electorate));
    add('source', p.ebox.source);
    out.push('}}');
    return out.join('\n');
  }

  WBE.buildWikitext = function (which) {
    const p = P();
    if (p.layout === 'parties' || p.layout === 'referendum') {
      const parts = [];
      const ref = p.layout === 'referendum';
      if (which !== 'ebox') parts.push(ref ? wtReferendum(p) : wtLegislative(p));
      if (which !== 'infobox') parts.push(ref ? wtReferendumTable(p) : wtPartiesTable(p));
      return parts.join('\n\n');
    }
    const parts = [];
    if (which !== 'ebox') parts.push(wtInfobox(p));
    if (which !== 'infobox') parts.push(wtElectionBox(p));
    return parts.join('\n\n');
  };
})(window);
