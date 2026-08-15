/**
 * The Live and Let Live System — day loop, couplings, sergeant.
 * Static browser game; no build step.
 */
(function () {
  "use strict";

  const DAYS_GOAL = 30;
  const START_MEN = 118;
  const ENEMY_START = 120;
  const NEWSREEL_BASE = "assets/video/newsreels/";

  const ACTIONS = {
    aggressive: { id: "aggressive", name: "Aggressive Fire", hint: "Searching fire all day. HQ loves it. Trust dies.", cls: "danger" },
    harass: { id: "harass", name: "Harassing Fire", hint: "Irregular bursts. Keeps pressure on.", cls: "" },
    ritual: { id: "ritual", name: "Ritual Fire", hint: "Same hours, same empty spots. Looks busy.", cls: "ritual" },
    quiet: { id: "quiet", name: "Quiet Day", hint: "Hold fire unless fired upon. Builds trust.", cls: "quiet" },
    sniper: { id: "sniper", name: "Sniper Hunt", hint: "Hunt their sentries. Often answered in kind.", cls: "danger" },
    raid: { id: "raid", name: "Trench Raid", hint: "Night raid for prisoners and glory.", cls: "danger" },
    signal: { id: "signal", name: "Covert Signal", hint: "Wave, shout, leave tins. HQ risk.", cls: "quiet" },
  };

  const ENEMY_LABELS = {
    aggressive: "They answered with heavy fire all along the parapet.",
    harass: "They kept up irregular harassing fire.",
    ritual: "They fired on schedule — same gaps, same hours.",
    quiet: "Their line was quiet. Smoke rose from cooking fires.",
    sniper: "Their snipers were out.",
    raid: "They raided us in the dark.",
    signal: "Someone across the wire raised a hand — or left a message on the wire.",
  };

  const MINE_TOOLS = [
    { id: "advance", name: "Advance" },
    { id: "listen", name: "Listen" },
    { id: "charge", name: "Charge" },
    { id: "collapse", name: "Collapse" },
    { id: "still", name: "Hold still" },
  ];

  const ENDINGS = {
    liveletlive: {
      title: "The Live and Let Live System",
      epitaph: "An informal order held the line better than the staff diary ever would.",
      text: "For weeks your stretch of front learned its own rules: when to fire, when to look away, which shell-holes were safe to leave alone. Men on both sides went home in the mind long before leave papers. High Command never blessed it. History almost forgot it. Your company is relieved with most of its names still on the roll.",
    },
    quiet: {
      title: "A Quiet Sector",
      epitaph: "Not peace — a habit of not dying for no reason.",
      text: "The understanding was never complete, but it was enough. Ritual shots. Still mornings. The war went on elsewhere, loudly. You hand over the trench to the next battalion with a few muttered tips about breakfast hours.",
    },
    iron: {
      title: "Iron Discipline",
      epitaph: "You kept the offensive spirit. The wire stayed clean of friendship.",
      text: "No truce took root opposite you. Casualties stayed controlled by vigilance, not by custom. Staff is pleased. The men are tired in a different way. You are relieved as a company that 'maintained pressure.'",
    },
    butcher: {
      title: "Butcher's Bill",
      epitaph: "The sector was quiet on the map. The graves say otherwise.",
      text: "Raids, sniping, and broken trust filled the cemetery behind the support line. You held the ground. You did not hold the men. Relief comes to a thinner company.",
    },
    survived: {
      title: "Relief",
      epitaph: "Thirty days. Still here.",
      text: "Neither a model of aggression nor a legend of truce — only a company that endured a month of mud, chance shells, and imperfect choices. The next sector may be worse. They usually are.",
    },
    destroyed: {
      title: "Company Destroyed",
      epitaph: "The line held. The names did not.",
      text: "Between raids, fire, and bad luck, the company ceases to exist as a fighting body. Survivors are folded into other units. The live and let live system needs living men.",
    },
    relieved: {
      title: "Relieved of Command",
      epitaph: "Lack of fighting spirit — the most dangerous diagnosis.",
      text: "HQ suspicion hardens into action. You are removed for passivity or suspected fraternisation. A keener officer takes the company. Within a week the understanding opposite is shot to pieces.",
    },
    mutiny: {
      title: "Morale Collapse",
      epitaph: "Orders still come. Nobody answers them the same way.",
      text: "The men will not be driven into another meaningless hate. Authority frays. You lose effective command before the calendar runs out.",
    },
  };

  let S = null;
  let mine = null;
  let fieldRadio = null;
  let newsreelCatalog = null;
  let selectedPosture = null;
  let lastClip = null;

  function $(id) {
    return document.getElementById(id);
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function rand(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  }

  function chance(p) {
    return Math.random() < p;
  }

  function newGame(mode) {
    S = {
      mode: mode || "beginner",
      day: 1,
      men: START_MEN,
      enemyMen: ENEMY_START,
      trust: 18,
      hq: 12,
      morale: 62,
      casualties: 0,
      enemyCasualties: 0,
      quietStreak: 0,
      betrayalMemory: 0,
      ritualDays: 0,
      signals: 0,
      lastPlayer: null,
      lastEnemy: null,
      truceBroken: false,
      systemLevel: 0,
      startDate: new Date(1915, 11, 1),
      log: [],
      eventText: null,
      eventId: null,
      dayMeta: null,
      gameOver: false,
      ending: null,
      inspectionTomorrow: false,
      greenReplacements: false,
      rations: "issue",
      wind: "still",
      airSpotted: false,
      airOverhead: false,
      hqSmellsMine: false,
      hqWantsRaid: false,
      hqWantsGas: false,
      gasPending: false,
      gasPooled: false,
      lastMineTool: null,
      minersLost: 0,
      minesFired: 0,
    };
    selectedPosture = null;
  }

  function dateStr(day) {
    const d = new Date(S.startDate);
    d.setDate(d.getDate() + day - 1);
    return d.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function systemName() {
    if (S.systemLevel >= 3) return "Deep live-and-let-live";
    if (S.systemLevel >= 2) return "Established understanding";
    if (S.systemLevel >= 1) return "Fragile understanding";
    return "Open hostility";
  }

  function updateSystemLevel() {
    if (S.trust >= 75 && S.ritualDays >= 6 && S.quietStreak >= 2) S.systemLevel = 3;
    else if (S.trust >= 55 && S.ritualDays >= 3) S.systemLevel = 2;
    else if (S.trust >= 35) S.systemLevel = 1;
    else S.systemLevel = 0;
  }

  function rationsLabel() {
    return {
      issue: "Rations: issue",
      short: "Rations: short",
      rum: "Rations: rum",
      raid_issue: "Rations: to the raiders",
    }[S.rations] || "Rations";
  }

  function windLabel() {
    if (S.wind === "in") return "Wind: into us";
    if (S.wind === "out") return "Wind: toward them";
    return "Wind: still";
  }

  function digPace() {
    if (!mine || mine.miners <= 0) return false;
    if (S.rations === "raid_issue") return false;
    if (S.rations === "short") return chance(0.45);
    return true;
  }

  function surfaceQuiet(action) {
    return action === "quiet" || action === "signal";
  }

  function surfaceLoud(action) {
    return action === "aggressive" || action === "harass" || action === "raid";
  }

  function chooseEnemyAction(playerAction) {
    const w = {
      aggressive: 12,
      harass: 22,
      ritual: 18,
      quiet: 14,
      sniper: 12,
      raid: 6,
      signal: 4,
    };

    if (playerAction === "quiet" || playerAction === "ritual") {
      w.quiet += 18 + S.trust * 0.25;
      w.ritual += 20 + S.trust * 0.2;
      w.aggressive -= 8;
      w.raid -= 4;
    }
    if (playerAction === "aggressive" || playerAction === "raid") {
      w.aggressive += 25;
      w.harass += 12;
      w.raid += 10;
      w.quiet -= 15;
      w.ritual -= 10;
      w.signal = 0;
    }
    if (playerAction === "sniper") {
      w.sniper += 30;
      w.harass += 10;
      w.quiet -= 10;
    }
    if (playerAction === "signal" && S.trust > 25) {
      w.signal += 20;
      w.quiet += 15;
      w.ritual += 10;
    }

    w.quiet += S.trust * 0.2;
    w.ritual += S.trust * 0.25;
    w.aggressive += (100 - S.trust) * 0.12;
    w.raid += (100 - S.trust) * 0.05;

    if (S.betrayalMemory > 0) {
      w.aggressive += 15 * S.betrayalMemory;
      w.raid += 8 * S.betrayalMemory;
      w.quiet = Math.max(0, w.quiet - 20);
      w.ritual = Math.max(0, w.ritual - 12);
      w.signal = 0;
    }

    if (S.greenReplacements) {
      w.aggressive += 20;
      w.harass += 15;
      w.quiet = Math.max(2, w.quiet - 25);
      w.ritual = Math.max(2, w.ritual - 20);
    }

    if (S.systemLevel >= 2) {
      w.ritual += 25;
      w.quiet += 15;
      w.raid = Math.max(0, w.raid - 8);
    }

    if (S.day % 11 === 0 && S.trust < 50) w.raid += 18;
    if (S.hqWantsRaid) w.raid += 8;

    const keys = Object.keys(w);
    let total = 0;
    for (const k of keys) {
      w[k] = Math.max(0, w[k]);
      total += w[k];
    }
    let r = Math.random() * total;
    for (const k of keys) {
      r -= w[k];
      if (r <= 0) return k;
    }
    return "harass";
  }

  function applyMineDay(playerAction, mineAction, logs, flags) {
    if (S.mode !== "advanced" || !mine || !mineAction) {
      return { ourLoss: 0, theirLoss: 0, trust: 0, hq: 0, morale: 0 };
    }

    const d = { ourLoss: 0, theirLoss: 0, trust: 0, hq: 0, morale: 0 };
    const quiet = surfaceQuiet(playerAction);
    const loud = surfaceLoud(playerAction);
    const ritual = playerAction === "ritual";
    S.lastMineTool = mineAction.tool;

    if (S.rations === "raid_issue" && mineAction.tool === "advance") {
      logs.push({ t: "warn", m: "The clay-kickers went short so the raiding party could eat. The gallery stays silent." });
      flags.gallery_hungry = true;
    }

    if (mineAction.tool === "advance") {
      const pace = digPace();
      const res = mine.commitAdvance(mineAction.c, mineAction.r, pace);
      if (res.ok) {
        flags.dug = true;
        logs.push({ t: "sys", m: "Below: clay-kicking toward their line. Fresh chalk on the dump." });
        if (quiet) {
          flags.they_heard_us = chance(0.55);
          if (flags.they_heard_us) {
            logs.push({ t: "warn", m: "A quiet parapet carries sound. They will have heard the picks." });
          }
        } else if (loud || ritual) {
          logs.push({ t: "sys", m: "Fire above masks the kickers — and masks them, too." });
          if (playerAction === "aggressive" && chance(0.28)) flags.counter_mine = true;
        }
        if (res.nearThem) {
          flags.heads_close = true;
          logs.push({ t: "warn", m: "The face is close to timber that is not ours." });
        }
      } else if (res.reason === "pace") {
        logs.push({ t: "warn", m: "Short rations, or no miners: the face does not move." });
        d.morale -= 1;
      }
    }

    if (mineAction.tool === "listen") {
      const canHear = quiet || (ritual && chance(0.4)) || (S.rations === "rum" && !loud);
      if (S.rations === "rum" && canHear) logs.push({ t: "sys", m: "Rum steadies a listening night. The geophone man keeps his hands still." });
      const res = mine.commitListen(mineAction.c, mineAction.r, canHear && !loud);
      if (loud || (ritual && !canHear)) {
        logs.push({ t: "sys", m: "Ritual or searching fire drowns the geophone. You hear your own war." });
        flags.listen_masked = true;
      } else if (res.heard) {
        flags.heard_them = true;
        logs.push({ t: "good", m: "Below: picks. Their gallery is alive. A quiet day bought you that." });
      } else if (canHear) {
        logs.push({ t: "sys", m: "You listen. The clay keeps its counsel — for now." });
      }
    }

    if (mineAction.tool === "charge") {
      const res = mine.commitCharge(mineAction.c, mineAction.r);
      if (res.ok) {
        flags.charged = true;
        logs.push({ t: "warn", m: res.underThem
          ? "A mine sits under their fire-step. Firing it will end any understanding."
          : "Camouflet charged in the clay." });
      }
    }

    if (mineAction.tool === "collapse") {
      mine.commitCollapse(mineAction.c, mineAction.r);
      flags.sealed = true;
      logs.push({ t: "sys", m: "You blow your own timber. The shaft can be shut — against gas, flood, or them." });
      d.hq -= 2;
    }

    if (mineAction.tool === "still") {
      mine.setTool("still");
      mine.decaySpoil(5);
      logs.push({ t: "sys", m: "The gallery holds still. No new spoil. Ears, if the line above allows it." });
      if (quiet && chance(0.5)) {
        const res = mine.commitListen((mine.head(1) || { c: 1, r: 1 }).c, (mine.head(1) || { c: 1, r: 1 }).r, true);
        if (res.heard) {
          flags.heard_them = true;
          logs.push({ t: "good", m: "Holding still on a quiet day: you hear their kickers." });
        }
      }
    }

    // Fire any charge we laid yesterday or today if under them / next to them
    if (mineAction.tool === "charge" || flags.charged) {
      const head = mine.head(1);
      const ready = head && (mine.underTheirLine(head.c) || mine.adjacentToThem(head.c, head.r));
      if (ready && (mineAction.tool === "charge" || chance(0.35))) {
        const hits = mine.fireCharge(1);
        if (hits.length) {
          flags.mine_fired = true;
          S.minesFired++;
          d.trust -= rand(16, 26);
          d.hq -= rand(10, 18);
          d.theirLoss += rand(3, 8);
          d.ourLoss += chance(0.25) ? 1 : 0;
          S.truceBroken = S.trust >= 40;
          S.betrayalMemory = Math.max(S.betrayalMemory, 2);
          logs.push({ t: "bad", m: "The mine goes. Earth lifts their line. Trust dies in the crater. HQ calls it offensive spirit." });
        }
      }
    }

    // Breaking the informal truce above — they flood or camouflet
    const broke = playerAction === "raid" || playerAction === "sniper";
    if (broke && mine.ourCells().length) {
      const hit = mine.floodOrCamouflet();
      if (hit.ok) {
        flags.camouflet = true;
        d.ourLoss += hit.killed;
        S.minersLost += hit.killed;
        logs.push({ t: "bad", m: "You broke the custom above. Below, they answer: a camouflet, or water in the bay. The gallery pays." });
      }
    }

    // Both sides toward the same spot
    const ourHead = mine.head(1);
    if (ourHead && mine.adjacentToThem(ourHead.c, ourHead.r)) {
      flags.heads_close = true;
      if (chance(0.55) || flags.they_heard_us) {
        const hit = mine.floodOrCamouflet();
        if (hit.ok) {
          flags.meeting = true;
          d.ourLoss += Math.max(1, hit.killed - 1);
          logs.push({ t: "bad", m: "Two galleries find the same clay. Someone has to give. They fire first." });
        }
      } else {
        logs.push({ t: "warn", m: "The faces are a wall apart. Hold still, or charge, or get out." });
      }
    }

    // Enemy mining
    const enemyAgg = flags.they_heard_us || flags.counter_mine || S.betrayalMemory > 0 || playerAction === "raid";
    const step = mine.enemyStep(enemyAgg);
    if (step.meet) {
      flags.meeting = true;
      logs.push({ t: "warn", m: "Their gallery meets yours. The clay between you is a rumour now." });
      if (enemyAgg) {
        const hit = mine.floodOrCamouflet();
        if (hit.ok) {
          d.ourLoss += hit.killed;
          S.minersLost += hit.killed;
        }
      }
    } else if (step.camouflet) {
      flags.camouflet = true;
      const k = mine.killMiners(rand(2, 4));
      d.ourLoss += k;
      logs.push({ t: "bad", m: "A counter-mine. Their camouflet takes the working face." });
    } else if (step.ok && flags.heard_them) {
      logs.push({ t: "event", m: "You marked their advance. They are still coming." });
    }

    if (flags.counter_mine && !flags.camouflet && chance(0.6)) {
      const hit = mine.floodOrCamouflet();
      if (hit.ok) {
        flags.camouflet = true;
        d.ourLoss += hit.killed;
        logs.push({ t: "bad", m: "Aggressive fire covered their counter-mine. The gallery folds." });
      }
    }

    mine.decaySpoil(S.rations === "short" ? 1 : 2);
    return d;
  }

  function resolveDay(playerAction, mineAction) {
    S.eventText = null;
    S.eventId = null;
    S.dayMeta = null;
    S.airOverhead = false;
    const logs = [];
    const enemyAction = chooseEnemyAction(playerAction);
    const flags = {};

    let ourLoss = 0;
    let theirLoss = 0;
    let trustDelta = 0;
    let hqDelta = 0;
    let moraleDelta = 0;
    let signalNearlyCaught = false;

    const pAgg = { raid: 4, aggressive: 3, sniper: 2, harass: 1, ritual: 0, quiet: -1, signal: -1 }[playerAction];
    const eAgg = { raid: 4, aggressive: 3, sniper: 2, harass: 1, ritual: 0, quiet: -1, signal: -1 }[enemyAction];

    if (pAgg >= 3 || eAgg >= 3) {
      ourLoss += rand(1, 2 + Math.max(0, eAgg));
      theirLoss += rand(1, 2 + Math.max(0, pAgg));
    } else if (pAgg >= 1 || eAgg >= 1) {
      if (chance(0.45 + (pAgg + eAgg) * 0.08)) ourLoss += rand(0, 1);
      if (chance(0.45 + (pAgg + eAgg) * 0.08)) theirLoss += rand(0, 1);
    } else {
      if (chance(0.08)) ourLoss += 1;
      if (chance(0.08)) theirLoss += 1;
    }

    switch (playerAction) {
      case "raid":
        hqDelta -= rand(14, 22);
        break;
      case "aggressive":
        hqDelta -= rand(8, 14);
        break;
      case "sniper":
        hqDelta -= rand(4, 9);
        break;
      case "harass":
        hqDelta -= rand(2, 6);
        break;
      case "ritual":
        hqDelta -= rand(1, 4);
        if (S.systemLevel >= 2 && chance(0.3)) hqDelta += rand(2, 5);
        break;
      case "quiet":
        hqDelta += rand(7, 13);
        if (S.systemLevel >= 2) hqDelta += 4;
        break;
      case "signal":
        hqDelta += rand(9, 16);
        break;
    }
    if (S.trust >= 70 && S.day % 5 === 0) hqDelta += rand(2, 6);
    if (pAgg >= 1 && S.hq > 20) hqDelta -= 1;

    if (playerAction === "raid") {
      ourLoss += rand(2, 6);
      theirLoss += rand(1, 5);
      trustDelta -= rand(18, 28);
      moraleDelta += chance(0.5) ? 4 : -6;
      logs.push({ t: "bad", m: "The raid goes in under a thin moon. Wire, mud, shouting, bombs." });
      if (S.hqWantsRaid || S.hqSmellsMine) {
        S.rations = "raid_issue";
        flags.rations_to_raid = true;
        logs.push({ t: "warn", m: "HQ sends extra rum and bully to the raiding party. The rest — and the men below — go short." });
        moraleDelta += 3;
      }
    }
    if (enemyAction === "raid") {
      ourLoss += rand(2, 6);
      theirLoss += rand(1, 4);
      trustDelta -= rand(12, 20);
      moraleDelta -= rand(4, 10);
      logs.push({ t: "bad", m: "They come over in the night. Bombs in the bay. The system, if any, is ashes." });
    }

    if (playerAction === "aggressive") {
      theirLoss += rand(0, 3);
      trustDelta -= rand(10, 16);
      logs.push({ t: "sys", m: "You order searching fire and continuous harassing. The parapet smokes." });
    }
    if (enemyAction === "aggressive" && playerAction !== "raid") {
      ourLoss += rand(0, 3);
      trustDelta -= rand(6, 12);
    }

    if (playerAction === "sniper") {
      if (chance(0.55)) {
        theirLoss += 1;
        logs.push({ t: "warn", m: "Your sniper claims a man on their fire-step." });
      } else {
        logs.push({ t: "sys", m: "The sniper waits all day. No clean shot — or the light is wrong." });
      }
      if (chance(0.4)) {
        ourLoss += 1;
        logs.push({ t: "bad", m: "They answer. A sentry falls." });
      }
      trustDelta -= rand(8, 14);
    }
    if (enemyAction === "sniper" && playerAction !== "sniper") {
      if (chance(0.5)) {
        ourLoss += 1;
        logs.push({ t: "bad", m: "A sniper's bullet finds one of yours." });
      }
      trustDelta -= rand(4, 8);
    }

    if (playerAction === "harass") {
      trustDelta -= rand(2, 6);
      if (chance(0.35)) theirLoss += 1;
      logs.push({ t: "sys", m: "Irregular bursts and rifle grenades keep them ducking." });
    }

    if (playerAction === "ritual") {
      S.ritualDays++;
      if (enemyAction === "ritual" || enemyAction === "quiet" || enemyAction === "signal") {
        trustDelta += rand(6, 11);
        moraleDelta += rand(1, 3);
        logs.push({ t: "good", m: "Ritual fire: 09:00 and 16:00 into the same dead ground. They answer the same way. Nobody dies for nothing." });
      } else if (eAgg >= 2) {
        trustDelta -= rand(4, 8);
        ourLoss += rand(0, 2);
        logs.push({ t: "warn", m: "You fire the old pattern. They do not honour it today." });
      } else {
        trustDelta += rand(3, 6);
        logs.push({ t: "sys", m: "Scheduled rounds into empty ground. The NCOs know the drill." });
      }
    }

    if (playerAction === "quiet") {
      if (S.rations === "rum") {
        moraleDelta += 2;
        trustDelta += 2;
        logs.push({ t: "good", m: "Rum and a quiet day. The men hold the custom without fidgeting." });
      }
      if (S.rations === "short") {
        moraleDelta -= 3;
        logs.push({ t: "warn", m: "A quiet day on short rations is only hunger looking at wire." });
      }
      if (enemyAction === "quiet" || enemyAction === "ritual" || enemyAction === "signal") {
        trustDelta += rand(8, 14);
        moraleDelta += rand(2, 5);
        S.quietStreak++;
        logs.push({ t: "good", m: "A quiet day. Birds. Distant guns from another sector. Men shave. Someone hangs washing." });
      } else if (eAgg >= 2) {
        ourLoss += rand(1, 3);
        trustDelta -= rand(6, 12);
        S.quietStreak = 0;
        logs.push({ t: "bad", m: "You hold fire. They do not. Casualties among men who believed the line was sleeping." });
      } else {
        trustDelta += rand(3, 7);
        S.quietStreak++;
        logs.push({ t: "sys", m: "You order fire only if fired upon. The day stays mostly still." });
      }
    }

    if (playerAction === "signal") {
      S.signals++;
      if (chance(0.12 + S.hq / 200)) {
        signalNearlyCaught = true;
        hqDelta += 15;
        logs.push({ t: "warn", m: "A staff officer's field glasses linger on the wire. Someone almost reports a wave." });
      }
      if (enemyAction === "signal" || enemyAction === "quiet" || enemyAction === "ritual") {
        trustDelta += rand(10, 16);
        moraleDelta += rand(3, 6);
        logs.push({ t: "good", m: "A tin of bully, a wave at stand-to, a shout in bad German or worse English. The wire between you thins." });
        showSignal("— a hand across the wire —");
      } else if (eAgg >= 2) {
        trustDelta -= rand(8, 14);
        ourLoss += chance(0.4) ? 1 : 0;
        logs.push({ t: "bad", m: "Your signal is answered with a bullet. Never again, the men mutter — until they forget." });
      } else {
        trustDelta += rand(4, 8);
        logs.push({ t: "sys", m: "You allow a cautious signal. They may have seen it." });
      }
    }

    if (enemyAction === "ritual" && pAgg >= 2) {
      logs.push({ t: "event", m: "They still fire their old pattern into empty ground — as if inviting you back into the habit." });
      trustDelta += 2;
    }
    if (enemyAction === "quiet" && pAgg >= 2) {
      logs.push({ t: "event", m: "Their trench is strangely still under your fire. A few rifles answer, then stop." });
    }
    if (enemyAction === "signal" && playerAction !== "signal") {
      logs.push({ t: "event", m: ENEMY_LABELS.signal });
      if (pAgg <= 0) trustDelta += 5;
    } else if (playerAction !== "raid" && enemyAction !== "raid") {
      if (!logs.some((l) => l.m.includes("raid") || l.m.includes("Ritual") || l.m.includes("quiet day") || l.m.includes("signal"))) {
        logs.push({ t: "sys", m: ENEMY_LABELS[enemyAction] });
      }
    }

    if (S.trust >= 50 && pAgg >= 3) {
      S.truceBroken = true;
      S.betrayalMemory = 3;
      trustDelta -= 15;
      flags.betrayal = true;
      logs.push({ t: "bad", m: "You break an understanding. Across the wire, they will remember this week." });
    }
    if (S.trust >= 50 && eAgg >= 3 && pAgg <= 0) {
      S.betrayalMemory = Math.min(3, S.betrayalMemory + 1);
      flags.betrayal = true;
      logs.push({ t: "warn", m: "They broke the custom. Trust is a casualty." });
    }

    if (S.betrayalMemory > 0 && pAgg <= 0 && eAgg <= 0) {
      if (chance(0.4)) S.betrayalMemory--;
    } else if (pAgg >= 2) {
      // keep it
    } else if (S.day % 3 === 0 && S.betrayalMemory > 0 && pAgg <= 1) {
      S.betrayalMemory = Math.max(0, S.betrayalMemory - 1);
    }

    if (pAgg >= 1) S.quietStreak = 0;

    const mineD = applyMineDay(playerAction, mineAction, logs, flags);
    ourLoss += mineD.ourLoss;
    theirLoss += mineD.theirLoss;
    trustDelta += mineD.trust;
    hqDelta += mineD.hq;
    moraleDelta += mineD.morale;

    // Rations drift
    if (S.rations === "rum" && playerAction !== "quiet" && chance(0.5)) S.rations = "issue";
    if (S.rations === "raid_issue" && playerAction !== "raid") {
      if (chance(0.4)) S.rations = "short";
    }

    const ev = rollEvent(flags, playerAction);
    if (ev) {
      ourLoss += ev.ourLoss || 0;
      theirLoss += ev.theirLoss || 0;
      trustDelta += ev.trust || 0;
      hqDelta += ev.hq || 0;
      moraleDelta += ev.morale || 0;
      S.eventText = ev.text;
      S.eventId = ev.id || null;
      logs.push({ t: "event", m: ev.text });
    }

    if (chance(0.15)) {
      ourLoss += 1;
      flags.attrition = true;
      logs.push({ t: "sys", m: "Mud, fever, or a random shell from far off. One man down without a battle." });
    }

    // Wind shift
    if (chance(0.28)) S.wind = ["in", "out", "still"][rand(0, 2)];

    ourLoss = Math.max(0, ourLoss);
    theirLoss = Math.max(0, theirLoss);

    S.men = clamp(S.men - ourLoss, 0, 200);
    S.enemyMen = clamp(S.enemyMen - theirLoss, 0, 200);
    S.casualties += ourLoss;
    S.enemyCasualties += theirLoss;
    S.trust = clamp(S.trust + trustDelta, 0, 100);
    S.hq = clamp(S.hq + hqDelta, 0, 100);
    S.lastPlayer = playerAction;
    S.lastEnemy = enemyAction;
    S.morale = clamp(S.morale + moraleDelta + (ourLoss >= 4 ? -5 : 0) + (S.trust > 60 ? 1 : 0), 0, 100);

    if (ourLoss > 0 || theirLoss > 0) {
      logs.push({
        t: ourLoss >= 3 ? "bad" : "sys",
        m: `Casualties today — Yours: ${ourLoss}. Theirs: ${theirLoss}. Strength now ${S.men}.`,
      });
    } else {
      logs.push({ t: "good", m: "No one killed today on either side of this stretch of wire." });
    }

    updateSystemLevel();
    logs.push({
      t: "sys",
      m: `Across the line: ${systemName()}. Trust ${S.trust}. HQ suspicion ${S.hq}.`,
    });

    S.log = logs;
    S.dayMeta = buildDayContext(playerAction, enemyAction, ourLoss, theirLoss, flags);
  }

  function spoilLevel() {
    return mine ? mine.spoil : 0;
  }

  function rollEvent(flags, playerAction) {
    const d = new Date(S.startDate);
    d.setDate(d.getDate() + S.day - 1);
    const month = d.getMonth();
    const date = d.getDate();

    if (month === 11 && date === 25) {
      return {
        id: "christmas",
        text: "Christmas Day. In places along the front, something larger than orders moves men. Carols. A football rumour. Officers tense.",
        trust: rand(10, 20),
        hq: rand(5, 12),
        morale: rand(5, 12),
        ourLoss: 0,
        theirLoss: 0,
      };
    }

    if (S.inspectionTomorrow) {
      S.inspectionTomorrow = false;
      return {
        id: "inspection",
        text: "Brigade inspection. You must look sharp and warlike. Every loophole manned. The understanding holds its breath.",
        trust: -rand(2, 6),
        hq: -rand(8, 14),
        morale: -2,
        ourLoss: chance(0.3) ? 1 : 0,
        theirLoss: chance(0.2) ? 1 : 0,
      };
    }

    // Chained pressures — these are jobs, not flavour
    if (S.hqSmellsMine && !S.hqWantsGas && chance(0.55)) {
      S.hqWantsGas = true;
      S.hqWantsRaid = true;
      return {
        id: "raid_pressure",
        text: "The kite's photographs reached Corps. They smell a mine — or want a prisoner to prove there isn't one. A raid, they say. Or they will send something heavier than air.",
        trust: -2,
        hq: rand(4, 8),
        morale: -3,
      };
    }

    if (S.gasPending || (S.hqWantsGas && chance(0.65))) {
      S.gasPending = false;
      return makeGasEvent(playerAction, flags);
    }

    if (S.mode === "advanced" && spoilLevel() >= 8 && !S.airSpotted && S.day >= 2) {
      return makeAeroplaneEvent(flags);
    }
    if (S.airSpotted && spoilLevel() > 18 && chance(0.4)) {
      return makeAeroplaneEvent(flags);
    }

    const forceUseful = S.day <= 4 || flags.dug || S.rations === "short";
    if (!chance(forceUseful ? 0.42 : 0.3)) return null;

    const table = [
      { w: S.mode === "advanced" && spoilLevel() > 12 ? 14 : 7, f: () => makeAeroplaneEvent(flags) },
      { w: S.hqWantsGas || S.wind === "in" ? 10 : 5, f: () => makeGasEvent(playerAction, flags) },
      { w: S.rations === "issue" ? 8 : 3, f: () => makeShortRations() },
      {
        w: 10,
        f: () => ({
          id: "artillery",
          text: "Corps artillery drops a 'hate' on their support line. The quiet sector is quiet no longer for an hour.",
          trust: -rand(4, 10),
          ourLoss: chance(0.25) ? 1 : 0,
          theirLoss: rand(1, 4),
          morale: -2,
          hq: -rand(2, 5),
        }),
      },
      {
        w: 8,
        f: () => {
          S.inspectionTomorrow = true;
          return {
            id: "inspection_warn",
            text: "Word comes down: a staff visit tomorrow. Polish the war. Hide the washing line.",
            trust: 0,
            hq: rand(2, 5),
            morale: -1,
          };
        },
      },
      {
        w: 7,
        f: () => {
          S.greenReplacements = true;
          return {
            id: "green_enemy",
            text: "They have relief opposite. Fresh faces. New unit. They do not know the local customs yet.",
            trust: -rand(12, 22),
            morale: -3,
            hq: 0,
          };
        },
      },
      {
        w: 6,
        f: () => {
          S.greenReplacements = false;
          const n = rand(4, 12);
          S.men = clamp(S.men + n, 0, 140);
          return {
            id: "draft",
            text: `A draft of ${n} replacements arrives in the dark. Some are boys. The old hands teach them who not to shoot at breakfast.`,
            trust: 0,
            morale: rand(0, 3),
            hq: 0,
          };
        },
      },
      {
        w: 8,
        f: () => ({
          id: "rain",
          text: "Rain for fourteen hours. Rifles foul. Everyone hates the same sky.",
          trust: rand(1, 4),
          morale: -rand(2, 5),
          ourLoss: chance(0.2) ? 1 : 0,
        }),
      },
      {
        w: 5,
        f: () => ({
          id: "stretcher",
          text: "A wounded man cries between the lines. Both sides hold fire while stretcher-bearers crawl.",
          trust: rand(5, 12),
          morale: rand(1, 4),
          hq: rand(0, 4),
        }),
      },
      {
        w: 5,
        f: () => ({
          id: "paper",
          text: "Division demands a 'spirit of the offensive' report. Paper bullets. Still dangerous.",
          trust: 0,
          hq: rand(6, 12),
          morale: -2,
        }),
      },
      {
        w: 6,
        f: () => {
          S.rations = "rum";
          return {
            id: "rum",
            text: "Rum issue. Songs travel farther than they should. An NCO pretends not to hear the German chorus. A listening night would hold steadier for it.",
            trust: rand(3, 8),
            morale: rand(4, 8),
            hq: rand(2, 6),
          };
        },
      },
      {
        w: 5,
        f: () => {
          S.hqWantsRaid = true;
          return {
            id: "raid_pressure",
            text: "A brass hat at the rear wants a prisoner. Pressure for a raid within the week.",
            trust: -2,
            hq: rand(4, 8),
            morale: -3,
          };
        },
      },
      {
        w: 3,
        f: () => {
          S.greenReplacements = false;
          return {
            id: "old_company",
            text: "Opposite, the old company is back — men who knew the mealtime truce. A helmet tips, almost like a nod.",
            trust: rand(8, 15),
            morale: 2,
          };
        },
      },
    ];

    let total = table.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * total;
    for (const row of table) {
      r -= row.w;
      if (r <= 0) return row.f();
    }
    return table[0].f();
  }

  function makeAeroplaneEvent(flags) {
    S.airOverhead = true;
    if (mine) mine.flyPlane();
    const spoil = spoilLevel();
    const crater = mine && mine.craters.length;
    if (spoil >= 16 || crater || flags.dug) {
      S.airSpotted = true;
      S.hqSmellsMine = true;
      S.hqWantsRaid = true;
      S.hqWantsGas = true;
      S.gasPending = true;
      flags.air_spot = true;
      return {
        id: "aeroplane",
        text: crater
          ? "A kite over the crater. The observer will have the new earth on a plate. HQ will smell a mine."
          : "A biplane over the chalk dump. Fresh spoil shows white against the mud. They have seen the gallery you thought was secret.",
        trust: 0,
        hq: rand(8, 14),
        morale: -2,
        ourLoss: chance(0.2) ? 1 : 0,
      };
    }
    if (chance(0.35)) {
      S.hqWantsRaid = true;
      return {
        id: "aeroplane",
        text: "An aeroplane corrects a battery, then strafes the fire-step. Staff, seeing the photographs, want a raid to look busy.",
        trust: -2,
        hq: rand(3, 7),
        ourLoss: rand(0, 2),
        morale: -2,
      };
    }
    return {
      id: "aeroplane",
      text: "An aeroplane drones the sector and turns for home. No new earth worth a report — today.",
      trust: 0,
      hq: rand(0, 3),
      morale: -1,
    };
  }

  function makeGasEvent(playerAction, flags) {
    S.hqWantsGas = false;
    const towardUs = S.wind !== "out";
    const inGallery = S.mode === "advanced" && mine && mine.miners > 0;
    const sealed = mine && mine.sealed;
    let ourLoss = 0;
    let text;
    flags.gas = true;
    if (mine) mine.poolGas(towardUs ? 1.2 : 0.5, towardUs ? 1 : 0);

    if (towardUs && inGallery && !sealed) {
      const k = mine.killMiners(rand(3, 6));
      ourLoss += k + rand(1, 3);
      S.minersLost += k;
      S.gasPooled = true;
      text = "Gas. Heavier than air. It pours into the trench and down the shaft. The gallery is a death trap. The mining party does not come up.";
    } else if (towardUs && inGallery && sealed) {
      ourLoss += rand(0, 2);
      text = "Gas along the fire-step. You shut the shaft. The gallery is a shelter this once — the men below cough, and live.";
      flags.gas_shelter = true;
    } else if (towardUs) {
      ourLoss += playerAction === "quiet" ? rand(2, 5) : rand(1, 3);
      S.gasPooled = true;
      text = "Gas. It pools in the bays and the low ground. A quiet day leaves men in the holes where it settles.";
    } else {
      ourLoss += chance(0.3) ? 1 : 0;
      text = "Gas toward their line. The wind is a mercy. Your dugouts stay merely damp.";
    }
    return {
      id: "gas",
      text,
      trust: -rand(2, 6),
      hq: -rand(1, 4),
      morale: -rand(4, 8),
      ourLoss,
      theirLoss: towardUs ? 0 : rand(1, 3),
    };
  }

  function makeShortRations() {
    S.rations = "short";
    return {
      id: "short_rations",
      text: "Short rations. Morale thins. The kickers slow; a quiet day will not feel like rest.",
      trust: 0,
      morale: -rand(4, 8),
      hq: 0,
    };
  }

  function showSignal(text) {
    const el = $("map-signal");
    if (!el) return;
    el.textContent = text;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2200);
  }

  function checkEnd() {
    if (S.men <= 0) {
      S.gameOver = true;
      S.ending = "destroyed";
      return true;
    }
    if (S.hq >= 95) {
      S.gameOver = true;
      S.ending = "relieved";
      return true;
    }
    if (S.morale <= 5) {
      S.gameOver = true;
      S.ending = "mutiny";
      return true;
    }
    if (S.day >= DAYS_GOAL) {
      S.gameOver = true;
      if (S.trust >= 75 && S.casualties < 25 && S.systemLevel >= 2) S.ending = "liveletlive";
      else if (S.trust >= 55 && S.casualties < 40) S.ending = "quiet";
      else if (S.casualties < 20 && S.trust < 40) S.ending = "iron";
      else if (S.casualties >= 50) S.ending = "butcher";
      else S.ending = "survived";
      return true;
    }
    return false;
  }

  async function loadNewsreelCatalog() {
    if (newsreelCatalog) return newsreelCatalog;
    try {
      const res = await fetch(NEWSREEL_BASE + "catalog.json");
      if (!res.ok) throw new Error("catalog " + res.status);
      newsreelCatalog = await res.json();
    } catch (err) {
      console.warn("Newsreel catalog unavailable", err);
      newsreelCatalog = { clips: [] };
    }
    return newsreelCatalog;
  }

  function clipById(id) {
    if (!newsreelCatalog || !newsreelCatalog.clips) return null;
    return newsreelCatalog.clips.find((c) => c.id === id) || null;
  }

  function pickNewsreel(ctx) {
    if (!newsreelCatalog || !newsreelCatalog.clips) return null;
    const quietEnemy = ["quiet", "ritual", "signal"].includes(ctx.enemy);
    let best = null;
    let bestPri = -1;

    const aliases = {
      aeroplane: "night_flare",
      gas: "open_hostility",
      short_rations: "mud_attrition",
    };
    if (ctx.eventId && aliases[ctx.eventId]) {
      const aliased = clipById(aliases[ctx.eventId]);
      if (aliased) return Object.assign({}, aliased, { label: ctx.eventId === "aeroplane" ? "Aeroplane" : ctx.eventId === "gas" ? "Gas" : "Short Rations" });
    }
    if (ctx.flags && ctx.flags.mine_fired) {
      const crater = clipById("corps_artillery");
      if (crater) return Object.assign({}, crater, { label: "Mine Fired" });
    }

    for (const clip of newsreelCatalog.clips) {
      const m = clip.match || {};
      let ok = false;
      if (m.ending && ctx.ending && m.ending.includes(ctx.ending)) ok = true;
      if (m.eventId && ctx.eventId && m.eventId === ctx.eventId) ok = true;
      if (m.flag && ctx.flags && ctx.flags[m.flag]) ok = true;
      if (m.both && m.both.includes(ctx.player) && m.both.includes(ctx.enemy)) ok = true;
      if (m.player && m.player.includes(ctx.player) && !m.both && !m.enemyQuiet) ok = true;
      if (m.enemy && m.enemy.includes(ctx.enemy)) ok = true;
      if (m.enemyQuiet && m.player && m.player.includes(ctx.player) && quietEnemy) ok = true;
      if (m.atmosphere && !ctx.ending && !ctx.eventId) ok = true;
      if (!ok) continue;
      const pri = m.priority || 0;
      if (pri > bestPri) {
        bestPri = pri;
        best = clip;
      }
    }
    return best;
  }

  function buildDayContext(playerAction, enemyAction, ourLoss, theirLoss, extraFlags) {
    const flags = Object.assign({}, extraFlags || {});
    if (ourLoss === 0 && theirLoss === 0) flags.no_casualties = true;
    if (S.trust >= 70 && S.systemLevel >= 2) flags.high_trust = true;
    if (S.systemLevel === 0 && (playerAction === "aggressive" || enemyAction === "aggressive" || playerAction === "raid" || enemyAction === "raid")) {
      flags.hostility = true;
    }
    if (S.truceBroken || S.betrayalMemory >= 2) flags.betrayal = true;
    return {
      player: playerAction,
      enemy: enemyAction,
      eventId: S.eventId,
      flags,
      ending: null,
    };
  }

  function playNewsreel(clip) {
    const video = $("newsreel-video");
    const label = $("newsreel-label");
    const overlay = $("overlay-film");
    if (!clip || !video) {
      if (overlay) overlay.classList.remove("show");
      return;
    }
    lastClip = clip;
    label.textContent = clip.label || clip.id;
    video.src = NEWSREEL_BASE + clip.file;
    video.currentTime = 0;
    overlay.classList.add("show");
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
    const pip = $("pip");
    const pipVid = $("pip-video");
    if (pip && pipVid) {
      pipVid.src = NEWSREEL_BASE + clip.file;
      pip.classList.add("show");
    }
  }

  function stopNewsreel() {
    ["newsreel-video", "sgt-video", "pip-video"].forEach((id) => {
      const v = $(id);
      if (!v) return;
      v.pause();
      v.removeAttribute("src");
      v.load();
    });
    $("overlay-film").classList.remove("show");
    $("pip").classList.remove("show");
  }

  function showScreen(name) {
    document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
    $("screen-" + name).classList.add("active");
  }

  function renderStats() {
    const menPct = (S.men / START_MEN) * 100;
    $("stats").innerHTML = `
      <div class="stat">
        <div class="label">Day</div>
        <div class="value">${S.day}/${DAYS_GOAL}</div>
      </div>
      <div class="stat">
        <div class="label">Men</div>
        <div class="value">${S.men}</div>
        <div class="bar men"><i style="width:${clamp(menPct, 0, 100)}%"></i></div>
      </div>
      <div class="stat">
        <div class="label">Trust</div>
        <div class="value">${S.trust}</div>
        <div class="bar trust"><i style="width:${S.trust}%"></i></div>
      </div>
      <div class="stat">
        <div class="label">HQ</div>
        <div class="value">${S.hq}</div>
        <div class="bar hq"><i style="width:${S.hq}%"></i></div>
      </div>
      <div class="stat">
        <div class="label">Morale</div>
        <div class="value">${S.morale}</div>
        <div class="bar morale"><i style="width:${S.morale}%"></i></div>
      </div>`;
  }

  function renderChips() {
    const bits = [];
    bits.push(`<span class="chip">${systemName()}</span>`);
    const rCls = S.rations === "short" || S.rations === "raid_issue" ? "warn" : S.rations === "rum" ? "good" : "";
    bits.push(`<span class="chip ${rCls}">${rationsLabel()}</span>`);
    bits.push(`<span class="chip ${S.wind === "in" ? "warn" : ""}">${windLabel()}</span>`);
    if (S.airOverhead || S.airSpotted) {
      bits.push(`<span class="chip ${S.airSpotted ? "bad" : "warn"}">${S.airSpotted ? "Kite saw spoil" : "Aeroplane"}</span>`);
    }
    if (S.gasPooled || S.hqWantsGas) {
      bits.push(`<span class="chip bad">${S.gasPooled ? "Gas pooled" : "Gas threatened"}</span>`);
    }
    if (S.hqWantsRaid) bits.push(`<span class="chip warn">Raid demanded</span>`);
    if (S.mode === "advanced" && mine) {
      bits.push(`<span class="chip ${mine.spoil > 20 ? "warn" : ""}">Spoil ${Math.round(mine.spoil)}</span>`);
      bits.push(`<span class="chip">Miners ${mine.miners}</span>`);
    }
    $("chips").innerHTML = bits.join("");
  }

  function renderLog() {
    $("log").innerHTML = S.log.map((l) => `<p class="${l.t || ""}">${l.m}</p>`).join("");
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderActions() {
    const grid = $("actions");
    grid.innerHTML = "";
    const order = ["ritual", "quiet", "signal", "harass", "sniper", "aggressive", "raid"];
    for (const id of order) {
      const a = ACTIONS[id];
      const btn = document.createElement("button");
      btn.className = a.cls + (selectedPosture === id ? " selected" : "");
      btn.innerHTML = `<span class="name">${a.name}</span><span class="hint">${a.hint}</span>`;
      btn.addEventListener("click", () => onPosture(id));
      grid.appendChild(btn);
    }
    $("actions-label").textContent = S.mode === "advanced"
      ? (selectedPosture ? "Posture set — work the clay, or hold still" : "Choose today's posture, then the gallery")
      : "Choose today's posture";
  }

  function renderMineTools() {
    const host = $("mine-tools");
    if (!host) return;
    host.innerHTML = "";
    if (S.mode !== "advanced") return;
    for (const t of MINE_TOOLS) {
      const btn = document.createElement("button");
      btn.textContent = t.name;
      if (mine && mine.tool === t.id) btn.classList.add("selected");
      btn.addEventListener("click", () => {
        if (!selectedPosture) {
          $("mine-hint").textContent = "Set the day's posture first.";
          return;
        }
        mine.setTool(t.id);
        $("mine-hint").textContent = mine.message;
        if (t.id === "still") {
          onMineCommit({ tool: "still" });
          return;
        }
        renderMineTools();
      });
      host.appendChild(btn);
    }
  }

  function renderDayHeader() {
    $("day-title").textContent = `Day ${S.day}`;
    $("day-date").textContent = dateStr(S.day);
    $("banner-sub").textContent = S.mode === "advanced" ? "Flanders · line and clay" : "Flanders · 1915–1916";
  }

  function renderAll() {
    renderStats();
    renderChips();
    renderDayHeader();
    renderLog();
    renderActions();
    renderMineTools();
  }

  function onPosture(id) {
    if (!S || S.gameOver) return;
    if (S.mode === "beginner") {
      finishDay(id, null);
      return;
    }
    selectedPosture = id;
    renderActions();
    $("mine-hint").textContent = "Posture set. Tap the clay — advance, listen, charge, collapse — or hold still.";
  }

  function onMineCommit(action) {
    if (!S || S.gameOver || S.mode !== "advanced") return;
    if (!selectedPosture) {
      $("mine-hint").textContent = "Set the day's posture first.";
      return;
    }
    finishDay(selectedPosture, action);
  }

  function finishDay(playerAction, mineAction) {
    resolveDay(playerAction, mineAction);
    selectedPosture = null;
    renderAll();
    const clip = pickNewsreel(S.dayMeta || { player: playerAction });
    playNewsreel(clip);
    if (checkEnd()) {
      setTimeout(showEnding, 700);
      return;
    }
    S.day++;
    if (S.greenReplacements && chance(0.35)) S.greenReplacements = false;
    if (S.gasPooled && chance(0.5)) S.gasPooled = false;
    renderDayHeader();
    renderStats();
    renderChips();
  }

  function showEnding() {
    const e = ENDINGS[S.ending] || ENDINGS.survived;
    const endClip = pickNewsreel({
      player: S.lastPlayer,
      enemy: S.lastEnemy,
      eventId: null,
      flags: {},
      ending: S.ending,
    });
    stopNewsreel();
    const reelHtml = endClip
      ? `<div class="newsreel-frame">
          <video id="ending-newsreel-video" playsinline muted loop autoplay preload="metadata"
            src="${NEWSREEL_BASE + endClip.file}"></video>
        </div>
        <div class="newsreel-caption">
          <span class="newsreel-tag">Final reel</span>
          <span class="newsreel-label">${endClip.label || endClip.id}</span>
        </div>`
      : "";
    $("ending").innerHTML = `
      <h2>${e.title}</h2>
      <div class="epitaph">${e.epitaph}</div>
      ${reelHtml}
      <p>${e.text}</p>
      <div class="scoreboard">
        <div><span>Days held</span>${Math.min(S.day, DAYS_GOAL)}</div>
        <div><span>Men remaining</span>${S.men}</div>
        <div><span>Your casualties</span>${S.casualties}</div>
        <div><span>Enemy casualties (est.)</span>${S.enemyCasualties}</div>
        <div><span>Final trust</span>${S.trust}</div>
        <div><span>HQ suspicion</span>${S.hq}</div>
        <div><span>Ritual days</span>${S.ritualDays}</div>
        <div><span>Understanding</span>${systemName()}</div>
      </div>
      <p style="color:var(--khaki-dark);font-size:0.8rem">
        Historically, “live and let live” thrived in quiet sectors where units faced each other long enough to learn reciprocity —
        and withered under raids, reliefs, and high-command pressure for aggression.
      </p>`;
    showScreen("end");
    const ev = $("ending-newsreel-video");
    if (ev) {
      const p = ev.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  function sergeantBrief() {
    const lines = [];
    let clipId = "stand_to_dawn";
    let wrong = false;

    if (S.eventId === "christmas") {
      clipId = "christmas";
      lines.push("Christmas, sir. Don't you be the fool who spoils it. And don't you write it down.");
    } else if (S.hqWantsGas || S.gasPooled) {
      clipId = "open_hostility";
      lines.push("Gas goes downhill. If it comes, the gallery's a grave unless we've shut the shaft. I saw men learn that the hard way.");
    } else if (S.airSpotted || S.hqSmellsMine) {
      clipId = "raid_pressure";
      lines.push("That kite saw the chalk. Staff will want a show now — a raid, or they'll send something that pools in holes.");
    } else if (S.hqWantsRaid) {
      clipId = "raid_pressure";
      lines.push("They want a prisoner. Do it and they'll feed the raiding party like kings. The kickers will go hungry and quiet.");
    } else if (S.hq >= 60 || S.inspectionTomorrow) {
      clipId = "inspection_warning";
      lines.push("Staff's coming, or they will. Look busy. Don't wave at Fritz. Ritual fire fills a ledger.");
    } else if (S.trust >= 55 && S.systemLevel >= 1) {
      clipId = "high_trust";
      lines.push("They don't shoot at breakfast. Don't you start. I've seen a sector live on that for a month.");
    } else if (S.rations === "short" || S.rations === "raid_issue") {
      clipId = "mud_attrition";
      lines.push("Bully's thin. Hungry men dig slow and snap quick. A rum jar would do more than a speech.");
    } else if (S.mode === "advanced" && mine && mine.lastHeard) {
      clipId = "quiet_day";
      lines.push("I heard their picks myself. Keep the parapet still if you want to keep hearing them. A hate and you'll hear nothing.");
    } else if (S.mode === "advanced") {
      clipId = "quiet_day";
      lines.push("If you want the geophone to work, give me a quiet day. Ritual's all right if they know the hours.");
      if (mine && mine.spoil > 18) lines.push("And hide that chalk if you can. White earth photographs.");
    } else if (S.trust < 25) {
      clipId = "open_hostility";
      lines.push("No custom yet. Don't go over on a dare. Ritual first — same holes, same hours. Let them answer.");
    } else {
      clipId = "stand_to_dawn";
      lines.push("Stand-to, then the day. Don't be a hero and don't be a statue. The system is a habit, not a treaty.");
    }

    // Veteran wrong in a human way
    if (S.mode === "advanced" && mine && !mine.lastHeard && chance(0.4) && S.day > 2) {
      lines.push("Opposite's packed in the mining. Not a tap since Tuesday — I'd swear it.");
      wrong = true;
    } else if (S.hq >= 50 && chance(0.35)) {
      lines.push("HQ won't notice one quiet day. They never do.");
      wrong = true;
    } else if (S.wind === "in" && !S.hqWantsGas && chance(0.3)) {
      lines.push("Wind's nothing. Gas is a rumour this week.");
      wrong = true;
    }

    if (S.mode === "advanced" && lines.length < 2) {
      lines.push("Above and below are the same war. Break the truce on the fire-step and they'll blow the bay under your boots.");
    }

    return { clip: clipById(clipId) || pickNewsreel(S.dayMeta || { player: S.lastPlayer || "quiet" }), lines, wrong };
  }

  function openSergeant() {
    if (!S) return;
    const brief = sergeantBrief();
    const body = $("sgt-body");
    body.innerHTML = brief.lines.map((l) => `<p>${l}</p>`).join("") +
      `<p class="sys" style="color:var(--khaki-dark);font-style:italic;font-size:0.78rem">Sgt. Hale · old Regular · ${brief.wrong ? "sure of himself" : "watching the wire"}</p>`;
    const video = $("sgt-video");
    const label = $("sgt-label");
    const clip = brief.clip;
    if (clip && video) {
      label.textContent = clip.label || "Briefing";
      video.src = NEWSREEL_BASE + clip.file;
      video.currentTime = 0;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    }
    $("overlay-sergeant").classList.add("show");
  }

  function closeSergeant() {
    const v = $("sgt-video");
    if (v) v.pause();
    $("overlay-sergeant").classList.remove("show");
  }

  async function startFieldRadio() {
    if (typeof WWIRadio === "undefined") return;
    try {
      if (!fieldRadio) {
        fieldRadio = await WWIRadio.mount(document.body, {
          base: "assets/audio/",
          volume: 0.32,
          shuffle: true,
        });
      }
      await fieldRadio.play();
      if (fieldRadio.audio && fieldRadio.audio.paused) {
        setTimeout(() => { fieldRadio.play().catch(() => {}); }, 250);
      }
    } catch (err) {
      console.warn("Field radio could not start", err);
    }
  }

  function ensureMine() {
    const canvas = $("mine-canvas");
    if (!canvas || typeof Underground === "undefined") return;
    if (mine) {
      mine.reset();
    } else {
      mine = new Underground(canvas);
      mine.onCommit = onMineCommit;
    }
  }

  function startGame(mode) {
    newGame(mode);
    stopNewsreel();
    document.getElementById("app").classList.toggle("advanced", mode === "advanced");
    if (mode === "advanced") ensureMine();
    S.log = [
      {
        t: "event",
        m: "November 1915. You take over a waterlogged stretch of line. The previous company left odd notes: 'Don't snipe at 8am. They don't. We don't.'",
      },
      {
        t: "sys",
        m: mode === "advanced"
          ? `Day 1. ${S.men} men. A shaft already under the fire-step. Trust is thin. HQ is watching — and so is the clay.`
          : `Day 1. ${S.men} men. Trust across the wire is thin. HQ is watching somewhere behind the duckboards.`,
      },
      {
        t: "sys",
        m: mode === "advanced"
          ? "Set today's posture, then work the gallery — or hold still. They will answer above and below."
          : "Choose today's posture. The men opposite will answer in kind — eventually.",
      },
    ];
    showScreen("game");
    renderAll();
    void startFieldRadio();
    void loadNewsreelCatalog();
  }

  function animateChoice(mode) {
    const stage = $("choice-stage");
    stage.classList.remove("beginner-go", "advanced-go");
    void stage.offsetWidth;
    stage.classList.add(mode === "advanced" ? "advanced-go" : "beginner-go");
    window.setTimeout(() => startGame(mode), mode === "advanced" ? 1150 : 1250);
  }

  function bind() {
    $("btn-beginner").addEventListener("click", () => animateChoice("beginner"));
    $("btn-advanced").addEventListener("click", () => animateChoice("advanced"));
    $("btn-again").addEventListener("click", () => {
      showScreen("title");
      $("choice-stage").classList.remove("beginner-go", "advanced-go");
      $("banner-sub").textContent = "Flanders · 1915–1916";
    });
    $("btn-help").addEventListener("click", () => $("overlay-help").classList.add("show"));
    $("btn-help-close").addEventListener("click", () => $("overlay-help").classList.remove("show"));
    $("btn-film-close").addEventListener("click", () => {
      $("overlay-film").classList.remove("show");
      const v = $("newsreel-video");
      if (v) v.pause();
    });
    $("btn-sergeant").addEventListener("click", openSergeant);
    $("btn-sgt-close").addEventListener("click", closeSergeant);
    $("overlay-help").addEventListener("click", (e) => {
      if (e.target.id === "overlay-help") $("overlay-help").classList.remove("show");
    });
    $("overlay-film").addEventListener("click", (e) => {
      if (e.target.id === "overlay-film") {
        $("overlay-film").classList.remove("show");
        const v = $("newsreel-video");
        if (v) v.pause();
      }
    });
    $("overlay-sergeant").addEventListener("click", (e) => {
      if (e.target.id === "overlay-sergeant") closeSergeant();
    });
  }

  void loadNewsreelCatalog();
  bind();
})();
