# Traffic Zone Deployment Analysis

Front-end MVP for **Dy. Comm. Traffic - II Zone, Hyderabad City Police**.

## Current scope

- Google Maps based Hyderabad traffic operations map
- Heat-zone overlays for assigned police station areas
- Daily deployment analysis cards for each station
- Simulated next-1-hour traffic prediction
- Personnel availability input
- Toggle controls for VIP movement and event surge scenarios
- Explicit refresh timestamp

## Files

- `index.html`: dashboard structure
- `styles.css`: visual system and responsive layout
- `app.js`: simulated station data, prediction logic, and map rendering

## How to run

1. Add your Google Maps JavaScript API key in `index.html`.
2. Open `index.html` in a browser.

## Important note

This version uses Google Maps traffic visualization and simulated deployment analytics. For production use, connect:

- live traffic feeds
- GPS or deployment attendance from field teams
- planned VIP movement schedules
- event calendar and expected crowd estimates
- historical traffic data for model training

## Suggested next phase

1. Add a backend API for station-wise deployment uploads.
2. Ingest live traffic speed and density data from maps or city sensors.
3. Replace the rule-based forecast with a trained 1-hour prediction model.
4. Add filters by date, shift, corridor, and police station.
5. Export deployment reports for daily command review.
