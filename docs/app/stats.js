/* ============================================================
   Anonymous usage stats (tester phase).
   What we count: which features get used, minutes the app is open and in use, which email tone
   is picked, and how much of an AI draft gets changed before it's copied or opened in mail.
   What we never send: names, emails, contacts, notes, resume text, draft text, or the account.
   Each browser gets a random ID that isn't linked to the Google account. The database only
   accepts known event names and short labels (supabase/usage_stats.sql), so free text can't
   be stored even by mistake. Turn it off in Settings → Usage stats.
   ============================================================ */
(function () {
  const ON_KEY = "wm-stats", ID_KEY = "na-anon-id";
  const LIVE = !TESTING && /\.github\.io$/.test(location.hostname);   // never from local previews or ?test
  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  const enabled = () => { const v = localStorage.getItem(ON_KEY); return v === null ? !privacySignal : v === "1"; };
  const anonId = () => {
    let id = localStorage.getItem(ID_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); }
    return id;
  };
  let queue = [];
  const clean = s => (s == null ? null : String(s).toLowerCase().replace(/[^a-z_]/g, "").slice(0, 24) || null);
  const num = v => (v == null || !isFinite(v) ? null : Math.max(0, Math.min(100000, Math.round(v))));
  function track(event, label = null, value = null, n = null) {
    if (window.wmDemo) return;   // demo mode: not a real user
    if (!enabled()) return;
    const row = { anon_id: anonId(), event, label: clean(label), value: num(value), n: num(n) };
    if (!LIVE) { console.debug("[stats, not sent]", row); return; }
    queue.push(row);
    if (queue.length >= 20) flush();
  }
  function flush() {
    if (!queue.length || !LIVE) return;
    const rows = queue; queue = [];
    fetch(SUPABASE_URL + "/rest/v1/usage_events", {
      method: "POST", keepalive: true,
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(rows),
    }).catch(() => {});   // stats are best effort: never get in the way
  }
  setInterval(flush, 30000);
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  addEventListener("pagehide", flush);

  /* Time in use: one "active_minute" for each minute the tab is visible and someone clicked,
     typed or scrolled in the last 2 minutes. A tab left open in the background doesn't count. */
  let lastInput = Date.now();
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach(t => addEventListener(t, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => {
    if (document.visibilityState === "visible" && Date.now() - lastInput < 120000) track("active_minute");
  }, 60000);
  track("visit");

  /* Features: wrap the app's own functions, so each use counts once. */
  const wrap = (name, label, extra) => {
    const fn = window[name]; if (typeof fn !== "function") return;
    window[name] = function (...args) { try { if (label) track("feature", label); extra && extra(...args); } catch {} return fn.apply(this, args); };
  };
  [["draft", "write_email"], ["copyPrompt", "copy_prompt"], ["markSent", "mark_sent"], ["markFollowedUp", "follow_up"],
   ["addContact", "add_contact"], ["importCsv", "import_csv"], ["fillFromLink", "add_by_link"], ["findEmail", "find_email"],
   ["addNote", "add_note"], ["setStatusTo", "set_status"], ["loadSample", "sample_contacts"], ["exportData", "backup"],
   ["findPeople", "find_people"], ["draftTopPick", "draft_top_pick"], ["startSetup", "get_started"]]
    .forEach(([n, l]) => wrap(n, l));
  wrap("setTab", null, t => track("tab", t));

  /* Tone: which tone each AI draft used, and when someone switches tone. */
  const _draft = window.draft;
  window.draft = async function (...args) {
    const tone = (S.me && S.me.tone) || "friendly", before = current() && current().draft && current().draft.at;
    const out = await _draft.apply(this, args);
    const c = current();
    if (c && c.draft && c.draft.at !== before) {   // a new AI draft arrived
      track("tone_used", tone);
      aiDraft[c.id] = c.draft.subject + "\n" + c.draft.body; edits[c.id] = 0;
    }
    return out;
  };
  const _setTone = window.setTone;
  window.setTone = function (t) { track("tone_switch", t); return _setTone.apply(this, arguments); };

  /* Edits to an AI draft: kept only in this tab's memory, never sent. When the draft is copied or
     opened in mail, we send just two numbers: how much of it changed (0-100%) and how many
     separate editing bursts there were. */
  const aiDraft = {}, edits = {};
  let editTimer = null, editing = false;
  document.addEventListener("input", e => {
    if (!["d-body", "d-subject"].includes(e.target.id)) return;
    const c = current(); if (!c || aiDraft[c.id] == null) return;
    if (!editing) { editing = true; edits[c.id] = (edits[c.id] || 0) + 1; }
    clearTimeout(editTimer); editTimer = setTimeout(() => { editing = false; }, 3000);
  }, true);
  function changedPct(a, b) {   // word-level: share of words not kept in order
    const A = a.split(/\s+/).filter(Boolean), B = b.split(/\s+/).filter(Boolean);
    if (!A.length && !B.length) return 0;
    let prev = new Array(B.length + 1).fill(0);
    for (let i = 1; i <= A.length; i++) {
      const row = [0];
      for (let j = 1; j <= B.length; j++) row[j] = A[i - 1] === B[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], row[j - 1]);
      prev = row;
    }
    return 100 * (1 - prev[B.length] / Math.max(A.length, B.length));
  }
  function draftUsed(how) {
    const c = current(); if (!c) return;
    const now = $("d-subject").value + "\n" + $("d-body").value;
    if (aiDraft[c.id] == null) return track("draft_used", how + "_own");   // written or pasted by hand
    track("draft_used", how, changedPct(aiDraft[c.id], now), edits[c.id] || 0);
  }
  const _copy = window.copyDraft;
  window.copyDraft = function () { try { track("feature", "copy_email"); draftUsed("copy"); } catch {} return _copy.apply(this, arguments); };
  const _send = window.sendVia;
  window.sendVia = function (app) { try { track("feature", "open_" + app); draftUsed(app); } catch {} return _send.apply(this, arguments); };

  /* Fact check: after each new AI draft, whether it was clean and how many things were flagged
     (a number only, never the words). And each time someone clicks "allow" on a flag. */
  const _draft2 = window.draft;
  window.draft = async function (...args) {
    const c = current(), before = c && c.draft && c.draft.at;
    const out = await _draft2.apply(this, args);
    try {
      const n = current();
      if (n && n.draft && n.draft.at !== before && typeof lastCheck !== "undefined" && lastCheck)
      {
        track("fact_check", lastCheck.ok ? "clean" : "flagged", null, (lastCheck.flags || []).length);
        // What kind of thing was flagged (a kind only, never the words): a name, firm or school; a job title;
        // known names in the wrong order; or another unknown word.
        const kinds = {};
        for (const f of lastCheck.flags || []) {
          const k = f.kind === "title" ? "title" : f.kind === "order" ? "order" : f.likelyName ? "name" : "word";
          kinds[k] = (kinds[k] || 0) + 1;
        }
        for (const [k, n] of Object.entries(kinds)) track("fact_flag", k, null, n);
      }
    } catch {}
    return out;
  };
  wrap("allowWord", null, () => track("check_allow"));

  /* The free backup AI: when our server's AI didn't answer and the student's computer wrote the draft. */
  const _write = window.writeEmail;
  if (typeof _write === "function") window.writeEmail = async function (...args) {
    const out = await _write.apply(this, args);
    try { if (out && out.by && out.by !== "the app's AI" && /computer|Chrome/.test(out.by)) track("local_ai", /Chrome/.test(out.by) ? "chrome" : "webllm"); } catch {}
    return out;
  };

  /* Settings → Usage stats: the off switch. */
  window.statsToggle = function (on) {
    if (!on) { queue = []; localStorage.removeItem(ID_KEY); }
    localStorage.setItem(ON_KEY, on ? "1" : "0");
    $("stats-msg").textContent = on ? "Thanks! Anonymous stats are on." : "Off. Nothing more is sent from this browser.";
  };
  const box = $("stats-on"); if (box) box.checked = enabled();
})();
