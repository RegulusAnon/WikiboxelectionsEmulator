/* =========================================================================
 * library.js — Biblioteca de cores de partidos e de bandeiras.
 * As cores são aproximações das usadas nas infoboxes da Wikipedia e podem
 * ser editadas. Bandeiras embutidas são SVGs simples gerados em código
 * (sem arquivos externos). O usuário pode enviar os próprios itens.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});
  const LS_LIB = 'wbe.library.v1';

  /* ---------- Partidos (agrupados por código de país ISO) ---------- */
  WBE.PARTIES = {
    BR: [['PT — Partido dos Trabalhadores', '#cc0000'], ['PL — Partido Liberal', '#1b2f7f'], ['União Brasil', '#2c5aa0'],
      ['MDB', '#30914d'], ['PSD', '#e8a33d'], ['PSDB', '#0080ff'], ['PSOL', '#700000'], ['PDT', '#d8282d'],
      ['PSB', '#ffcc00'], ['Republicanos', '#005daa'], ['Progressistas (PP)', '#4f83c2'], ['Novo', '#f37021'],
      ['Rede Sustentabilidade', '#2bb5a8'], ['PCdoB', '#a30000'], ['Podemos', '#2db34a'], ['Cidadania', '#ec008c']],
    US: [['Democratic Party', '#3333ff'], ['Republican Party', '#e81b23'], ['Libertarian Party', '#fed105'], ['Green Party', '#17aa5c']],
    GB: [['Conservative Party', '#0087dc'], ['Labour Party', '#e4003b'], ['Liberal Democrats', '#faa61a'],
      ['Scottish National Party', '#fdf38e'], ['Reform UK', '#12b6cf'], ['Green Party', '#02a95b'], ['Plaid Cymru', '#005b54']],
    FR: [['Renaissance', '#ffd600'], ['Rassemblement national', '#0d378a'], ['La France insoumise', '#cc2443'],
      ['Les Républicains', '#0066cc'], ['Parti socialiste', '#ed1651'], ['Les Écologistes', '#00c000'], ['Parti communiste français', '#dd0000']],
    ES: [['PSOE', '#ef1c27'], ['Partido Popular', '#1d84ce'], ['Vox', '#63be21'], ['Sumar', '#e51c55'],
      ['Podemos', '#6b2e68'], ['ERC', '#ffb232'], ['Junts', '#00c3b2'], ['EAJ-PNV', '#4aae4a'], ['EH Bildu', '#a6ce39']],
    PT: [['Partido Socialista', '#ff66ff'], ['PSD', '#ff9900'], ['Chega', '#202056'], ['Iniciativa Liberal', '#00adef'],
      ['Bloco de Esquerda', '#c90535'], ['CDU (PCP–PEV)', '#ff0000'], ['Livre', '#8fb43b'], ['PAN', '#008080']],
    DE: [['CDU/CSU', '#151518'], ['SPD', '#e3000f'], ['Bündnis 90/Die Grünen', '#1aa037'], ['FDP', '#ffed00'],
      ['AfD', '#009ee0'], ['Die Linke', '#be3075'], ['BSW', '#792351']],
    RU: [['Единая Россия', '#2862b3'], ['КПРФ', '#cc1111'], ['ЛДПР', '#2c4b9b'], ['Справедливая Россия', '#ffc003'], ['Новые люди', '#00b5d4']],
    AR: [['Unión por la Patria', '#009cde'], ['La Libertad Avanza', '#753bbd'], ['PRO', '#fcd000'], ['UCR', '#e10019']],
    MX: [['Morena', '#a52a2a'], ['PAN', '#005bac'], ['PRI', '#e10019'], ['Movimiento Ciudadano', '#ff8300'], ['PVEM', '#50b747']]
  };
  /** Paleta neutra para eleições fictícias. */
  WBE.PALETTE = ['#3366cc', '#dd3333', '#2e9e4f', '#f08a1c', '#7a3e9d', '#14866d', '#c2185b', '#795548',
    '#0097a7', '#fbc02d', '#455a64', '#8bc34a', '#dcdcdc', '#000000'];

  /* ---------- Bandeiras embutidas (SVG gerado) ---------- */
  const svg = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w * 10 + '" height="' + h * 10 + '">' + body + '</svg>');
  const vstripes = (cols) => svg(9, 6, cols.map((c, i) => '<rect x="' + (i * 3) + '" y="0" width="3" height="6" fill="' + c + '"/>').join(''));
  const hstripes = (cols, w, h) => {
    w = w || 9; h = h || 6;
    const sh = h / cols.length;
    return svg(w, h, cols.map((c, i) => '<rect x="0" y="' + (i * sh) + '" width="' + w + '" height="' + (sh + 0.01) + '" fill="' + c + '"/>').join(''));
  };
  const nordic = (bg, cross, inner) => svg(18, 12, '<rect width="18" height="12" fill="' + bg + '"/>' +
    '<rect x="5" y="0" width="3" height="12" fill="' + cross + '"/><rect x="0" y="4.5" width="18" height="3" fill="' + cross + '"/>' +
    (inner ? '<rect x="5.75" y="0" width="1.5" height="12" fill="' + inner + '"/><rect x="0" y="5.25" width="18" height="1.5" fill="' + inner + '"/>' : ''));

  WBE.FLAGS = [
    ['BR', svg(20, 14, '<rect width="20" height="14" fill="#009c3b"/><path d="M10 1.7 18.3 7 10 12.3 1.7 7z" fill="#ffdf00"/><circle cx="10" cy="7" r="3.5" fill="#002776"/><path d="M6.6 6.2c2.4-.5 4.9-.1 6.9 1.2l-.2.6C11.4 6.8 9 6.4 6.7 6.9z" fill="#fff"/>')],
    ['PT', svg(30, 20, '<rect width="12" height="20" fill="#006600"/><rect x="12" width="18" height="20" fill="#ff0000"/><circle cx="12" cy="10" r="4.2" fill="#ffcc00"/><path d="M9.6 7.4h4.8v3.6c0 1.6-1.1 2.6-2.4 2.6s-2.4-1-2.4-2.6z" fill="#fff" stroke="#ff0000" stroke-width=".6"/>')],
    ['FR', vstripes(['#0055a4', '#ffffff', '#ef4135'])],
    ['IT', vstripes(['#009246', '#ffffff', '#ce2b37'])],
    ['IE', vstripes(['#169b62', '#ffffff', '#ff883e'])],
    ['BE', vstripes(['#000000', '#fdda24', '#ef3340'])],
    ['RO', vstripes(['#002b7f', '#fcd116', '#ce1126'])],
    ['PE', vstripes(['#d91023', '#ffffff', '#d91023'])],
    ['NG', vstripes(['#008751', '#ffffff', '#008751'])],
    ['RU', hstripes(['#ffffff', '#0039a6', '#d52b1e'])],
    ['DE', hstripes(['#000000', '#dd0000', '#ffce00'], 10, 6)],
    ['NL', hstripes(['#ae1c28', '#ffffff', '#21468b'])],
    ['AT', hstripes(['#ed2939', '#ffffff', '#ed2939'])],
    ['HU', hstripes(['#ce2939', '#ffffff', '#477050'], 12, 6)],
    ['BG', hstripes(['#ffffff', '#00966e', '#d62612'], 10, 6)],
    ['EE', hstripes(['#0072ce', '#000000', '#ffffff'], 11, 7)],
    ['LT', hstripes(['#fdb913', '#006a44', '#c1272d'], 10, 6)],
    ['UA', hstripes(['#0057b7', '#ffd700'])],
    ['PL', hstripes(['#ffffff', '#dc143c'], 8, 5)],
    ['ID', hstripes(['#ff0000', '#ffffff'])],
    ['ES', svg(9, 6, '<rect width="9" height="6" fill="#aa151b"/><rect y="1.5" width="9" height="3" fill="#f1bf00"/>')],
    ['AR', hstripes(['#74acdf', '#ffffff', '#74acdf'])],
    ['CO', svg(9, 6, '<rect width="9" height="3" fill="#fcd116"/><rect y="3" width="9" height="1.5" fill="#003893"/><rect y="4.5" width="9" height="1.5" fill="#ce1126"/>')],
    ['CL', svg(9, 6, '<rect width="9" height="3" fill="#fff"/><rect y="3" width="9" height="3" fill="#d52b1e"/><rect width="3" height="3" fill="#0039a6"/><path d="M1.5.6l.35 1.08H3l-.92.67.35 1.08-.93-.67-.93.67.35-1.08L0 1.68h1.15z" fill="#fff"/>')],
    ['JP', svg(9, 6, '<rect width="9" height="6" fill="#fff"/><circle cx="4.5" cy="3" r="1.8" fill="#bc002d"/>')],
    ['BD', svg(10, 6, '<rect width="10" height="6" fill="#006a4e"/><circle cx="4.5" cy="3" r="2" fill="#f42a41"/>')],
    ['CH', svg(8, 8, '<rect width="8" height="8" fill="#da291c"/><rect x="3.25" y="1.5" width="1.5" height="5" fill="#fff"/><rect x="1.5" y="3.25" width="5" height="1.5" fill="#fff"/>')],
    ['SE', nordic('#006aa7', '#fecc00')],
    ['DK', nordic('#c8102e', '#ffffff')],
    ['FI', nordic('#ffffff', '#002f6c')],
    ['NO', nordic('#ba0c2f', '#ffffff', '#00205b')],
    ['GR', svg(27, 18, Array.from({ length: 9 }, (_, i) => '<rect y="' + (i * 2) + '" width="27" height="2" fill="' + (i % 2 ? '#fff' : '#0d5eaf') + '"/>').join('') +
      '<rect width="10" height="10" fill="#0d5eaf"/><rect x="4" width="2" height="10" fill="#fff"/><rect y="4" width="10" height="2" fill="#fff"/>')],
    // Bandeiras fictícias (história alternativa / ficção)
    ['X1', svg(9, 6, '<rect width="9" height="6" fill="#1d3557"/><path d="M0 6 9 0v6z" fill="#e63946"/><circle cx="2.3" cy="2" r="1" fill="#f1faee"/>')],
    ['X2', svg(9, 6, '<rect width="9" height="6" fill="#2a9d8f"/><rect y="2" width="9" height="2" fill="#e9c46a"/><path d="M0 0 3.5 3 0 6z" fill="#264653"/>')],
    ['X3', svg(9, 6, '<rect width="9" height="6" fill="#6a0dad"/><path d="M4.5 1l.6 1.4 1.5.1-1.15 1 .37 1.5-1.32-.8-1.32.8.37-1.5-1.15-1 1.5-.1z" fill="#ffd60a"/>')],
    ['X4', svg(9, 6, '<rect width="9" height="6" fill="#f4f1de"/><rect width="9" height="1.2" fill="#3d405b"/><rect y="4.8" width="9" height="1.2" fill="#3d405b"/><circle cx="4.5" cy="3" r="1.3" fill="#e07a5f"/>')]
  ];

  /** Nome localizado de país a partir do código ISO (Intl, funciona offline). */
  WBE.countryName = function (code, lang) {
    if (code && code[0] === 'X') return WBE.t('lib.fictional', { n: code.slice(1) });
    try { return new Intl.DisplayNames([WBE.LOCALES[lang] || lang], { type: 'region' }).of(code); } catch (e) { return code; }
  };

  /* ---------- Biblioteca do usuário (localStorage + projeto) ---------- */
  WBE.userLibrary = function () {
    try {
      const v = JSON.parse(localStorage.getItem(LS_LIB) || 'null');
      if (v && Array.isArray(v.parties) && Array.isArray(v.flags)) return v;
    } catch (e) { /* ignora */ }
    return { parties: [], flags: [] };
  };
  WBE.saveUserLibrary = function (lib) {
    try { localStorage.setItem(LS_LIB, JSON.stringify(lib)); } catch (e) { WBE.toast(WBE.t('msg.storageFull'), 'warn'); }
  };
  /** Mescla itens próprios guardados no projeto (para portabilidade do JSON). */
  WBE.mergedLibrary = function () {
    const u = WBE.userLibrary();
    const p = (WBE.store.project && WBE.store.project.library) || { parties: [], flags: [] };
    const key = (x) => (x.name || '') + '|' + (x.color || x.src || '');
    const uniq = (a) => { const s = new Set(); return a.filter((x) => { const k = key(x); if (s.has(k)) return false; s.add(k); return true; }); };
    return { parties: uniq(u.parties.concat(p.parties || [])), flags: uniq(u.flags.concat(p.flags || [])) };
  };

  /** Lista plana de todos os partidos (embutidos + próprios) para autocompletar. */
  WBE.allParties = function () {
    const out = [];
    WBE.mergedLibrary().parties.forEach((x) => out.push({ name: x.name, color: x.color, group: 'custom' }));
    Object.keys(WBE.PARTIES).forEach((g) => WBE.PARTIES[g].forEach(([name, color]) => out.push({ name, color, group: g })));
    return out;
  };
  WBE.findParty = function (name) {
    if (!name) return null;
    const n = name.trim().toLowerCase();
    return WBE.allParties().find((x) => x.name.toLowerCase() === n) || null;
  };
})(window);
