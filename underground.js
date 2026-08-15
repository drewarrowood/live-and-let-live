/**
 * WWI mining / sapping view — clay, galleries, listening, camouflets.
 * Cross-section of no man's land. Interaction is spatial (tap a cell), not a mood list.
 */
(function (global) {
  "use strict";

  const COLS = 11;
  const ROWS = 5;
  const OUR = 1;
  const THEIR = 2;

  function Underground(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.tool = "advance";
    this.hover = null;
    this.anim = 0;
    this.flash = null;
    this.planeX = -40;
    this.planeActive = false;
    this.gasLevel = 0;
    this.gasDir = 0;
    this.message = "";
    this.onCommit = null;
    this.reset();
    this._bind();
    this._tick = this._tick.bind(this);
    this._raf = requestAnimationFrame(this._tick);
  }

  Underground.prototype.reset = function () {
    this.grid = [];
    for (let r = 0; r < ROWS; r++) {
      this.grid[r] = [];
      for (let c = 0; c < COLS; c++) {
        this.grid[r][c] = { owner: 0, collapsed: false, charged: 0, heard: false };
      }
    }
    // British shaft and a short gallery under our front
    this._own(1, 0, OUR);
    this._own(1, 1, OUR);
    this._own(2, 1, OUR);
    // German shaft and gallery
    this._own(9, 0, THEIR);
    this._own(9, 1, THEIR);
    this._own(8, 1, THEIR);
    this._own(7, 1, THEIR);

    this.spoil = 0;
    this.craters = [];
    this.sealed = false;
    this.miners = 8;
    this.revealed = {};
    this.lastHeard = false;
    this.pending = null;
    this.message = "Clay under no man's land. Tap a working to act.";
    this.gasLevel = 0;
    this.planeActive = false;
  };

  Underground.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
  };

  Underground.prototype._own = function (c, r, who) {
    if (!this._in(c, r)) return;
    this.grid[r][c].owner = who;
    this.grid[r][c].collapsed = false;
  };

  Underground.prototype._in = function (c, r) {
    return c >= 0 && c < COLS && r >= 0 && r < ROWS;
  };

  Underground.prototype._key = function (c, r) {
    return c + "," + r;
  };

  Underground.prototype.setTool = function (tool) {
    this.tool = tool;
    this.pending = null;
    if (tool === "still") {
      this.message = "Hold still. No spoil. Ears open if the line above is quiet.";
    } else if (tool === "advance") {
      this.message = "Tap clay next to your gallery. Clay-kicking makes spoil.";
    } else if (tool === "listen") {
      this.message = "Tap a bay you hold. A geophone needs a still parapet.";
    } else if (tool === "charge") {
      this.message = "Tap a chamber to charge a camouflet or a mine.";
    } else if (tool === "collapse") {
      this.message = "Tap your timber to blow it — seal gas, or stop their gallery.";
    }
  };

  Underground.prototype.ourCells = function () {
    const out = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[r][c].owner === OUR && !this.grid[r][c].collapsed) out.push({ c, r });
      }
    }
    return out;
  };

  Underground.prototype.theirCells = function (onlyKnown) {
    const out = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.owner === THEIR && !cell.collapsed) {
          if (!onlyKnown || this.revealed[this._key(c, r)] || cell.heard) out.push({ c, r });
        }
      }
    }
    return out;
  };

  Underground.prototype.head = function (who) {
    let best = null;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = this.grid[r][c];
        if (cell.owner !== who || cell.collapsed) continue;
        if (!best) best = { c, r };
        else if (who === OUR && c >= best.c) best = { c, r };
        else if (who === THEIR && c <= best.c) best = { c, r };
      }
    }
    return best;
  };

  Underground.prototype.neighbors = function (c, r) {
    return [
      [c - 1, r],
      [c + 1, r],
      [c, r - 1],
      [c, r + 1],
    ].filter(([x, y]) => this._in(x, y));
  };

  Underground.prototype.canAdvance = function (c, r) {
    if (!this._in(c, r)) return false;
    const cell = this.grid[r][c];
    if (cell.owner || cell.collapsed) return false;
    return this.neighbors(c, r).some(([x, y]) => {
      const n = this.grid[y][x];
      return n.owner === OUR && !n.collapsed;
    });
  };

  Underground.prototype.isOurs = function (c, r) {
    return this._in(c, r) && this.grid[r][c].owner === OUR && !this.grid[r][c].collapsed;
  };

  Underground.prototype.adjacentToThem = function (c, r) {
    return this.neighbors(c, r).some(([x, y]) => {
      const n = this.grid[y][x];
      return n.owner === THEIR && !n.collapsed;
    });
  };

  Underground.prototype.underTheirLine = function (c) {
    return c >= 9;
  };

  Underground.prototype.underOurLine = function (c) {
    return c <= 1;
  };

  Underground.prototype.knows = function (c, r) {
    return !!this.revealed[this._key(c, r)] || (this._in(c, r) && this.grid[r][c].heard);
  };

  Underground.prototype.layout = function () {
    const w = this.canvas.clientWidth || 300;
    const h = this.canvas.clientHeight || 160;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pad = 6;
    const surfaceH = Math.max(22, Math.floor(h * 0.2));
    const gridH = h - surfaceH - pad * 2;
    const gridW = w - pad * 2;
    return {
      w,
      h,
      pad,
      surfaceH,
      cellW: gridW / COLS,
      cellH: gridH / ROWS,
      ox: pad,
      oy: pad + surfaceH,
    };
  };

  Underground.prototype.cellAt = function (px, py) {
    const L = this.layout();
    const c = Math.floor((px - L.ox) / L.cellW);
    const r = Math.floor((py - L.oy) / L.cellH);
    if (!this._in(c, r)) return null;
    return { c, r };
  };

  Underground.prototype._bind = function () {
    const el = this.canvas;
    el.addEventListener("pointermove", (ev) => {
      const rect = el.getBoundingClientRect();
      this.hover = this.cellAt(ev.clientX - rect.left, ev.clientY - rect.top);
    });
    el.addEventListener("pointerleave", () => {
      this.hover = null;
    });
    el.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      const rect = el.getBoundingClientRect();
      const hit = this.cellAt(ev.clientX - rect.left, ev.clientY - rect.top);
      if (this.tool === "still") {
        this.pending = { tool: "still" };
        if (this.onCommit) this.onCommit(this.pending);
        return;
      }
      if (!hit) return;
      if (!this._validTap(hit.c, hit.r)) {
        this.flash = { c: hit.c, r: hit.r, t: 12, bad: true };
        return;
      }
      this.pending = { tool: this.tool, c: hit.c, r: hit.r };
      this.flash = { c: hit.c, r: hit.r, t: 16, bad: false };
      if (this.onCommit) this.onCommit(this.pending);
    });
  };

  Underground.prototype._validTap = function (c, r) {
    if (this.tool === "advance") return this.canAdvance(c, r);
    if (this.tool === "listen") return this.isOurs(c, r);
    if (this.tool === "charge") return this.isOurs(c, r);
    if (this.tool === "collapse") return this.isOurs(c, r);
    return false;
  };

  Underground.prototype.commitAdvance = function (c, r, pace) {
    if (!pace) {
      this.message = "The kickers are too thin or too hungry to cut clay today.";
      return { ok: false, reason: "pace" };
    }
    if (!this.canAdvance(c, r) || this.miners <= 0) {
      this.message = "No working face there — or no miners left.";
      return { ok: false, reason: "blocked" };
    }
    this._own(c, r, OUR);
    this.spoil = Math.min(100, this.spoil + 10 + (r > 2 ? 4 : 0));
    this.sealed = false;
    this.message = "Clay out. Chalk on the dump.";
    return { ok: true, spoil: this.spoil, underThem: this.underTheirLine(c), nearThem: this.adjacentToThem(c, r) };
  };

  Underground.prototype.commitListen = function (c, r, canHear) {
    if (!this.isOurs(c, r)) return { ok: false, heard: false, cells: [] };
    const found = [];
    if (canHear) {
      for (let rr = 0; rr < ROWS; rr++) {
        for (let cc = 0; cc < COLS; cc++) {
          const cell = this.grid[rr][cc];
          if (cell.owner === THEIR && !cell.collapsed) {
            const d = Math.abs(cc - c) + Math.abs(rr - r);
            if (d <= 6) {
              cell.heard = true;
              this.revealed[this._key(cc, rr)] = true;
              found.push({ c: cc, r: rr });
            }
          }
        }
      }
      this.lastHeard = found.length > 0;
      this.message = found.length
        ? "Picks. Close. Timber answers timber."
        : "The clay is quiet — or they are holding still.";
    } else {
      this.lastHeard = false;
      this.message = "Nothing but the hate above. The geophone is blind.";
    }
    return { ok: true, heard: this.lastHeard, cells: found };
  };

  Underground.prototype.commitCharge = function (c, r) {
    if (!this.isOurs(c, r)) return { ok: false };
    this.grid[r][c].charged = OUR;
    this.message = this.underTheirLine(c)
      ? "Mine charged under their fire-step."
      : this.adjacentToThem(c, r)
        ? "Camouflet charged against their gallery."
        : "Charge laid. A long fuse and a longer wait.";
    return {
      ok: true,
      underThem: this.underTheirLine(c),
      nearThem: this.adjacentToThem(c, r),
    };
  };

  Underground.prototype.commitCollapse = function (c, r) {
    if (!this.isOurs(c, r)) return { ok: false };
    this.grid[r][c].collapsed = true;
    this.grid[r][c].charged = 0;
    this.sealed = true;
    this.spoil = Math.min(100, this.spoil + 6);
    this.message = "Gallery blown. The shaft can be shut against gas — and against them.";
    return { ok: true, sealed: true };
  };

  Underground.prototype.fireCharge = function (who) {
    const hits = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (this.grid[r][c].charged !== who) continue;
        hits.push({ c, r, underThem: this.underTheirLine(c), underUs: this.underOurLine(c) });
        this._blast(c, r, who);
      }
    }
    return hits;
  };

  Underground.prototype._blast = function (c, r, who) {
    this.grid[r][c].charged = 0;
    this.grid[r][c].collapsed = true;
    this.craters.push({ c, t: 80 });
    this.spoil = Math.min(100, this.spoil + 18);
    for (const [x, y] of this.neighbors(c, r)) {
      const n = this.grid[y][x];
      if (n.owner && n.owner !== who) {
        n.collapsed = true;
        n.owner = 0;
      } else if (n.owner === who && Math.random() < 0.35) {
        n.collapsed = true;
      }
    }
    if (this.grid[r][c].owner === who) this.grid[r][c].owner = 0;
  };

  Underground.prototype.enemyStep = function (aggressive) {
    const head = this.head(THEIR);
    if (!head) {
      this._own(9, 1, THEIR);
      return { ok: true, c: 9, r: 1, meet: false };
    }
    if (aggressive) {
      const our = this.head(OUR);
      if (our && this.adjacentToThem(our.c, our.r)) {
        this.grid[our.r][our.c].charged = THEIR;
        return { ok: true, camouflet: true, c: our.c, r: our.r };
      }
    }
    const tries = [
      [head.c - 1, head.r],
      [head.c - 1, Math.min(ROWS - 1, head.r + 1)],
      [head.c - 1, Math.max(0, head.r - 1)],
      [head.c, Math.min(ROWS - 1, head.r + 1)],
      [head.c, Math.max(0, head.r - 1)],
    ];
    for (const [c, r] of tries) {
      if (!this._in(c, r)) continue;
      const cell = this.grid[r][c];
      if (cell.collapsed) continue;
      if (cell.owner === OUR) return { ok: true, meet: true, c, r };
      if (cell.owner === 0) {
        this._own(c, r, THEIR);
        const meet = this.neighbors(c, r).some(([x, y]) => this.grid[y][x].owner === OUR && !this.grid[y][x].collapsed);
        return { ok: true, c, r, meet };
      }
    }
    return { ok: false };
  };

  Underground.prototype.floodOrCamouflet = function () {
    const our = this.ourCells();
    if (!our.length || this.miners <= 0) return { ok: false };
    const target = our[our.length - 1];
    this.grid[target.r][target.c].collapsed = true;
    this.grid[target.r][target.c].owner = 0;
    const killed = Math.min(this.miners, 2 + Math.floor(Math.random() * 3));
    this.miners = Math.max(0, this.miners - killed);
    this.message = "They blew a camouflet into our gallery — or flooded the bay.";
    return { ok: true, killed, c: target.c, r: target.r };
  };

  Underground.prototype.killMiners = function (n) {
    const k = Math.min(this.miners, n);
    this.miners -= k;
    return k;
  };

  Underground.prototype.decaySpoil = function (n) {
    this.spoil = Math.max(0, this.spoil - (n || 3));
  };

  Underground.prototype.flyPlane = function () {
    this.planeActive = true;
    this.planeX = -50;
  };

  Underground.prototype.poolGas = function (level, towardUs) {
    this.gasLevel = level;
    this.gasDir = towardUs ? 1 : towardUs === 0 ? 0 : -1;
  };

  Underground.prototype.clearGas = function () {
    this.gasLevel = Math.max(0, this.gasLevel - 0.25);
  };

  Underground.prototype.snapshot = function () {
    return {
      spoil: this.spoil,
      miners: this.miners,
      sealed: this.sealed,
      craters: this.craters.length,
      ourCount: this.ourCells().length,
      theirKnown: this.theirCells(true).length,
      head: this.head(OUR),
      theirHead: this.head(THEIR),
      lastHeard: this.lastHeard,
    };
  };

  Underground.prototype._tick = function () {
    this.anim += 1;
    if (this.flash && --this.flash.t <= 0) this.flash = null;
    if (this.planeActive) {
      this.planeX += 2.2;
      if (this.planeX > (this.canvas.clientWidth || 400) + 40) this.planeActive = false;
    }
    if (this.gasLevel > 0 && this.anim % 20 === 0) this.gasLevel = Math.max(0, this.gasLevel - 0.04);
    this.draw();
    this._raf = requestAnimationFrame(this._tick);
  };

  Underground.prototype.draw = function () {
    const ctx = this.ctx;
    const L = this.layout();
    ctx.clearRect(0, 0, L.w, L.h);

    // Sky / surface
    const sky = ctx.createLinearGradient(0, 0, 0, L.surfaceH + L.pad);
    sky.addColorStop(0, "#2a3228");
    sky.addColorStop(1, "#3a3428");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, L.w, L.surfaceH + L.pad);

    // Trenches on surface
    ctx.fillStyle = "rgba(74,124,89,0.45)";
    ctx.fillRect(L.ox, 8, L.cellW * 2.1, L.surfaceH - 10);
    ctx.fillStyle = "rgba(139,46,46,0.4)";
    ctx.fillRect(L.ox + L.cellW * 8.8, 8, L.cellW * 2.1, L.surfaceH - 10);
    ctx.fillStyle = "rgba(200,190,160,0.28)";
    ctx.font = "9px Georgia, serif";
    ctx.fillText("Your line", L.ox + 4, 18);
    ctx.fillText("Their line", L.ox + L.cellW * 8.9, 18);

    // Spoil heaps
    if (this.spoil > 4) {
      const heap = Math.min(18, 4 + this.spoil / 8);
      ctx.fillStyle = "#c9c2a4";
      ctx.beginPath();
      ctx.moveTo(L.ox + L.cellW * 1.6, L.surfaceH + L.pad - 2);
      ctx.lineTo(L.ox + L.cellW * 2.1, L.surfaceH + L.pad - 2 - heap);
      ctx.lineTo(L.ox + L.cellW * 2.8, L.surfaceH + L.pad - 2);
      ctx.fill();
    }

    // Craters
    this.craters.forEach((cr) => {
      ctx.fillStyle = "rgba(20,16,12,0.7)";
      ctx.beginPath();
      ctx.ellipse(L.ox + (cr.c + 0.5) * L.cellW, L.surfaceH, L.cellW * 0.45, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Wire
    ctx.strokeStyle = "rgba(160,150,120,0.25)";
    ctx.beginPath();
    ctx.moveTo(L.ox + L.cellW * 2.2, 14);
    ctx.lineTo(L.ox + L.cellW * 8.7, 14);
    ctx.stroke();

    // Earth
    ctx.fillStyle = "#2a2218";
    ctx.fillRect(0, L.oy - 2, L.w, L.h - L.oy + 2);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = L.ox + c * L.cellW;
        const y = L.oy + r * L.cellH;
        const cell = this.grid[r][c];
        const valid = this._validTap(c, r);
        const hover = this.hover && this.hover.c === c && this.hover.r === r;

        ctx.fillStyle = r % 2 ? "#32281e" : "#2c241c";
        ctx.fillRect(x + 0.5, y + 0.5, L.cellW - 1, L.cellH - 1);

        if (cell.collapsed) {
          ctx.fillStyle = "#1a140f";
          ctx.fillRect(x + 2, y + 2, L.cellW - 4, L.cellH - 4);
          ctx.strokeStyle = "#5a4030";
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 3);
          ctx.lineTo(x + L.cellW - 3, y + L.cellH - 3);
          ctx.stroke();
        } else if (cell.owner === OUR) {
          ctx.fillStyle = "#3d4a32";
          ctx.fillRect(x + 2, y + 2, L.cellW - 4, L.cellH - 4);
          ctx.strokeStyle = "#8a7d5c";
          ctx.strokeRect(x + 3, y + 3, L.cellW - 6, L.cellH - 6);
          if (cell.charged === OUR) {
            ctx.fillStyle = "#c45a3a";
            ctx.beginPath();
            ctx.arc(x + L.cellW / 2, y + L.cellH / 2, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (cell.owner === THEIR && (this.knows(c, r) || cell.heard)) {
          ctx.fillStyle = "#4a2a28";
          ctx.fillRect(x + 2, y + 2, L.cellW - 4, L.cellH - 4);
          ctx.strokeStyle = "#a06060";
          ctx.strokeRect(x + 3, y + 3, L.cellW - 6, L.cellH - 6);
          if (cell.charged === THEIR) {
            ctx.fillStyle = "#d4a84b";
            ctx.fillRect(x + L.cellW / 2 - 2, y + L.cellH / 2 - 2, 4, 4);
          }
        }

        if (valid) {
          const pulse = 0.25 + 0.2 * Math.sin(this.anim / 10);
          ctx.strokeStyle = "rgba(212,168,75," + (hover ? 0.95 : 0.45 + pulse) + ")";
          ctx.lineWidth = hover ? 2 : 1;
          ctx.strokeRect(x + 1, y + 1, L.cellW - 2, L.cellH - 2);
          ctx.lineWidth = 1;
        }

        if (this.flash && this.flash.c === c && this.flash.r === r) {
          ctx.fillStyle = this.flash.bad ? "rgba(180,60,60,0.35)" : "rgba(212,168,75,0.28)";
          ctx.fillRect(x, y, L.cellW, L.cellH);
        }
      }
    }

    // Listening rings
    if (this.tool === "listen" && this.hover && this.isOurs(this.hover.c, this.hover.r)) {
      const cx = L.ox + (this.hover.c + 0.5) * L.cellW;
      const cy = L.oy + (this.hover.r + 0.5) * L.cellH;
      ctx.strokeStyle = "rgba(168,196,212,0.45)";
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + (this.anim % 20), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gas pool (heavier than air — settles low)
    if (this.gasLevel > 0.05) {
      const g = ctx.createLinearGradient(0, L.oy, 0, L.h);
      g.addColorStop(0, "rgba(120,160,80,0)");
      g.addColorStop(1, "rgba(120,160,80," + Math.min(0.45, this.gasLevel * 0.35) + ")");
      ctx.fillStyle = g;
      const shift = this.gasDir > 0 ? 0 : this.gasDir < 0 ? L.w * 0.35 : L.w * 0.15;
      ctx.fillRect(shift, L.oy + L.cellH * 2, L.w * 0.7, L.h);
    }

    // Plane
    if (this.planeActive) {
      ctx.fillStyle = "#d8d0b8";
      ctx.save();
      ctx.translate(this.planeX, 10);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(16, 2);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(4, -3, 10, 2);
      ctx.restore();
    }

    // Caption
    ctx.fillStyle = "rgba(232,223,200,0.72)";
    ctx.font = "10px Georgia, serif";
    ctx.fillText(this.message, L.pad, L.h - 5);
    ctx.fillStyle = "rgba(196,184,150,0.55)";
    ctx.fillText("Miners " + this.miners + " · Spoil " + Math.round(this.spoil), L.w - 108, L.h - 5);
  };

  Underground.COLS = COLS;
  Underground.ROWS = ROWS;
  Underground.OUR = OUR;
  Underground.THEIR = THEIR;

  global.Underground = Underground;
})(typeof window !== "undefined" ? window : globalThis);
