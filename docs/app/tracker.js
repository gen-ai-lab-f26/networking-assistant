/* ============================================================
   Tracker: one page with everyone you're reaching out to.
   - Open it with the Tracker button (or #tracker in the address).
   - Opens on Drafted. Filter by status or "Needs action"; search by name/company, first name or last name.
   - Each row shows the status (change it from a menu), when it last
     changed, and the next step with its due date.
   - Changing a status here only updates the tracker. Nothing is sent.
   Loaded after suggest.js; uses S, $, esc, nameOf, initials, label,
   STATUSES, setStatus, reminders, update, render, pick, celebrate.
   ============================================================ */
const DAY_MS = 24 * 60 * 60 * 1000;
let trackerFilter = "drafted", trackerQuery = "", trackerNameBy = "any";

/* What to do next for one person, from their status and dates. */
function nextStep(c, now = new Date()) {
  const due = reminders(c, now)[0];
  const day = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  switch (c.status) {
    case "new": return { text: "Write a draft", tone: "" };
    case "drafted": return { text: "Send it, then mark Sent", tone: "" };
    case "sent": {
      if (due) return { text: "Follow up now", tone: "due" };
      if (c.followed_up_at) return { text: "Followed up. Wait for a reply", tone: "" };
      const at = c.sent_at ? new Date(new Date(c.sent_at).getTime() + FOLLOW_UP_AFTER) : null;
      return { text: at ? `Follow up on ${day(at)} if no reply` : "Wait for a reply", tone: "" };
    }
    case "replied": return { text: "Set up a coffee chat", tone: "" };
    case "chat_scheduled": return { text: "Have the chat, then mark Chatted", tone: "" };
    case "chatted": return due && due.overdue
      ? { text: "Thank-you is overdue", tone: "due" }
      : { text: due ? `Send a thank-you by ${day(due.due)}` : "Send a thank-you", tone: "soon" };
    case "thanked": return { text: "Done", tone: "done" };
    default: return { text: "", tone: "" };
  }
}
function needsAction(c, now = new Date()) { return reminders(c, now).length > 0; }
function lastActivity(c) {
  const times = [c.created_at, ...(c.history || []).map(h => h.at), ...(c.notes || []).map(n => n.at)].filter(Boolean).sort();
  return times.length ? new Date(times[times.length - 1]) : null;
}
function ago(d, now = new Date()) {
  if (!d) return "";
  const days = Math.floor((now - d) / DAY_MS);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 30 ? `${days} days ago`
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
/* The rows to show: filter, search, then people who need action first, most recent next. */
/* by: "any" searches name, company and job title, most urgent first.
   "first" or "last" match the start of that name only and sort A to Z by it. */
function trackerRows(contacts, filter = "all", query = "", now = new Date(), by = "any") {
  const q = query.trim().toLowerCase();
  const hit = c => by === "first" ? (c.first_name || "").toLowerCase().startsWith(q)
    : by === "last" ? (c.last_name || "").toLowerCase().startsWith(q)
    : [nameOf(c), c.company, c.position].join(" ").toLowerCase().includes(q);
  return contacts
    .filter(c => filter === "all" ? true : filter === "action" ? needsAction(c, now) : c.status === filter)
    .filter(c => !q || hit(c))
    .map(c => ({ c, act: needsAction(c, now), at: lastActivity(c) }))
    .sort(by === "first" || by === "last"
      ? (a, b) => { const k = by === "first" ? ["first_name", "last_name"] : ["last_name", "first_name"], cmp = (x, y) => (x || "").localeCompare(y || "", undefined, { sensitivity: "base", numeric: true });
          return cmp(a.c[k[0]], b.c[k[0]]) || cmp(a.c[k[1]], b.c[k[1]]); }
      : (a, b) => (b.act - a.act) || ((b.at || 0) - (a.at || 0)))
    .map(r => r.c);
}

function trackerOpen() { return location.hash === "#tracker"; }
let trackerFocus = null;
/* Open the tracker. Given a person's id, show everyone, scroll their row to the top and flash it. */
function openTracker(id) {
  trackerFocus = typeof id === "string" ? id : null;
  if (trackerFocus) { trackerFilter = "all"; trackerQuery = ""; }
  if (!trackerOpen()) location.hash = "tracker"; else showTracker();
}
let trackerFlash = { id: null, until: 0 };
function focusTrackerRow(id) {
  trackerFlash = { id, until: Date.now() + 3000 };
  const row = document.querySelector(`.tr-row[data-id="${id}"]`); if (!row) return scrollTo(0, 0);
  row.classList.add("flash");
  requestAnimationFrame(() => {
    // Rows near the bottom can't reach the top of the screen, so add just enough room below the list.
    const t = $("tracker"), want = row.getBoundingClientRect().top + scrollY - 84;
    const short = want - (document.documentElement.scrollHeight - innerHeight);
    if (short > 0) t.style.paddingBottom = `${short}px`;
    row.scrollIntoView({ block: "start", behavior: "auto" });
  });
  row.querySelector("select")?.focus({ preventScroll: true });
  clearTimeout(focusTrackerRow.t);
  focusTrackerRow.t = setTimeout(() => document.querySelector(`.tr-row[data-id="${id}"]`)?.classList.remove("flash"), 3000);
}
function closeTracker(id) {
  history.pushState(null, "", location.pathname + location.search);
  showTracker();
  if (id) { pick(id); $("detail").scrollIntoView({ behavior: "auto", block: "start" }); }
  else scrollTo(0, 0);
}
function showTracker() {
  const landing = !$("landing").hidden, on = trackerOpen() && !landing;
  const opening = on && $("tracker").hidden;
  if (opening && !trackerFocus) { trackerFilter = "drafted"; trackerQuery = ""; }
  $("tracker").hidden = !on;
  $("tracker").style.paddingBottom = "";
  if (on) { $("app").hidden = true; renderTracker(); const id = trackerFocus; trackerFocus = null; if (id) focusTrackerRow(id); else scrollTo(0, 0); }
  else { $("app").hidden = landing; render(); }
  $("nav-tracker")?.setAttribute("aria-current", on ? "page" : "false");
}
function setTrackerFilter(f) { trackerFilter = f; renderTracker(); }
function trackerStatus(id, s) {
  const c = S.contacts.find(x => x.id === id); if (!c || c.status === s) return;
  setStatus(c, s); update();
  celebrate(`${nameOf(c)}: marked ${label(s)}.`);
}
function trackerFollowedUp(id) {
  const c = S.contacts.find(x => x.id === id); if (!c) return;
  setStatus(c, "sent", c.sent_at); c.followed_up_at = new Date().toISOString(); update();
  celebrate("Follow-up done.");
}

function renderTracker() {
  const box = $("tracker"); if (!box || box.hidden) return;
  const now = new Date(), all = S.contacts;
  const count = f => f === "all" ? all.length : f === "action" ? all.filter(c => needsAction(c, now)).length : all.filter(c => c.status === f).length;
  const chip = (f, text) => `<button class="tr-chip${trackerFilter === f ? " on" : ""}${f === "action" && count(f) ? " hot" : ""}" aria-pressed="${trackerFilter === f}"
    onclick="setTrackerFilter('${f}')">${text} <span>${count(f)}</span></button>`;
  const rows = trackerRows(all, trackerFilter, trackerQuery, now, trackerNameBy);
  const row = c => {
    const n = nextStep(c, now), li = c.linkedin_url && !/\/in\/sample-/.test(c.linkedin_url) ? c.linkedin_url : "";
    return `<li class="tr-row${trackerFlash.id === c.id && Date.now() < trackerFlash.until ? " flash" : ""}" data-id="${c.id}">
      <span class="avatar">${esc(initials(c))}</span>
      <div class="tr-who"><b>${esc(nameOf(c))}</b><span class="li-sub">${esc(c.position || "")}${c.company ? (c.position ? " · " : "") + esc(c.company) : ""}</span></div>
      <label class="tr-status"><span class="sr-only">Status for ${esc(nameOf(c))}</span>
        <select class="st-${c.status}" onchange="trackerStatus('${c.id}', this.value)">${STATUSES.map(s =>
          `<option value="${s}"${s === c.status ? " selected" : ""}>${label(s)}</option>`).join("")}</select></label>
      <span class="tr-when" title="Last update">${esc(ago(lastActivity(c), now))}</span>
      <span class="tr-next ${n.tone}">${esc(n.text)}</span>
      <span class="tr-acts">${n.tone === "due" && c.status === "sent" ? `<button onclick="trackerFollowedUp('${c.id}')">I followed up</button>` : ""}
        <button class="primary" onclick="closeTracker('${c.id}')">Open</button>${li ? `<a class="btn ghost" href="${esc(li)}" target="_blank" rel="noopener" aria-label="${esc(nameOf(c))} on LinkedIn">in ↗</a>` : `<span class="btn ghost tr-ph" aria-hidden="true">in ↗</span>`}</span>
    </li>`;
  };
  const focused = document.activeElement && document.activeElement.id === "tr-search";
  box.innerHTML = `
    <div class="tr-head">
      <div><button class="link" onclick="closeTracker()">← Back to your network</button>
        <h1>Tracker</h1>
        <p class="muted">Everyone you're reaching out to, and what to do next. Change a status after it happens. This only updates your tracker: nothing is sent.</p></div>
    </div>
    <div class="card tr-card">
      <div class="tr-chips" role="group" aria-label="Show">${chip("all", "Everyone")}${chip("action", "Needs action")}${STATUSES.map(s => chip(s, label(s))).join("")}</div>
      <div class="tr-find">
        <label class="tr-by"><span class="sr-only">Search and sort by</span>
          <select onchange="trackerNameBy=this.value; renderTracker()">${[["any", "Name or company"], ["first", "Sort by first name"], ["last", "Sort by last name"]].map(([v, t]) =>
            `<option value="${v}"${v === trackerNameBy ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <input id="tr-search" type="search" placeholder="${trackerNameBy === "first" ? "First name starts with…" : trackerNameBy === "last" ? "Last name starts with…" : "Search name or company"}" aria-label="Search the tracker" value="${esc(trackerQuery)}"
          oninput="trackerQuery=this.value; renderTracker()"></div>
      <div class="tr-cols" aria-hidden="true"><span></span><span>Person</span><span>Status</span><span>Last update</span><span>Next step</span><span></span></div>
      <ul class="list tr-list">${rows.length ? rows.map(row).join("")
        : `<li class="empty">${all.length ? "No one here. Try another filter." : "No one yet. Add people from Find people to contact."}</li>`}</ul>
    </div>`;
  if (focused) { const s = $("tr-search"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
}

(function setupTracker() {
  const css = document.createElement("style");
  css.textContent = `
    #tracker h1 { margin:var(--s2) 0 var(--s1); }
    .tr-head p { margin:0 0 var(--s4); max-width:62ch; }
    .tr-chips { display:flex; flex-wrap:wrap; gap:var(--s2); margin-bottom:var(--s3); }
    .tr-chip { padding:6px 12px; font-size:13px; border-radius:var(--r-pill); }
    .tr-chip span { margin-left:4px; font-weight:700; color:var(--muted); }
    .tr-chip.on { background:var(--accent-fill); color:var(--on-accent); border-color:var(--accent-fill); } .tr-chip.on span { color:inherit; }
    .tr-chip.hot:not(.on) span { color:var(--bad); }
    .tr-find { display:flex; gap:var(--s2); margin-bottom:var(--s3); } .tr-find { align-items:stretch; } .tr-find .tr-by { display:flex; align-self:stretch; margin:0; } .tr-by select { margin:0; width:auto; height:auto; -webkit-appearance:none; appearance:none; padding:10px 40px 10px 14px; background:var(--card, #fff) url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%236b6880' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\") no-repeat right 14px center / 12px 8px; cursor:pointer; } #tr-search { margin:0; flex:1; min-width:0; }
    .tr-cols, .tr-row { display:grid; grid-template-columns:36px minmax(0,2fr) 130px 100px minmax(0,1.6fr) 210px; gap:var(--s3); align-items:center; }
    .tr-cols { font-size:12px; color:var(--muted); text-transform:uppercase; letter-spacing:.04em; padding:0 var(--s2) var(--s1); }
    .tr-list li.tr-row { display:grid; cursor:default; padding:var(--s2); } .tr-list li.tr-row:hover { transform:none; }
    .tr-who { min-width:0; } .tr-who b, .tr-who .li-sub { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .tr-status select { margin:0; padding:6px 8px; font-size:13px; font-weight:600; border-radius:var(--r-sm); }
    .tr-status select.st-chat_scheduled, .tr-status select.st-chatted, .tr-status select.st-thanked { background:var(--okbg); color:var(--ok); }
    .tr-when { font-size:13px; color:var(--muted); }
    .tr-next { font-size:14px; } .tr-next.due { color:var(--bad); font-weight:600; } .tr-next.soon { color:var(--ink); font-weight:600; } .tr-next.done { color:var(--ok); }
    .tr-ph { visibility:hidden; }
    .tr-row { scroll-margin-top:84px; } .tr-list li.tr-row.flash { background:var(--accent-soft); box-shadow:0 0 0 2px var(--accent) inset; transition:none; }
    .tr-list li.tr-row { transition:background 600ms var(--ease), box-shadow 600ms var(--ease); }
    .tr-acts { display:flex; gap:var(--s1); justify-content:flex-end; } .tr-acts button, .tr-acts .btn { padding:5px 12px; font-size:13px; white-space:nowrap; }
    #nav-tracker[aria-current="page"] { color:var(--accent); text-decoration:underline; text-underline-offset:4px; }
    .steps-hint .link { font-size:inherit; }
    @media (max-width:520px) { .tr-find { flex-direction:column; } .tr-by select { width:100%; } #tr-search { flex:none; } .top { gap:var(--s1); } .top nav { gap:0; } .top nav > button, .top nav > .btn { padding:6px 7px; font-size:13px; } .brand { font-size:13px; } }
    @media (max-width:820px) {
      .tr-cols { display:none; }
      .tr-row { grid-template-columns:36px minmax(0,1fr) auto; grid-template-areas:"av who st" "av when when" "av next next" "av acts acts"; row-gap:4px; }
      .tr-row > .avatar { grid-area:av; align-self:start; } .tr-who { grid-area:who; } .tr-status { grid-area:st; }
      .tr-when { grid-area:when; } .tr-next { grid-area:next; } .tr-acts { grid-area:acts; justify-content:flex-start; margin-top:4px; }
      .tr-ph { display:none; }
    }`;
  document.head.appendChild(css);

  const sec = document.createElement("section"); sec.id = "tracker"; sec.hidden = true;
  $("app").after(sec);

  // A Tracker button in the top bar and in the welcome row.
  const navBtn = document.createElement("button");
  navBtn.className = "ghost"; navBtn.id = "nav-tracker"; navBtn.textContent = "Tracker"; navBtn.onclick = openTracker;
  document.querySelector(".top nav")?.prepend(navBtn);
  const qa = document.querySelector(".welcome .row");
  if (qa) { const b = document.createElement("button"); b.textContent = "Open tracker"; b.onclick = openTracker; qa.prepend(b); }

  const prevRender = render;
  render = function () { prevRender(); if (trackerOpen() && !$("app").hidden) { $("app").hidden = true; $("tracker").hidden = false; } if (!$("tracker").hidden) renderTracker(); };
  addEventListener("hashchange", showTracker);
  if (trackerOpen()) showTracker();

  if (typeof isTest !== "undefined" && isTest && $("tests")) {
    const out = [], check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
    const now = new Date("2026-12-10T12:00:00Z"), at = d => new Date(now.getTime() - d * DAY_MS).toISOString();
    const mk = (status, extra = {}) => Object.assign(newContact({ first_name: "Test", last_name: status, company: "Acme" }), { status }, extra);
    const sentOld = mk("sent", { sent_at: at(8) }), sentNew = mk("sent", { sent_at: at(2) }), chatted = mk("chatted", { chat_at: at(2) }), fresh = mk("new");
    check("Tracker: an email sent 8 days ago says Follow up now", nextStep(sentOld, now).text === "Follow up now" && nextStep(sentOld, now).tone === "due", nextStep(sentOld, now));
    check("Tracker: an email sent 2 days ago shows the follow-up date", /^Follow up on /.test(nextStep(sentNew, now).text), nextStep(sentNew, now));
    check("Tracker: a chat 2 days ago says the thank-you is overdue", nextStep(chatted, now).tone === "due", nextStep(chatted, now));
    const rows = trackerRows([fresh, sentNew, sentOld, chatted], "action", "", now);
    check("Tracker: Needs action lists only people with something due", rows.length === 2 && rows.includes(sentOld) && rows.includes(chatted), rows.map(nameOf));
    check("Tracker: filtering by Sent and searching by name work", trackerRows([fresh, sentNew, sentOld], "sent", "", now).length === 2
      && trackerRows([fresh, sentNew], "all", "test new", now).length === 1, null);
    const ann = newContact({ first_name: "Ann", last_name: "Lee" }), lee = newContact({ first_name: "Lee", last_name: "Park" });
    check("Tracker: First name and Last name search only match that name",
      trackerRows([ann, lee], "all", "lee", now, "first").length === 1 && trackerRows([ann, lee], "all", "lee", now, "first")[0] === lee
      && trackerRows([ann, lee], "all", "lee", now, "last")[0] === ann && trackerRows([ann, lee], "all", "lee", now, "last").length === 1
      && trackerRows([ann, lee], "all", "lee", now, "any").length === 2, null);
    const zed = newContact({ first_name: "Zoe", last_name: "Adams" });
    check("Tracker: First name and Last name sort A to Z by that name",
      trackerRows([zed, lee, ann], "all", "", now, "first").map(c => c.first_name).join() === "Ann,Lee,Zoe"
      && trackerRows([zed, lee, ann], "all", "", now, "last").map(c => c.last_name).join() === "Adams,Lee,Park", null);
    const prev = $("tests").textContent.replace(/\n\n\d+ of \d+ checks passed$/, "");
    const lines = prev.split("\n").filter(l => /^(PASS|FAIL)/.test(l)).concat(out);
    $("tests").textContent = prev + "\n" + out.join("\n") + `\n\n${lines.filter(l => l.startsWith("PASS")).length} of ${lines.length} checks passed`;
  }
})();
