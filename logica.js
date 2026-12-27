// Calcoli puri (niente DOM): distanze, tracciatore GPS, riconoscimento piste, filtri, GPX.
(() => {
  const R = 6371000, rad = Math.PI / 180;
  const metri = (a, b) => {
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  // Distanza in metri di p dalla spezzata c = [[lat, lon], ...]
  const metriDaLinea = (c, p) => {
    const kx = R * rad * Math.cos(p.lat * rad), ky = R * rad;
    let min = Infinity;
    for (let i = 1; i < c.length; i++) {
      const ax = (c[i - 1][1] - p.lon) * kx, ay = (c[i - 1][0] - p.lat) * ky;
      const dx = (c[i][1] - p.lon) * kx - ax, dy = (c[i][0] - p.lat) * ky - ay;
      const l = dx * dx + dy * dy;
      const k = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
      min = Math.min(min, Math.hypot(ax + k * dx, ay + k * dy));
    }
    return min;
  };
  const vicina = (linee, p, max = 40) => {
    let best = null, d = max;
    for (const x of linee || []) {
      // Prima un controllo grezzo sul rettangolo: rileggendo ore di punti fa molta differenza.
      const r = x.r ||= [Math.min(...x.c.map(q => q[0])), Math.max(...x.c.map(q => q[0])), Math.min(...x.c.map(q => q[1])), Math.max(...x.c.map(q => q[1]))];
      if (p.lat < r[0] - .001 || p.lat > r[1] + .001 || p.lon < r[2] - .001 || p.lon > r[3] + .001) continue;
      const m = metriDaLinea(x.c, p); if (m < d) { d = m; best = x; }
    }
    return best;
  };

  const SOGLIA = 25;        // metri di quota per decidere che si è passati da salita a discesa
  const VMAX = 45;          // m/s: oltre è un salto del GPS
  const PAUSA = 60;         // secondi senza segnale: il tratto non viene contato
  const MIN_PISTA = 100;    // metri minimi per dire "ho fatto questa pista"

  // Punto: { t (ms), lat, lon, alt (m o null), acc (m), vel (m/s o null) }
  class Tracciatore {
    constructor(piste = []) {
      this.piste = piste; this.punti = []; this.dist = 0; this.distScesa = 0; this.vmax = 0; this.vel = 0;
      this.quota = null; this.qmax = null; this.qmin = null; this.discese = []; this.fase = null;
      this.pista = null; this.scarti = 0; this.moto = 0;
    }
    aggiungi(p) {
      if (!(p.acc <= 60)) return false;
      const u = this.ultimo, dt = u ? (p.t - u.t) / 1000 : 0;
      if (u && dt <= 0) return false;
      const buco = !u || dt > PAUSA;
      if (u && !buco && !p.salto && metri(u, p) / dt > VMAX && ++this.scarti < 4) return false;
      const salto = buco || !!p.salto || this.scarti >= 4;
      this.scarti = 0;
      if (salto) this.ancora = p;
      const d = metri(this.ancora, p), fermo = d < Math.max(5, Math.min(p.acc, 25) * 0.7);
      const v = salto ? 0 : p.vel ?? (fermo ? 0 : d / ((p.t - this.ancora.t) / 1000));
      // Vale il minore di due letture di fila: una sola lettura impazzita non fa record.
      if (!salto && p.acc <= 20 && v <= VMAX) this.vmax = Math.max(this.vmax, Math.min(v, this.vel));
      this.vel = Math.min(v, VMAX);
      this._quota(p, salto, dt);
      this.pista = vicina(this.piste, p);
      if (!fermo) {
        this.dist += d; this.moto += (p.t - this.ancora.t) / 1000;
        if (this.fase === 'giu') {
          this.corrente.dist += d;
          if (this.pista) { const m = this.corrente.piste, k = this.pista.n || 'Pista senza nome'; m[k] = (m[k] || 0) + d; }
        }
        this.ancora = p;
      }
      const s = this.punti[this.punti.length - 1];
      if (!s || salto || !fermo || p.t - s.t > 10000) this.punti.push({ ...p, salto: salto && !!s });
      this.ultimo = p;
      return true;
    }
    _quota(p, salto, dt) {
      if (p.alt == null) return;
      const q = this.quota = this.quota == null || salto ? p.alt : this.quota + (1 - 0.7 ** dt) * (p.alt - this.quota); // smorza in base al tempo, non al numero di punti
      this.qmax = Math.max(this.qmax ?? q, q); this.qmin = Math.min(this.qmin ?? q, q);
      if (salto) { this._chiudi(); this.fase = null; this.hi = this.lo = q; this.tHi = p.t; this.dHi = this.dist; return; }
      if (q >= this.hi) { this.hi = q; if (this.fase !== 'giu') { this.tHi = p.t; this.dHi = this.dist; } }
      if (q <= this.lo) { this.lo = q; if (this.fase === 'giu') { this.corrente.disl = this.corrente.da - q; this.corrente.t1 = p.t; } }
      if (this.fase !== 'giu' && this.hi - q >= SOGLIA) {
        this.fase = 'giu'; this.lo = q;
        this.corrente = { t0: this.tHi, t1: p.t, da: this.hi, disl: this.hi - q, dist: this.dist - this.dHi, piste: {} };
      } else if (this.fase !== 'su' && q - this.lo >= SOGLIA) {
        this._chiudi(); this.fase = 'su'; this.hi = q; this.tHi = p.t; this.dHi = this.dist;
      }
    }
    _chiudi() { if (this.corrente) this.discese.push(this.corrente); this.corrente = null; }
    riepilogo() {
      const disc = this.corrente ? [...this.discese, this.corrente] : this.discese;
      const piste = {};
      for (const x of disc) for (const [k, m] of Object.entries(x.piste)) if (m >= MIN_PISTA) piste[k] = (piste[k] || 0) + 1;
      const a = this.punti[0], b = this.ultimo;
      return {
        dist: this.dist, vmax: this.vmax, qmax: this.qmax, qmin: this.qmin, moto: this.moto,
        durata: a ? (b.t - a.t) / 1000 : 0, discese: disc.length,
        dislivello: disc.reduce((s, x) => s + x.disl, 0), distScesa: disc.reduce((s, x) => s + x.dist, 0), piste,
      };
    }
    static daPunti(punti, piste) { const t = new Tracciatore(piste); for (const p of punti) t.aggiungi(p); return t; }
  }

  // Righe scritte dal registratore Android: t,lat,lon,quota,precisione,velocità,barometro,mare
  const daCsv = testo => testo.split('\n').filter(Boolean).map(r => {
    const [t, lat, lon, alt, acc, vel, bar, mare] = r.split(',').map(x => x === '' ? null : +x);
    return { t, lat, lon, alt: alt == null ? null : mare ? alt : alt - 50, acc, vel, bar };
  });

  // Il barometro è preciso nei dislivelli ma non sa la quota assoluta; il GPS il contrario.
  // Lo scarto tra i due è una media lunga (15 minuti), che segue anche i cambi di tempo.
  class Fusore {
    constructor() { this.n = 0; this.scarto = 0; this.t = 0; }
    quota(p) {
      if (p.bar == null) return p.alt;
      if (p.alt != null && p.acc <= 60) { this.scarto += (p.alt - p.bar - this.scarto) * Math.max(1 / ++this.n, Math.min(1, (p.t - this.t) / 9e5)); this.t = p.t; }
      return this.n ? p.bar + this.scarto : null;
    }
  }

  const xml = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
  const gpx = (nome, punti) => {
    const seg = [[]];
    for (const p of punti) { if (p.salto) seg.push([]); seg[seg.length - 1].push(p); }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="skiAtlas" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${xml(nome)}</name>` +
      seg.map(s => '<trkseg>' + s.map(p => `<trkpt lat="${p.lat}" lon="${p.lon}">${p.alt == null ? '' : `<ele>${p.alt.toFixed(1)}</ele>`}<time>${new Date(p.t).toISOString()}</time></trkpt>`).join('') + '</trkseg>').join('') +
      '</trk></gpx>';
  };

  // f: { testo, partenza: 'milano'|'bergamo'|'', servizio: bool, tetto: number|null, ordine: 'prezzo'|'distanza'|'km' }
  const filtra = (loc, servizi, f, citta) => {
    const t = (f.testo || '').trim().toLowerCase();
    const out = loc.filter(l => {
      if (t && !`${l.nome} ${l.zona}`.toLowerCase().includes(t)) return false;
      if (f.tetto && !(l.prezzo && l.prezzo[1] <= f.tetto)) return false;
      if (f.servizio && !servizi.some(s => s.per.includes(l.id) && (!f.partenza || s.da.includes(f.partenza)))) return false;
      return true;
    });
    const base = citta[f.partenza || 'bergamo'];
    const chiave = { prezzo: l => l.prezzo ? l.prezzo[1] : Infinity, distanza: l => metri(base, l), km: l => -(l.km || 0) }[f.ordine || 'distanza'];
    return out.sort((a, b) => { const x = chiave(a), y = chiave(b); return x === y ? 0 : x < y ? -1 : 1; });
  };

  // Una riga per gita non ancora passata, con la prossima data utile; oggi e date sono testi AAAA-MM-GG.
  const prossime = (gite, club, oggi, f = {}) => gite
    .map(g => ({ ...g, prossima: g.date.find(d => d >= oggi) }))
    .filter(g => g.prossima && (!f.partenza || club[g.club].da.includes(f.partenza)) && (!f.tipo || g.tipo === f.tipo) && (!f.per || g.per === f.per) && !(f.aperte && /^(Solo|Corso per) soci/.test(club[g.club].soci || '')))
    .sort((a, b) => a.prossima < b.prossima ? -1 : a.prossima > b.prossima ? 1 : 0);

  // La Release "android-N" contiene l'app con versionCode N + 1. Rende il link all'APK se è più recente di quella installata.
  const aggiornamento = (release, codice) => {
    const n = +/^android-(\d+)$/.exec(release?.tag_name || '')?.[1], apk = release?.assets?.find(a => a.name.endsWith('.apk'))?.browser_download_url;
    return n + 1 > codice && apk?.startsWith('https://github.com/AtlasFour/skiAtlas/releases/download/') ? { n, apk } : null;
  };

  globalThis.LOGICA = { metri, metriDaLinea, vicina, daCsv, Fusore, Tracciatore, gpx, filtra, prossime, aggiornamento };
})();
