/* =========================================================================
 * templates.js — Os 3 modelos básicos (+ projeto em branco).
 * Os dados de exemplo são fictícios; os textos vêm do idioma ativo.
 * ========================================================================= */
(function (W) {
  'use strict';
  const WBE = (W.WBE = W.WBE || {});

  const C = (o) => WBE.newCandidate(o);

  WBE.TEMPLATES = ['first', 'runoff', 'projection', 'primary', 'legislative', 'referendum', 'blank'];

  WBE.makeTemplate = function (kind, lang) {
    const T = (k, v) => WBE.tc(lang, k, v);
    const p = WBE.blankProject();
    p.template = kind;
    const e = p.election;
    e.country = T('demo.country');
    e.previous = '2022';
    e.next = '2030';
    e.registered = '156454011';
    p.beforeAfter.office = T('demo.office');

    if (kind === 'first') {
      e.name = T('demo.title1');
      e.date = T('demo.date1');
      p.candidates = [
        C({ name: 'Helena Duarte', party: T('demo.partyBlue'), color: '#1f5fbf', runningMate: 'Paulo Arantes', votes: '48312557', elected: true }),
        C({ name: 'Marcos Vieira', party: T('demo.partyRed'), color: '#d02c2c', runningMate: 'Sofia Lemos', votes: '41007233' }),
        C({ name: 'Lúcia Fontes', party: T('demo.partyGreen'), color: '#2e9e4f', runningMate: 'Caio Nunes', votes: '9874101' }),
        C({ name: 'Rafael Moreau', party: T('demo.partyOrange'), color: '#f08a1c', runningMate: 'Beatriz Sá', votes: '4215670' }),
        C({ name: 'Irina Volkova', party: T('demo.partyPurple'), color: '#7a3e9d', runningMate: 'Tomás Rey', votes: '1903512' })
      ];
      p.rows = WBE.defaultRows(['nominee', 'party', 'runningMate', 'votes', 'pct']);
      p.totals.blank = '1964779';
      p.totals.null = '3487874';
      p.totals.showSummary = true;
      p.beforeAfter.enabled = true;
      p.beforeAfter.beforeName = 'Marcos Vieira';
      p.beforeAfter.beforeParty = T('demo.partyRed');
      p.beforeAfter.beforeColor = '#d02c2c';
      p.beforeAfter.afterName = 'Helena Duarte';
      p.beforeAfter.afterParty = T('demo.partyBlue');
      p.beforeAfter.afterColor = '#1f5fbf';
    } else if (kind === 'runoff') {
      e.name = T('demo.title2');
      e.rounds = 2;
      e.date = T('demo.date1');
      e.date2 = T('demo.date2');
      p.candidates = [
        C({ name: 'Helena Duarte', party: T('demo.partyBlue'), color: '#1f5fbf', runningMate: 'Paulo Arantes', votes: '48312557', votes2: '60345999', elected: true }),
        C({ name: 'Marcos Vieira', party: T('demo.partyRed'), color: '#d02c2c', runningMate: 'Sofia Lemos', votes: '41007233', votes2: '58206354' })
      ];
      p.rows = WBE.defaultRows(['nominee', 'party', 'runningMate', 'round1', 'round2']);
      p.totals.blank = '1964779'; p.totals.null = '3487874';
      p.totals.blank2 = '1769678'; p.totals.null2 = '3930765';
      p.beforeAfter.enabled = true;
      p.beforeAfter.beforeName = 'Marcos Vieira';
      p.beforeAfter.beforeParty = T('demo.partyRed');
      p.beforeAfter.beforeColor = '#d02c2c';
      p.beforeAfter.afterName = 'Helena Duarte';
      p.beforeAfter.afterParty = T('demo.partyBlue');
      p.beforeAfter.afterColor = '#1f5fbf';
    } else if (kind === 'projection') {
      e.name = T('demo.title3');
      e.date = T('demo.date1');
      e.registered = '';
      e.projection = {
        enabled: true, badge: '', source: T('demo.pollster'), fieldwork: T('demo.fieldwork'),
        sample: '2500', margin: T('demo.margin'), note: '', showNote: true
      };
      p.totals.autoPct = false;
      p.totals.decimals = 1;
      p.totals.showTurnout = false;
      p.candidates = [
        C({ name: 'Helena Duarte', party: T('demo.partyBlue'), color: '#1f5fbf', pct: '38.5', range: '36–41%' }),
        C({ name: 'Marcos Vieira', party: T('demo.partyRed'), color: '#d02c2c', pct: '34.1', range: '32–37%' }),
        C({ name: 'Lúcia Fontes', party: T('demo.partyGreen'), color: '#2e9e4f', pct: '12.0', range: '10–14%' }),
        C({ name: 'Rafael Moreau', party: T('demo.partyOrange'), color: '#f08a1c', pct: '6.4', range: '5–8%' })
      ];
      p.rows = WBE.defaultRows(['nominee', 'party', 'pct', 'range']);
      p.rows.find((r) => r.key === 'pct').label = T('row.pctProjected');
      p.beforeAfter.enabled = true;
      p.beforeAfter.beforeName = 'Marcos Vieira';
      p.beforeAfter.beforeParty = T('demo.partyRed');
      p.beforeAfter.beforeColor = '#d02c2c';
      p.beforeAfter.afterName = 'Helena Duarte';
      p.beforeAfter.afterParty = T('demo.partyBlue');
      p.beforeAfter.afterColor = '#1f5fbf';
    } else if (kind === 'primary') {
      /* Primárias — modelo inspirado em "2016 Republican Party presidential primaries" */
      const party = T('demo.partyBlue');
      e.name = T('demo.primaryTitle', { party });
      e.type = 'primary';
      e.date = T('demo.primaryDates');
      e.previous = '2024'; e.next = '2032';
      e.registered = '';
      e.votesFor = T('demo.delegatesTo', { n: WBE.fmtInt(2472, lang), party });
      e.neededVotes = T('demo.delegatesNeeded', { n: WBE.fmtInt(1237, lang) });
      p.style.perRow = 2;
      p.totals.showTurnout = false;
      p.totals.decimals = 1;
      p.candidates = [
        C({ name: 'Thomas Hale', homeState: 'Norvale', color: '#283681', delegates: '1402', contestsWon: '40', votes: '13870412', elected: true }),
        C({ name: 'Diana Cortez', homeState: 'Easthaven', color: '#d4aa00', delegates: '563', contestsWon: '12', votes: '7915330' }),
        C({ name: 'Victor Lang', homeState: 'Marisca', color: '#e01b22', delegates: '181', contestsWon: '3', votes: '3402118' }),
        C({ name: 'Ruth Okafor', homeState: 'Lorne', color: '#2fa84f', delegates: '157', contestsWon: '1', votes: '4377905' })
      ];
      p.candidates.forEach((c) => { c.party = party; });
      p.rows = WBE.defaultRows(['nominee', 'homeState', 'delegates', 'contestsWon', 'votes', 'pct']);
      Object.assign(p.beforeAfter, {
        enabled: true, beforeLabel: T('demo.prevNominee', { party }), afterLabel: T('demo.nomineeOf', { party }),
        beforeName: 'Paul Whitmore', beforeParty: party, beforeColor: '#3366cc',
        afterName: 'Thomas Hale', afterParty: party, afterColor: '#3366cc'
      });
    } else if (kind === 'legislative') {
      /* Parlamentar — modelo inspirado em "2023 Swiss federal election" */
      p.layout = 'parties';
      e.name = T('demo.legTitle');
      e.type = 'parliamentary';
      e.date = T('demo.date1');
      e.previous = '2022'; e.next = '2030';
      e.registered = '';
      p.totals.decimals = 2;
      const P = (name, color, leader, pct, seats, before) => WBE.newParty({ name, color, leader, pct, seats, before });
      p.chambers = [
        WBE.newChamber({
          name: T('demo.chamber1'), seats: '200', turnout: T('demo.legTurnout'),
          parties: [
            P(T('demo.partyBlue'), '#1f5fbf', 'Anna Reiter', '27.93', '62', '53'),
            P(T('demo.partyRed'), '#d02c2c', 'Lukas Brand & Mia Kofler', '18.27', '41', '39'),
            P(T('demo.partyYellow'), '#e0b000', 'Jonas Frei', '14.25', '28', '29'),
            P(T('demo.partyOrange'), '#f08a1c', 'Clara Huber', '14.06', '29', '28'),
            P(T('demo.partyGreen'), '#2e9e4f', 'Noah Weber', '9.78', '23', '28'),
            P(T('demo.partyTeal'), '#14a6a0', 'Lea Bauer', '7.55', '10', '16'),
            P(T('demo.partyPurple'), '#7a3e9d', 'Elias Roth', '1.95', '2', '3')
          ]
        }),
        WBE.newChamber({
          name: T('demo.chamber2'), seats: '46',
          cols: { leader: false, votes: false, pct: false, seats: true, change: true },
          parties: [
            P(T('demo.partyOrange'), '#f08a1c', '', '', '15', '13'),
            P(T('demo.partyYellow'), '#e0b000', '', '', '11', '12'),
            P(T('demo.partyRed'), '#d02c2c', '', '', '9', '9'),
            P(T('demo.partyBlue'), '#1f5fbf', '', '', '6', '6'),
            P(T('demo.partyGreen'), '#2e9e4f', '', '', '3', '5'),
            P(T('demo.partyTeal'), '#14a6a0', '', '', '2', '1')
          ]
        })
      ];
    } else if (kind === 'referendum') {
      /* Referendo — modelo inspirado em "2017 Catalan independence referendum" */
      p.layout = 'referendum';
      e.name = T('demo.refTitle');
      e.type = 'referendum';
      e.date = T('demo.date1');
      e.previous = ''; e.next = '';
      e.registered = '5312880';
      Object.assign(p.referendum, {
        question: T('demo.refQuestion'), invalid: '58977', showBar: true, showIcons: true, showMark: true,
        options: [
          WBE.newOption({ label: T('ref.yes'), color: '#4c9a2a', votes: '1987402' }),
          WBE.newOption({ label: T('ref.no'), color: '#d73333', votes: '203118' })
        ]
      });
    } else {
      e.name = T('demo.titleBlank');
      e.country = '';
      e.previous = '';
      e.next = '';
      e.registered = '';
      p.candidates = [
        C({ name: T('demo.candidate', { n: 1 }), party: T('demo.party', { n: 1 }), color: '#3366cc' }),
        C({ name: T('demo.candidate', { n: 2 }), party: T('demo.party', { n: 2 }), color: '#dd3333' })
      ];
      p.rows = WBE.defaultRows(['nominee', 'party', 'votes', 'pct']);
    }
    return p;
  };

  /**
   * Garante que o projeto tenha os dados mínimos do layout escolhido
   * (ex.: ao trocar para "referendo", cria Sim/Não; para "partidos", cria
   * uma câmara a partir dos candidatos existentes).
   */
  WBE.ensureLayoutData = function (p, lang) {
    const T = (k, v) => WBE.tc(lang, k, v);
    if (p.layout === 'parties' && !p.chambers.length) {
      p.chambers.push(WBE.newChamber({
        parties: p.candidates.length
          ? p.candidates.map((c) => WBE.newParty({ name: c.party || c.name, color: c.color, leader: c.party ? c.name : '', votes: c.votes, pct: c.pct, seats: c.seats, before: c.seatsBefore, change: c.seatChange }))
          : [WBE.newParty({ name: T('demo.party', { n: 1 }), color: '#3366cc' }), WBE.newParty({ name: T('demo.party', { n: 2 }), color: '#dd3333' })]
      }));
    }
    if (p.layout === 'referendum' && !p.referendum.options.length) {
      p.referendum.options.push(WBE.newOption({ label: T('ref.yes'), color: '#4c9a2a' }), WBE.newOption({ label: T('ref.no'), color: '#d73333' }));
    }
  };
  /** Layout sugerido para cada tipo de eleição. */
  WBE.LAYOUT_FOR_TYPE = { presidential: 'candidates', primary: 'candidates', parliamentary: 'parties', legislative: 'parties', referendum: 'referendum' };
})(window);
