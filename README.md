# The Live and Let Live System

A short **mobile-first** browser game about cooperation emerging across enemy lines on a quiet sector of the Western Front (1915–1916).

## Play

**Online (GitHub Pages):** https://drewarrowood.github.io/live-and-let-live/

Or open `index.html` in any modern browser / phone.

No install, no server, no accounts. Add to Home Screen on iOS/Android for an app-like feel.

### Field radio (background music)

Tapping **Take Command** starts a floating **WWI Field Radio** with public-domain wartime songs (historical 78rpm transfers from Internet Archive). Tracks include *Over There*, *Tipperary*, *Pack Up Your Troubles*, *Keep the Home-Fires Burning*, and more — see `assets/audio/playlist.json`.

- Use the radio widget to pause, skip, shuffle, or change volume.
- Compositions and pre-1929 US recordings are public domain in the United States.

### Sector films (day-result newsreels)

After each day, a short **grainy black-and-white Pathé-style newsreel** plays — silent 1915–16 footage matched to what happened (ritual fire, raids, Christmas, inspections, endings, etc.). There are **32 clips** under `assets/video/newsreels/`, selected by a small priority catalog (`catalog.json`).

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

## Mobile

- Large tap targets for trench actions
- Sticky stats on small screens
- Safe-area padding for notched phones
- Single-column posture list by default; two columns on wider phones
- Newsreels sized for phone portrait (2:3)

## Historical note

Inspired by the real “live and let live” patterns documented on quieter fronts of WWI (notably in Tony Ashworth’s work): reciprocity, ritualised aggression, and the tension between front-line pragmatism and rear-echelon demands for combat.
