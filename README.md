# skiAtlas

Web app per telefono: dove andare a sciare partendo da Bergamo o Milano, quanto costa, come arrivarci senza auto, e tracciatore GPS per la giornata in pista.

## Cosa fa

- **Dove**: 28 località con prezzo dello skipass giornaliero, distanza, chilometri di piste, bus e treni. Ogni scheda ha skirama, sito ufficiale, fonte dei prezzi, previsioni di neve e meteo.
- **Mappa**: piste (colorate per difficoltà) e impianti, con la propria posizione.
- **Inizia la giornata**: velocità, quota, discese, dislivello, distanza e pista su cui ci si trova. Se il telefono chiude l'app, alla riapertura si riprende.
- **Giornate**: storico con profilo di quota, piste fatte ed esportazione GPX. Resta tutto sul telefono.
- Senza rete funzionano l'app, le piste e il GPS; dello sfondo della mappa resta solo ciò che si è già guardato.

## Limiti

- Una web app riceve il GPS **solo con lo schermo acceso**. "Metti in tasca" mostra uno schermo nero che ignora i tocchi: consuma meno, ma la batteria va comunque tenuta d'occhio.
- La quota del GPS può sbagliare di decine di metri. Toccandola durante la registrazione si corregge con quella letta sul cartello dell'impianto.
- Non dice quali piste sono aperte: vale sempre il bollettino della stazione.
- Prezzi e servizi sono scritti a mano in `dati.js`, con la fonte: vanno ricontrollati.

## Provarla e modificarla

```bash
python3 -m http.server 8000      # poi http://localhost:8000
node tests/logica.test.js
```

La posizione funziona solo su `localhost` o su un sito `https`. Per aggiornare le piste vedi `strumenti/scarica-piste.mjs`, che genera `piste/` e `zone.js`.

## Dati

Piste e impianti: © collaboratori di OpenStreetMap, tramite [OpenSkiMap](https://openskimap.org), licenza ODbL (vale anche per `piste/` e `zone.js`). Meteo: [Open-Meteo](https://open-meteo.com), gratuito per uso non commerciale. Mappa: [Leaflet](https://leafletjs.com), licenza BSD.
