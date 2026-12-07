/* ============================================================
   Cold to warm: the page's mood follows the product's promise.
   - Normally the page is "cold": blue and NYU purple, a small blue flame,
     slow snowflakes in the greeting.
   - The logo torch sits frozen in a glassy ice cube; the greeting has a dot-style ice cube,
     icicles, frost and snow; each section has a light ice-glass touch.
   - Marking an email as sent cracks and shatters the ice, then warms the page: orange and gold, a full flame,
     rising embers. It stays warm for 3 minutes, then cools over 1 minute.
   - Each send while warm adds heat (up to 3) and restarts the 3 minutes.
   - Saved in this browser, so a reload keeps the warmth.
   - Reduced motion: colors still change, nothing floats or flickers.
   - Add ?heat to the address to get test buttons.
   Loaded after the main script; uses S, setStatus, $.
   ============================================================ */
const HEAT_KEY = "networking-assistant-v1-heat";
const WARM_MS = 3 * 60 * 1000, COOL_MS = 60 * 1000, RAMP_MS = 2600, MAX_LEVEL = 3;
let heatState = (() => { try { return JSON.parse(localStorage.getItem(HEAT_KEY)) || {}; } catch { return {}; } })();
const heatSave = () => { try { localStorage.setItem(HEAT_KEY, JSON.stringify(heatState)); } catch {} };

/* 0 = cold, 1 = fully warm. Ramps up over 2.6 s, holds, then cools over a minute. */
function heatNow(now = Date.now()) {
  const { start, until } = heatState;
  if (!start || !until || now >= until + COOL_MS) return 0;
  const ramp = Math.min(1, (now - start) / RAMP_MS);
  const cool = now <= until ? 1 : 1 - (now - until) / COOL_MS;
  return Math.max(0, Math.min(ramp, cool));
}
function heatLevel(now = Date.now()) { return heatNow(now) > 0 ? heatState.level || 1 : 0; }

/* Turn it up: called when an email is marked sent. */
function warmUp(now = Date.now()) {
  const warm = heatNow(now) > 0;
  heatState = { start: warm ? Math.min(heatState.start, now) : now, until: now + WARM_MS,
    level: warm ? Math.min(MAX_LEVEL, (heatState.level || 1) + 1) : 1 };
  heatSave(); heatTick();
}
function coolDown() { heatState = {}; heatSave(); heatTick(); }

/* Any contact in the list moving to "sent" warms the page (test contacts outside the list don't). */
const _setStatusForHeat = setStatus;
setStatus = function (c, status, when) {
  const was = c && c.status;
  const out = _setStatusForHeat(c, status, when);
  if (status === "sent" && was !== "sent" && S.contacts.includes(c)) warmUp();
  return out;
};

/* ---------- Colors ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const PALETTE = {
  light: {
    cold: { accent: "#3b2a9e", "accent-fill": "#4a33c4", "accent-soft": "#eef0fd", frame: "#5d5fd8", line: "#e1e4f2", uv: "#5b6cff", flame: "#7cc4ff", "flame-hi": "#dff1ff", glow: "#9cc3ff" },
    warm: { accent: "#9a4a14", "accent-fill": "#c96a1f", "accent-soft": "#fff3e0", frame: "#e8a33d", line: "#f1e2cc", uv: "#c8641e", flame: "#f0a850", "flame-hi": "#ffe3a3", glow: "#f0a850" },
  },
  dark: {
    cold: { accent: "#a9b6ff", "accent-fill": "#5b5bd6", "accent-soft": "#1b1d3d", frame: "#5b6cff", line: "#262a48", uv: "#5b6cff", flame: "#7cc4ff", "flame-hi": "#dff1ff", glow: "#3d5bd6" },
    warm: { accent: "#ffc77a", "accent-fill": "#c96a1f", "accent-soft": "#3a2410", frame: "#e8a33d", line: "#3d2c1c", uv: "#c8641e", flame: "#f0a850", "flame-hi": "#ffe3a3", glow: "#d9822b" },
  },
};
/* For the dot-matrix canvas in the greeting: thread hue goes blue -> purple -> magenta -> orange. */
function stageTone() {
  const h = heatNow(), lvl = heatState.level || 1;
  const lerp = (a, b) => a + (b - a) * h;
  const rgba = (c, w, a) => `rgba(${c.map((v, i) => Math.round(v + (w[i] - v) * h)).join(",")},${a})`;
  return {
    hue: (225 + 170 * h) % 360, spread: lerp(30, 18), bg: mix("#060a18", "#120806", h),
    flame: [rgba([225, 242, 255], [255, 227, 163], 0.95), rgba([90, 150, 255], [240, 168, 80], lerp(0.55, 0.7)), rgba([90, 150, 255], [201, 106, 31], 0)],
    size: lerp(0.8, 1 + 0.18 * (lvl - 1)),
  };
}

/* ---------- The ice cube around the flame (drawn on the greeting's dot-matrix canvas) ----------
   Cold: a see-through cube with a glint and air bubbles. Sending: cracks spread, then the cube
   breaks into shards that fly out, fall and fade. Cooling down: the cube slowly frosts back over. */
const ICE_SHARDS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
function drawIce(o, cx, cy, rows, hero) {
  const now = Date.now(), h = heatNow(now), s = Math.min(rows * (hero ? 0.3 : 0.62), hero ? 26 : 20), half = s / 2;
  const warming = heatState.start && now <= heatState.until && now - heatState.start < RAMP_MS * 2;
  const p = warming ? Math.min(1, (now - heatState.start) / RAMP_MS) : 0; // how far the break has gone
  const a = warming ? 1 : 1 - h;                                             // how solid the ice is
  if (a <= 0.01 || p >= 1) return;
  const x = cx - half, y = cy - half - s * 0.12, d = s * 0.22;
  const ice = al => `rgba(200,232,255,${al})`;
  o.save(); o.globalCompositeOperation = "lighter"; o.lineJoin = "round";
  const crack = p < 0.35 ? p / 0.35 : 1, burst = p < 0.35 ? 0 : (p - 0.35) / 0.65;
  if (!burst) {
    // Back edges and sides for a little depth.
    o.strokeStyle = ice(0.28 * a); o.lineWidth = 0.6;
    o.strokeRect(x + d, y - d, s, s);
    o.beginPath(); [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].forEach(([px, py]) => { o.moveTo(px, py); o.lineTo(px + d, py - d); }); o.stroke();
    // Front face: icy fill, bright edge.
    o.fillStyle = `rgba(110,170,255,${0.13 * a})`; o.fillRect(x, y, s, s);
    o.strokeStyle = ice(0.8 * a); o.lineWidth = 0.8; o.strokeRect(x, y, s, s);
    // Glint and bubbles.
    o.strokeStyle = `rgba(255,255,255,${0.75 * a})`; o.lineWidth = 0.7;
    o.beginPath(); o.moveTo(x + s * 0.14, y + s * 0.34); o.lineTo(x + s * 0.34, y + s * 0.12); o.stroke();
    o.beginPath(); o.moveTo(x + s * 0.14, y + s * 0.5); o.lineTo(x + s * 0.2, y + s * 0.44); o.stroke();
    o.fillStyle = `rgba(230,245,255,${0.55 * a})`;
    [[0.74, 0.7, 0.6], [0.82, 0.58, 0.45], [0.68, 0.82, 0.4]].forEach(([bx, by, r]) => { o.beginPath(); o.arc(x + s * bx, y + s * by, r, 0, 7); o.fill(); });
    // Cracks spreading from the middle.
    if (crack) {
      o.strokeStyle = `rgba(255,255,255,${0.9})`; o.lineWidth = 0.6; o.beginPath();
      [[0.1, 0.05], [0.95, 0.2], [0.85, 0.95], [0.05, 0.8], [0.5, 0.0]].forEach(([tx, ty], i) => {
        const mx = cx + (i % 2 ? 1 : -1) * s * 0.06, my = y + half;
        o.moveTo(mx, my);
        o.lineTo(mx + (x + s * tx - mx) * crack * 0.55 + (i % 2 ? 1.5 : -1.5), my + (y + s * ty - my) * crack * 0.55);
        o.lineTo(mx + (x + s * tx - mx) * crack, my + (y + s * ty - my) * crack);
      });
      o.stroke();
    }
  } else {
    // Shards: eight wedges of the front face fly out, tumble, fall and fade.
    const ease = 1 - Math.pow(1 - burst, 2);
    ICE_SHARDS.forEach(([dx, dy], i) => {
      const [nx, ny] = ICE_SHARDS[(i + 1) % 8];
      const ox = dx * s * 0.9 * ease, oy = dy * s * 0.7 * ease + burst * burst * s * 1.1, rot = (i % 2 ? 1 : -1) * burst * 2.2;
      const mx = cx + (dx + nx) * half * 0.5 + ox, my = y + half + (dy + ny) * half * 0.5 + oy;
      o.save(); o.translate(mx, my); o.rotate(rot); o.translate(-mx, -my);
      o.beginPath(); o.moveTo(cx + ox, y + half + oy); o.lineTo(cx + dx * half + ox, y + half + dy * half + oy); o.lineTo(cx + nx * half + ox, y + half + ny * half + oy); o.closePath();
      o.fillStyle = `rgba(120,180,255,${0.18 * (1 - burst)})`; o.fill();
      o.strokeStyle = ice(0.85 * (1 - burst)); o.lineWidth = 0.7; o.stroke();
      o.restore();
    });
  }
  o.restore();
}

/* ---------- The logo frozen in an ice cube ----------
   The torch logo next to "Networking Assistant" sits inside a glassy blue cube: back faces behind
   it, a see-through front face over it, frost, bubbles, bright edges, and an orange glow around
   the flame. Sending cracks the cube, it pops, and the torch is free (and warm) again. */
const ICE_DEFS = `<defs>
  <linearGradient id="li-front" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4f1ff" stop-opacity=".62"/><stop offset=".55" stop-color="#a9cdf5" stop-opacity=".42"/><stop offset="1" stop-color="#5f93d6" stop-opacity=".55"/></linearGradient>
  <linearGradient id="li-top" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f4f9ff" stop-opacity=".95"/><stop offset="1" stop-color="#8fbaf0" stop-opacity=".8"/></linearGradient>
  <linearGradient id="li-side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fb6ec" stop-opacity=".85"/><stop offset="1" stop-color="#3a6cc0" stop-opacity=".9"/></linearGradient>
  <radialGradient id="li-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".5" stop-color="#ff9f3a" stop-opacity=".35"/><stop offset="1" stop-color="#ff9f3a" stop-opacity="0"/></radialGradient>
  <filter id="li-frost" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>`;
const ICE_BACK = `<svg class="logo-ice back" viewBox="0 0 140 140" aria-hidden="true">${ICE_DEFS}
  <ellipse cx="72" cy="126" rx="50" ry="7" fill="#3d6fc2" opacity=".3" filter="url(#li-frost)"/>
  <path d="M30 44 L50 26 Q53 23 58 23 H112 Q119 23 116 29 L98 44Z" fill="url(#li-top)"/>
  <path d="M98 44 L116 29 Q119 26 119 32 V94 Q119 99 115 102 L98 118Z" fill="url(#li-side)"/>
  <path d="M24 50 Q24 44 30 44 H92 Q98 44 98 50 V112 Q98 118 92 118 H30 Q24 118 24 112Z" fill="#cfe4ff" opacity=".35"/>
  <circle cx="61" cy="66" r="34" fill="url(#li-glow)"/>
  <path d="M107 56 C109 60 111 63 110 67 C109.5 70 108 72 106.5 72 C105 72 104 70 104.2 67.5 C104.5 64 106 62 107 56Z" fill="#ffb24a" opacity=".55" filter="url(#li-frost)"/>
</svg>`;
const ICE_FRONT = `<svg class="logo-ice front" viewBox="0 0 140 140" aria-hidden="true">${ICE_DEFS}
  <path d="M24 50 Q24 44 30 44 H92 Q98 44 98 50 V112 Q98 118 92 118 H30 Q24 118 24 112Z" fill="url(#li-front)"/>
  <ellipse cx="40" cy="104" rx="14" ry="8" fill="#fff" opacity=".4" filter="url(#li-frost)"/>
  <ellipse cx="86" cy="58" rx="10" ry="7" fill="#fff" opacity=".3" filter="url(#li-frost)"/>
  <path d="M27 49 Q27 46.5 30 46.5 H92" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/>
  <path d="M30 44 L50 26 Q53 23 58 23 H112" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/>
  <path d="M98 44 L116 29" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
  <path d="M98 50 V112" stroke="#eaf4ff" stroke-width="2" opacity=".75"/>
  <path d="M32 60 L44 51 M32 69 L37 65" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>
  <g fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"><circle cx="84" cy="98" r="3.4"/><circle cx="90" cy="86" r="2.2"/><circle cx="109" cy="80" r="2.4"/><circle cx="76" cy="33" r="2"/></g>
  <g class="ice-cracks" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path pathLength="100" d="M61 80 L48 68 L44 56 L30 47"/><path pathLength="100" d="M61 80 L76 72 L84 58 L96 46"/>
    <path pathLength="100" d="M61 80 L72 92 L86 100 L97 115"/><path pathLength="100" d="M61 80 L50 95 L36 104 L25 117"/>
    <path pathLength="100" d="M61 80 L99 82 L117 70"/>
  </g>
</svg>`;
function freezeLogo() {
  const box = $("brand-torch"); if (!box || box.querySelector(".logo-ice")) return;
  box.insertAdjacentHTML("afterbegin", ICE_BACK); box.insertAdjacentHTML("beforeend", ICE_FRONT);
}

/* ---------- Particles: snow when cold, embers when warm ---------- */
function heatFx() {
  document.querySelectorAll(".stage").forEach(stage => {
    if (stage.querySelector(".heat-fx")) return;
    const fx = document.createElement("div"); fx.className = "heat-fx"; fx.setAttribute("aria-hidden", "true");
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    let html = "";
    for (let i = 0; i < 24; i++) html += `<i class="snow" style="left:${r(2, 98)}%;--d:${r(9, 16)}s;--del:-${r(0, 16)}s;--s:${r(.6, 1.2)};--x:${r(-20, 20)}px">❄</i>`;
    for (let i = 0; i < 22; i++) html += `<i class="ember e${i % 3 + 1}" style="left:${r(40, 98)}%;--d:${r(3, 6.5)}s;--del:-${r(0, 6.5)}s;--x:${r(-30, 30)}px"></i>`;
    html += `<span class="icicles"></span><span class="frost tl"></span><span class="frost br"></span><span class="snowbank"></span>`;
    for (let i = 0; i < 6; i++) html += `<i class="drip" style="left:${r(6, 94)}%;--del:${r(0, 1.2)}s"></i>`;
    fx.innerHTML = html; stage.prepend(fx);
    const pill = document.createElement("span"); pill.className = "heat-pill"; pill.id = stage.classList.contains("welcome") ? "heat-pill" : "";
    stage.querySelector(".stage-body > div")?.appendChild(pill);
  });
}

/* ---------- Apply ---------- */
let heatTimer = 0;
function heatTick() {
  clearTimeout(heatTimer);
  const now = Date.now(), h = heatNow(now), lvl = heatLevel(now), root = document.documentElement;
  const P = PALETTE[root.dataset.theme === "dark" ? "dark" : "light"];
  for (const k in P.cold) root.style.setProperty("--" + k, mix(P.cold[k], P.warm[k], h));
  root.style.setProperty("--heat", h.toFixed(3));
  const breaking = heatState.start && now <= (heatState.until || 0) && now - heatState.start < RAMP_MS;
  const p = breaking ? (now - heatState.start) / RAMP_MS : 0;
  root.style.setProperty("--crack", breaking ? Math.min(1, p / 0.35).toFixed(3) : 0);
  root.style.setProperty("--ice", (breaking ? (p < 0.35 ? 1 : 0) : 1 - h).toFixed(3));
  root.style.setProperty("--heat-lvl", lvl); root.dataset.heatLvl = lvl;
  root.dataset.heat = h >= 0.5 ? "warm" : "cold";
  root.classList.toggle("heat-melting", !!heatState.start && now - heatState.start < RAMP_MS + 2500 && now <= (heatState.until || 0));
  const left = Math.max(0, (heatState.until || 0) - now);
  document.querySelectorAll(".heat-pill").forEach(p => {
    p.textContent = h === 0 ? "❄ Cold inbox · send an email to warm it up"
      : left > 0 ? `🔥 Warm${lvl > 1 ? " ×" + lvl : ""} · ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")} left`
      : "🔥 Cooling down…";
  });
  // Fast while ramping, once a second while warm, stop when fully cold.
  if (h > 0 || (heatState.until && now < heatState.until + COOL_MS)) heatTimer = setTimeout(heatTick, now - (heatState.start || 0) < RAMP_MS ? 50 : 1000);
}

(function setupHeat() {
  const css = document.createElement("style");
  css.textContent = `
    body::before { content:""; position:fixed; inset:0; z-index:-1; pointer-events:none;
      background:radial-gradient(1200px 500px at 70% -10%, color-mix(in srgb, var(--glow) calc(14% + var(--heat, 0) * var(--heat-lvl, 1) * 6%), transparent), transparent 70%); }
    .card { transition:border-color 1s, box-shadow 1s, background-color 1s; }
    /* Warm: every section burns. A golden ring of fire runs around the edge and the glow
       flickers. Fades out as the page cools. */
    @property --fire-ang { syntax:"<angle>"; inherits:false; initial-value:0deg; }
    .card { position:relative; }
    html:not([data-heat-lvl="0"]) .card::before { content:""; position:absolute; inset:-3px; border-radius:inherit; padding:3.5px; pointer-events:none;
      background:conic-gradient(from var(--fire-ang), #ffe3a3, #f0a850 12%, #b5531a 24%, transparent 32%, #f0a850 46%, #fff1c9 52%, #c96a1f 64%, transparent 74%, #f0a850 86%, #ffe3a3);
      -webkit-mask:linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude;
      filter:drop-shadow(0 0 4px #f0a850) drop-shadow(0 0 10px rgba(201,106,31,.7)); opacity:var(--heat, 0); animation:fire-spin 6s linear infinite, fire-flicker 1.3s ease-in-out infinite alternate; }
    /* The contact panel scrolls on its own on wide screens, and a ring drawn inside it would scroll
       away with the text. There the ring is painted as the panel's border instead, which stays put. */
    html:not([data-heat-lvl="0"]) #detail::before { display:none; }
    html:not([data-heat-lvl="0"]) #detail { --fc:calc(var(--heat, 0) * 100%); border:3px solid transparent;
      padding:calc(var(--s4) - 1.5px) calc(var(--s5) - 1.5px);
      background:linear-gradient(var(--card), var(--card)) padding-box,
        conic-gradient(from var(--fire-ang), color-mix(in srgb, #ffe3a3 var(--fc), var(--frame)), color-mix(in srgb, #f0a850 var(--fc), var(--frame)) 12%,
          color-mix(in srgb, #b5531a var(--fc), var(--frame)) 24%, var(--frame) 32%, color-mix(in srgb, #f0a850 var(--fc), var(--frame)) 46%,
          color-mix(in srgb, #fff1c9 var(--fc), var(--frame)) 52%, color-mix(in srgb, #c96a1f var(--fc), var(--frame)) 64%, var(--frame) 74%,
          color-mix(in srgb, #f0a850 var(--fc), var(--frame)) 86%, color-mix(in srgb, #ffe3a3 var(--fc), var(--frame))) border-box;
      animation:fire-spin 6s linear infinite; }
    html[data-heat="warm"] #detail { animation:fire-spin 6s linear infinite, fire-glow 2.4s ease-in-out infinite alternate; }
    @keyframes fire-flicker { 0% { opacity:calc(var(--heat, 0) * .75); } 40% { opacity:var(--heat, 0); } 70% { opacity:calc(var(--heat, 0) * .85); } 100% { opacity:var(--heat, 0); } }
    html[data-heat="warm"] .card { border-color:#e8a33d;
      box-shadow:0 0 0 1px rgba(255,214,140,.35), 0 0 calc(14px + var(--heat-lvl, 1) * 6px) rgba(240,140,40,.42), inset 0 0 14px rgba(255,190,90,.14);
      animation:fire-glow 2.4s ease-in-out infinite alternate; }
    @keyframes fire-spin { to { --fire-ang:360deg; } }
    @keyframes fire-glow { to { box-shadow:0 0 0 1px rgba(255,214,140,.5), 0 0 calc(22px + var(--heat-lvl, 1) * 7px) rgba(240,150,50,.55), inset 0 0 18px rgba(255,190,90,.2); } }
    .torch:not(.off) .f1 { fill:var(--uv); } .torch:not(.off) .f2 { fill:var(--flame); } .torch:not(.off) .f3 { fill:var(--flame-hi); }
    .torch .f1, .torch .f2, .torch .f3 { transition:fill 1s; }
    html[data-heat="cold"] .torch:not(.off) { filter:drop-shadow(0 0 6px color-mix(in srgb, var(--flame) 45%, transparent)); }
    .stage { transition:box-shadow 1s; }
    html[data-heat="cold"] .stage { box-shadow:0 18px 48px rgba(30,40,120,.25), inset 0 0 48px rgba(124,196,255,.16), inset 0 0 0 1px rgba(170,210,255,.28); }
    html[data-heat="warm"] .stage { box-shadow:0 18px 56px rgba(201,106,31,.38), inset 0 0 calc(40px + var(--heat-lvl, 1) * 14px) rgba(240,168,80,.22), inset 0 0 0 1px rgba(255,214,140,.4); }
    .heat-fx { position:absolute; inset:0; overflow:hidden; pointer-events:none; z-index:0; }
    .heat-fx .snow { position:absolute; top:-12%; color:#cfe6ff; font-size:calc(14px * var(--s)); font-style:normal; text-shadow:0 0 6px rgba(150,200,255,.8);
      opacity:calc((1 - var(--heat, 0)) * .8); animation:heat-snow var(--d) linear var(--del) infinite; }
    /* Logo in its ice cube. The box keeps its size so the header never jumps. */
    #brand-torch { position:relative; display:inline-grid; place-items:center; width:46px; height:46px; flex:0 0 auto; }
    #brand-torch .logo-ice { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:var(--ice, 1); transition:transform .3s; }
    #brand-torch .logo-ice.front { z-index:1; } #brand-torch .torch { position:relative; transition:width .6s, height .6s, transform .6s; }
    html[data-heat="cold"] #brand-torch .torch { width:12px; height:24px; transform:translate(-4px, 4px); }
    html[data-heat="cold"] #brand-torch .torch .f1 { fill:#ff8a1f; } html[data-heat="cold"] #brand-torch .torch .f2 { fill:#ffd27a; }
    html[data-heat="cold"] #brand-torch .torch { filter:drop-shadow(0 0 3px rgba(255,170,60,.9)); }
    .logo-ice .ice-cracks path { stroke-dasharray:100; stroke-dashoffset:calc(100 - var(--crack, 0) * 100); opacity:calc(var(--crack, 0) * 1.5); }
    html.heat-melting #brand-torch .logo-ice { animation:ice-shake .12s linear 6; }
    @keyframes ice-shake { 25% { margin-left:-1px; } 75% { margin-left:1px; } }
    @keyframes ice-shake { 25% { margin-left:-1.5px; } 75% { margin-left:1.5px; } }
    /* Each section: a light touch of glassy ice. A frosted edge, a glint, a few water drops. Gone when warm. */
    html[data-heat="cold"] .card {
      border-color:color-mix(in srgb, var(--frame) 70%, #9cc8ff);
      box-shadow:inset 1px 1px 0 rgba(255,255,255,.9), inset -1px -1px 0 rgba(110,160,230,.22), 0 1px 2px rgba(20,40,90,.06), 0 6px 20px rgba(80,130,220,.10);
      background-image:
        radial-gradient(circle at 38% 38%, #fff 0 1.2px, rgba(170,210,255,.75) 1.6px, rgba(120,175,240,.35) 3.6px, transparent 4.6px),
        radial-gradient(circle at 38% 38%, #fff 0 .9px, rgba(170,210,255,.75) 1.3px, rgba(120,175,240,.3) 2.6px, transparent 3.4px),
        radial-gradient(circle at 38% 38%, #fff 0 .8px, rgba(170,210,255,.7) 1.2px, rgba(120,175,240,.3) 2.2px, transparent 3px),
        radial-gradient(circle at 38% 38%, #fff 0 1px, rgba(170,210,255,.7) 1.4px, rgba(120,175,240,.3) 3px, transparent 3.8px),
        linear-gradient(120deg, transparent 0 62%, rgba(255,255,255,.55) 66%, transparent 70%),
        linear-gradient(160deg, rgba(214,234,255,.55), rgba(214,234,255,0) 38%);
      background-size:10px 10px, 8px 8px, 7px 7px, 9px 9px, 100% 100%, 100% 100%;
      background-position:calc(100% - 22px) 14px, calc(100% - 38px) 26px, calc(100% - 14px) 34px, 18px calc(100% - 16px), 0 0, 0 0;
      background-repeat:no-repeat; }
    [data-theme="dark"][data-heat="cold"] .card { box-shadow:inset 1px 1px 0 rgba(200,225,255,.18), 0 6px 20px rgba(40,80,200,.18);
      background-image:linear-gradient(160deg, rgba(90,130,230,.16), rgba(90,130,230,0) 40%); }
    .heat-fx .icicles { position:absolute; top:0; left:0; right:0; height:26px; background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='26' viewBox='0 0 120 26'%3E%3Cg fill='%23d6ecff' fill-opacity='.85'%3E%3Cpath d='M0 0h120v3H0z'/%3E%3Cpath d='M6 3l3 14 3-14z'/%3E%3Cpath d='M18 3l2 8 2-8z'/%3E%3Cpath d='M29 3l4 22 4-22z'/%3E%3Cpath d='M44 3l2 10 2-10z'/%3E%3Cpath d='M55 3l3 16 3-16z'/%3E%3Cpath d='M68 3l2 7 2-7z'/%3E%3Cpath d='M79 3l4 19 4-19z'/%3E%3Cpath d='M94 3l2 11 2-11z'/%3E%3Cpath d='M105 3l3 15 3-15z'/%3E%3C/g%3E%3Cg fill='%23fff' fill-opacity='.7'%3E%3Cpath d='M31 4l1 12 1-12z'/%3E%3Cpath d='M81 4l1 10 1-10z'/%3E%3C/g%3E%3C/svg%3E") repeat-x 0 0 / 120px 26px;
      transform-origin:top; transform:scaleY(calc(1 - var(--heat, 0))); opacity:calc(1 - var(--heat, 0) * 1.4); filter:drop-shadow(0 0 4px rgba(150,200,255,.6)); }
    .heat-fx .frost { position:absolute; width:140px; height:140px; background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140' fill='none' stroke='%23cfe6ff' stroke-linecap='round'%3E%3Cg stroke-width='1.6' stroke-opacity='.75'%3E%3Cpath d='M0 0L70 70M0 30L40 52M30 0L52 40M0 60L22 66M60 0L66 22'/%3E%3Cpath d='M20 20l-8 12M20 20l12-8M40 40l-10 12M40 40l12-10M56 56l-8 10M56 56l10-8'/%3E%3C/g%3E%3Cg stroke-width='1' stroke-opacity='.5'%3E%3Cpath d='M12 6l6 10M6 12l10 6M30 26l4 8M26 30l8 4M48 46l3 6M46 48l6 3M10 44l8 4M44 10l4 8'/%3E%3C/g%3E%3C/svg%3E") no-repeat 0 0 / contain; opacity:calc((1 - var(--heat, 0) * 1.6) * .8); }
    .heat-fx .frost.tl { top:0; left:0; } .heat-fx .frost.br { bottom:0; right:0; transform:rotate(180deg); }
    .heat-fx .snowbank { position:absolute; left:0; right:0; bottom:0; height:12px; opacity:calc((1 - var(--heat, 0) * 1.3) * .75);
      background:radial-gradient(18px 10px at 10% 100%, #e8f4ff 60%, transparent 62%), radial-gradient(26px 11px at 32% 100%, #e8f4ff 60%, transparent 62%),
        radial-gradient(22px 9px at 55% 100%, #e8f4ff 60%, transparent 62%), radial-gradient(30px 12px at 80% 100%, #e8f4ff 60%, transparent 62%),
        radial-gradient(16px 8px at 96% 100%, #e8f4ff 60%, transparent 62%), linear-gradient(to top, #e8f4ff 0 4px, transparent 4px); filter:blur(.4px); }
    .heat-fx .drip { position:absolute; top:14px; width:3px; height:6px; border-radius:0 0 3px 3px / 0 0 4px 4px; background:#bfe2ff; opacity:0; }
    html.heat-melting .heat-fx .drip { animation:heat-drip 1.1s ease-in var(--del) 2; }
    @keyframes heat-drip { 0% { opacity:0; transform:translateY(0); } 15% { opacity:.9; } 100% { opacity:0; transform:translateY(120px); } }
    .heat-fx .ember { position:absolute; bottom:-6%; width:4px; height:3px; border-radius:1px; background:#ffe3a3; box-shadow:0 0 6px 2px #f0a850; rotate:35deg;
      opacity:0; animation:heat-ember var(--d) ease-in var(--del) infinite; }
    .heat-fx .ember.e2, .heat-fx .ember.e3 { display:none; }
    html[data-heat-lvl="2"] .heat-fx .ember.e2, html[data-heat-lvl="3"] .heat-fx .ember.e2, html[data-heat-lvl="3"] .heat-fx .ember.e3 { display:block; }
    @keyframes heat-snow { from { transform:translate(0, 0) rotate(0); } to { transform:translate(var(--x), 260px) rotate(180deg); } }
    @keyframes heat-ember { 0% { transform:translate(0, 0) scale(1); opacity:0; } 15% { opacity:calc(var(--heat, 0) * .95); }
      100% { transform:translate(var(--x), -220px) scale(.3); opacity:0; } }
    .heat-pill { display:inline-block; margin:var(--s2) 0 0; font:500 12px/1 var(--font-mono); letter-spacing:.03em; padding:7px 11px; border-radius:999px;
      color:#fff; background:color-mix(in srgb, var(--flame) 22%, rgba(255,255,255,.06)); border:1px solid color-mix(in srgb, var(--flame) 55%, transparent);
      transition:background 1s, border-color 1s; }
    .welcome .stage-body > div:first-child { display:flex; flex-direction:column; align-items:flex-start; }
    @media (prefers-reduced-motion: reduce) { .heat-fx .snow, .heat-fx .ember, .heat-fx .drip { display:none; } .card::before, html[data-heat="warm"] .card { animation:none !important; } html.heat-melting #brand-torch .logo-ice { animation:none; } }
    #heat-test { position:fixed; left:12px; bottom:12px; z-index:60; display:flex; gap:6px; padding:8px; border-radius:12px; background:var(--card);
      border:1px dashed var(--accent); box-shadow:var(--shadow-lift); font-size:12px; align-items:center; }
    #heat-test button { padding:6px 10px; font-size:12px; }`;
  document.head.appendChild(css);
  heatFx(); freezeLogo(); heatTick();
  // Theme switch: re-pick the palette right away.
  new MutationObserver(heatTick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // Another tab sent an email: follow it.
  addEventListener("storage", e => { if (e.key === HEAT_KEY) { try { heatState = JSON.parse(e.newValue) || {}; } catch { heatState = {}; } heatTick(); } });
  if (new URLSearchParams(location.search).has("heat")) {
    const bar = document.createElement("div"); bar.id = "heat-test";
    bar.innerHTML = `<b>Test</b><button onclick="warmUp()">Send an email 🔥</button><button onclick="heatState.until = Date.now() - 1; heatSave(); heatTick()">Skip to cool-down</button><button onclick="coolDown()">Back to cold ❄</button>`;
    document.body.appendChild(bar);
  }
})();

/* ---------- Code checks (only with ?test) ---------- */
(function heatChecks() {
  if (!new URLSearchParams(location.search).has("test") || !$("tests")) return;
  const out = [], check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
  const keep = heatState, keepSave = localStorage.getItem(HEAT_KEY), t0 = 1e12;
  heatState = {};
  check("Cold by default", heatNow(t0) === 0 && heatLevel(t0) === 0, heatState);
  heatState = { start: t0, until: t0 + WARM_MS, level: 1 };
  const curve = [heatNow(t0 + RAMP_MS), heatNow(t0 + WARM_MS - 1), heatNow(t0 + WARM_MS + COOL_MS / 2), heatNow(t0 + WARM_MS + COOL_MS)];
  check("Sending warms the page for 3 minutes, then it cools over 1 minute", curve.join() === "1,1,0.5,0", curve);
  warmUp(t0 + 1000); warmUp(t0 + 2000); warmUp(t0 + 3000);
  check("More sends while warm add heat (max 3) and restart the 3 minutes", heatState.level === 3 && heatState.until === t0 + 3000 + WARM_MS, heatState);
  const c = newContact({ first_name: "Test" }); heatState = {};
  setStatus(c, "sent");
  check("A test contact outside your list doesn't warm the page", !heatState.until, heatState);
  heatState = keep; keepSave == null ? localStorage.removeItem(HEAT_KEY) : localStorage.setItem(HEAT_KEY, keepSave); heatTick();
  const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
  if (!m) return;
  const passed = out.filter(l => l.startsWith("PASS")).length;
  t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n")
    + `\n\n${+m[1] + passed} of ${+m[2] + out.length} checks passed`;
})();
