// Prova su emulatore: registra con lo schermo acceso, poi spento, e controlla che non si perdano punti.
// Uso (con un emulatore avviato e l'app compilata): node strumenti/prova-android.mjs
import { execFileSync } from 'node:child_process';
import assert from 'node:assert';
import fs from 'node:fs';
const PKG = 'io.github.atlasfour.skiatlas', APK = new URL('../android/app/build/outputs/apk/debug/app-debug.apk', import.meta.url).pathname;
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1e8 });
const sh = c => adb('shell', c), dormi = ms => new Promise(r => setTimeout(r, ms));
const finche = async (cosa, f, sec = 60) => { for (let i = 0; i < sec; i++) { try { const v = await f(); if (v) return v; } catch { /* non ancora pronto */ } await dormi(1000); } throw new Error('Tempo scaduto: ' + cosa); };
const foto = n => fs.writeFileSync(n + '.png', execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }));

let ws, n = 0;
const collega = async () => {
  const pid = await finche('avvio app', () => sh(`pidof ${PKG}`).trim());
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const pag = await finche('pagina', async () => (await (await fetch('http://localhost:9333/json')).json()).find(p => p.url.startsWith('https://localhost')));
  ws = new WebSocket(pag.webSocketDebuggerUrl.replace(/ws:\/\/[^/]*/, 'ws://localhost:9333'));
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
};
const js = expression => new Promise((ok, ko) => {
  const id = ++n, f = e => { const m = JSON.parse(e.data); if (m.id !== id) return; ws.removeEventListener('message', f); m.result.exceptionDetails ? ko(new Error(JSON.stringify(m.result.exceptionDetails))) : ok(m.result.result.value); };
  ws.addEventListener('message', f); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
const righe = () => sh(`run-as ${PKG} sh -c 'cat files/giornate/*.csv'`).trim().split('\n').filter(Boolean);
const numeri = () => js(`[...document.querySelectorAll('#live dd')].map(x => x.textContent).join(' | ') + ' ' + document.getElementById('avviso').textContent`);

// Discesa simulata al Monte Pora: circa 11 m/s, 3 m di dislivello al secondo.
let passo = 0;
const muovi = async sec => { for (let i = 0; i < sec; i++, passo++) { adb('emu', 'geo', 'fix', '10.0950', (45.9000 - passo * 1e-4).toFixed(6), String(1850 - passo * 3), '10', '22'); adb('emu', 'sensor', 'set', 'pressure', (1013.25 * (1 - (1850 - passo * 3) / 44330) ** 5.255).toFixed(2)); await dormi(1000); } };

adb('install', '-r', '-g', APK);
sh('settings put secure location_mode 3'); sh('svc power stayon false'); sh('dumpsys battery unplug');
await muovi(2); passo = 0;
sh(`am start -W -n ${PKG}/.MainActivity`);
await collega();
await finche('interfaccia', () => js(`!!document.querySelector('#lista button')`)); await dormi(2000); foto('1-elenco');
// Avviso di aggiornamento: compare solo se la Release è più recente dell'app installata.
const { codice } = JSON.parse(await js(`Capacitor.nativePromise('Registratore', 'versione', {}).then(JSON.stringify)`)); assert(codice >= 1);
const finta = async n => { await js(`localStorage.nuovaQuando = Date.now(); localStorage.nuova = JSON.stringify({ tag_name: 'android-${n}', assets: [{ name: 'skiAtlas.apk', browser_download_url: 'https://github.com/AtlasFour/skiAtlas/releases/download/android-${n}/skiAtlas.apk' }] }); document.dispatchEvent(new Event('visibilitychange'))`); await dormi(1000); return js(`!document.getElementById('nuova').hidden`); };
assert.equal(await finta(codice - 1), false); assert.equal(await finta(codice), true); foto('1-aggiornamento');
await js(`document.getElementById('n-dopo').click()`); assert.equal(await finta(codice), false); assert.equal(await finta(codice + 1), true); console.log('avviso aggiornamento: ok, versione', codice);
await js(`delete localStorage.nuova; delete localStorage.nuovaDopo; document.getElementById('nuova').hidden = true`);

// Il tasto indietro ripercorre scheda, gite ed elenco; dall'elenco l'app va in secondo piano e resta viva.
const dove = () => js(`[...document.querySelectorAll('.vista')].find(x => !x.hidden).id + (document.getElementById('scheda').open ? '+scheda' : '')`);
const davanti = () => /mResumedActivity|topResumedActivity/.test(sh('dumpsys activity activities')) && sh('dumpsys activity activities').split('\n').some(r => /topResumedActivity|mResumedActivity/.test(r) && r.includes(PKG));
await js(`document.querySelector('nav [data-v=gite]').click()`); await dormi(1000); foto('1-gite');
await js(`document.querySelector('.gita button[data-id]').click()`); await finche('scheda', async () => await dove() === 'v-gite+scheda'); await dormi(1000); foto('1-scheda');
for (const atteso of ['v-gite', 'v-dove']) { sh('input keyevent KEYCODE_BACK'); await finche('indietro fino a ' + atteso, async () => await dove() === atteso, 10); assert(davanti(), 'app uscita troppo presto'); }
// Dalle piste di una località, indietro riporta alla mappa com'era.
await js(`document.querySelector('nav [data-v=mappa]').click()`); await dormi(1500); assert(await js(`document.getElementById('b-tutte').hidden`));
await js(`document.querySelector('.segna[title^=Aprica]').click()`); await dormi(500); await js(`document.querySelector('#scheda [data-a=piste]').click()`);
await finche('piste', () => js(`!document.getElementById('b-tutte').hidden`), 15); foto('1-piste');
for (const atteso of ['v-mappa+scheda', 'v-mappa']) { sh('input keyevent KEYCODE_BACK'); await finche('indietro fino a ' + atteso, async () => await dove() === atteso, 10); }
assert(await js(`document.getElementById('b-tutte').hidden`), 'la mappa non è tornata com\'era');
sh('input keyevent KEYCODE_BACK'); await finche('elenco', async () => await dove() === 'v-dove', 10);
const pid = sh(`pidof ${PKG}`).trim();
sh('input keyevent KEYCODE_BACK'); await finche('secondo piano', () => !davanti(), 10); assert.equal(sh(`pidof ${PKG}`).trim(), pid);
sh(`am start -W -n ${PKG}/.MainActivity`); await finche('ritorno', async () => davanti() && await dove() === 'v-dove'); console.log('tasto indietro: ok');
await js(`document.querySelector('nav [data-v=mappa]').click(); document.getElementById('b-traccia').click()`);
await finche('servizio attivo', () => sh(`dumpsys activity services ${PKG}`).includes('isForeground=true'));
await muovi(20);
const acceso = righe(); console.log('schermo acceso:', acceso.length, 'punti;', await numeri(), '\n ', acceso.at(-1)); foto('2-registra');
assert(acceso.length >= 8, 'pochi punti a schermo acceso');

sh('input keyevent KEYCODE_SLEEP'); await dormi(2000);
assert(/mWakefulness=(Asleep|Dozing)/.test(sh('dumpsys power')), 'schermo ancora acceso');
const prima = righe().length, T = 60; await muovi(T);
const spento = righe().length - prima; console.log('schermo spento:', spento, 'punti in', T, 'secondi');
assert(spento >= T / 3 * 0.7, 'punti persi a schermo spento'); assert(spento <= T / 3 * 1.5, 'troppi punti a schermo spento: la batteria ne risente');

sh('input keyevent KEYCODE_WAKEUP'); sh('wm dismiss-keyguard'); await dormi(4000);
console.log('riaccesa:', await numeri()); foto('3-riaccesa');
const q = righe().map(r => r.split(',')), giu = (q[0][6] - q.at(-1)[6]); console.log('barometro: scesi', giu, 'm');
assert(giu > 180, 'il barometro non segue la discesa');
assert(+await js(`parseInt(document.getElementById('l-disl').textContent)`) > 180, 'dislivello non aggiornato');

// L'app viene tolta dalle recenti: il servizio continua e la riapertura riprende da sola.
const compito = sh('am stack list').match(new RegExp(`taskId=(\\d+): ${PKG}`))?.[1]; assert(compito, 'attività non trovata');
sh(`am stack remove ${compito}`); await dormi(2000);
const p2 = righe().length; await muovi(20); console.log('app chiusa:', righe().length - p2, 'punti in 20 secondi'); assert(righe().length - p2 >= 4);
sh(`am start -W -n ${PKG}/.MainActivity`); await collega();
await finche('ripresa', () => js(`!document.getElementById('live').hidden && parseInt(document.getElementById('l-disl').textContent) > 150`));
const p3 = righe().length; await muovi(10); console.log('di nuovo in vista:', righe().length - p3, 'punti in 10 secondi'); assert(righe().length - p3 >= 6);
console.log('riaperta:', await numeri()); foto('4-riaperta');
await js(`window.confirm = () => true; document.getElementById('b-fine').click()`);
await finche('giornata salvata', () => js(`!!document.querySelector('.giornata svg')`)); foto('5-giornata');
console.log((await js(`document.querySelector('.giornata').innerText`)).replace(/\n+/g, ' '));
assert(!sh(`dumpsys activity services ${PKG}`).includes('isForeground=true'), 'servizio ancora attivo');
console.log('Prova Android superata'); process.exit(0);
