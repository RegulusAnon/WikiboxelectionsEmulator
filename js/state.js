/* =========================================================================
 * state.js — Modelo de dados do projeto, histórico (desfazer/refazer),
 * acesso por caminho ("candidates.0.name") e armazenamento local.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});

  WBE.APP_ID = 'wikibox-election';
  WBE.FORMAT_VERSION = 1;
  const LS_PROJECT = 'wbe.project.v1';

  let uid = Date.now() % 100000;
  WBE.newId = () => 'c' + (uid++).toString(36);

  /* ---------- Fábricas ---------- */
  WBE.defaultStyle = () => Object.assign({
    theme: 'vector2022', titleSize: 125, lineHeight: 1.5, align: 'center', labelAlign: 'left',
    width: 0, eboxWidth: 0, imgWidth: 110, imgAspect: '3:4', imgShape: 'rect', imgBorder: false,
    showImages: true, placeholder: true, barHeight: 5, barPos: 'below', perRow: 3, balanceRows: true, showLabels: true,
    linkNames: true, winnerBold: true, radius: 0, fontCustom: ''
  }, WBE.THEMES.vector2022);

  WBE.defaultRows = (visibleKeys) => {
    const vis = new Set(visibleKeys || ['nominee', 'party', 'runningMate', 'votes', 'pct']);
    // a ordem do array define a ordem na infobox; visíveis primeiro, na ordem pedida
    const ordered = (visibleKeys || []).concat(WBE.ROW_KEYS.filter((k) => !vis.has(k)));
    return ordered.map((key) => ({ key, visible: vis.has(key), label: '' }));
  };

  WBE.newCandidate = (o) => Object.assign({
    id: WBE.newId(), name: '', party: '', color: '#a2a9b1', image: { src: '', file: '' },
    elected: false, runningMate: '', alliance: '', homeState: '', previousOffice: '',
    leaderSince: '', leadersSeat: '', lastElection: '', seatsBefore: '', seats: '', seatChange: '',
    electoralVotes: '', statesCarried: '', delegates: '', contestsWon: '', votes: '', pct: '', votes2: '', pct2: '',
    range: '', swing: '', custom: {}
  }, o || {});

  /** Partido de uma câmara (layout "tabela de partidos"). */
  WBE.newParty = (o) => Object.assign({
    id: WBE.newId(), name: '', color: '#a2a9b1', leader: '', votes: '', pct: '', seats: '', before: '', change: ''
  }, o || {});
  /** Câmara/casa legislativa com sua tabela de partidos. */
  WBE.newChamber = (o) => Object.assign({
    id: WBE.newId(), name: '', showName: false, seats: '', seatsText: '', majority: '', majorityText: '', showMajority: true,
    turnout: '', totalVotes: '', showNote: true, note: '',
    cols: { leader: true, votes: false, pct: true, seats: true, change: true }, parties: []
  }, o || {});
  /** Opção de um referendo (Sim/Não/…). */
  WBE.newOption = (o) => Object.assign({ id: WBE.newId(), label: '', color: '#a2a9b1', votes: '', pct: '', winner: false }, o || {});

  /* layout: 'candidates' ({{Infobox election}}), 'parties' ({{Infobox legislative election}}), 'referendum' ({{Infobox referendum}}) */
  WBE.LAYOUTS = ['candidates', 'parties', 'referendum'];

  WBE.blankProject = () => ({
    app: WBE.APP_ID, version: WBE.FORMAT_VERSION, template: 'blank', contentLang: '', layout: 'candidates',
    election: {
      name: '', country: '', flag: { src: '', file: '' }, type: 'presidential', typeLabel: '', showType: false,
      rounds: 1, date: '', date2: '', previous: '', next: '', ongoing: false, counted: '',
      seatsFor: '', majoritySeats: '', registered: '', votesFor: '', neededVotes: '',
      projection: { enabled: false, badge: '', source: '', fieldwork: '', sample: '', margin: '', note: '', showNote: true }
    },
    totals: {
      autoPct: true, pctBase: 'valid', decimals: 2, autoTurnout: true,
      turnout: '', turnout2: '', blank: '', null: '', blank2: '', null2: '', total: '', total2: '',
      abstention: '', abstention2: '', majority: '', majority2: '', swing: '',
      showTurnout: true, showSummary: false, showValid: true, showBlank: true, showNull: true,
      showTotal: true, showAbstention: true, showMajority: false
    },
    candidates: [],
    chambers: [],
    referendum: {
      question: '', votingSystem: '', majorityNeeded: '', outcome: '', invalid: '', total: '',
      showBar: true, showIcons: true, showMark: true, markAt: '', options: []
    },
    rows: WBE.defaultRows(),
    customFields: [],
    images: [],
    beforeAfter: { enabled: false, office: '', beforeLabel: '', afterLabel: '', beforeName: '', beforeParty: '', beforeColor: '#a2a9b1', afterName: '', afterParty: '', afterColor: '#a2a9b1' },
    ebox: { title: '', source: '', showTotals: true, showRunningMate: false, useColorTemplate: false },
    style: WBE.defaultStyle(),
    library: { parties: [], flags: [] }
  });

  /** Mescla profunda de um projeto carregado com os padrões (compatibilidade futura). */
  function deepMerge(base, src) {
    if (Array.isArray(base)) return Array.isArray(src) ? src : base;
    if (base && typeof base === 'object') {
      const out = Object.assign({}, base);
      if (src && typeof src === 'object') {
        Object.keys(src).forEach((k) => { out[k] = k in base ? deepMerge(base[k], src[k]) : src[k]; });
      }
      return out;
    }
    return src === undefined ? base : src;
  }
  WBE.normalize = function (p) {
    const out = deepMerge(WBE.blankProject(), p || {});
    out.candidates = (out.candidates || []).map((c) => deepMerge(WBE.newCandidate(), c));
    out.chambers = (out.chambers || []).map((ch) => {
      const m = deepMerge(WBE.newChamber(), ch);
      m.parties = (m.parties || []).map((x) => deepMerge(WBE.newParty(), x));
      return m;
    });
    out.referendum.options = (out.referendum.options || []).map((o) => deepMerge(WBE.newOption(), o));
    if (WBE.LAYOUTS.indexOf(out.layout) < 0) out.layout = 'candidates';
    // garante que todas as linhas conhecidas existam
    const have = new Set(out.rows.map((r) => r.key));
    WBE.ROW_KEYS.forEach((k) => { if (!have.has(k)) out.rows.push({ key: k, visible: false, label: '' }); });
    return out;
  };

  /* ---------- Acesso por caminho ---------- */
  WBE.getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  WBE.setPath = (obj, path, val) => {
    const ks = path.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) {
      if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {};
      o = o[ks[i]];
    }
    o[ks[ks.length - 1]] = val;
  };

  /* ---------- Store + histórico ---------- */
  const store = (WBE.store = {
    project: null,
    undo: [],
    redo: [],
    last: '',
    listeners: [],
    commitTimer: null
  });

  WBE.snapshot = () => JSON.stringify(store.project);

  /** Substitui o projeto inteiro (abrir, novo, desfazer). */
  WBE.setProject = function (p, opts) {
    opts = opts || {};
    if (!opts.noHistory && store.project) { WBE.commit(); pushUndo(); }
    store.project = WBE.normalize(p);
    store.last = WBE.snapshot();
    emit({ structural: true });
  };

  function pushUndo() {
    if (store.last) {
      store.undo.push(store.last);
      if (store.undo.length > 150) store.undo.shift();
      store.redo.length = 0;
    }
  }

  /** Registra no histórico o estado atual (chamado com debounce na digitação). */
  WBE.commit = function () {
    clearTimeout(store.commitTimer);
    const snap = WBE.snapshot();
    if (snap === store.last) return;
    pushUndo();
    store.last = snap;
    WBE.saveLocal();
    emit({ history: true });
  };
  WBE.commitSoon = function () {
    clearTimeout(store.commitTimer);
    store.commitTimer = setTimeout(WBE.commit, 450);
  };

  /** Mudança no projeto. structural = re-renderizar o formulário do editor. */
  WBE.changed = function (opts) {
    opts = opts || {};
    if (opts.immediate) WBE.commit(); else WBE.commitSoon();
    emit(opts);
  };

  WBE.undo = function () {
    WBE.commit();
    if (!store.undo.length) return;
    store.redo.push(store.last);
    store.last = store.undo.pop();
    store.project = WBE.normalize(JSON.parse(store.last));
    WBE.saveLocal();
    emit({ structural: true });
  };
  WBE.redo = function () {
    if (!store.redo.length) return;
    store.undo.push(store.last);
    store.last = store.redo.pop();
    store.project = WBE.normalize(JSON.parse(store.last));
    WBE.saveLocal();
    emit({ structural: true });
  };
  WBE.canUndo = () => store.undo.length > 0 || WBE.snapshot() !== store.last;
  WBE.canRedo = () => store.redo.length > 0;

  WBE.onChange = (fn) => store.listeners.push(fn);
  function emit(opts) { store.listeners.forEach((fn) => fn(opts || {})); }

  /* ---------- Armazenamento local (autosave) ---------- */
  WBE.saveLocal = function () {
    try { localStorage.setItem(LS_PROJECT, WBE.snapshot()); } catch (e) { /* cota cheia ou modo privado */ }
  };
  WBE.loadLocal = function () {
    try {
      const s = localStorage.getItem(LS_PROJECT);
      return s ? JSON.parse(s) : null;
    } catch (e) { return null; }
  };

  /** Valida um JSON de projeto carregado de arquivo. */
  WBE.parseProjectFile = function (text) {
    const obj = JSON.parse(text);
    if (!obj || typeof obj !== 'object' || (obj.app && obj.app !== WBE.APP_ID) || !obj.election) {
      throw new Error('invalid');
    }
    return obj;
  };
})(window);
