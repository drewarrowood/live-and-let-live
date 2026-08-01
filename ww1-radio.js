/**
 * WWI public-domain background radio
 * Drop-in: <script src="ww1-radio.js"></script> then WWIRadio.mount(document.body)
 * Tracks: assets/audio/*.mp3 + playlist.json
 */
(function (global) {
  const DEFAULT_BASE = "assets/audio/";

  const FALLBACK_PLAYLIST = [
    { file: "01_pack_up_your_troubles.mp3", title: "Pack Up Your Troubles", year: "1915" },
    { file: "02_over_there_caruso.mp3", title: "Over There (Caruso)", year: "1917" },
    { file: "03_over_there_kimbal.mp3", title: "Over There (Kimbal)", year: "1917" },
    { file: "04_tipperary.mp3", title: "Tipperary", year: "1914" },
    { file: "05_keep_the_home_fires_burning.mp3", title: "Keep the Home-Fires Burning", year: "1914" },
    { file: "06_long_long_trail.mp3", title: "There's a Long, Long Trail", year: "1914" },
    { file: "07_roses_of_picardy.mp3", title: "Roses of Picardy", year: "1916" },
    { file: "08_how_ya_gonna_keep_em.mp3", title: "How Ya Gonna Keep 'Em Down on the Farm", year: "1919" },
  ];

  function css() {
    return `
    .ww1-radio {
      position: fixed; bottom: 14px; right: 14px; z-index: 9999;
      width: min(340px, calc(100vw - 28px));
      background: rgba(18, 22, 18, 0.94);
      border: 1px solid #4a5a3a;
      border-radius: 12px;
      box-shadow: 0 12px 40px rgba(0,0,0,.55);
      color: #e8e6d8;
      font: 13px/1.35 "Segoe UI", system-ui, sans-serif;
      backdrop-filter: blur(8px);
      overflow: hidden;
    }
    .ww1-radio header {
      display: flex; align-items: center; justify-content: space-between;
      gap: .5rem; padding: .55rem .75rem;
      background: linear-gradient(180deg, #2a3320, #1a2118);
      border-bottom: 1px solid #3d4a30;
      cursor: move; user-select: none;
    }
    .ww1-radio header strong { letter-spacing: .08em; font-size: 11px; color: #c9b96a; }
    .ww1-radio .badge { font-size: 10px; color: #8a9a70; }
    .ww1-radio .body { padding: .65rem .75rem .75rem; }
    .ww1-radio .now {
      min-height: 2.4em; margin: 0 0 .55rem;
      color: #d8d4c0; font-size: 12.5px;
    }
    .ww1-radio .now em { color: #8a9a70; font-style: normal; font-size: 11px; }
    .ww1-radio .row { display: flex; gap: .35rem; flex-wrap: wrap; margin-bottom: .5rem; }
    .ww1-radio button, .ww1-radio select {
      background: #243020; color: #e8e6d8; border: 1px solid #4a5a3a;
      border-radius: 8px; padding: .4rem .55rem; cursor: pointer; font: inherit;
    }
    .ww1-radio button:hover { border-color: #c9b96a; color: #fff; }
    .ww1-radio button.active { background: #3a4a28; border-color: #c9b96a; }
    .ww1-radio input[type=range] { width: 100%; accent-color: #c9b96a; }
    .ww1-radio .vol { display: flex; align-items: center; gap: .5rem; margin-top: .35rem; }
    .ww1-radio .vol label { font-size: 11px; color: #8a9a70; min-width: 3.2em; }
    .ww1-radio .legal {
      margin: .55rem 0 0; font-size: 10px; color: #6a7a58; line-height: 1.3;
    }
    .ww1-radio.minimized .body { display: none; }
    .ww1-radio select { flex: 1; min-width: 0; }
    .ww1-radio .status-dot {
      display: inline-block; width: 7px; height: 7px; border-radius: 50%;
      background: #6a7a58; margin-right: 6px; vertical-align: middle;
    }
    .ww1-radio .status-dot.on { background: #7dba5c; box-shadow: 0 0 6px #7dba5c; }
    `;
  }

  class WWIRadio {
    constructor(opts = {}) {
      this.base = opts.base || DEFAULT_BASE;
      this.playlist = opts.playlist || FALLBACK_PLAYLIST.slice();
      this.index = 0;
      this.shuffle = !!opts.shuffle;
      this._wantPlay = false;
      this._failStreak = 0;
      this.audio = new Audio();
      this.audio.preload = "auto";
      this.audio.volume = opts.volume != null ? opts.volume : 0.35;
      this.audio.addEventListener("ended", () => this.next(true));
      this.audio.addEventListener("play", () => {
        this._wantPlay = true;
        this._failStreak = 0;
        this._updateUI();
      });
      this.audio.addEventListener("pause", () => this._updateUI());
      this.audio.addEventListener("playing", () => this._updateUI());
      this.audio.addEventListener("waiting", () => this._updateUI());
      this.audio.addEventListener("error", () => {
        console.warn("[WWIRadio] failed to load", this.currentSrc());
        this._failStreak++;
        // Avoid infinite skip loops if the whole pack is missing
        if (this._failStreak < this.playlist.length) this.next(this._wantPlay);
        else this._updateUI();
      });
      this.root = null;
      this._dragging = null;
    }

    current() {
      return this.playlist[this.index] || this.playlist[0];
    }
    currentSrc() {
      const t = this.current();
      return t ? this.base + t.file : "";
    }

    async loadPlaylist() {
      try {
        const r = await fetch(this.base + "playlist.json", { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length) this.playlist = data;
        }
      } catch (_) {
        /* use fallback */
      }
      return this.playlist;
    }

    async mount(parent = document.body) {
      await this.loadPlaylist();
      if (!document.getElementById("ww1-radio-style")) {
        const style = document.createElement("style");
        style.id = "ww1-radio-style";
        style.textContent = css();
        document.head.appendChild(style);
      }
      const el = document.createElement("div");
      el.className = "ww1-radio";
      el.innerHTML = `
        <header>
          <div>
            <strong><span class="status-dot" data-dot></span>WWI FIELD RADIO</strong>
            <div class="badge">Public domain · 1914–1919 78s</div>
          </div>
          <button type="button" data-act="min" title="Minimize">—</button>
        </header>
        <div class="body">
          <p class="now" data-now>Loading…</p>
          <div class="row">
            <button type="button" data-act="prev" title="Previous">⏮</button>
            <button type="button" data-act="play" title="Play / Pause">▶</button>
            <button type="button" data-act="next" title="Next">⏭</button>
            <button type="button" data-act="shuffle" title="Shuffle">⧉</button>
          </div>
          <div class="row">
            <select data-track></select>
          </div>
          <div class="vol">
            <label>Vol</label>
            <input type="range" min="0" max="1" step="0.01" value="${this.audio.volume}" data-vol />
          </div>
          <p class="legal">Historical 78rpm transfers (Internet Archive / George Blood). Compositions & period recordings are public domain in the US. Tap ▶ if sound does not start.</p>
        </div>`;
      parent.appendChild(el);
      this.root = el;
      this._bind();
      this._fillSelect();
      // Prefer a random first track when shuffle is on so it feels "live"
      if (this.shuffle && this.playlist.length > 1) {
        this.index = Math.floor(Math.random() * this.playlist.length);
      }
      await this.load(this.index, false);
      return this;
    }

    _bind() {
      const el = this.root;
      el.querySelector("[data-act=play]").onclick = () => this.toggle();
      el.querySelector("[data-act=next]").onclick = () => this.next(true);
      el.querySelector("[data-act=prev]").onclick = () => this.prev(true);
      el.querySelector("[data-act=shuffle]").onclick = (e) => {
        this.shuffle = !this.shuffle;
        e.currentTarget.classList.toggle("active", this.shuffle);
      };
      if (this.shuffle) {
        el.querySelector("[data-act=shuffle]").classList.add("active");
      }
      el.querySelector("[data-act=min]").onclick = () => el.classList.toggle("minimized");
      el.querySelector("[data-vol]").oninput = (e) => {
        this.audio.volume = Number(e.target.value);
      };
      el.querySelector("[data-track]").onchange = (e) => {
        this.load(Number(e.target.value), true);
      };
      // drag
      const head = el.querySelector("header");
      head.addEventListener("pointerdown", (ev) => {
        if (ev.target.closest("button")) return;
        const r = el.getBoundingClientRect();
        this._dragging = {
          dx: ev.clientX - r.left,
          dy: ev.clientY - r.top,
        };
        el.setPointerCapture(ev.pointerId);
      });
      el.addEventListener("pointermove", (ev) => {
        if (!this._dragging) return;
        el.style.left = ev.clientX - this._dragging.dx + "px";
        el.style.top = ev.clientY - this._dragging.dy + "px";
        el.style.right = "auto";
        el.style.bottom = "auto";
      });
      el.addEventListener("pointerup", () => {
        this._dragging = null;
      });
    }

    _fillSelect() {
      const sel = this.root.querySelector("[data-track]");
      sel.innerHTML = this.playlist
        .map(
          (t, i) =>
            `<option value="${i}">${t.year ? t.year + " · " : ""}${escapeHtml(t.title)}</option>`
        )
        .join("");
    }

    _updateUI() {
      if (!this.root) return;
      const t = this.current();
      const now = this.root.querySelector("[data-now]");
      const playing = !this.audio.paused && !this.audio.ended;
      now.innerHTML = t
        ? `<strong>${escapeHtml(t.title)}</strong><br/><em>${escapeHtml(t.note || t.year || "")}</em>`
        : "—";
      const playBtn = this.root.querySelector("[data-act=play]");
      playBtn.textContent = playing ? "❚❚" : "▶";
      const dot = this.root.querySelector("[data-dot]");
      if (dot) dot.classList.toggle("on", playing);
      const sel = this.root.querySelector("[data-track]");
      if (sel) sel.value = String(this.index);
    }

    /**
     * Load track i. Returns a promise that resolves when enough data is ready
     * (or on error). Optionally starts playback.
     */
    load(i, autoplay) {
      if (!this.playlist.length) return Promise.resolve();
      this.index = ((i % this.playlist.length) + this.playlist.length) % this.playlist.length;
      const src = this.currentSrc();
      this._wantPlay = !!autoplay;

      return new Promise((resolve) => {
        const audio = this.audio;
        const onReady = () => {
          cleanup();
          this._updateUI();
          if (autoplay) {
            this._startPlayback().finally(resolve);
          } else {
            resolve();
          }
        };
        const onError = () => {
          cleanup();
          this._updateUI();
          resolve();
        };
        const cleanup = () => {
          audio.removeEventListener("canplay", onReady);
          audio.removeEventListener("loadeddata", onReady);
          audio.removeEventListener("error", onError);
        };

        audio.addEventListener("canplay", onReady, { once: true });
        audio.addEventListener("loadeddata", onReady, { once: true });
        audio.addEventListener("error", onError, { once: true });

        // Force a fresh load so we don't stick on a poster/first-buffer frame
        if (audio.src !== new URL(src, location.href).href) {
          audio.src = src;
        } else {
          audio.src = src;
        }
        audio.load();
        this._updateUI();

        // If already buffered enough (cached), canplay may have already fired
        if (audio.readyState >= 2) {
          onReady();
        }
      });
    }

    async _startPlayback() {
      try {
        // Resume AudioContext-style unlock isn't needed for HTMLAudioElement,
        // but play() must happen (or continue) from a user gesture when possible.
        await this.audio.play();
        this._wantPlay = true;
        this._failStreak = 0;
      } catch (err) {
        console.warn("[WWIRadio] play blocked or failed:", err && err.message ? err.message : err);
        // Retry once after a short buffer wait
        try {
          await new Promise((r) => setTimeout(r, 180));
          await this.audio.play();
          this._wantPlay = true;
        } catch (err2) {
          console.warn("[WWIRadio] retry play failed:", err2 && err2.message ? err2.message : err2);
        }
      }
      this._updateUI();
    }

    play() {
      this._wantPlay = true;
      if (!this.audio.src) {
        return this.load(this.index, true);
      }
      // If media never got past HAVE_NOTHING, reload then play
      if (this.audio.readyState < 2) {
        return this.load(this.index, true);
      }
      return this._startPlayback();
    }
    pause() {
      this._wantPlay = false;
      this.audio.pause();
      this._updateUI();
    }
    toggle() {
      if (this.audio.paused) this.play();
      else this.pause();
    }
    next(autoplay) {
      if (this.shuffle) {
        let n = this.index;
        if (this.playlist.length > 1) {
          while (n === this.index) n = Math.floor(Math.random() * this.playlist.length);
        }
        return this.load(n, autoplay);
      }
      return this.load(this.index + 1, autoplay);
    }
    prev(autoplay) {
      return this.load(this.index - 1, autoplay);
    }
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "\u0026amp;")
      .replace(/</g, "\u0026lt;")
      .replace(/>/g, "\u0026gt;")
      .replace(/"/g, "\u0026quot;");
  }

  WWIRadio.mount = async function (parent, opts) {
    const r = new WWIRadio(opts);
    await r.mount(parent);
    return r;
  };

  global.WWIRadio = WWIRadio;
})(typeof window !== "undefined" ? window : globalThis);
