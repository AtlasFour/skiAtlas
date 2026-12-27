// Copia in www/ i soli file dell'app: Capacitor li mette dentro l'APK, GitHub Pages li pubblica.
import fs from 'node:fs';
const r = new URL('..', import.meta.url).pathname;
fs.rmSync(r + 'www', { recursive: true, force: true }); fs.mkdirSync(r + 'www');
for (const f of fs.readdirSync(r)) if (/\.(html|css|js|svg|png|webmanifest)$/.test(f) || ['lib', 'piste', 'vedute', 'font'].includes(f)) fs.cpSync(r + f, r + 'www/' + f, { recursive: true });
