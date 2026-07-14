# The Live and Let Live System

A short browser game about cooperation emerging across enemy lines on a quiet sector of the Western Front (1915–1916).

## Play

**Online (GitHub Pages):** https://drewarrowood.github.io/live-and-let-live/

Or open `index.html` in any modern browser (double-click, or drag into Chrome/Edge/Firefox).

No install, no server, no accounts.

### Field radio (background music)

Clicking **Take Command** starts a floating **WWI Field Radio** with public-domain wartime songs (historical 78rpm transfers from Internet Archive). Tracks include *Over There*, *Tipperary*, *Pack Up Your Troubles*, *Keep the Home-Fires Burning*, and more — see `assets/audio/playlist.json`.

- Use the radio widget (bottom-right) to pause, skip, shuffle, or change volume.
- Compositions and pre-1929 US recordings are public domain in the United States.
- Prefer serving the folder over `http://` if a browser blocks `file://` audio:

```powershell
cd C:\Users\drewa\groktest\games\live-and-let-live
python -m http.server 8766
# then open http://localhost:8766/
```

## Premise

You command a British infantry company opposite a German company. High Command wants aggression and “offensive spirit.” Your men want to survive until relief.

Over days, if both sides restrain themselves, an informal **live and let live** system can form: ritual fire into empty ground, quiet mealtimes, unspoken rules. Break it with raids or sniping, and trust collapses. Stay too quiet, and **HQ suspicion** rises until you are relieved of command.

## Goal

Survive **30 days** until battalion relief. Multiple endings depend on trust, casualties, morale, and HQ pressure.

## Actions

| Action | Role |
|--------|------|
| **Ritual Fire** | Core of the system — predictable shooting that looks like war |
| **Quiet Day** | Builds trust fastest; raises HQ suspicion |
| **Covert Signal** | Fraternisation risk; deepens understanding |
| **Harassing Fire** | Middle path |
| **Sniper Hunt** | Kills trust and sometimes men |
| **Aggressive Fire** | Pleases HQ; hardens the enemy |
| **Trench Raid** | Blood, glory, and the end of customs |

## Historical note

Inspired by the real “live and let live” patterns documented on quieter fronts of WWI (notably in Tony Ashworth’s work): reciprocity, ritualised aggression, and the tension between front-line pragmatism and rear-echelon demands for combat.
