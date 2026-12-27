// Prezzi: giornaliero adulto 2026/27 in euro, [minimo, massimo]; raccolti il 27/12/2026 dalle pagine in "fonte".
// Se minimo e massimo coincidono, la fonte riporta una sola cifra. prezzo: null = non trovato.
// raggio: metri entro cui una giornata registrata appartiene alla località.
(() => {
  const DS = 'https://www.dovesciare.it/prezzi/skipass-', QB = 'https://www.quibrescia.it/turismo-3/2026/12/08/skipass-in-lombardia-quanto-costa-una-giornata-sulle-piste-livigno-e-la-piu-cara-nel-bresciano-maniva-e-borno-restano-piu-accessibili/854558/';
  const BT = 'https://www.bergamotomorrow.it/2026/12/03/sci-sulle-orobie-stagione-al-via-il-4-dicembre-skipass-fino-a-49-euro/', SI = 'https://www.skiinfo.it/news/skipass-2026-27-quanto-costa-sciare-nei-grandi-comprensori-italiani/';
  const LOCALITA = [
    { id: 'montepora', nome: 'Monte Pora', zona: 'Val Seriana (BG)', lat: 45.890, lon: 10.095, raggio: 4000, prezzo: [31, 44], nota: 'Notturna 18 €.', fonte: 'https://www.montepora.com/skipass/' },
    { id: 'presolana', nome: 'Presolana', zona: 'Val Seriana (BG)', lat: 45.927, lon: 10.095, raggio: 2500, prezzo: [32, 32], nota: 'Al 3 dicembre la data di apertura non era ancora annunciata: verifica prima di partire.', fonte: 'https://www.dovesciare.it/skipass-piu-economici' },
    { id: 'colere', nome: 'Colere', zona: 'Val di Scalve (BG)', lat: 45.970, lon: 10.060, raggio: 4000, prezzo: [38, 49], fonte: BT },
    { id: 'spiazzi', nome: 'Spiazzi di Gromo', zona: 'Val Seriana (BG)', lat: 45.955, lon: 9.965, raggio: 3000, prezzo: [35, 35], fonte: DS + 'spiazzi-di-gromo' },
    { id: 'lizzola', nome: 'Lizzola', zona: 'Val Seriana (BG)', lat: 46.020, lon: 10.030, raggio: 3500, prezzo: [30, 40], fonte: 'https://nuovalizzola.it/tariffe-skipass-lizzola/' },
    { id: 'foppolo', nome: 'Foppolo – Carona', zona: 'Val Brembana (BG)', lat: 46.040, lon: 9.765, raggio: 5000, prezzo: [33, 46], nota: 'Prezzi dinamici: prima compri, meno spendi.', fonte: DS + 'foppolo' },
    { id: 'piazzatorre', nome: 'Piazzatorre', zona: 'Val Brembana (BG)', lat: 45.985, lon: 9.705, raggio: 3500, prezzo: [20, 30], fonte: BT },
    { id: 'bobbio', nome: 'Piani di Bobbio – Valtorta', zona: 'Valsassina (LC/BG)', lat: 45.960, lon: 9.475, raggio: 4000, prezzo: [41, 49], nota: 'Online il giorno prima: 39 € o 47 €.', fonte: 'https://primalecco.it/attualita/bobbio-si-scia-dal-4-dicembre-lo-skipass-sale-ancora-il-giornaliero-arriva-a-49-euro/' },
    { id: 'borno', nome: 'Borno – Monte Altissimo', zona: 'Val Camonica (BS)', lat: 45.925, lon: 10.185, raggio: 4000, prezzo: [38, 38], fonte: QB },
    { id: 'maniva', nome: 'Maniva', zona: 'Val Trompia (BS)', lat: 45.830, lon: 10.400, raggio: 4000, prezzo: [40, 40], nota: 'Prezzo di alta stagione.', fonte: QB },
    { id: 'tonale', nome: 'Ponte di Legno – Tonale', zona: 'Val Camonica (BS/TN)', lat: 46.255, lon: 10.560, raggio: 8000, prezzo: [52, 70], nota: 'Prezzo pieno 26 dic–10 gen e 6–28 feb.', fonte: 'https://www.skimania.it/pontedilegno-tonale-nuovi-prezzi-skipass-2026-27-70-euro-il-giornaliero-in-alta-stagione/' },
    { id: 'aprica', nome: 'Aprica', zona: 'Valtellina (SO)', lat: 46.145, lon: 10.150, raggio: 5000, prezzo: [59, 59], fonte: QB },
    { id: 'valmalenco', nome: 'Valmalenco – Alpe Palù', zona: 'Valtellina (SO)', lat: 46.290, lon: 9.860, raggio: 5000, prezzo: [45, 58], fonte: DS + 'chiesa-valmalenco' },
    { id: 'madesimo', nome: 'Madesimo', zona: 'Valchiavenna (SO)', lat: 46.435, lon: 9.365, raggio: 5000, prezzo: [41, 59], fonte: 'https://my-think.it/stagione-sci-2026-2027-lombardia-aperture-prezzi-skipass/' },
    { id: 'bormio', nome: 'Bormio', zona: 'Alta Valtellina (SO)', lat: 46.445, lon: 10.375, raggio: 5000, prezzo: [40, 65], fonte: DS + 'bormio' },
    { id: 'santacaterina', nome: 'Santa Caterina Valfurva', zona: 'Alta Valtellina (SO)', lat: 46.400, lon: 10.490, raggio: 4500, prezzo: [40, 65], fonte: DS + 'santa-caterina-valfurva' },
    { id: 'livigno', nome: 'Livigno', zona: 'Alta Valtellina (SO)', lat: 46.525, lon: 10.135, raggio: 9000, prezzo: [51.5, 74.5], nota: 'Tariffa del sabato: 61 €.', fonte: DS + 'livigno' },
    { id: 'campiglio', nome: 'Madonna di Campiglio – Folgarida', zona: 'Val Rendena (TN)', lat: 46.250, lon: 10.840, raggio: 10000, prezzo: [75, 89], nota: '89 € dal 28 dic al 6 gen e dal 7 al 20 feb.', fonte: 'https://www.scimarche.it/costo-skipass-madonna-di-campiglio-2026-2027-prezzi-giornaliero-e-offerte' },
    { id: 'paganella', nome: 'Paganella – Andalo', zona: 'Trentino (TN)', lat: 46.155, lon: 11.025, raggio: 5000, prezzo: [72, 78], nota: 'Le fonti non concordano sul prezzo di alta stagione: 72 o 78 €.', fonte: SI },
    { id: 'domobianca', nome: 'Domobianca', zona: "Val d'Ossola (VB)", lat: 46.115, lon: 8.225, raggio: 3500, prezzo: [45, 45], fonte: 'https://www.dovesciare.it/skipass-piu-economici' },
    { id: 'mera', nome: 'Alpe di Mera', zona: 'Valsesia (VC)', lat: 45.775, lon: 8.085, raggio: 3500, prezzo: null },
    { id: 'monterosa', nome: 'Monterosa Ski', zona: "Champoluc – Gressoney – Alagna (AO/VC)", lat: 45.850, lon: 7.820, raggio: 11000, prezzo: [40, 71], nota: 'Prezzi online; in cassa circa 5 € in più.', fonte: SI },
    { id: 'cervinia', nome: 'Cervinia – Valtournenche', zona: "Valle d'Aosta (AO)", lat: 45.925, lon: 7.660, raggio: 7000, prezzo: [64, 64], nota: 'Solo lato italiano; con Zermatt 88 €.', fonte: SI },
    { id: 'chamois', nome: 'Chamois', zona: "Valle d'Aosta (AO)", lat: 45.840, lon: 7.625, raggio: 2500, prezzo: null },
    { id: 'pila', nome: 'Pila', zona: "Valle d'Aosta (AO)", lat: 45.685, lon: 7.310, raggio: 5000, prezzo: [60, 60], fonte: DS + 'pila' },
    { id: 'courmayeur', nome: 'Courmayeur', zona: "Valle d'Aosta (AO)", lat: 45.785, lon: 6.930, raggio: 5000, prezzo: [75, 75], fonte: 'https://www.unagitafuoriporta.it/prezzi-skipass-quanto-costa-sciare-e-come-risparmiare/' },
    { id: 'lathuile', nome: 'La Thuile', zona: "Valle d'Aosta (AO)", lat: 45.695, lon: 6.920, raggio: 6000, prezzo: [61, 61], fonte: DS + 'la-thuile' },
    { id: 'vialattea', nome: 'Vialattea – Sestriere', zona: 'Alta Val Susa (TO)', lat: 44.945, lon: 6.840, raggio: 11000, prezzo: [52, 60], nota: 'Solo lato italiano, online; con Monginevro 69 €.', fonte: 'https://www.skimania.it/sestriere-skipass-2026-27-da-52-euro-quanto-costano-weekend-settimana-bianca-e-stagionale/' },
  ];

  // da: 'milano' e/o 'bergamo' (Bergamo comprende l'aeroporto di Orio). skipass: true se è nel prezzo.
  const TN = 'https://www.trenord.it/news/trenord-informa/comunicati-stampa/treni-della-neve-2027/';
  const ARR = 'https://bergamo.arriva.it/orari-invernali-2026-27/';
  const treno = (id, prezzo, giorni, come) => ({ nome: 'Treni della Neve', tipo: 'treno', chi: 'Trenord · Discovera · Snowit', da: ['milano', 'bergamo'], partenze: 'Stazioni Trenord della Lombardia; controlla coincidenze e orari dalla tua', per: [id], prezzo, giorni, come, skipass: true, fonte: TN });
  const linea = (per, nome, come) => ({ nome, tipo: 'linea', chi: 'Arriva Bergamo', da: ['bergamo'], partenze: 'Bergamo, con cambio', per, prezzo: 'Biglietto di linea', giorni: 'Orario invernale; controlla se la corsa c\'è nei festivi', come, skipass: false, fonte: ARR });
  const SERVIZI = [
    treno('bobbio', '68 €', 'Dal 27 dicembre', 'Treno fino a Lecco, navetta e skipass giornaliero.'),
    treno('aprica', '68 € (2 giorni 114 €)', 'Dal 27 dicembre', 'Treno fino a Tresenda-Aprica-Teglio, navetta e skipass.'),
    treno('valmalenco', '68 € (2 giorni 114 €)', 'Dal 27 dicembre', 'Treno fino a Sondrio, navetta e skipass.'),
    treno('madesimo', '66 €', 'Solo domenica', 'Treno fino a Chiavenna, navetta e skipass.'),
    { ...treno('domobianca', 'Prezzo da verificare', 'Verifica se la vendita è già aperta', 'Treno, navetta e skipass.'), da: ['milano'] },
    { nome: 'Bus della Neve', tipo: 'bus', chi: 'ITB Piani di Bobbio', da: ['milano'], partenze: 'Milano Lanza (Foro Bonaparte) 7:30 · Sesto San Giovanni FS 8:00. Rientro da Barzio 17:30', per: ['bobbio'], prezzo: '72 € con skipass (49 € con sola cabinovia)', giorni: 'Sabato e domenica', come: 'Bus fino alla cabinovia di Barzio. Bambini 0–12 anni 49 € con skipass.', skipass: true, fonte: 'https://pianidibobbio.com/it/prezzi-orari/bus-della-neve' },
    { nome: 'Snow Shuttle', tipo: 'bus', chi: 'Snowave', da: ['milano'], partenze: 'Lambrate M2 · Piazzale Loreto · Piazzale Lotto', per: ['cervinia', 'lathuile', 'vialattea', 'mera', 'chamois'], prezzo: 'da 49 € andata e ritorno', giorni: 'Date diverse per ogni meta: vedi calendario', come: 'Pullman in giornata, après-ski incluso. Skipass a parte, consegnato a bordo.', skipass: false, fonte: 'https://www.snowave.it/tour/snow-shuttle/' },
    { nome: 'Ski Bus Ponte di Legno', tipo: 'bus', chi: 'Tanglang Viaggi', da: ['milano', 'bergamo'], partenze: 'Saronno · Varedo · Milano Lambrate · Monza · Agrate · Trezzo · Bergamo', per: ['tonale'], prezzo: 'da 49 €', giorni: '17 e 30 gennaio, 7 febbraio 2027', come: 'Pullman in giornata. Skipass a parte.', skipass: false, fonte: 'https://www.tanglangviaggi.it/ponte-di-legno/' },
    { nome: 'FlySki Shuttle', tipo: 'bus', chi: 'FlySki', da: ['bergamo'], partenze: 'Aeroporto di Bergamo Orio al Serio', per: ['campiglio'], prezzo: '50 € a tratta', giorni: 'Sabato e domenica dal 19 dicembre a fine marzo, più il 6 gennaio', come: 'Navetta per Folgarida, Campiglio e Pinzolo. Pensata per chi si ferma più giorni.', skipass: false, fonte: 'https://www.flyskishuttle.com/en/' },
    { nome: 'Livigno Link', tipo: 'bus', chi: 'Livigno Link', da: ['milano'], partenze: 'Milano Centrale 9:20', per: ['livigno'], prezzo: 'Prezzo da verificare', giorni: 'Dal 1° dicembre 2026', come: 'Pullman diretto. Arriva tardi per sciare in giornata.', skipass: false, fonte: 'https://www.milanocittastato.it/news/i-nuovi-bus-della-neve-di-milano-tutte-le-corse-dellinverno-26-27/' },
    linea(['foppolo'], 'Linee B', 'Bus Bergamo–Piazza Brembana, poi B50d per Foppolo.'),
    linea(['spiazzi', 'lizzola'], 'Linee S60', 'Bus lungo la Val Seriana, poi S60c Gromo–Spiazzi oppure S60a Clusone–Valbondione–Lizzola.'),
    linea(['presolana', 'colere'], 'Linee S70', 'Bus Bergamo–Clusone, poi linea Clusone–Presolana–Colere–Schilpario.'),
  ];
  const CITTA = { bergamo: { nome: 'Bergamo', lat: 45.695, lon: 9.670 }, milano: { nome: 'Milano', lat: 45.464, lon: 9.190 } };
  globalThis.DATI = { LOCALITA, SERVIZI, CITTA, AGGIORNATI: '27 dicembre 2026' };
})();
