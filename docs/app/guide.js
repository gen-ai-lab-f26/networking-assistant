/* ============================================================
   The little flame guide (bottom left).
   It walks a new student to their first cold email, one step at a time:
     1. Finish your profile  2. Add people from LinkedIn
     3. Write to your best match  4. Send it, then tap "Mark sent"
   After the first email it says well done, then shrinks to a small flame.
   Tap the flame any time for the next useful thing (follow-ups due, or
   who to email next). The student can shrink it with "Hide".
   Loaded after the main script and onboarding.js; uses S, $, esc, rank,
   reminders, nameOf, bobcat, openOnboarding, findPeople, pick, setTab.
   ============================================================ */
let guideOpen = null;   // null = follow the default for this step; true/false = the student chose
let guideHello = false; // true right after setup: the flame says it will stay and help
let guideQuip = null;   // what the flame says about its own warmth: "warm", "hotter", "cooling", "cold"
let guidePhase = null, guideLvl = 0;

function guideStep() {
  const sent = S.contacts.some(c => !["new", "drafted"].includes(c.status));
  if (sent) return { key: S.me.guide_done ? "tips" : "done", n: 4 };
  const todo = OB_STEPS.findIndex(s => !s[2](S.me));
  if (todo >= 0) return { key: "setup", n: 0, todo, left: OB_STEPS.filter(s => !s[2](S.me)).length };
  if (!S.contacts.length) return { key: "people", n: 1 };
  const drafted = S.contacts.find(c => c.status === "drafted");
  if (drafted) return { key: "send", n: 3, c: drafted };
  const top = rank(S.contacts, S.me)[0];
  return { key: "write", n: 2, top: top && S.contacts.find(c => c.id === top.id), pts: top && top.points };
}

function guideSay(st) {
  const first = (S.me.name || "").trim().split(/\s+/)[0];
  switch (st.key) {
    case "setup": return [`${first ? `Hi ${first}! ` : ""}First, finish your profile (${st.left} step${st.left > 1 ? "s" : ""} left). Drafts can only say true things about you if I know you.`,
      "Finish my profile", `openOnboarding(${st.todo})`];
    case "people": return ["Almost there! Now add the people you want to meet. Copy a LinkedIn search page and paste it here.",
      "Find people on LinkedIn", "guideGo(findPeople)"];
    case "write": return st.top
      ? [`Your best match is ${nameOf(st.top)} (${st.pts}% match). Let's write them a cold email.`, `Write to ${esc(st.top.first_name || nameOf(st.top))}`, `guideGo(() => { pick('${st.top.id}'); setTab('draft'); $('detail').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); })`]
      : ["Everyone in your list has been emailed or set aside. Add more people from LinkedIn.", "Find people on LinkedIn", "guideGo(findPeople)"];
    case "send": return [`Your email to ${nameOf(st.c)} is ready. Open it in Gmail, press Send there, then come back and tap "Mark sent".`,
      "Open my draft", `guideGo(() => { pick('${st.c.id}'); setTab('draft'); setTimeout(() => $('copy')?.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }), 50); })`];
    case "done": return ["Your first cold email made me all warm! 🔥 Look, I'm glowing! I'll stay this warm for 3 minutes. Send another one before then and I'll burn even brighter.", "Yay!", "guideThanks()"];
    default: {
      const due = S.contacts.reduce((n, c) => n + reminders(c).length, 0);
      if (due) return [`You have ${due} follow-up${due > 1 ? "s" : ""} due. A short nudge keeps the conversation warm.`, "Show me", "guideGo(() => $('reminders').scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }))"];
      const top = rank(S.contacts, S.me)[0], c = top && S.contacts.find(x => x.id === top.id);
      return c ? [`Keep it going: ${nameOf(c)} is your next best match (${top.points}% match).`, `Write to ${esc(c.first_name || nameOf(c))}`, `guideGo(() => { pick('${c.id}'); setTab('draft'); })`]
        : ["Nice work. Add more people from LinkedIn to keep your network growing.", "Find people on LinkedIn", "guideGo(findPeople)"];
    }
  }
}

function guideGo(fn) { fn(); }
function guideThanks() { S.me.guide_done = true; guideOpen = false; guideQuip = null; update(); }

/* The flame talks about its own warmth: warm after a send, hotter on more sends, shivery while cooling. */
function guideQuipSay(st) {
  if (!guideQuip || !["done", "tips"].includes(st.key) || (st.key === "done" && guideQuip === "warm")) return null;
  const [, btn, act] = guideSay({ key: "tips" }), lvl = heatLevel();
  return {
    warm: ["Yay, I'm warm again! 🔥 That email gives me 3 more minutes of glow. Send another one to keep me cozy!", btn, act],
    hotter: [`Ooh, toasty! 🔥×${lvl} I'm burning brighter now. 3 more minutes on the clock. Keep them coming!`, btn, act],
    cooling: ["Brrr… I'm cooling down 🥶 My glow is fading. Send one more email and I'll light right back up!", btn, act],
    cold: ["Achoo! I'm all cold again ❄️ No worries, I'll be right here. Send an email whenever you're ready and I'll warm up.", btn, act],
  }[guideQuip];
}
function guideWatchHeat() {
  const now = Date.now(), ph = !heatNow(now) ? "cold" : now <= (heatState.until || 0) ? "warm" : "cooling", lvl = heatLevel(now);
  if (guidePhase === null || isTest) { guidePhase = ph; guideLvl = lvl; $("guide")?.classList.toggle("cooling", ph === "cooling"); return; }   // first look after loading: say nothing
  const hotter = ph === "warm" && guidePhase === "warm" && lvl > guideLvl;
  if (ph === guidePhase && !hotter) { guideLvl = lvl; return; }
  const was = guidePhase; guidePhase = ph; guideLvl = lvl;
  if (ph === "cooling" && guideStep().key === "done") { S.me.guide_done = true; save(); }
  guideQuip = ph === "warm" ? (hotter ? "hotter" : "warm") : ph === "cooling" ? "cooling" : was === "cooling" ? "cold" : null;
  guideOpen = guideQuip ? true : null;
  $("guide")?.classList.toggle("cooling", ph === "cooling");
  guideRender();
  if (guideQuip === "cold") setTimeout(() => { if (guideQuip === "cold") { guideQuip = null; guideOpen = false; guideRender(); } }, 10000);
}
function guideToggle(open) { guideOpen = open; guideRender(); }
function guideHi() { guideHello = false; guideRender(); }

/* One flight of the flame from one spot to another, leaving a few sparks behind. */
function guideFlight(from, to, done) {
  const fly = document.createElement("div");
  fly.className = "guide-flyer"; fly.innerHTML = bobcat("happy");
  Object.assign(fly.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
  document.body.appendChild(fly);
  const dx = to.left - from.left, dy = to.top - from.top, k = to.width / from.width, up = dy < 0 ? 60 : 90;
  const anim = fly.animate([
    { transform: "translate(0,0) scale(1) rotate(0)" },
    { transform: `translate(${dx * .35}px, ${dy * .35 - up}px) scale(${(1 + k) / 2 * 1.25}) rotate(${dx < 0 ? -14 : 14}deg)`, offset: .4 },
    { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(0)` }
  ], { duration: 1100, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" });
  const sparks = setInterval(() => {
    const r = fly.getBoundingClientRect(), e = document.createElement("i");
    e.className = "guide-spark";
    Object.assign(e.style, { left: r.left + r.width / 2 + (Math.random() * 16 - 8) + "px", top: r.top + r.height * .6 + "px" });
    document.body.appendChild(e); setTimeout(() => e.remove(), 700);
  }, 55);
  anim.onfinish = () => { clearInterval(sparks); fly.remove(); done(); };
}

/* Opening setup: the flame leaves its corner and flies into the setup box. */
function guideFlyIn(from) {
  const ob = $("ob"), to = document.querySelector("#ob .ob-guide .bobcat")?.getBoundingClientRect();
  if (!from || !to || !to.width) return;
  ob.classList.add("ob-arriving");
  guideFlight(from, to, () => { ob.classList.remove("ob-arriving"); ob.classList.add("ob-landed"); setTimeout(() => ob.classList.remove("ob-landed"), 600); });
}

/* Closing setup: the flame flies from the setup box back to the bottom left.
   The first time setup ends, it also says it will stay and help. */
function guideFly(from, hello) {
  const box = $("guide");
  if (hello) guideHello = true;
  guideRender();
  const to = box.querySelector(".guide-flame .bobcat")?.getBoundingClientRect();
  if (!from || !from.width || !to || !to.width || box.hidden || RM || !Element.prototype.animate) return;
  box.classList.add("arriving");
  guideFlight(from, to, () => { box.classList.remove("arriving"); box.classList.add("landed"); setTimeout(() => box.classList.remove("landed"), 600); });
}

function guideRender() {
  const box = $("guide"); if (!box) return;
  const hide = isTest || !$("landing")?.hidden || ($("ob") && !$("ob").hidden);
  box.hidden = hide; if (hide) return;
  const st = guideStep();
  if (box.dataset.step !== st.key) { box.dataset.step = st.key; guideOpen = guideQuip ? true : null; }   // a new step opens the guide again
  const open = guideHello || (guideOpen ?? st.key !== "tips");
  const [msg, btn, act] = guideHello
    ? ["I'll stay right here and help you, step by step, until your first cold email is sent.", "Let's go", "guideHi()"]
    : guideQuipSay(st) || guideSay(st);
  const dots = st.key === "tips" ? "" : `<div class="guide-dots" aria-label="Step ${Math.min(st.n + 1, 4)} of 4 to your first email">${
    ["Profile", "Add people", "Write", "Send"].map((s, i) => `<span class="${i < st.n ? "done" : i === st.n ? "on" : ""}" title="${s}"></span>`).join("")}</div>`;
  box.classList.toggle("open", open);
  box.innerHTML = open
    ? `<button class="guide-flame" onclick="guideToggle(false)" aria-label="Hide the guide">${bobcat(st.key === "done" ? "happy" : "wave")}</button>
       <div class="guide-card" role="status"><svg class="guide-tail" viewBox="0 0 16 20" aria-hidden="true"><path d="M16 2 C10 4 5 9 1 18 C7 15 12 13 16 13"/></svg><div class="guide-px"><div class="guide-in">${guideHello ? "" : dots}<p>${esc(msg)}</p>
         <div class="guide-acts"><button class="primary" onclick="${act}">${btn}</button>${st.key === "done" || guideHello ? "" : `<button class="ghost" onclick="guideToggle(false)">Hide</button>`}</div></div></div></div>`
    : `<button class="guide-flame" onclick="guideToggle(true)" aria-label="Open the guide: what to do next" title="What's next?">${bobcat("happy")}</button>`;
}

/* Mark sent → sparks fly from the button into the flame, the flame heats up
   and turns red, then the warmth spreads over the page from the flame. */
let guideSparkFrom = null;
function guideCenter(r) { return [r.left + r.width / 2, r.top + r.height / 2]; }
function guideIgnite(from, warm) {
  const box = $("guide"), flame = box && !box.hidden && box.querySelector(".guide-flame");
  if (!flame || RM || !Element.prototype.animate) return warm();
  const [x0, y0] = guideCenter(from), N = 16, FLY = 1000, STAGGER = 450;
  // a little burst at the button
  for (let i = 0; i < 10; i++) {
    const e = document.createElement("i"); e.className = "guide-spark big";
    Object.assign(e.style, { left: x0 + "px", top: y0 + "px" }); document.body.appendChild(e);
    const a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 26;
    e.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }],
      { duration: 500, easing: "ease-out" }).onfinish = () => e.remove();
  }
  let got = 0;
  for (let i = 0; i < N; i++) setTimeout(() => {
    const [x1, y1] = guideCenter(flame.getBoundingClientRect());   // the flame may move while sparks fly
    const cx = (x0 + x1) / 2 + (Math.random() * 240 - 120), cy = Math.min(y0, y1) - 60 - Math.random() * 120;
    const e = document.createElement("i"); e.className = "guide-spark big";
    Object.assign(e.style, { left: x0 + "px", top: y0 + "px" }); document.body.appendChild(e);
    const frames = [];
    for (let k = 0; k <= 10; k++) {   // a curved path (quadratic Bézier)
      const t = k / 10, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      frames.push({ transform: `translate(${x - x0}px, ${y - y0}px) scale(${1 - t * .5})`, opacity: k === 10 ? .4 : 1 });
    }
    e.animate(frames, { duration: FLY + Math.random() * 300, easing: "cubic-bezier(.5,0,.6,1)" }).onfinish = () => {
      e.remove(); got++;
      box.style.setProperty("--g", (got / N).toFixed(2));   // each spark makes the flame a little warmer
      flame.animate([{ transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 220 });
      if (got === N) {
        box.classList.add("igniting");
        setTimeout(() => {
          const [fx, fy] = guideCenter(flame.getBoundingClientRect());
          const wave = document.createElement("div"); wave.className = "guide-wave";
          wave.style.setProperty("--x", fx + "px"); wave.style.setProperty("--y", fy + "px");
          document.body.appendChild(wave);
          const R = Math.hypot(Math.max(fx, innerWidth - fx), Math.max(fy, innerHeight - fy)) + 40;
          wave.animate([{ clipPath: `circle(0px at ${fx}px ${fy}px)`, opacity: 1 }, { clipPath: `circle(${R}px at ${fx}px ${fy}px)`, opacity: 1, offset: .7 },
            { clipPath: `circle(${R}px at ${fx}px ${fy}px)`, opacity: 0 }], { duration: 2600, easing: "cubic-bezier(.3,0,.3,1)" }).onfinish = () => wave.remove();
          warm();
          setTimeout(() => { box.classList.remove("igniting"); box.style.removeProperty("--g"); }, 1400);
        }, 650);
      }
    };
  }, (i / N) * STAGGER);
}

(function setupGuide() {
  const css = document.createElement("style");
  css.textContent = `
    #guide { position:fixed; left:16px; bottom:16px; z-index:9; display:flex; align-items:flex-end; gap:8px; max-width:min(340px, calc(100vw - 32px)); }
    #guide[hidden] { display:none; }
    .guide-flame { position:relative; flex:0 0 auto; width:64px; height:64px; padding:0; border:0; background:none; box-shadow:none; display:grid; place-items:center; cursor:pointer;
      animation:guide-bob 2.6s ease-in-out infinite; filter:drop-shadow(0 4px 10px color-mix(in srgb, var(--flame) 45%, transparent)); }
    .guide-flame:hover { background:none; transform:none; filter:drop-shadow(0 4px 14px color-mix(in srgb, var(--flame) 70%, transparent)); }
    .guide-flame .bobcat { width:60px; height:60px; }
    #guide:not(.open) .guide-flame::after { content:""; position:absolute; top:6px; right:6px; width:8px; height:8px; background:var(--flame); box-shadow:0 0 8px var(--flame); }
    .guide-card { position:relative; margin-bottom:14px; animation:guide-in .45s cubic-bezier(.3,1.3,.5,1); }
    .guide-px { position:relative; overflow:hidden; border-radius:18px; padding:12px 16px;
      background:linear-gradient(135deg, color-mix(in srgb, var(--card) 50%, transparent), color-mix(in srgb, var(--accent-soft) 55%, transparent));
      -webkit-backdrop-filter:blur(16px) saturate(1.5); backdrop-filter:blur(16px) saturate(1.5);
      border:1.5px solid color-mix(in srgb, var(--accent) 18%, #fff);
      box-shadow:inset 0 1px 0 color-mix(in srgb, #fff 90%, transparent), inset 0 -1px 0 color-mix(in srgb, #fff 30%, transparent),
        0 0 0 1px color-mix(in srgb, var(--accent) 14%, transparent), 0 12px 32px color-mix(in srgb, var(--accent) 24%, transparent); }
    .guide-px::before { content:""; position:absolute; inset:0; pointer-events:none; border-radius:inherit;
      background:linear-gradient(115deg, transparent 30%, color-mix(in srgb, #fff 55%, transparent) 42%, transparent 52%); }
    .guide-px::after { content:""; position:absolute; top:-8px; left:18px; width:70px; height:16px; pointer-events:none; border-radius:50%;
      background:radial-gradient(closest-side, color-mix(in srgb, var(--flame-hi) 90%, transparent), transparent); filter:blur(1px); }
    .guide-in { position:relative; }
    .guide-tail { position:absolute; left:-14px; bottom:8px; width:16px; height:20px; z-index:1; }
    .guide-tail path { fill:color-mix(in srgb, var(--accent-soft) 70%, var(--card)); stroke:color-mix(in srgb, var(--accent) 18%, #fff); stroke-width:1.5;
      filter:drop-shadow(0 0 1px color-mix(in srgb, var(--accent) 25%, transparent)); }
    .guide-in p { margin:0 0 10px; font-size:14px; line-height:1.45; }
    .guide-acts { display:flex; gap:8px; flex-wrap:wrap; } .guide-acts button { padding:6px 12px; font-size:13px; }
    .guide-dots { display:flex; gap:5px; margin-bottom:10px; } .guide-dots span { width:20px; height:4px; border-radius:2px; background:color-mix(in srgb, var(--ink) 15%, transparent); }
    .guide-dots span.done { background:var(--ok); } .guide-dots span.on { background:var(--flame); }
    #guide.arriving .guide-flame { visibility:hidden; } #guide.arriving .guide-card { display:none; }
    #guide.landed .guide-flame { animation:guide-land .5s ease-out; }
    #ob.ob-arriving .ob-guide .bobcat { visibility:hidden; } #ob.ob-landed .ob-guide .bobcat { animation:guide-land .5s ease-out; }
    .guide-flyer { position:fixed; z-index:60; pointer-events:none; filter:drop-shadow(0 0 16px color-mix(in srgb, var(--flame) 70%, transparent)); }
    .guide-flyer .bobcat { width:100%; height:100%; }
    #guide { --g:var(--heat, 0); }
    #guide .guide-flame .torch:not(.off) .f1 { fill:color-mix(in srgb, #d42a1a calc(var(--g) * 100%), var(--uv)); }
    #guide .guide-flame .torch:not(.off) .f2 { fill:color-mix(in srgb, #ff6a2b calc(var(--g) * 100%), var(--flame)); }
    #guide .guide-flame .torch:not(.off) .f3 { fill:color-mix(in srgb, #ffd36b calc(var(--g) * 100%), var(--flame-hi)); }
    #guide .guide-flame .torch rect { transition:fill .3s; }
    html[data-heat="warm"] #guide .guide-flame { filter:drop-shadow(0 0 calc(8px + var(--heat-lvl, 1) * 4px) rgba(230,70,30,.65)) drop-shadow(0 2px 6px rgba(255,150,60,.5)); }
    #guide.cooling .guide-flame { animation:guide-shiver 2.4s ease-in-out infinite; }
    @keyframes guide-shiver { 0%, 55%, 100% { transform:translateX(0) rotate(0); } 60% { transform:translateX(-2px) rotate(-4deg); } 65% { transform:translateX(2px) rotate(4deg); }
      70% { transform:translateX(-2px) rotate(-3deg); } 75% { transform:translateX(2px) rotate(3deg); } 80% { transform:translateX(-1px) rotate(-1deg); } 85% { transform:translateX(1px); } }
    #guide.cooling .guide-flame::before { content:"❄"; position:absolute; top:-4px; right:-2px; font-size:13px; color:#9cc3ff; text-shadow:0 0 6px rgba(150,200,255,.9); animation:guide-bob 2s ease-in-out infinite; }
    #guide.igniting .guide-flame { animation:guide-ignite 1.4s ease-out; }
    @keyframes guide-ignite { 0% { transform:scale(1); } 25% { transform:scale(1.5) translateY(-6px); filter:brightness(1.5) drop-shadow(0 0 22px rgba(255,60,20,.9)); }
      55% { transform:scale(1.3) translateY(-3px); filter:brightness(1.3) drop-shadow(0 0 30px rgba(255,90,30,.8)); } 100% { transform:scale(1); } }
    .guide-wave { position:fixed; inset:0; z-index:8; pointer-events:none; mix-blend-mode:multiply;
      background:radial-gradient(circle at var(--x) var(--y), rgba(255,90,40,.42), rgba(255,130,60,.28) 30%, rgba(255,170,80,.16) 60%, rgba(255,190,110,.08)); }
    [data-theme="dark"] .guide-wave { mix-blend-mode:screen; background:radial-gradient(circle at var(--x) var(--y), rgba(255,80,30,.4), rgba(220,90,30,.22) 35%, rgba(200,90,30,.1)); }
    .guide-spark.big { width:6px; height:6px; margin:-3px 0 0 -3px; border-radius:1px; background:#ffd36b; box-shadow:0 0 6px 2px #ff7a2b, 0 0 14px 4px rgba(255,80,30,.45); animation:none; }
    .guide-spark { position:fixed; z-index:59; width:5px; height:5px; background:var(--flame); pointer-events:none; animation:guide-spark .7s ease-out forwards; }
    @keyframes guide-land { 30% { transform:scale(1.25, .8); } 60% { transform:scale(.92, 1.1); } }
    @keyframes guide-spark { to { opacity:0; transform:translateY(14px) scale(.3); } }
    @keyframes guide-bob { 50% { transform:translateY(-3px); } }
    @keyframes guide-in { from { opacity:0; transform:translateY(8px) scale(.9); } }
    @media (prefers-reduced-motion: reduce) { .guide-flame, .guide-card, .guide-px, #guide.cooling .guide-flame, #guide.cooling .guide-flame::before { animation:none; } }
    #heat-test { left:auto; right:12px; }`;
  document.head.appendChild(css);
  const box = document.createElement("div"); box.id = "guide"; box.hidden = true;
  document.body.appendChild(box);
  const tickBefore = heatTick;
  heatTick = function () { tickBefore(); guideWatchHeat(); };
  const before = render;
  render = function () { before(); guideRender(); };
  // Mark sent: remember where the button was, so the sparks start there.
  const markBefore = markSent;
  markSent = function (id) {
    guideSparkFrom = $("mark-sent")?.getBoundingClientRect() || null;
    try { return markBefore(id); } finally { guideSparkFrom = null; }
  };
  const warmBefore = warmUp;
  warmUp = function (now) {
    const from = guideSparkFrom; guideSparkFrom = null;
    if (!from || isTest) return warmBefore(now);
    requestAnimationFrame(() => guideIgnite(from, () => warmBefore()));   // after the page re-renders
  };
  // Opening setup from the page: the flame flies from its corner into the setup box.
  const openBefore = openOnboarding;
  openOnboarding = function (...args) {
    const box = $("guide"), wasOpen = !$("ob").hidden;
    const from = !isTest && !RM && Element.prototype.animate && !wasOpen && box && !box.hidden && box.querySelector(".guide-flame .bobcat")?.getBoundingClientRect();
    const out = openBefore(...args);
    guideRender();   // the corner flame has left for the setup box
    if (from) guideFlyIn(from);
    return out;
  };
  // Closing setup: the flame flies back to its corner (and says hello the first time).
  const close = obClose;
  obClose = function () {
    const hello = !isTest && S.me.onboarded && !S.me.guide_hello;
    const from = !isTest && document.querySelector("#ob .ob-guide .bobcat")?.getBoundingClientRect();
    close();
    if (hello) { S.me.guide_hello = true; update(); }
    guideFly(from, hello);
  };
  guideRender();

  if (isTest && $("tests")) {
    const out = [], check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
    const keep = { me: S.me, contacts: S.contacts };
    S.me = { name: "Test" }; S.contacts = [];
    check("Guide starts with the profile", guideStep().key === "setup");
    S.me = { name: "Test", target_roles: ["Investment Banking"], resume_text: "x", about_me: "y" };
    check("Guide then asks to add people", guideStep().key === "people");
    const a = newContact({ first_name: "Ann" }); S.contacts = [a];
    check("Guide then points to the best match", guideStep().key === "write" && guideStep().top === a, guideStep().key);
    a.status = "drafted";
    check("Guide then says to send it and Mark sent", guideStep().key === "send");
    a.status = "sent";
    check("Guide cheers the first email, then gives tips", guideStep().key === "done" && (S.me.guide_done = true, guideStep().key === "tips"));
    S.me = keep.me; S.contacts = keep.contacts;
    const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
    if (m) {
      const passed = out.filter(l => l.startsWith("PASS")).length;
      t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n") + `\n\n${+m[1] + passed} of ${+m[2] + out.length} checks passed`;
    }
  }
})();
