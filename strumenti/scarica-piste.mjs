// Prende piste, impianti e statistiche da OpenSkiMap e scrive piste/<id>.json e zone.js.
// Uso: scaricare in una cartella ski_areas, runs e lifts (.geojson) da https://tiles.openskimap.org/geojson/
//      poi: node strumenti/scarica-piste.mjs <cartella>
// I file originali pesano circa 1 GB: basta rifarlo una volta a stagione.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
await import('../logica.js'); await import('../dati.js');
const { metri, metriDaLinea } = globalThis.LOGICA, { LOCALITA } = globalThis.DATI;
const da = process.argv[2], radice = new URL('..', import.meta.url).pathname;
if (!da) { console.error('Manca la cartella con i file .geojson'); process.exit(1); }

// Comprensori OpenStreetMap che formano ogni località; il primo dà sito e skirama.
const AREE = {
  montepora: ['way/1360310702'], presolana: ['relation/9421735'], colere: ['relation/19433085'], spiazzi: ['way/1359316356'], lizzola: ['way/1358867540'],
  foppolo: ['relation/9442251'], piazzatorre: ['relation/9425791'], bobbio: ['way/1121252796'], borno: ['relation/4002607'], maniva: ['relation/9415296'],
  tonale: ['way/542235880'], aprica: ['way/540663720'], valmalenco: ['relation/5563712'], madesimo: ['relation/3498299'], bormio: ['way/621268191'],
  santacaterina: ['way/540665061'], livigno: ['way/540676705'], campiglio: ['way/540714397', 'way/540714398', 'way/540714830'], paganella: ['way/336236243'],
  domobianca: ['relation/3973699'], mera: ['way/1227290040'], monterosa: ['relation/12402754', 'way/542222459', 'way/542222461', 'way/45409595'],
  cervinia: ['way/540681046', 'relation/19220067'], chamois: ['way/134469057'], pila: ['relation/3545279'], courmayeur: ['way/447819146'], lathuile: ['relation/5752851'],
  vialattea: ['way/45438174', 'way/45438173', 'way/45438175', 'way/49393402', 'way/645407475'],
};
const SITI = { cervinia: 'https://www.cervinia.it/' };

const semplifica = c => { // Douglas-Peucker, 3 metri di tolleranza
  if (c.length < 3) return c;
  let k = 0, m = 0;
  for (let i = 1; i < c.length - 1; i++) { const d = metriDaLinea([c[0], c.at(-1)], { lat: c[i][0], lon: c[i][1] }); if (d > m) { m = d; k = i; } }
  return m <= 3 ? [c[0], c.at(-1)] : [...semplifica(c.slice(0, k + 1)).slice(0, -1), ...semplifica(c.slice(k))];
};
// Chilometri di piste facili, medie e difficili; quelle senza difficoltà indicata restano fuori.
const difficolta = piste => [['novice', 'easy'], ['intermediate'], ['advanced', 'expert']].map(d => Math.round(piste.filter(p => d.includes(p.d)).reduce((s, p) => s + p.c.reduce((a, q, i) => i ? a + metri({ lat: p.c[i - 1][0], lon: p.c[i - 1][1] }, { lat: q[0], lon: q[1] }) : 0, 0), 0) / 100) / 10);
const aree = JSON.parse(fs.readFileSync(path.join(da, 'ski_areas.geojson'))).features;
const diArea = new Map(), out = {}, zone = {};
for (const l of LOCALITA) {
  out[l.id] = { aggiornato: new Date().toISOString().slice(0, 10), piste: [], impianti: [] };
  AREE[l.id].forEach((osm, i) => {
    const a = aree.find(f => f.properties.sources.some(s => s.type === 'openstreetmap' && s.id === osm));
    if (!a) throw new Error(`${l.id}: comprensorio ${osm} non trovato`);
    diArea.set(a.properties.id, l.id);
    if (i) return;
    const sk = a.properties.sources.find(s => s.type === 'skimap.org');
    zone[l.id] = { km: 0, impianti: 0, quote: [Infinity, -Infinity], sito: SITI[l.id] || a.properties.websites?.[0], skimap: sk && `https://skimap.org/skiareas/view/${sk.id}` };
  });
}
const leggi = async (nome, f) => {
  for await (const r of readline.createInterface({ input: fs.createReadStream(path.join(da, nome)) })) {
    if (!r.includes('"iso3166_1Alpha2":"IT"') && !r.includes('"iso3166_1Alpha2": "IT"')) continue;
    const x = JSON.parse(r.replace(/,\s*$/, '')), g = x.geometry, p = x.properties;
    if (p.status && p.status !== 'operating') continue;
    const linee = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    for (const id of new Set(p.skiAreas.map(a => diArea.get(a.properties.id)).filter(Boolean))) for (const c of linee) f(id, p, c);
  }
};
const compatta = c => semplifica(c.map(([lon, lat]) => [+lat.toFixed(5), +lon.toFixed(5)]));
await leggi('runs.geojson', (id, p, c) => {
  if (!p.uses.includes('downhill')) return;
  const fuori = p.difficulty === 'freeride' || p.grooming === 'backcountry', z = zone[id];
  out[id].piste.push({ n: p.name || (p.ref ? 'Pista ' + p.ref : ''), d: fuori ? 'freeride' : p.difficulty || '', c: compatta(c) });
  // Le piste a cavallo del confine si vedono, ma non contano nei chilometri del lato italiano.
  if (fuori || p.places.some(x => x.iso3166_1Alpha2 !== 'IT')) return;
  for (let i = 0; i < c.length; i++) {
    if (i) z.km += metri({ lat: c[i - 1][1], lon: c[i - 1][0] }, { lat: c[i][1], lon: c[i][0] }) / 1000;
    if (c[i][2] != null) z.quote = [Math.min(z.quote[0], c[i][2]), Math.max(z.quote[1], c[i][2])];
  }
});
await leggi('lifts.geojson', (id, p, c) => { out[id].impianti.push({ n: p.name || '', t: p.liftType, c: compatta(c) }); zone[id].impianti++; });
for (const l of LOCALITA) {
  const z = zone[l.id]; z.diff = difficolta(out[l.id].piste); z.km = Math.round(z.km); z.quote = z.quote.map(Math.round);
  fs.writeFileSync(path.join(radice, 'piste', l.id + '.json'), JSON.stringify(out[l.id]));
  console.log(l.id, z.km + ' km', z.impianti + ' impianti', z.quote.join('-'), out[l.id].piste.filter(p => p.n).length + '/' + out[l.id].piste.length + ' con nome', z.sito || '-', z.skimap || '-');
}
fs.writeFileSync(path.join(radice, 'zone.js'), '// Generato da strumenti/scarica-piste.mjs\nglobalThis.ZONE = ' + JSON.stringify(zone, null, 1) + ';\n');
