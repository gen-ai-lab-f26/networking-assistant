/* ============================================================
   Who to contact next: LinkedIn connections in, 3 people out.
   - "Download connections" opens LinkedIn's own export page (LinkedIn
     doesn't let other sites download it for you). The student attaches
     the .zip LinkedIn emails them, or the Connections.csv inside it.
     It's read in this browser and never uploaded.
   - The top 3 by the visible rules are shown as cards: a one-line
     "who they are" and short tags, all from saved info, no AI.
   - Draft opens the draft. Save keeps them for later. Skip hides them.
     Either way the next person fills the spot, so there are always 3.
   Loaded after onboarding.js; uses S, $, esc, rank, pick, update, etc.
   ============================================================ */
const LI_EXPORT_URL = "https://www.linkedin.com/mypreferences/d/download-my-data";
const WHO_COUNT = 3;
const FIELDS = [
  ["Investment banking", /investment bank|\bibd\b|m&a|mergers|capital markets|leveraged finance|restructuring|goldman|morgan stanley|evercore|lazard|centerview|moelis|jpmorgan|j\.p\. morgan/],
  ["Investing", /private equity|venture|asset management|hedge fund|portfolio manag|blackstone|\bkkr\b|carlyle|investment (associate|analyst)/],
  ["Sales & trading", /trading|trader|sales & trading/],
  ["Consulting", /consult|mckinsey|\bbain\b|\bbcg\b|boston consulting|deloitte|accenture|oliver wyman|kearney/],
  ["Tech", /software|engineer|developer|product manag|data scien|google|meta\b|amazon|microsoft|apple|netflix/],
  ["Marketing", /marketing|brand|growth|communications/],
  ["Accounting", /accountant|audit|\btax\b|pwc|kpmg|ernst/],
  ["Real estate", /real estate|\breit\b|property/],
  ["Law", /lawyer|attorney|counsel|law firm|paralegal/],
];
let whoSeen = new Set();

/* ---------- Who they are: plain rules on saved info ---------- */
const textOf = c => [c.company, c.position, c.profile_text, ...Object.values(c.custom || {}).map(String)].join(" ").toLowerCase();
function fieldOf(c) {
  const t = `${c.position || ""} ${c.company || ""}`.toLowerCase();
  return (FIELDS.find(([, re]) => re.test(t)) || [])[0] || "";
}
function describe(c) {
  if (c.position && c.company) return `${c.position} at ${c.company}`;
  if (c.position || c.company) return c.position || c.company;
  const line = (c.profile_text || "").split("\n").map(s => s.trim()).find(Boolean);
  return line ? line.slice(0, 100) : "No job info yet";
}
function personTags(c, me = S.me) {
  const text = textOf(c), tags = [];
  if (text.includes("stern")) tags.push("NYU Stern alum");
  else if (text.includes("nyu") || text.includes("new york university")) tags.push("NYU alum");
  const club = (me.clubs || []).find(s => s.trim() && text.includes(s.trim().toLowerCase()));
  if (club) tags.push("Same club: " + club);
  const role = (me.target_roles || []).find(s => s.trim() && text.includes(s.trim().toLowerCase()));
  if (role) tags.push("Target role: " + role);
  const field = fieldOf(c);
  if (field && !(role && role.toLowerCase().startsWith(field.toLowerCase().split(" ")[0]))) tags.push("Field: " + field);
  const loc = (me.locations || []).find(s => s.trim() && text.includes(s.trim().toLowerCase()));
  if (loc) tags.push("In " + loc);
  if (c.email) tags.push("Has email");
  return tags;
}
const whoNext = (n = WHO_COUNT) => rank(S.contacts.filter(c => !c.skipped && !c.saved), S.me).slice(0, n);

/* ---------- Actions ---------- */
const byId = id => S.contacts.find(c => c.id === id);
function whoDraft(id) { pick(id); setTab("draft"); $("detail").scrollIntoView({ behavior: RM ? "auto" : "smooth" }); }
function whoSave(id) { const c = byId(id); c.saved = true; c.saved_at = nowIso(); update(); celebrate(`Saved ${nameOf(c)} for later.`); }
function whoSkip(id) { const c = byId(id); c.skipped = true; c.skipped_at = nowIso(); update(); celebrate(`Skipped ${nameOf(c)}.`); }
function whoUnsave(id) { delete byId(id).saved; update(); }
function whoUnskip(id) { delete byId(id).skipped; update(); }

/* ---------- LinkedIn file: .zip from LinkedIn or the .csv inside ---------- */
async function csvFromZip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let end = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("That zip file looks damaged. Unzip it and attach Connections.csv instead.");
  let p = v.getUint32(end + 16, true);
  for (let k = 0, n = v.getUint16(end + 10, true); k < n && v.getUint32(p, true) === 0x02014b50; k++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), local = v.getUint32(p + 42, true);
    const nameLen = v.getUint16(p + 28, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!/(^|\/)Connections\.csv$/i.test(name)) continue;
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true), data = u8.subarray(start, start + size);
    if (method === 0) return new TextDecoder().decode(data);
    if (method === 8 && window.DecompressionStream)
      return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    throw new Error("This browser can't open that zip. Unzip it and attach Connections.csv instead.");
  }
  throw new Error("There's no Connections.csv in that zip. On LinkedIn, make sure Connections is ticked.");
}
async function liAttach(file) {
  if (!file) return;
  const say = t => { if ($("li-msg")) $("li-msg").textContent = t; };
  say("Reading…");
  try {
    const text = /\.zip$/i.test(file.name) ? await csvFromZip(await file.arrayBuffer()) : await file.text();
    const imported = parseLinkedinCsv(text);
    const [merged, added] = mergeImported(S.contacts, imported);
    S.contacts = merged; S.me.linkedin_imported = { at: nowIso(), count: imported.length }; update();
    celebrate(added ? `${added} connections added. Here are your top 3.` : "No new connections in that file.", added >= 10);
    $("ranked")?.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
  } catch (e) { say(e.message); }
}

/* ---------- Rendering ---------- */
function renderLinkedinCard() {
  const card = $("li-card"); if (!card) return;
  const info = S.me.linkedin_imported;
  card.classList.toggle("todo", !info);
  if (info) {
    card.innerHTML = `<div class="row"><span class="msg" style="flex:1 1 240px"><b>✓ LinkedIn connections in.</b> ${info.count} from your file on ${new Date(info.at).toLocaleDateString()}.</span>
      <a class="btn ghost" href="${LI_EXPORT_URL}" target="_blank" rel="noopener">Download a newer copy ↗</a>
      <label class="btn" for="li-file">Attach file</label><input type="file" id="li-file" accept=".zip,.csv" hidden onchange="liAttach(this.files[0])"></div>
      <p id="li-msg" class="msg"></p>`;
    return;
  }
  card.innerHTML = `
    <div class="card-head"><h2>Bring in your LinkedIn connections</h2><span class="muted">about 10 minutes, mostly waiting</span></div>
    <p class="muted" style="margin-top:0">We use them to pick who you should contact. LinkedIn doesn't let other sites download them for you, so it's 3 quick steps:</p>
    <ol class="li-steps">
      <li><b>Click Download connections.</b> LinkedIn's "Download your data" page opens in a new tab.</li>
      <li>Choose <b>"Want something in particular?"</b>, tick only <b>Connections</b>, and click <b>Request archive</b>. LinkedIn emails you a link, usually within 10 minutes.</li>
      <li><b>Attach the file</b> here: the .zip from LinkedIn, or the Connections.csv inside it. You can also drop it on this box.</li>
    </ol>
    <div class="row"><a class="btn primary" href="${LI_EXPORT_URL}" target="_blank" rel="noopener">Download connections ↗</a>
      <label class="btn" for="li-file">Attach the file</label><input type="file" id="li-file" accept=".zip,.csv" hidden onchange="liAttach(this.files[0])">
      <button class="ghost" onclick="loadSample()">Try 3 sample contacts</button></div>
    <p id="li-msg" class="msg"></p>
    <p class="muted" style="font-size:13px;margin-bottom:0">Read in this browser, never uploaded. The file has names, companies, job titles and sometimes emails, but no schools or clubs: paste someone's profile later to check for NYU and clubs.</p>`;
}

function whoCard(r) {
  const c = byId(r.id), tags = personTags(c), isNew = !whoSeen.has(c.id);
  const li = c.linkedin_url && !/\/in\/sample-/.test(c.linkedin_url)
    ? `<a href="${esc(c.linkedin_url)}" target="_blank" rel="noopener">View on LinkedIn ↗</a>` : "";
  const hint = !c.profile_text ? `<span class="who-hint">Paste their profile (Profile tab) to check for NYU and clubs.${li ? " " + li : ""}</span>` : (li ? `<span class="who-hint">${li}</span>` : "");
  return `<li class="who${isNew && whoSeen.size ? " enter" : ""}${c.id === selected ? " sel" : ""}">
    <span class="avatar">${esc(initials(c))}</span>
    <div class="li-main"><b><a href="#" onclick="pick('${c.id}');return false">${esc(nameOf(c))}</a></b>
      <span class="who-desc">${esc(describe(c))}</span>
      <div>${tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>${hint}
      <div class="row who-actions"><button class="primary" onclick="whoDraft('${c.id}')">Draft</button>
        <button onclick="whoSave('${c.id}')">Save</button><button class="ghost" onclick="whoSkip('${c.id}')">Skip</button></div></div>
    <span class="pts" title="${r.points} points: ${esc(r.reasons.join(", ") || "no matches yet")}">${r.points}</span></li>`;
}

function renderWho() {
  const top = whoNext();
  const left = rank(S.contacts.filter(c => !c.skipped && !c.saved), S.me).length;
  $("ranked").innerHTML = top.length ? top.map(whoCard).join("")
    + (left < WHO_COUNT && S.contacts.length ? `<li class="empty">That's everyone left to suggest. Import more connections or add people.</li>` : "")
    : `<li class="empty">${S.contacts.length ? "No one new to suggest. Import more connections, add people, or undo a skip below." : "Bring in your LinkedIn connections to get your top 3."}</li>`;
  top.forEach(r => whoSeen.add(r.id));

  const saved = S.contacts.filter(c => c.saved), skipped = S.contacts.filter(c => c.skipped);
  const row = (c, btns) => `<li><span class="avatar">${esc(initials(c))}</span><span class="li-main"><b>${esc(nameOf(c))}</b><span class="li-sub">${esc(describe(c))}</span></span>
    <span class="tag st-${c.status}">${label(c.status)}</span>${btns}</li>`;
  $("who-more").innerHTML =
    (saved.length ? `<h3>Saved for later · ${saved.length}</h3><ul class="list who-small">${saved.map(c => row(c,
      `<button onclick="whoDraft('${c.id}')">Draft</button><button class="ghost" onclick="whoUnsave('${c.id}')" aria-label="Remove ${esc(nameOf(c))} from saved">Remove</button>`)).join("")}</ul>` : "")
    + (skipped.length ? `<details><summary class="muted">Skipped · ${skipped.length}</summary><ul class="list who-small">${skipped.map(c => row(c,
      `<button class="ghost" onclick="whoUnskip('${c.id}')">Undo</button>`)).join("")}</ul></details>` : "");
}

(function setupSuggest() {
  const css = document.createElement("style");
  css.textContent = `
    #li-card { margin-bottom:var(--s4); }
    #li-card.todo { border:2px dashed var(--accent); }
    #li-card.drag { background:var(--accent-soft); }
    .li-steps { margin:0 0 var(--s3); padding-left:1.3em; display:grid; gap:var(--s1); }
    #ranked li.who { cursor:default; align-items:flex-start; padding:var(--s3); margin:0 0 var(--s2); border:1px solid var(--line); }
    #ranked li.who:hover { transform:none; }
    #ranked li.who b a { color:inherit; text-decoration:none; } #ranked li.who b a:hover { color:var(--accent); text-decoration:underline; }
    .who-desc { display:block; font-size:14px; color:var(--ink); margin:2px 0 2px; }
    .who-hint { display:block; font-size:12px; color:var(--muted); margin-top:var(--s1); }
    .who-actions { margin-top:var(--s2); gap:var(--s2); } .who-actions button { padding:6px 14px; font-size:13px; }
    #who-more h3 { margin:var(--s4) 0 var(--s1); font-size:14px; }
    #who-more details { margin-top:var(--s3); } #who-more summary { cursor:pointer; }
    .who-small li { cursor:default; align-items:center; } .who-small li:hover { transform:none; }
    .who-small button { padding:5px 12px; font-size:13px; }`;
  document.head.appendChild(css);

  const card = document.createElement("div");
  card.className = "card"; card.id = "li-card";
  const slot = $("setup-slot");
  if (slot) slot.after(card); else document.querySelector("main").prepend(card);
  card.addEventListener("dragover", e => { e.preventDefault(); card.classList.add("drag"); });
  card.addEventListener("dragleave", () => card.classList.remove("drag"));
  card.addEventListener("drop", e => { e.preventDefault(); card.classList.remove("drag"); liAttach(e.dataTransfer.files[0]); });

  const more = document.createElement("div"); more.id = "who-more";
  $("ranked").after(more);

  const prevRender = render;
  render = function () { prevRender(); if (!$("app").hidden) { renderLinkedinCard(); renderWho(); } };
  render();

  if (new URLSearchParams(location.search).has("test")) (async () => {
    const out = [];
    const check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
    const ME = { clubs: ["Stern Finance Society"], target_roles: ["Investment Banking"], locations: ["New York"] };
    const alex = newContact({ first_name: "Alex", company: "Goldman Sachs", position: "Investment Banking Analyst",
      profile_text: "NYU Stern School of Business, 2024. Member of the Stern Finance Society. New York." });
    let tags = personTags(alex, ME);
    check("Who-to-contact tags: Stern alum, same club, target role, city",
      ["NYU Stern alum", "Same club: Stern Finance Society", "Target role: Investment Banking", "In New York"].every(t => tags.includes(t)), tags);
    const priya = newContact({ first_name: "Priya", company: "McKinsey & Company", position: "Business Analyst", email: "p@example.com" });
    tags = personTags(priya, ME);
    check("A consultant gets 'Field: Consulting' and 'Has email', and no made-up NYU tag",
      tags.includes("Field: Consulting") && tags.includes("Has email") && !tags.some(t => t.includes("NYU")), tags);
    check("One-line description comes from title and company", describe(alex) === "Investment Banking Analyst at Goldman Sachs", describe(alex));
    const saved = S; S = { me: ME, contacts: ["A", "B", "C", "D", "E"].map(n => newContact({ first_name: n })) };
    const saved_ids = S.contacts.map(c => c.id), first = whoNext().map(r => r.id);
    S.contacts[0].skipped = true; S.contacts[1].saved = true;
    const after = whoNext().map(r => r.id);
    S = saved;
    check("Skip and Save each free a spot, and the next person fills it (still 3)",
      first.length === 3 && after.join() === [2, 3, 4].map(i => saved_ids[i]).join(), { first, after });
    const zip = Uint8Array.from(atob("UEsDBBQAAAAIADKwhF07yZQSnwAAAMIAAAAoAAAAQmFzaWNfTGlua2VkSW5EYXRhRXhwb3J0L0Nvbm5lY3Rpb25zLmNzdjXKQQrCQAxA0f2cYug6Wu3CRXdVVASxoniA0AkanMmUJlh7ewVx9/m8UzbS2hXvwrkdD2r+hIngiP+6XY6wTcjRNyEMpAqbnHqUCc5Z2TjLd4hQZxR8K66J9IYLv2hAeJj1WpflOI7zyPKkwDLvcipZSsXUR5rhl8+GH4d9jiGh+Ct2D4WDvEgtkZhfozxZ7r4RjJMaLCvfduarRbVyH1BLAwQUAAAACAAysIRdXG49zBIAAAAQAAAACwAAAFByb2ZpbGUuY3N2c8ssKi5R8EvMTeUKSS0u4QIAUEsBAhQDFAAAAAgAMrCEXTvJlBKfAAAAwgAAACgAAAAAAAAAAAAAAIABAAAAAEJhc2ljX0xpbmtlZEluRGF0YUV4cG9ydC9Db25uZWN0aW9ucy5jc3ZQSwECFAMUAAAACAAysIRdXG49zBIAAAAQAAAACwAAAAAAAAAAAAAAgAHlAAAAUHJvZmlsZS5jc3ZQSwUGAAAAAAIAAgCPAAAAIAEAAAAA"), ch => ch.charCodeAt(0));
    let fromZip = [];
    try { fromZip = parseLinkedinCsv(await csvFromZip(zip.buffer)); } catch (e) { fromZip = [String(e.message)]; }
    check("LinkedIn's .zip is opened in the browser and Connections.csv read", fromZip[0]?.company === "Goldman Sachs", fromZip);
    const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
    const passed = out.filter(l => l.startsWith("PASS")).length;
    t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n")
      + `\n\n${+m[1] + passed} of ${+m[2] + out.length} checks passed`;
  })();
})();
