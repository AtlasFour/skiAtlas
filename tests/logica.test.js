const assert = require('assert'), fs = require('fs'), path = require('path');
require('../logica.js'); require('../dati.js'); require('../gite.js');
const { metri, metriDaLinea, vicina, daCsv, Fusore, Tracciatore, gpx, filtra, prossime, aggiornamento } = globalThis.LOGICA, D = globalThis.DATI;
const circa = (a, b, tol) => assert(Math.abs(a - b) <= tol, `${a} non è circa ${b}`);

circa(metri({ lat: 45, lon: 10 }, { lat: 46, lon: 10 }), 111195, 50);
circa(metriDaLinea([[46, 10], [46.01, 10]], { lat: 46.005, lon: 10.001 }), 77, 2);
assert.strictEqual(vicina([{ n: 'x', c: [[46, 10], [46.01, 10]] }], { lat: 46.005, lon: 10.01 }), null);

// Giornata simulata: 3 giri di seggiovia (400 m di dislivello) e discesa sulla pista, con rumore del GPS.
let seme = 7; const caso = () => ((seme = seme * 16807 % 2147483647) / 2147483647 - 0.5);
const pista = { n: 'Direttissima', c: [[46.02, 10], [46, 10]] };
const punti = []; let t = 1e12;
const tratto = (la0, la1, lon, q0, q1, sec, vel) => {
  for (let i = 0; i < sec; i++, t += 1000) { const k = i / sec;
    punti.push({ t, lat: la0 + (la1 - la0) * k + caso() * 4e-5, lon: lon + caso() * 4e-5, alt: q0 + (q1 - q0) * k + caso() * 10, acc: 8, vel }); }
};
for (let g = 0; g < 3; g++) { tratto(46, 46.02, 10.003, 1500, 1900, 500, 4.5); tratto(46.02, 46, 10, 1900, 1500, 180, 12.4); tratto(46, 46, 10, 1500, 1500, 120, 0); }
const tr = Tracciatore.daPunti(punti, [pista]), r = tr.riepilogo();
assert.strictEqual(r.discese, 3);
circa(r.dislivello, 1200, 60);
circa(r.dist, 6 * 2224, 700);
circa(r.distScesa, 6672, 250);
circa(r.vmax, 12.4, 0.1);
assert.deepStrictEqual(r.piste, { Direttissima: 3 });

// Un punto ogni 3 secondi, come con il telefono in tasca: stessi risultati.
// La seggiovia qui corre lungo la pista: il salto istantaneo tra le due, a 3 secondi, sembrerebbe un tratto sciato.
{ const vicini = punti.map(p => ({ ...p, lon: p.lon > 10.002 ? p.lon - 0.003 : p.lon })), y = Tracciatore.daPunti(vicini, [pista]).riepilogo();
  for (const o of [0, 1, 2]) { const x = Tracciatore.daPunti(vicini.filter((_, i) => i % 3 === o), [pista]).riepilogo();
    assert.strictEqual(x.discese, 3); circa(x.dislivello, y.dislivello, 40); circa(x.distScesa, y.distScesa, 250); circa(x.vmax, y.vmax, 0.2); assert.deepStrictEqual(x.piste, y.piste); } }

// Riaprire l'app a metà giornata deve ridare gli stessi numeri.
const r2 = Tracciatore.daPunti(tr.punti, [pista]).riepilogo();
assert.strictEqual(r2.discese, 3); circa(r2.dislivello, r.dislivello, 40); circa(r2.dist, r.dist, 60);

// Fermo al rifugio un'ora: il tremolio del GPS non deve fare chilometri né discese.
{ const f = new Tracciatore(); for (let i = 0; i < 3600; i++) f.aggiungi({ t: i * 1000, lat: 46 + caso() * 6e-5, lon: 10 + caso() * 6e-5, alt: 1800 + caso() * 16, acc: 15, vel: null });
  const x = f.riepilogo(); assert(x.dist < 50, x.dist); assert.strictEqual(x.discese, 0); }
// Salto del GPS, lettura di velocità impazzita, segnale perso.
{ const f = new Tracciatore(); const p = (s, lat, vel, acc = 5) => f.aggiungi({ t: s * 1000, lat, lon: 10, alt: 2000, acc, vel });
  p(0, 46, 10); p(1, 46.0001, 10); assert.strictEqual(p(2, 46.1, 10), false); p(3, 46.0003, 40); p(4, 46.0004, 10);
  circa(f.vmax, 10, 0.01); assert.strictEqual(p(5, 46.0005, 10, 200), false);
  const d = f.dist; p(400, 46.05, 10); assert.strictEqual(f.dist, d); assert(f.punti.at(-1).salto);
  const g = gpx('A & B', f.punti); assert.strictEqual(g.split('<trkseg>').length, 3); assert(g.includes('A &amp; B')); }

// Barometro: con il GPS che balla di ±30 m, la quota fusa resta stabile e le discese si contano giuste.
{ const f = new Fusore(), t = new Tracciatore(); let s = 0, vera = 0;
  for (let g = 0; g < 4; g++) for (const [n, d] of [[400, 1], [200, -2], [300, 0]]) for (let i = 0; i < n; i++, s++) { vera += d;
    const p = { t: s * 1000, lat: 46 + s * 3e-5, lon: 10, alt: 1500 + vera + caso() * 60, acc: 10, vel: 4, bar: 1420 + vera + caso() };
    t.aggiungi({ ...p, alt: f.quota(p) }); }
  const x = t.riepilogo(); assert.strictEqual(x.discese, 4); circa(x.dislivello, 1600, 50); circa(t.quota, 1500, 10); }
assert.deepStrictEqual(daCsv('5,46.1,10.2,1550.0,8.0,,1400.5,0\n6,46.1,10.2,,8.0,3.20,,1\n'), [
  { t: 5, lat: 46.1, lon: 10.2, alt: 1500, acc: 8, vel: null, bar: 1400.5 }, { t: 6, lat: 46.1, lon: 10.2, alt: null, acc: 8, vel: 3.2, bar: null }]);

// Dati coerenti
const ids = D.LOCALITA.map(l => l.id); assert.strictEqual(new Set(ids).size, ids.length);
for (const l of D.LOCALITA) {
  assert(l.lat > 44.5 && l.lat < 47 && l.lon > 6.5 && l.lon < 11.6, l.id);
  if (l.prezzo) { assert(l.prezzo[0] <= l.prezzo[1] && l.fonte, l.id); }
  const f = path.join(__dirname, '../piste', l.id + '.json');
  if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f)); assert(j.piste.length && j.impianti.length, l.id); }
}
for (const s of D.SERVIZI) { assert(s.fonte && s.da.length, s.nome); for (const x of s.per) assert(ids.includes(x), x); }
const f = filtra(D.LOCALITA, D.SERVIZI, { partenza: 'bergamo', servizio: true, tetto: 60, ordine: 'prezzo' }, D.CITTA);
assert(f.length && f.every(l => l.prezzo[1] <= 60));

// Gite: riferimenti validi, date vere, uscite in giornata nel fine settimana; quelle passate spariscono.
const { GITE, CLUB, ALTRI } = globalThis.GITE;
for (const g of GITE) {
  const chi = `${g.club} ${g.data} ${g.meta}`;
  assert(CLUB[g.club] && /^https:/.test(g.fonte), chi); assert(!g.per || ids.includes(g.per), chi);
  assert.deepStrictEqual([...g.date].sort(), g.date, chi); assert(!g.fine || g.fine > g.data, chi); assert(!(g.tutto && g.viaggio), chi);
  for (const d of g.date) { const x = new Date(d + 'T12:00Z'); assert.strictEqual(x.toISOString().slice(0, 10), d, chi); if (!g.fine) assert(x.getUTCDay() % 6 === 0, chi + ' non è sabato o domenica'); }
}
for (const a of ALTRI) assert(/^https:/.test(a.fonte), a.nome);
assert.strictEqual(new Set(GITE.map(g => [g.club, g.data, g.meta].join())).size, GITE.length);
const bg = prossime(GITE, CLUB, '2027-02-13', { partenza: 'bergamo' });
assert.strictEqual(bg[0].meta, 'Obereggen'); assert(bg.every(g => CLUB[g.club].da.includes('bergamo') && g.prossima >= '2027-02-13'));
assert.strictEqual(prossime(GITE, CLUB, '2027-01-25', { tipo: 'corso' }).find(g => g.club === 'caivimercate').prossima, '2027-01-30');
assert(prossime(GITE, CLUB, '2026-12-27', { aperte: true }).every(g => !g.club.startsWith('cai')));
assert.strictEqual(prossime(GITE, CLUB, '2027-06-01').length, 0);
{ const r = (n, u = 'https://github.com/AtlasFour/skiAtlas/releases/download/android-' + n + '/skiAtlas.apk') => ({ tag_name: 'android-' + n, assets: [{ name: 'skiAtlas.apk', browser_download_url: u }] });
  assert.strictEqual(aggiornamento(r(9), 10), null); assert.strictEqual(aggiornamento(r(10), 10).n, 10); assert.strictEqual(aggiornamento(r(10, 'https://altrove.it/x.apk'), 3), null);
  for (const x of [null, {}, { tag_name: 'v2', assets: [] }, { tag_name: 'android-99', assets: [] }]) assert.strictEqual(aggiornamento(x, 3), null); }
for (const id of ids) assert(fs.existsSync(path.join(__dirname, '../vedute', id + '.webp')), id);
console.log('Tutti i test passano');
