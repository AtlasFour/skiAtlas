(() => {
  const { metri, Tracciatore, Fusore, daCsv, gpx, filtra } = LOGICA, { LOCALITA, SERVIZI, CITTA, AGGIORNATI } = DATI;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = u => /^https?:\/\//.test(u || '') ? esc(u) : '#';
  const num = (n, d = 0) => n.toLocaleString('it-IT', { maximumFractionDigits: d });
  const kmh = v => num(v * 3.6), ore = s => `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
  for (const l of LOCALITA) Object.assign(l, globalThis.ZONE?.[l.id]);
  const prezzo = l => !l.prezzo ? 'prezzo da verificare' : l.prezzo[0] === l.prezzo[1] ? `${num(l.prezzo[0], 1)} €` : `${num(l.prezzo[0], 1)}–${num(l.prezzo[1], 1)} €`;
  const link = (u, t) => `<a href="${url(u)}" target="_blank" rel="noopener">${t}</a>`;

  // Nell'app Android registra un servizio nativo, anche a schermo spento; nel browser il GPS del browser.
  const NATIVA = !!globalThis.Capacitor?.isNativePlatform?.();
  const nativo = (metodo, dati = {}) => Capacitor.nativePromise('Registratore', metodo, dati);

  // ---- Viste
  let mappa, vista = 'dove';
  const vai = v => {
    vista = v;
    for (const b of document.querySelectorAll('nav button')) { const si = b.dataset.v === v; $('v-' + b.dataset.v).hidden = !si; si ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }
    if (v === 'mappa') { creaMappa(); mappa.invalidateSize(); }
    if (v === 'giornate') mostraGiornate();
  };
  document.querySelector('nav').onclick = e => { const b = e.target.closest('button'); if (b) vai(b.dataset.v); };

  // ---- Elenco
  const leggiFiltri = () => ({ testo: $('f-testo').value, partenza: $('f-partenza').value, tetto: +$('f-tetto').value || null, ordine: $('f-ordine').value, servizio: $('f-servizio').checked });
  const elenco = () => {
    const f = leggiFiltri(), r = filtra(LOCALITA, SERVIZI, f, CITTA);
    localStorage.partenza = f.partenza;
    $('conta').textContent = r.length ? `${r.length} località. Skipass giornaliero adulto; distanza in linea d'aria da ${CITTA[f.partenza].nome}.` : 'Nessuna località con questi filtri: prova ad alzare il tetto di spesa.';
    $('lista').innerHTML = r.map(l => {
      const s = [...new Set(SERVIZI.filter(s => s.per.includes(l.id) && s.da.includes(f.partenza)).map(s => s.nome))];
      return `<li><button data-id="${l.id}"><b>${esc(l.nome)}</b><span class="prezzo">${prezzo(l)}</span><span class="piccolo">${esc(l.zona)}</span><span class="piccolo" style="text-align:right">${num(metri(CITTA[f.partenza], l) / 1000)} km${l.km ? ` · ${num(l.km)} km di piste` : ''}</span>${s.length ? `<span class="mezzi">${esc(s.join(' · '))}</span>` : ''}</button></li>`;
    }).join('');
  };
  if (CITTA[localStorage.partenza]) $('f-partenza').value = localStorage.partenza;
  $('filtri').oninput = elenco;
  $('lista').onclick = e => { const b = e.target.closest('button'); if (b) scheda(b.dataset.id); };
  $('nota-dati').textContent = `Prezzi e servizi raccolti il ${AGGIORNATI} da siti ufficiali e giornali: cambiano spesso, controlla sempre la fonte prima di partire.`;

  // ---- Scheda di una località
  const scheda = id => {
    const l = LOCALITA.find(x => x.id === id), da = $('f-partenza').value;
    const serv = SERVIZI.filter(s => s.per.includes(id)).sort((a, b) => b.da.includes(da) - a.da.includes(da));
    $('scheda-c').innerHTML = `
      <div class="testa"><div><h2>${esc(l.nome)}</h2><span class="piccolo">${esc(l.zona)}</span></div><button data-a="chiudi">Chiudi</button></div>
      <p class="costo">${prezzo(l)}</p><p class="piccolo">${l.prezzo ? 'Skipass giornaliero adulto 2026/27. ' : 'Non ho trovato il prezzo 2026/27. '}${esc(l.nota)} ${l.fonte ? link(l.fonte, 'Fonte') : ''}</p>
      ${l.km ? `<p>${num(l.km)} km di piste${l.impianti ? `, ${l.impianti} impianti` : ''}${l.quote ? `, da ${num(l.quote[0])} a ${num(l.quote[1])} m` : ''}. <span class="piccolo">Misurati su OpenStreetMap, possono differire dal dato ufficiale.</span></p>` : ''}
      <div class="riga"><button class="primario" data-a="piste" data-id="${id}">Piste sulla mappa</button></div>
      <p>${[l.skimap && link(l.skimap, 'Skirama illustrati'), l.sito && link(l.sito, 'Sito ufficiale'), link(`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(CITTA[da].nome)}&destination=${l.lat},${l.lon}`, 'Strada in auto')].filter(Boolean).join(' · ')}</p>
      <h3>Senza auto</h3>${serv.map(s => `<div class="servizio"><div class="testa"><b>${esc(s.nome)}</b><b>${esc(s.prezzo)}</b></div>
        <p>${esc(s.come)} ${s.skipass ? '<b>Skipass incluso.</b>' : ''}</p><p class="piccolo">${esc(s.giorni)}<br>${esc(s.partenze)}<br>${esc(s.chi)} · ${link(s.fonte, 'Orari e prenotazione')}</p></div>`).join('') || '<p>Non ho trovato servizi da Bergamo o Milano.</p>'}
      <h3>Neve e meteo</h3><div id="meteo" class="piccolo">Carico le previsioni…</div>
      <p class="piccolo">In pista servono casco e assicurazione di responsabilità civile: se non ce l'hai, si compra con lo skipass.</p>`;
    $('scheda').showModal(); $('scheda').scrollTop = 0; meteo(l);
  };
  const meteo = async l => {
    const box = $('meteo');
    try {
      const alta = l.quote ? `&elevation=${Math.round((l.quote[0] + l.quote[1]) / 2)}` : '';
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l.lat}&longitude=${l.lon}${alta}&daily=temperature_2m_min,temperature_2m_max,snowfall_sum,wind_gusts_10m_max&hourly=snow_depth&forecast_days=4&timezone=Europe%2FRome`);
      if (!r.ok) throw 0;
      const j = await r.json(), d = j.daily, neve = j.hourly?.snow_depth?.[new Date().getHours()];
      box.className = '';
      box.innerHTML = `<div class="meteo">${d.time.map((g, i) => `<div>${new Date(g + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' })}<b>${num(d.temperature_2m_min[i])}/${num(d.temperature_2m_max[i])}°</b>neve ${num(d.snowfall_sum[i], 1)} cm<br>raffiche ${num(d.wind_gusts_10m_max[i])}</div>`).join('')}</div>
        <p class="piccolo">${neve != null ? `Neve al suolo stimata dal modello: ${num(neve * 100)} cm (non è il bollettino della stazione). ` : ''}Raffiche in km/h. ${link('https://open-meteo.com/', 'Open-Meteo')}</p>`;
    } catch { box.textContent = 'Previsioni non disponibili: controlla la connessione.'; }
  };
  $('scheda').onclick = e => {
    if (e.target === $('scheda')) return $('scheda').close();
    const b = e.target.closest('[data-a]'); if (!b) return;
    $('scheda').close();
    if (b.dataset.a === 'piste') { vai('mappa'); mostraPiste(b.dataset.id, true); }
  };

  // ---- Mappa
  const COL = { novice: '#2e9e4f', easy: '#1f6fd6', intermediate: '#d3222a', advanced: '#111', expert: '#111', freeride: '#e08a00' };
  const DIFF = { novice: 'campo scuola', easy: 'facile', intermediate: 'media', advanced: 'difficile', expert: 'molto difficile', freeride: 'fuoripista' };
  let io, cerchio, scia, strato, aperta = null, correnti = [], segui = true;
  const creaMappa = () => {
    if (mappa) return;
    mappa = L.map('mappa', { zoomControl: false, preferCanvas: true }).setView([45.95, 9.6], 8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, maxNativeZoom: 18, crossOrigin: true, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://openskimap.org">OpenSkiMap</a>' }).addTo(mappa);
    for (const l of LOCALITA) {
      const t = l.prezzo ? `${num(l.prezzo[1])} €` : '?';
      L.marker([l.lat, l.lon], { title: `${l.nome}, ${prezzo(l)}`, icon: L.divIcon({ className: 'segna', html: t, iconSize: [48, 26] }) }).on('click', () => scheda(l.id)).addTo(mappa);
    }
    scia = L.layerGroup().addTo(mappa);
    mappa.on('dragstart', () => { segui = false; });
    // A zoom alto le etichette dei prezzi coprirebbero le piste.
    mappa.on('zoomend', () => { mappa.getPane('markerPane').style.display = mappa.getZoom() >= 13 ? 'none' : ''; });
  };
  const caricaPiste = async id => { const r = await fetch(`piste/${id}.json`); if (!r.ok) throw new Error('piste'); return r.json(); };
  const mostraPiste = async (id, centra) => {
    creaMappa();
    let j;
    try { j = await caricaPiste(id); } catch { avviso('Non riesco a caricare le piste: riprova con la connessione.'); return []; }
    if (aperta !== id) {
      strato?.remove(); strato = L.featureGroup();
      for (const p of j.impianti) L.polyline(p.c, { color: '#444', weight: 2, dashArray: '6 5' }).bindPopup(`${esc(p.n || 'Impianto')}<br>impianto di risalita`).addTo(strato);
      for (const p of j.piste) L.polyline(p.c, { color: COL[p.d] || '#7a4fb0', weight: 4, opacity: .85 }).bindPopup(`<b>${esc(p.n || 'Pista senza nome')}</b><br>${DIFF[p.d] || 'difficoltà non indicata'}`).addTo(strato);
      strato.addTo(mappa); aperta = id; correnti = j.piste;
    }
    if (centra) { segui = false; const b = strato.getBounds(); if (b.isValid()) mappa.fitBounds(b, { padding: [20, 20] }); }
    return j.piste;
  };
  const avviso = t => { $('avviso').textContent = t; };
  const mostraIo = p => {
    if (!mappa) return;
    const ll = [p.lat, p.lon];
    if (!io) { cerchio = L.circle(ll, { radius: p.acc, weight: 1, color: '#1c7fb0', fillOpacity: .12 }).addTo(mappa); io = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#1c7fb0', fillOpacity: 1 }).addTo(mappa); }
    io.setLatLng(ll); cerchio.setLatLng(ll).setRadius(p.acc); io.bringToFront();
    if (segui && vista === 'mappa') mappa.setView(ll, Math.max(mappa.getZoom(), 15), { animate: false });
  };
  $('b-dove').onclick = () => {
    segui = true;
    if (attiva?.tr.ultimo) return mostraIo(attiva.tr.ultimo);
    if (!navigator.geolocation) return avviso('Questo browser non dà la posizione.');
    avviso('Cerco la posizione…');
    navigator.geolocation.getCurrentPosition(g => { avviso(''); mostraIo(punto(g)); }, errGps, { enableHighAccuracy: true, timeout: 20000 });
  };

  // ---- Archivio sul telefono: una riga per giornata, punti salvati a blocchi
  const db = new Promise((ok, ko) => {
    const r = indexedDB.open('skiatlas', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('giornate', { keyPath: 'id' }); r.result.createObjectStore('blocchi', { keyPath: ['id', 'n'] }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
  const op = async (nome, modo, f) => { const t = (await db).transaction(nome, modo), r = f(t.objectStore(nome)); return new Promise((ok, ko) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error); }); };
  const intervallo = id => IDBKeyRange.bound([id, 0], [id, Infinity]);
  const puntiDi = async id => (await op('blocchi', 'readonly', s => s.getAll(intervallo(id)))).flatMap(b => b.punti);

  // ---- Tracciatore
  let attiva = null, blocco = null, primaPos = null;
  // Android dà la quota sull'ellissoide, sulle Alpi circa 50 m sopra quella vera; la correzione a mano prevale.
  const correzione = () => localStorage.quota != null ? +localStorage.quota : /Android/.test(navigator.userAgent) ? -50 : 0;
  const punto = g => { const c = g.coords; return { t: g.timestamp, lat: c.latitude, lon: c.longitude, alt: c.altitude == null ? null : c.altitude + correzione(), acc: c.accuracy, vel: c.speed != null && c.speed >= 0 ? c.speed : null }; };
  const errGps = e => avviso(e.code === 1 ? 'Permesso di posizione negato: attivalo nelle impostazioni del browser per questo sito.' : 'Segnale GPS assente: resta all\'aperto, riprovo da solo.');
  const tieniAcceso = async () => { if (NATIVA) return; try { if (attiva && document.visibilityState === 'visible') blocco = await navigator.wakeLock.request('screen'); } catch { avviso('Il telefono non mi lascia tenere acceso lo schermo: disattiva il blocco automatico.'); } };
  document.addEventListener('visibilitychange', () => { if (!attiva) return; if (document.visibilityState !== 'visible') return salva(); tieniAcceso(); if (NATIVA) giro(); });
  addEventListener('pagehide', () => { if (attiva) salva(); });

  const salva = () => {
    const a = attiva, da = a.salvati, punti = a.tr.punti.slice(da);
    if (!punti.length) return Promise.resolve();
    a.salvati += punti.length;
    return op('blocchi', 'readwrite', s => { s.put({ id: a.id, n: da, punti }); }).catch(() => { a.salvati = da; avviso('Non riesco a salvare: memoria del telefono piena?'); });
  };
  const disegnaScia = (tr, dal = 0) => {
    // Un solo ridisegno per tratto: punto per punto, dopo ore in tasca, costerebbe secondi.
    let nuovi = [];
    const posa = () => {
      if (!nuovi.length) return;
      if (tr.linea) tr.linea.setLatLngs([...tr.linea.getLatLngs(), ...nuovi]);
      else tr.linea = L.polyline(nuovi, { color: '#c0128f', weight: 4 }).addTo(scia);
      nuovi = [];
    };
    for (let i = Math.max(1, dal); i < tr.punti.length; i++) {
      const p = tr.punti[i], q = tr.punti[i - 1];
      if (p.salto) { posa(); tr.linea = null; continue; }
      if (!tr.linea && !nuovi.length) nuovi.push([q.lat, q.lon]);
      nuovi.push([p.lat, p.lon]);
    }
    posa();
  };
  const trovaZona = async (p, a = attiva) => {
    const l = LOCALITA.map(l => [metri(l, p), l]).sort((a, b) => a[0] - b[0])[0];
    if (l[0] > l[1].raggio + 4000) return;
    a.luogo = l[1].nome; a.zona = l[1].id;
    await op('giornate', 'readwrite', s => { s.put(riga(a)); });
    a.tr.piste = await mostraPiste(l[1].id);
  };
  const riga = (a, fine = null) => ({ id: a.id, luogo: a.luogo, zona: a.zona, corr: a.corr || 0, fine, riepilogo: a.tr.riepilogo() });
  const suPosizione = g => {
    const a = attiva, p = punto(g); if (!a) return;
    const prima = a.tr.punti.length;
    if (!a.tr.aggiungi(p)) { if (p.acc > 60) avviso(`Segnale debole (±${num(p.acc)} m): aspetto che migliori.`); return; }
    avviso(''); if (!a.zona && !primaPos) { primaPos = p; trovaZona(p).catch(() => {}); }
    mostraIo(p); disegnaScia(a.tr, prima); numeri();
    if (a.tr.punti.length - a.salvati >= 5) salva();
  };
  // Rilegge dal file del registratore i punti arrivati dopo l'ultima volta (anche ore, se il telefono era in tasca).
  const leggiNativi = async a => {
    const nuovi = [];
    for (;;) {
      const r = await nativo('leggi', { id: String(a.id), pos: a.pos || 0 });
      if (r.errore) avviso(r.errore);
      if (!r.righe) break;
      a.pos = r.pos; a.fusore ||= new Fusore();
      for (const p of daCsv(r.righe)) { const q = a.fusore.quota(p); nuovi.push({ t: p.t, lat: p.lat, lon: p.lon, alt: q == null ? null : q + (a.corr || 0), acc: p.acc, vel: p.vel }); }
    }
    return nuovi;
  };
  const accoda = async a => {
    const nuovi = await leggiNativi(a), prima = a.tr.punti.length;
    let ok = false;
    for (const p of nuovi) {
      if (!a.zona && !a.cercata && p.acc <= 60) { a.cercata = true; await trovaZona(p, a).catch(() => {}); }
      ok = a.tr.aggiungi(p) || ok;
    }
    if (!ok) { const u = nuovi.at(-1); if (u?.acc > 60) avviso(`Segnale debole (±${num(u.acc)} m): aspetto che migliori.`); return; }
    if (a !== attiva) return;
    avviso(''); disegnaScia(a.tr, prima); mostraIo(a.tr.ultimo); numeri();
    if (a.tr.punti.length - a.salvati >= 5) await salva();
  };
  let inGiro = null;
  const giro = () => inGiro ||= (async () => { if (attiva) await accoda(attiva); })().catch(e => avviso(e.message)).finally(() => { inGiro = null; });

  const numeri = () => {
    const t = attiva.tr, r = t.riepilogo();
    $('l-vel').textContent = kmh(t.vel); $('l-max').textContent = kmh(r.vmax) + ' km/h';
    $('l-quota').textContent = t.quota == null ? '–' : num(t.quota) + ' m';
    $('l-disc').textContent = r.discese; $('l-disl').textContent = num(r.dislivello) + ' m'; $('l-dist').textContent = num(r.dist / 1000, 1) + ' km';
    $('l-pista').innerHTML = t.pista && t.fase !== 'su' ? `<span class="pallino" style="background:${COL[t.pista.d] || '#7a4fb0'}"></span>${esc(t.pista.n || 'Pista senza nome')}` : '';
    $('t-riga').textContent = `${r.discese} discese · ${num(r.dislivello)} m · max ${kmh(r.vmax)} km/h`;
  };
  const avvia = async ripresa => {
    if (!NATIVA && !navigator.geolocation) return avviso('Questo browser non dà la posizione.');
    creaMappa(); scia.clearLayers(); primaPos = null; segui = true;
    if (ripresa) {
      const punti = await puntiDi(ripresa.id); let piste = [];
      if (ripresa.zona) piste = await mostraPiste(ripresa.zona);
      attiva = { id: ripresa.id, luogo: ripresa.luogo, zona: ripresa.zona, corr: ripresa.corr, tr: Tracciatore.daPunti(punti, piste) };
      attiva.salvati = attiva.tr.punti.length;
      // I blocchi nuovi partono dal numero di punti già in archivio, così non sovrascrivono i vecchi.
      if (attiva.salvati !== punti.length) { attiva.tr.punti = punti; attiva.salvati = punti.length; }
      disegnaScia(attiva.tr);
    } else {
      attiva = { id: Date.now(), luogo: 'Giornata sulla neve', zona: null, salvati: 0, tr: new Tracciatore() };
      try { await op('giornate', 'readwrite', s => { s.put(riga(attiva)); }); navigator.storage?.persist?.(); }
      catch { attiva = null; return avviso('Non riesco a salvare sul telefono (navigazione privata?).'); }
    }
    $('b-traccia').hidden = true; $('live').hidden = false; numeri(); mappa.invalidateSize();
    avviso('Cerco il segnale GPS…'); tieniAcceso();
    if (NATIVA) {
      const a = attiva;
      try { await nativo('avvia', { id: String(a.id) }); }
      catch (e) { attiva = null; if (a.tr.punti.length < 2) await cancella(a.id); $('b-traccia').hidden = false; $('live').hidden = true; return avviso(e.message); }
      $('l-spegni').hidden = false; await giro();
      a.watch = setInterval(() => { if (document.visibilityState === 'visible') giro(); }, 1000);
      return;
    }
    attiva.watch = navigator.geolocation.watchPosition(suPosizione, errGps, { enableHighAccuracy: true, maximumAge: 0 });
  };
  $('b-traccia').onclick = () => avvia();
  $('b-fine').onclick = async () => {
    if (!confirm('Terminare la giornata?')) return;
    const a = attiva;
    if (NATIVA) { clearInterval(a.watch); await inGiro; await nativo('ferma'); await new Promise(r => setTimeout(r, 300)); await giro(); $('l-spegni').hidden = true; }
    else navigator.geolocation.clearWatch(a.watch);
    await salva();
    if (a.salvati < a.tr.punti.length) return; attiva = null; blocco?.release(); blocco = null;
    if (a.tr.punti.length < 2) { await cancella(a.id); avviso('Nessun movimento registrato: giornata non salvata.'); }
    else { await op('giornate', 'readwrite', s => { s.put(riga(a, Date.now())); }); if (NATIVA) await nativo('elimina', { id: String(a.id) }); avviso(''); }
    $('b-traccia').hidden = false; $('live').hidden = true;
    if (a.tr.punti.length >= 2) vai('giornate');
  };
  $('l-quota').onclick = () => {
    const q = attiva?.tr.quota; if (q == null) return;
    const v = parseFloat(prompt('Che quota leggi sul cartello dell\'impianto? (metri)', Math.round(q)));
    if (!(v > 0 && v < 5000)) return;
    // Sposta tutta la giornata: altrimenti la correzione sembrerebbe una salita o una discesa.
    const d = v - q, t = attiva.tr; if (NATIVA) attiva.corr = (attiva.corr || 0) + d; else localStorage.quota = correzione() + d;
    for (const k of ['quota', 'qmax', 'qmin', 'hi', 'lo']) t[k] += d;
    if (t.corrente) t.corrente.da += d;
    for (const p of t.punti) if (p.alt != null) p.alt += d;
    const id = attiva.id; op('giornate', 'readwrite', s => { s.put(riga(attiva)); }); op('blocchi', 'readwrite', s => { s.delete(intervallo(id)); s.put({ id, n: 0, punti: t.punti }); }); attiva.salvati = t.punti.length;
    numeri();
  };

  // Schermo nero: su OLED consuma poco e i tocchi in tasca non fanno danni.
  let premuto, orologio;
  const ora = () => { $('t-ora').textContent = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
  $('b-tasca').onclick = () => { $('tasca').hidden = false; ora(); orologio = setInterval(ora, 10000); };
  $('b-sblocca').onpointerdown = e => { e.target.classList.add('preme'); premuto = setTimeout(() => { $('tasca').hidden = true; clearInterval(orologio); e.target.classList.remove('preme'); }, 1000); };
  $('b-sblocca').onpointerup = $('b-sblocca').onpointerleave = $('b-sblocca').onpointercancel = e => { clearTimeout(premuto); e.target.classList.remove('preme'); };
  $('b-sblocca').oncontextmenu = e => e.preventDefault();

  // ---- Giornate
  const cancella = async id => { await op('giornate', 'readwrite', s => { s.delete(id); }); await op('blocchi', 'readwrite', s => { s.delete(intervallo(id)); }); if (NATIVA) await nativo('elimina', { id: String(id) }).catch(() => {}); };
  const profilo = punti => {
    const q = punti.filter(p => p.alt != null); if (q.length < 2) return '';
    const passo = Math.ceil(q.length / 300), s = q.filter((_, i) => i % passo === 0), a = s.map(p => p.alt), min = Math.min(...a), max = Math.max(...a), t0 = s[0].t, dt = s.at(-1).t - t0 || 1;
    const xy = s.map(p => `${((p.t - t0) / dt * 300).toFixed(1)},${(85 - (p.alt - min) / (max - min || 1) * 80).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 300 90" preserveAspectRatio="none" role="img" aria-label="Profilo di quota, da ${num(min)} a ${num(max)} metri"><polygon points="0,90 ${xy} 300,90" fill="#cfe0e8"/><polyline points="${xy}" fill="none" stroke="#12384a" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const mostraGiornate = async () => {
    const g = (await op('giornate', 'readonly', s => s.getAll())).filter(x => x.fine).reverse();
    $('giornate').innerHTML = g.length ? g.map(x => { const r = x.riepilogo, p = Object.entries(r.piste).sort((a, b) => b[1] - a[1]);
      return `<article class="giornata" data-id="${x.id}"><h2>${esc(x.luogo)}</h2><span class="piccolo">${new Date(x.id).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${ore(r.durata)}</span>
        <dl>${[['Discese', r.discese], ['Dislivello', num(r.dislivello) + ' m'], ['Sciati', num(r.distScesa / 1000, 1) + ' km'], ['Massima', kmh(r.vmax) + ' km/h'], ['Quota max', r.qmax == null ? '–' : num(r.qmax) + ' m'], ['Totale', num(r.dist / 1000, 1) + ' km']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="prof"></div>${p.length ? `<p><b>Piste:</b> ${p.map(([n, k]) => esc(n) + (k > 1 ? ` ×${k}` : '')).join(', ')}</p>` : ''}
        <div class="riga"><button data-a="vedi">Sulla mappa</button><button data-a="gpx">Esporta GPX</button><button data-a="via" class="rosso">Elimina</button></div></article>`; }).join('')
      : '<p>Qui trovi discese, dislivello e piste di ogni uscita.</p><button class="primario" data-a="inizia">Vai alla mappa per iniziare</button>';
    for (const x of g) puntiDi(x.id).then(p => { const b = document.querySelector(`[data-id="${x.id}"] .prof`); if (b) b.innerHTML = profilo(p); });
  };
  $('giornate').onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'inizia') return vai('mappa');
    const id = +e.target.closest('article').dataset.id, x = await op('giornate', 'readonly', s => s.get(id));
    if (a === 'via') { if (confirm(`Eliminare la giornata a ${x.luogo}? Non si può recuperare.`)) { await cancella(id); mostraGiornate(); } return; }
    const punti = await puntiDi(id);
    if (a === 'gpx') {
      const nome = `skiatlas-${new Date(id).toISOString().slice(0, 10)}.gpx`;
      if (NATIVA) return nativo('condividi', { nome, testo: gpx(x.luogo, punti) }).catch(e => alert(e.message));
      const f = document.createElement('a'); f.href = URL.createObjectURL(new Blob([gpx(x.luogo, punti)], { type: 'application/gpx+xml' }));
      f.download = nome; f.click(); setTimeout(() => URL.revokeObjectURL(f.href), 10000);
    } else {
      if (attiva) return alert('Termina prima la giornata in corso.');
      vai('mappa'); if (x.zona) await mostraPiste(x.zona);
      scia.clearLayers(); segui = false; disegnaScia({ punti }); mappa.fitBounds(L.latLngBounds(punti.map(p => [p.lat, p.lon])), { padding: [20, 20] });
    }
  };

  if (NATIVA) $('b-tasca').hidden = true;
  elenco();
  // Se il telefono ha chiuso l'app a metà giornata, si riprende da dove si era.
  op('giornate', 'readonly', s => s.getAll()).then(async g => {
    const x = g.filter(x => !x.fine).pop(); if (!x) return;
    if (NATIVA && (await nativo('stato')).attivo === String(x.id)) { vai('mappa'); return avvia(x); }
    if (Date.now() - x.id < 12 * 3600e3 && confirm(`Riprendere la giornata iniziata alle ${new Date(x.id).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}?`)) { vai('mappa'); return avvia(x); }
    let punti = await puntiDi(x.id), piste = [];
    try { if (x.zona) piste = (await caricaPiste(x.zona)).piste; } catch { /* senza rete: niente nomi delle piste */ }
    const a = { ...x, salvati: punti.length, tr: Tracciatore.daPunti(punti, piste) };
    if (NATIVA) await accoda(a);
    punti = a.tr.punti;
    if (punti.length < 2) return cancella(x.id);
    await op('blocchi', 'readwrite', s => { s.delete(intervallo(x.id)); s.put({ id: x.id, n: 0, punti }); });
    await op('giornate', 'readwrite', s => { s.put(riga(a, punti.at(-1).t)); });
    if (NATIVA) await nativo('elimina', { id: String(x.id) });
  }).catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
