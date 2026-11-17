# Buckin' Bronco Leaderboard

A local, offline timing Leaderboard for the bucking bronco at a LiveWire event.

- [GLOSSARY.md](GLOSSARY.md) defines the vocabulary.
- [wayfinder/map.md](wayfinder/map.md) holds the plan and decisions.

## Run

Needs Node 24+. Start the server from PowerShell:

```powershell
$env:STAFF_PIN = "1234"   # pick your own; without it the staff page stays disabled
npm start
```

- The staff page is at <http://localhost:8080/staff.html>.
- The Leaderboard and Plinth pages aren't built yet; see the map.
- Entries are saved in `data/entries.json`, and reset backups are written next to it.

## Test

```powershell
npm test
```
