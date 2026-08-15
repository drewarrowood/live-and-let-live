# The Live and Let Live System

A short **one-screen** browser game about cooperation emerging across enemy lines on a quiet sector of the Western Front (1915–1916). Open `index.html` or the GitHub Pages site — no install, no server, no build step.

**Online (GitHub Pages):** https://drewarrowood.github.io/live-and-let-live/

## Play

The whole playable UI fits **one viewport** (phone portrait or a desktop window). No page scroll. Newsreels open as an overlay and linger as a small film strip; the field radio stays a compact widget.

### Beginner or Advanced

The first screen asks how you take the trench. The choice is animated — a flare for **Beginner**, stand-to and the clay opening for **Advanced** — then the tour begins.

| Mode | What you command |
|------|------------------|
| **Beginner** | The original live-and-let-live day loop: 30 days, seven postures, Trust / HQ Suspicion / men / morale. |
| **Advanced** | The same line, **and** a 2D gallery under no man's land. You clay-kick, listen, charge a mine or camouflet, collapse a bay, or hold still. |

### Field radio

Starting a tour starts a floating **WWI Field Radio** with public-domain wartime 78s (Internet Archive). See `assets/audio/playlist.json`. Pause, skip, shuffle, or change volume from the widget.

### Sector films

After each day a grainy Pathé-style newsreel plays, matched to what happened. **32 clips** live under `assets/video/newsreels/` (`catalog.json`). The sergeant reuses those same films for optional briefings — no new library.

### The sergeant

A clickable sergeant sits on the play screen. He briefs you in his own voice — short, concrete, sometimes wrong in a human way — and may run a reel that fits *this* day (surface, and the gallery if you are in Advanced). Asking him is optional and does not break the one-screen layout.

## Premise

You command a British infantry company opposite a German company. High Command wants aggression and “offensive spirit.” Your men want to survive until relief.

Over days, if both sides restrain themselves, an informal **live and let live** system can form: ritual fire into empty ground, quiet mealtimes, unspoken rules. Break it with raids or sniping, and trust collapses. Stay too quiet, and **HQ suspicion** rises until you are relieved of command.

In Advanced, the same war is happening in the clay: mining, listening, camouflets. What you order above changes what you can hear and survive below.

## Goal

Survive **30 days** until battalion relief. Multiple endings depend on trust, casualties, morale, and HQ pressure.

## Surface postures

| Action | Role |
|--------|------|
| **Ritual Fire** | Core of the system — predictable shooting that looks like war |
| **Quiet Day** | Builds trust fastest; raises HQ suspicion; lets you hear picks below |
| **Covert Signal** | Fraternisation risk; deepens understanding |
| **Harassing Fire** | Middle path; masks sound underground |
| **Sniper Hunt** | Kills trust — and can draw a camouflet into your gallery |
| **Aggressive Fire** | Pleases HQ; hardens the enemy; may cover a counter-mine |
| **Trench Raid** | Blood, glory, the end of customs; they may flood the bay |

## Underground (Advanced)

A cross-section of no man's land. You act in space, not by picking another labelled mood:

- **Advance** — tap clay next to your timber (spoil appears on the dump)
- **Listen** — tap a bay you hold; a geophone needs a still parapet
- **Charge** — lay a camouflet or a mine
- **Collapse** — blow your own gallery to seal gas or stop them
- **Hold still** — no spoil; ears open if the line above is quiet

## Aeroplanes, gas, rations

These are not spare meters. They change what you can risk:

- **Aeroplanes** — reconnaissance, sometimes strafing or artillery correction. Fresh spoil or a crater can be photographed; HQ may smell a mine and demand a raid or send gas.
- **Gas** — heavier than air. It pools in trenches and is worse in an unsealed shaft. A shut gallery can be a shelter; an open one is a death trap. Wind matters.
- **Rations** — short issue cuts morale and digging pace. Rum can steady a quiet day or a listening night. After a “successful” raid, extra food goes to the raiding party and the kickers go hungry and silent.

A typical chain: a kite spots chalk → HQ smells a mine → they send gas or demand a raid → rations divert to the raiders → the gallery goes quiet.

## Mobile

- One viewport; no page scroll
- Large tap targets for postures and gallery cells
- Safe-area padding for notched phones
- Newsreels as overlay / picture-in-picture, not a second page

## Historical note

Inspired by the real “live and let live” patterns documented on quieter fronts of WWI (notably in Tony Ashworth’s work): reciprocity, ritualised aggression, and the tension between front-line pragmatism and rear-echelon demands for combat. The underground layer follows historical mining and listening under no man's land — clay-kicking, galleries, camouflets — not a fantasy dungeon.
