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

Then open <http://localhost:8080/>. Its links lead to:

| Page | Address | Notes |
|---|---|---|
| Leaderboard | `/leaderboard.html` | Live top 10 |
| Plinth | `/plinth.html` | Time a Ride, enter a name |
| Staff | `/staff.html` | Delete Entries, reset the board |

- The pages work but are unstyled; the look is waiting on the design pick (see the map).
- A tablet on the same network uses the network address the server prints at start.
- Entries are saved in `data/entries.json`, and reset backups are written next to it.

## Test

```powershell
npm test
```
