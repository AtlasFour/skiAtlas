# skiAtlas

Web app per telefono: dove andare a sciare partendo da Bergamo o Milano, quanto costa, come arrivarci senza auto, e tracciatore GPS per la giornata in pista.

## Cosa fa

- **Dove**: 28 località con prezzo dello skipass giornaliero, distanza, chilometri di piste, bus e treni. Ogni scheda ha skirama, sito ufficiale, fonte dei prezzi, previsioni di neve e meteo.
- **Gite**: calendario unico delle uscite di sci club, CAI e bus turistici di Bergamo, Milano e dintorni, con prezzo, partenze e link al programma. Le date passate spariscono da sole.
- **Mappa**: piste (colorate per difficoltà) e impianti, con la propria posizione.
- **Inizia la giornata**: velocità, quota, discese, dislivello, distanza e pista su cui ci si trova. Se il telefono chiude l'app, alla riapertura si riprende.
- **Giornate**: storico con profilo di quota, piste fatte ed esportazione GPX. Resta tutto sul telefono.
- Senza rete funzionano l'app, le piste e il GPS; dello sfondo della mappa resta solo ciò che si è già guardato.

## Limiti

- La versione web riceve il GPS **solo con lo schermo acceso**; l'app Android registra anche a schermo spento. Nella versione web "Metti in tasca" mostra uno schermo nero che ignora i tocchi: consuma meno, ma la batteria va comunque tenuta d'occhio.
- La quota del GPS può sbagliare di decine di metri. Toccandola durante la registrazione si corregge con quella letta sul cartello dell'impianto.
- Non dice quali piste sono aperte: vale sempre il bollettino della stazione.
- Prezzi, servizi e gite sono scritti a mano in `dati.js` e `gite.js`, con la fonte: non si aggiornano da soli e vanno ricontrollati.
- Le immagini delle località sono disegni calcolati da rilievo e piste: neve, boschi e cielo sono di fantasia.

## Provarla e modificarla

```bash
python3 -m http.server 8000      # poi http://localhost:8000
node tests/logica.test.js
```

La posizione funziona solo su `localhost` o su un sito `https`. Per aggiornare le piste vedi `strumenti/scarica-piste.mjs`, che genera `piste/` e `zone.js`; per le immagini `strumenti/vedute.py`, che genera `vedute/`.

## App Android

Stessa interfaccia, dentro [Capacitor](https://capacitorjs.com). In più, `RegistratoreService.java` registra GPS e barometro su file con lo schermo spento (un punto ogni 3 secondi, ogni secondo mentre l'app è in vista); `app.js` rilegge il file quando si riapre l'app.

```bash
npm ci && npm run android                 # Node 24
cd android && ./gradlew assembleDebug     # JDK 21 e SDK Android
```

- `strumenti/prova-android.mjs` verifica su un emulatore la registrazione a schermo spento; GitHub la esegue a ogni push.
- A ogni push su `main` GitHub pubblica l'APK tra le Release, se nei segreti del repository ci sono `SKIATLAS_KEYSTORE_BASE64` e `SKIATLAS_PASSWORD`. La chiave va conservata: con una diversa, Android rifiuta gli aggiornamenti.
- L'app chiede a GitHub, al massimo ogni 6 ore, se c'è una Release più recente e lo segnala nella vista Dove. Il numero della Release (`android-N`) corrisponde a `versionCode` N + 1.

## Dati

Piste e impianti: © collaboratori di OpenStreetMap, tramite [OpenSkiMap](https://openskimap.org), licenza ODbL (vale anche per `piste/` e `zone.js`). Meteo: [Open-Meteo](https://open-meteo.com), gratuito per uso non commerciale. Rilievo delle vedute: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, su AWS). Caratteri: [Barlow](https://github.com/jpt/barlow), licenza OFL. Mappa: [Leaflet](https://leafletjs.com), licenza BSD.
