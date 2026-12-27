// Gite organizzate da sci club, CAI e pullman turistici con partenza da Bergamo, Milano e dintorni.
// Trascritte il 27/12/2026 dalle pagine in "fonte". Le date passate spariscono da sole dall'elenco.
// viaggio e skipass: euro per adulto; tutto: quota che comprende entrambi. Se manca un prezzo, la fonte non lo dice.
// date: più uscite vendute insieme (corsi). fine: ultimo giorno di una gita di più giorni. per: località di dati.js, se c'è.
(() => {
  const CLUB = {
    caibg: { nome: 'CAI Bergamo', da: ['bergamo'], soci: 'Solo soci CAI', partenze: 'Bergamo, via Daste e Spalenga (angolo via Gleno)', contatto: 'scialpino@caibergamo.it · 351 848 3705', fonte: 'https://www.caibergamo.it/sezione-bergamo-antonio-locatelli/commissione-sci-alpino-discesa-snowboard' },
    caitreviglio: { nome: 'CAI Treviglio', da: ['bergamo'], soci: 'Corso per soci CAI', partenze: 'Treviglio, parcheggio della piscina Quadri', fonte: 'https://www.caitreviglio.it/attivita/attivita-invernale/sci-alpino-e-snowboard' },
    alaska: { nome: 'Sci Club Alaska', da: ['milano'], partenze: 'Milano: Maciachini 5:50 · viale Certosa 6:00 · Lotto 6:10', contatto: '02 8130572 · 02 8910866, feriali 18–22', nota: 'Si prenota al telefono. Chi disdice paga metà del viaggio.', fonte: 'https://www.sciclub.net/gite-giornaliere/' },
    poliuisp: { nome: 'Poliuisp10', da: ['milano'], soci: 'Tessera UISP 20 €', partenze: 'San Donato 5:10 · Milano: Corvetto 5:25 · Loreto 5:40 · Maciachini 5:50 · piazzale ai Laghi 6:05', contatto: 'info@poliuisp.it · 331 1141077', nota: 'Con la tessera da 10 € la gita costa 4 € in più. Skipass scontato a parte.', fonte: 'https://www.enipolosociale.com/a-s-d-poliuisp10-sci-club-programma-2026-27/' },
    delta: { nome: 'Deltamilano', da: ['milano'], partenze: 'Cinisello Balsamo 5:45 · Milano, via Appennini 92 6:00 · Arluno, pensilina autostrada 6:15', contatto: 'info@deltamilano.it · 346 0546754', nota: 'Quota da registrati: prima ci si iscrive sul sito.', fonte: 'https://deltamilano.it/Uscitegiornaliere.html' },
    arluno: { nome: 'Sci Club Arluno', da: ['milano'], partenze: 'Cornaredo · Rho · Pregnana · Vanzago · Arluno, secondo le iscrizioni', nota: 'Per una sola gita: 2 € in più sul pullman e 3–5 € sullo skipass.', fonte: 'https://www.sciclubarluno.it/2024/08/20/gite-giornaliere-inverno-20234-2025/' },
    caimi: { nome: 'CAI Milano', da: ['milano'], soci: 'Solo soci CAI', partenze: 'Milano', fonte: 'https://www.caimilano.org/sci-discesa/corsi-e-gite-per-sci-snowboard-stagione-2026-2027/34254/' },
    caivimercate: { nome: 'CAI Vimercate', da: ['milano'], soci: 'Solo soci CAI', partenze: 'Vimercate', contatto: 'caivimercate1946@gmail.com · 039 6854119', fonte: 'https://www.caivimercate.it/sci-di-discesasnowboard-3/' },
    laneve: { nome: 'Sci Club La Neve', da: ['milano'], soci: 'Tessera e assicurazione obbligatorie', partenze: 'Verano Brianza', contatto: 'info@sciclublaneve.it · Rossini Sport 0362 900912', fonte: 'https://sciclublaneve.it/' },
    hs: { nome: 'Holy Snow Riders', da: ['milano'], partenze: 'Legnano · Magenta · Novara Ovest', nota: 'Comprende colazione, skipass e aperitivo. Con la tessera del gruppo 5 € in meno.', fonte: 'https://www.hsriders.it/eventi/' },
    scig: { nome: 'SCI.G. Milano', da: ['milano'], partenze: 'Viaggio e prezzi nella scheda della gita', nota: 'Gruppo sci LGBTQIA+, aperto a chiunque.', fonte: 'https://www.scig.it/' },
    tanglang: { nome: 'Tanglang Viaggi', bus: true, da: ['milano', 'bergamo'], partenze: 'Saronno e Varedo 6:00 · Milano Lambrate 6:35 · Agrate 7:00 · Trezzo 7:15 · Bergamo, via Spino 7:30', fonte: 'https://www.tanglangviaggi.it/ponte-di-legno/' },
    snowave: { nome: 'Snowave', bus: true, da: ['milano'], partenze: 'Milano: Lambrate · Loreto · Lotto', nota: 'Date prese dai risultati di ricerca, non dal sito: confermale prima di contarci.', fonte: 'https://www.snowave.it/tour/snow-shuttle/' },
  };
  const BG = 'https://www.caibergamo.it/commissione-sci-alpino-discesa-snowboard/', MI = 'https://www.caimilano.org/sci-discesa/';
  const GITE = [];
  const metti = (club, righe) => { for (const [data, meta, per, x = {}] of righe) GITE.push({ club, data: `${data < '09' ? 2027 : 2026}-${data}`, meta, per, ...x }); };

  metti('caibg', [
    ['01-09', 'Corso di sci al Tonale', 'tonale', { date: ['01-16', '01-23', '01-30', '02-06'], viaggio: 265, tipo: 'corso', nota: 'Quota per 5 sabati di lezione e pullman, skipass a parte (43 € al giorno). Il 27 dicembre c\'era già la lista d\'attesa. Chi accompagna senza lezioni: 170 €.', fonte: BG + 'corso-sci-2027-passo-tonale' }],
    ['02-13', 'Obereggen', null, { viaggio: 38, skipass: 69, nota: 'Partenza 5:30. Iscrizioni online dal 1° all\'11 febbraio.', fonte: BG + 'gita-obereggen-2027' }],
    ['02-20', 'Pila', 'pila', { viaggio: 38, skipass: 45.5, nota: 'Partenza 5:30. Iscrizioni online dall\'8 al 18 febbraio.', fonte: BG + 'gita-pila-2027' }],
    ['02-26', 'Val di Fassa: San Pellegrino, Sellaronda, Carezza', null, { fine: '02-28', viaggio: 380, nota: 'Due notti in mezza pensione; skipass a parte (67, 83 e 75 €). Iscrizioni dall\'11 gennaio.', fonte: BG + 'gita-val-fassa-supertour-2027' }],
    ['03-06', 'Gressoney', 'monterosa', { viaggio: 38, skipass: 64, nota: 'Partenza 5:30. Iscrizioni online dal 22 febbraio al 4 marzo.', fonte: BG + 'gita-gressoney-2027' }],
    ['03-13', 'Aprica in notturna', 'aprica', { viaggio: 25, skipass: 21, nota: 'Partenza 16:30, impianti 19:30–23. Iscrizioni online dal 1° all\'11 marzo.', fonte: BG + 'gita-ad-aprica-by-night-sci-notturno-2027' }],
    ['03-20', 'La Thuile', 'lathuile', { viaggio: 38, skipass: 40, nota: 'Partenza 5:00. Iscrizioni online dall\'8 al 18 marzo.', fonte: BG + 'gita-thuile-2027' }],
    ['04-03', 'Corvatsch (Svizzera)', null, { viaggio: 38, skipass: 48, nota: 'Partenza 5:30. Iscrizioni online dal 22 marzo al 1° aprile.', fonte: BG + 'gita-corvatsch-2027' }],
  ]);
  metti('caitreviglio', [['01-17', 'Corso di sci e snowboard al Tonale', 'tonale', { date: ['01-24', '01-31'], tipo: 'corso', nota: 'Tre domeniche, 9 ore di lezione. Prezzo e posti in sede.', fonte: 'https://www.caitreviglio.it/news/corso-sci-e-snowboard-2027' }]]);
  const PIU = 'https://www.sciclub.net/gite-di-piu-giorni/';
  metti('alaska', [
    ['01-10', 'Sestriere', 'vialattea', { viaggio: 37, skipass: 38 }], ['01-16', 'Monginevro (Francia)', null, { viaggio: 37, skipass: 38 }],
    ['01-21', 'Pinzolo e Madonna di Campiglio', 'campiglio', { fine: '01-24', viaggio: 360, nota: 'Pullman, tre mezze pensioni e trasferimenti alle piste; skipass a parte. Partenza da Lotto alle 14. Saldo entro il 12 gennaio.', fonte: PIU }],
    ['01-23', 'Courmayeur', 'courmayeur', { viaggio: 38, skipass: 50 }], ['01-24', 'Champorcher', null, { viaggio: 35, skipass: 30 }], ['01-30', 'Tonale', 'tonale', { viaggio: 36, skipass: 47 }],
    ['02-06', 'Pila', 'pila', { viaggio: 35, skipass: 50 }], ['02-07', 'La Thuile', 'lathuile', { viaggio: 38, skipass: 47 }],
    ['02-11', 'Carnevale a San Martino di Castrozza', null, { fine: '02-14', nota: 'Da 190 € con mezzi propri, anche in pullman. Mezza pensione e trasferimenti alle piste. Saldo entro il 2 febbraio.', fonte: PIU }],
    ['02-20', 'Bardonecchia', null, { viaggio: 37, skipass: 38 }], ['02-21', 'Pila', 'pila', { viaggio: 35, skipass: 50 }], ['02-27', 'Pila', 'pila', { viaggio: 35, skipass: 50 }],
    ['03-06', 'Monginevro (Francia)', null, { viaggio: 37, skipass: 38 }], ['03-07', 'Bardonecchia', null, { viaggio: 37, skipass: 35 }], ['03-13', 'Tonale', 'tonale', { viaggio: 36, skipass: 47 }],
    ['03-20', 'La Thuile', 'lathuile', { viaggio: 38, skipass: 45 }], ['03-21', 'Sestriere', 'vialattea', { viaggio: 38, skipass: 42 }],
    ['04-03', 'Gressoney', 'monterosa', { viaggio: 35, skipass: 45 }], ['04-11', 'Courmayeur, festa della neve', 'courmayeur', { viaggio: 38, skipass: 47 }],
    ['04-17', 'Corvatsch (Svizzera), sci e grigliata', null, { viaggio: 40, skipass: 60, nota: 'Con la grigliata 130 € in tutto.' }], ['04-25', 'Cervinia', 'cervinia', { viaggio: 36, skipass: 57 }],
  ]);
  const VC = 'Val Cenis (Francia)', SC = 'Serre Chevalier (Francia)', LT = 'La Thuile', p39 = { viaggio: 39 }, p36 = { viaggio: 36 };
  metti('poliuisp', [
    ['01-02', 'Epifania in Val Cenis (Francia)', null, { fine: '01-05', tutto: 495, nota: 'Pullman, tre mezze pensioni, un pranzo e skipass di 4 giorni.' }],
    ['01-09', VC, null, p39], ['01-10', VC, null, p39], ['01-16', LT, 'lathuile', p39], ['01-17', LT, 'lathuile', p39],
    ['01-23', 'Lenzerheide (Svizzera)', null, p36], ['01-24', 'Lenzerheide (Svizzera)', null, p36], ['01-30', 'Aletsch (Svizzera)', null, p36], ['01-31', 'Aletsch (Svizzera)', null, p36],
    ['02-06', SC, null, p39], ['02-07', SC, null, p39],
    ['02-13', 'Carnevale al Corvatsch (Svizzera)', null, { fine: '02-14', viaggio: 215, nota: 'Una notte a Piuro con cena tipica; skipass a parte, 53 € al giorno.' }],
    ['02-20', LT, 'lathuile', p39], ['02-21', LT, 'lathuile', p39], ['02-27', VC, null, p39], ['02-28', VC, null, p39],
    ['03-06', SC, null, p39], ['03-07', SC, null, p39], ['03-13', LT, 'lathuile', p39], ['03-14', LT, 'lathuile', p39],
    ['03-20', 'Orelle – Val Thorens (Francia)', null, p39], ['03-21', 'Orelle – Val Thorens (Francia)', null, p39],
    ['04-03', VC, null, { fine: '04-04', tutto: 270, nota: 'Pullman, una notte, cena tipica e skipass di 2 giorni.' }], ['04-11', 'Courmayeur, ski party', 'courmayeur', p39],
  ]);
  metti('delta', [
    ['01-10', 'Gressoney', 'monterosa', { tutto: 84 }], ['01-16', 'Monginevro (Francia)', null, { tutto: 77 }], ['01-24', 'Champorcher', null, { tutto: 65 }], ['01-31', 'Sestriere', 'vialattea', { tutto: 88 }],
    ['02-07', 'Claviere', 'vialattea', { tutto: 88 }], ['02-21', 'Pila', 'pila', { tutto: 84 }], ['02-28', 'Monginevro (Francia)', null, { tutto: 84 }], ['03-07', 'Sestriere', 'vialattea', { tutto: 88 }],
    ['03-21', 'Cervinia', 'cervinia', { tutto: 91 }], ['04-03', 'La Thuile', 'lathuile', { tutto: 84, nota: 'Il sito dice 3 aprile, il volantino 7: chiedi conferma.' }], ['04-11', 'Courmayeur', 'courmayeur', { tutto: 80 }],
  ]);
  const a28 = { viaggio: 28.5 }, a29 = { viaggio: 29 }, a30 = { viaggio: 30 }, CR = 'Crévacol, Saint-Rhémy', CM = 'Chiesa in Valmalenco';
  metti('arluno', [
    ['01-16', 'Claviere', 'vialattea', a30], ['01-23', 'Antagnod', null, a28], ['01-30', 'Antagnod', null, a28], ['01-30', 'Claviere', 'vialattea', a30],
    ['02-06', 'Antagnod', null, a28], ['02-07', 'Champorcher', null, a28], ['02-20', 'Champorcher', null, a28], ['02-20', CM, 'valmalenco', a28], ['02-21', 'Champorcher', null, a28], ['02-28', CR, null, a29],
    ['03-06', 'Champorcher', null, a28], ['03-06', CM, 'valmalenco', a28], ['03-07', CR, null, a29], ['03-20', 'Champorcher', null, a28], ['03-20', CM, 'valmalenco', a28], ['03-21', CR, null, a29],
  ]);
  const we = 'Fine settimana per chi scia già da solo. Viaggio e prezzo da chiedere.', princ = 'Cinque uscite per principianti adulti con maestro. Prezzo sul sito.';
  metti('caimi', [
    ['01-09', 'Tonale', 'tonale', { fine: '01-10', nota: we }], ['01-16', 'Tonale', 'tonale', { fine: '01-17', nota: we }], ['01-30', 'Gressoney', 'monterosa', { fine: '01-31', nota: we }],
    ['02-13', CM, 'valmalenco', { fine: '02-14', nota: we }], ['02-27', 'Gressoney', 'monterosa', { fine: '02-28', nota: we }], ['03-13', 'Courmayeur', 'courmayeur', { fine: '03-14', nota: we }],
    ['03-26', 'Stubai (Austria)', null, { fine: '03-30', nota: 'Viaggio e prezzo da chiedere.' }], ['04-16', 'Les Deux Alpes (Francia)', null, { fine: '04-19', nota: 'Viaggio e prezzo da chiedere.' }], ['04-23', 'Val Senales', null, { fine: '04-26', nota: 'Viaggio e prezzo da chiedere.' }],
    ['01-23', 'Corso adulti e gite al Tonale', 'tonale', { date: ['02-06', '02-20', '02-27', '03-06'], tipo: 'corso', nota: 'Cinque sabati, pullman e skipass compresi, anche senza maestro. Prezzo sul sito.', fonte: 'https://www.caimilano.org/pr-sci-discesa/corsi/corso-di-sci-adulti-5-uscite-gite-2027/34820/' }],
    ['01-10', 'Corso principianti a San Domenico di Varzo', null, { date: ['01-24', '02-07', '02-21', '03-07'], tipo: 'corso', nota: princ }],
    ['01-16', 'Corso principianti a Champorcher', null, { date: ['01-30', '02-13', '02-27', '03-13'], tipo: 'corso', nota: princ }],
    ['01-17', 'Corso principianti ad Antagnod', null, { date: ['01-31', '02-28', '03-14', '03-21'], tipo: 'corso', nota: princ }],
  ]);
  metti('caivimercate', [['01-23', 'Corso di sci e snowboard al Tonale', 'tonale', { date: ['01-30', '02-06', '02-13'], tutto: 380, tipo: 'corso', nota: 'Quattro sabati: lezioni, pullman e skipass compresi. Ragazzi 340 €, nati dal 2019 200 €. Iscrizioni entro il 15 gennaio.' }]]);
  metti('laneve', [['01-15', 'Dolomiti: Obereggen, Plan de Corones, Maranza', null, { fine: '01-17', viaggio: 250, nota: 'Pullman e hotel, skipass a parte. Iscrizioni in negozio martedì e venerdì, caparra 50 €.' }]]);
  metti('hs', [['01-10', 'Sestriere', 'vialattea', { tutto: 95 }]]);
  metti('scig', [
    ['01-15', 'Laax (Svizzera)', null, { fine: '01-17' }], ['01-28', 'San Cassiano, Alta Badia', null, { fine: '01-31' }], ['02-11', 'Saint-Gervais e Megève (Francia)', null, { fine: '02-14' }],
    ['02-26', 'Livigno', 'livigno', { fine: '02-28' }], ['03-05', 'Bormio', 'bormio', { fine: '03-07' }], ['03-19', 'Cervinia', 'cervinia', { fine: '03-21' }],
  ]);
  const TL = { viaggio: 49, nota: 'Bambini 3–10 anni 35 €. Skipass da comprare online.' };
  metti('tanglang', [['01-17', 'Ponte di Legno', 'tonale', TL], ['01-30', 'Ponte di Legno', 'tonale', TL], ['02-07', 'Ponte di Legno', 'tonale', TL]]);
  const DA = { nota: 'Da 49 € andata e ritorno, skipass a parte.' };
  metti('snowave', [['01-16', 'Alpe di Mera', 'mera', DA], ['01-30', 'Monginevro (Francia)', null, DA], ['02-13', 'Chamois', 'chamois', DA], ['02-27', 'La Thuile', 'lathuile', DA]]);

  for (const g of GITE) {
    const anno = g.data.slice(0, 5);
    if (g.fine) g.fine = anno + g.fine;
    g.date = [g.data, ...(g.date || []).map(d => anno + d)];
    g.tipo ||= g.fine ? 'piugiorni' : 'giornata';
    g.fonte ||= CLUB[g.club].fonte;
  }
  // Non hanno un calendario leggibile, oppure il corso è chiuso: vale la pena guardarli o telefonare.
  const ALTRI = [
    { nome: 'CM Montagna', testo: 'Catalogo di viaggi in pullman di più giorni', fonte: 'https://www.cm-montagna.it/wp-content/uploads/2021/05/CATALOGO-2026-2027.pdf' },
    { nome: 'SCAM', testo: 'Corso ai Piani di Bobbio, quattro sabati dal 16 gennaio, 320 €: iscrizioni chiuse il 18 dicembre', fonte: 'https://www.sciscam.it/cms/scuola-sci' },
    { nome: 'CAI Treviglio', testo: 'Gite con bus e skipass compresi: date in sede', fonte: 'https://www.caitreviglio.it/attivita/attivita-invernale/sci-alpino-e-snowboard' },
  ];
  globalThis.GITE = { CLUB, GITE, ALTRI };
})();
