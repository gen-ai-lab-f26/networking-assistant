/* ============================================================
   Who to contact next: find people, fill them in, 3 people out.
   - Search links: LinkedIn people searches built from the setup answers
     (e.g. NYU Stern + Investment Banking + New York). The student
     browses LinkedIn themselves and adds people they find.
   - One paste, many people: the student opens a LinkedIn search (or their
     Connections page), presses Cmd+A, Cmd+C, and pastes the whole page
     here. parsePeoplePaste() pulls out every person on it (name, headline,
     location) with plain rules, so ~10 people come in per paste. We never
     fetch LinkedIn ourselves: the student copies what's on their screen.
   - An old Connections.csv/.zip can still be attached; names-only people
     from it wait in a "fill in" queue. Read in this browser only.
   - The top 6 filled-in people by the visible rules are shown as cards in a
     scroll box the height of 3; the top 2 are marked "Recommended to reach out":
     a one-line "who they are" and short tags, from saved info, no AI.
   - Layout: this card sits left of "Who to contact next", so people added
     here visibly land in the list next to it. Adding one person by link
     lives in the Everyone card.
   - Draft opens the draft. Save keeps them for later. Skip hides them.
     Either way the next person fills the spot, so there are always 3.
   Loaded after onboarding.js; uses S, $, esc, rank, pick, update, etc.
   ============================================================ */
const LI_ALUMNI_URL = "https://www.linkedin.com/school/nyu-stern-school-of-business/people/";
const LI_CONNECTIONS_URL = "https://www.linkedin.com/mynetwork/invite-connect/connections/";
const WHO_COUNT = 6;      // people in the list
const WHO_VISIBLE = 3;    // how many fit before you scroll
const WHO_PICKS = 2;      // top ones marked "Recommended to reach out"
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
/* Someone we know nothing about yet (a name from LinkedIn's file) can't be ranked fairly. */
const hasInfo = c => !!(c.position || c.company || (c.profile_text || "").trim());
const isOpen = c => c.status === "new" && !c.skipped && !c.saved;
const whoNext = (n = WHO_COUNT) => rank(S.contacts.filter(c => isOpen(c) && hasInfo(c)), S.me).slice(0, n);
const toFill = () => S.contacts.filter(c => isOpen(c) && !hasInfo(c));

/* LinkedIn people searches from the setup answers. The student opens them in their own browser. */
function searchLinks(me = S.me) {
  const loc = (me.locations || []).find(l => l.toLowerCase() !== "remote") || "";
  const q = [...(me.target_roles || []).slice(0, 3).map(r => ["NYU Stern", r, loc]),
             ...(me.clubs || []).slice(0, 2).map(c => [c])];
  if (!q.length) q.push(["NYU Stern", loc]);
  return q.map(parts => { const words = parts.filter(Boolean);
    return { label: words.join(" · "), url: "https://www.linkedin.com/search/results/people/?keywords=" + encodeURIComponent(words.join(" ")) }; });
}

/* The headline under their name in a pasted LinkedIn profile, e.g. "Analyst at Goldman Sachs". */
function headlineOf(text, c) {
  const lines = String(text || "").split("\n").map(s => s.trim()).filter(Boolean), name = fullName(c).toLowerCase();
  const i = name ? lines.findIndex(l => l.toLowerCase().startsWith(name)) : -1;
  if (i < 0) return "";
  const junk = /^(he\/him|she\/her|they\/them|·|•|\d+(st|nd|rd|th)\b|contact info|message|follow|connect|more)\b|degree connection/i;
  return lines.slice(i + 1, i + 6).find(l => l.length >= 6 && l.length <= 120 && !junk.test(l)) || "";
}

/* ---------- One paste, many people ----------
   Reads the text of a LinkedIn page the student copied (search results, the
   NYU alumni page, or their Connections page). Each person is found from
   "View Jane Doe's profile" or "Member's name" lines, or, failing those, a
   name line followed by a job headline. Returns [{first_name, last_name,
   position, company, headline, location}]. */
const PASTE_JUNK = /^(•|·)?\s*(1st|2nd|3rd\+?|3rd)\b|degree connection|^(connect|message|follow|following|pending|save|more|view|send|withdraw|remove connection|premium|verified|status is|member’s occupation|member's occupation|member’s name|member's name|connected on|mutual connection|followers?|he\/him|she\/her|they\/them|open to work|hiring|provides services|current:|past:|summary:|skills:|.*shared connection|.*other mutual|.*mutual connections?$|.*\bfollowers$|are these results helpful|your feedback helps)/i;
const HEADLINE_WORDS = /\b(at|@|analyst|associate|intern|manager|director|vp|vice president|partner|founder|engineer|consultant|student|candidate|banker|trader|investor|principal|lead|head|officer|ceo|cfo|coo|president|specialist|advisor|recruit|stern|nyu|university|\|)\b/i;
const looksLikeName = l => l.length <= 45 && !/\d|@|\||:/.test(l) && /^[A-Z][\p{L}'’.\-]*( [A-Z(][\p{L}'’.\-)]*){1,3}$/u.test(l) && !HEADLINE_WORDS.test(l) && !PASTE_JUNK.test(l);
const looksLikePlace = l => l.length <= 60 && /(,|\barea\b|metropolitan|new york|london|san francisco|boston|chicago|hong kong|remote|united states)/i.test(l) && !/\bat\b|\|/.test(l);
function splitHeadline(h) {
  const m = h.match(/^(.*?)\s+(?:at|@)\s+(.+?)(?:\s*[|•·,]\s.*)?$/i);
  if (m) return [m[1].trim(), m[2].trim()];
  return [h.split(/\s*[|•]\s*/)[0].trim(), ""];
}
/* LinkedIn's one-line summary, e.g. "MBA Candidate at NYU Stern ..., currently Investment
   Banking Associate at Bank of America since July 2025" -> [title, company] of the current job. */
function jobFromSummary(t) {
  const end = "(?=\\s+(?:in|since|for|from|with|focused|after)\\b|[,;.]|$)";
  const m = t.match(new RegExp("currently (?:an? )?(.+?) at (.+?)" + end, "i")) || t.match(new RegExp("^(.+?) at (.+?)" + end, "i"));
  return m && m[1].length <= 80 && m[2].length <= 60 ? [m[1].trim(), m[2].trim()] : null;
}
function parsePeoplePaste(text, links = {}) {
  // Some apps turn a copied page into Markdown: "[Jane Doe](https://www.linkedin.com/in/jane/) • 2nd".
  // Keep the words, and remember profile links by the name they're on.
  const profileLinks = { ...links };
  const lines = String(text || "").replace(/\r/g, "").split("\n").map(l => l
    .replace(/\[([^\]]*)\]\((https?:[^)\s]+)\)/g, (m, t, u) => {
      if (/linkedin\.com\/in\//.test(u) && t.trim()) profileLinks[t.trim().toLowerCase()] = u.split("?")[0];
      return t; })
    .replace(/^\s*[*-]\s*/, "").replace(/[\s\u00a0]+/g, " ").trim()).filter(Boolean);
  const anchors = [];
  lines.forEach((l, i) => {
    // Search results today: "Jane Doe • 2nd" (the name and connection degree on one line).
    let m = l.match(/^(.+?)\s*[•·]\s*(1st|2nd|3rd\+?)$/i);
    if (m && !/^(•|·)/.test(l)) { anchors.push([i, m[1].trim(), m[2].toLowerCase().replace("+", "")]); return; }
    m = l.match(/^View (.+?)[’']s? profile$/i);
    if (m) { anchors.push([i, m[1].trim()]); return; }
    if (/^member[’']s name$/i.test(l) && lines[i + 1]) anchors.push([i + 1, lines[i + 1]]);
  });
  if (!anchors.length) lines.forEach((l, i) => {
    if (!looksLikeName(l)) return;
    const next = lines.slice(i + 1, i + 5).find(x => !PASTE_JUNK.test(x) && x !== l);
    if (next && HEADLINE_WORDS.test(next) && !looksLikeName(next)) anchors.push([i, l]);
  });
  const seen = new Set(), people = [];
  anchors.forEach(([i, rawName, degree], k) => {
    const name = rawName.replace(/\s*\(.*?\)\s*/g, " ").replace(/,.*$/, "").trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key) || !/\s/.test(name)) return;
    seen.add(key);
    // Only read this person's own lines: up to the next person.
    const stop = Math.min(k + 1 < anchors.length ? anchors[k + 1][0] : lines.length, i + 10);
    const after = lines.slice(i + 1, stop).filter(x => !PASTE_JUNK.test(x) && x.toLowerCase() !== key && !x.toLowerCase().startsWith("view " + key));
    const headline = after.find(x => !looksLikePlace(x) && x.length >= 3 && x.length <= 140) || "";
    const location = after.slice(after.indexOf(headline) + 1, after.indexOf(headline) + 3).find(looksLikePlace) || "";
    const summary = after.find(x => x !== headline && x.length > 80) || "";
    if (!degree) degree = (lines.slice(i + 1, i + 3).join(" ").match(/\b(1st|2nd|3rd)\b/i) || [])[1]?.toLowerCase() || "";
    let [position, company] = headline ? splitHeadline(headline) : ["", ""];
    if (!company && summary) [position, company] = jobFromSummary(summary) || [position, company];
    const parts = name.split(" ");
    people.push({ first_name: parts[0], last_name: parts.slice(1).join(" "), position, company, headline, location, summary,
      linkedin_url: profileLinks[key] || "", degree });
  });
  return people;
}
/* A copied web page also carries its links (as HTML). Grab each profile link by the name it's on,
   so "Open profile" works later. The text itself still comes from the plain-text paste. */
let pastedLinks = {};
function grabProfileLinks(e) {
  const html = e.clipboardData?.getData("text/html");
  if (!html) return;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll('a[href*="linkedin.com/in/"], a[href^="/in/"]').forEach(a => {
    const name = a.textContent.replace(/\s+/g, " ").trim().toLowerCase(), href = a.getAttribute("href").split("?")[0];
    if (name && !pastedLinks[name]) pastedLinks[name] = href.startsWith("/") ? "https://www.linkedin.com" + href : href;
  });
}
function addFromPaste() {
  const box = $("li-paste"), say = t => { if ($("li-msg")) $("li-msg").textContent = t; };
  const found = parsePeoplePaste(box.value, pastedLinks);
  if (!found.length) { say("We couldn't find any people in that. Copy the whole results page (Cmd+A, then Cmd+C) and paste again."); return; }
  const contacts = addedVia(found.map(p => Object.assign(newContact({ first_name: p.first_name, last_name: p.last_name, position: p.position, company: p.company,
    linkedin_url: p.linkedin_url,
    profile_text: [p.headline, p.location, p.summary].filter(Boolean).join("\n") }), p.degree ? { degree: p.degree } : {})), "paste");
  const [merged, added] = mergeImported(S.contacts, contacts);
  S.contacts = merged; pastedLinks = {}; update();
  say(`Found ${found.length} people, added ${added}${found.length - added ? ` (${found.length - added} already saved)` : ""}.`);
  if (added) celebrate(`${added} people added from one paste.`, added >= 5);
}

async function addFromLink() {
  const say = t => { if ($("li-one-msg")) $("li-one-msg").innerHTML = t; }, url = normLi($("li-one").value);
  if (!url) return say("Paste a profile link like linkedin.com/in/their-name.");
  const dup = S.contacts.find(c => normLi(c.linkedin_url) === url);
  if (dup) { pick(dup.id); return say(`${esc(nameOf(dup))} is already in your list.`); }
  $("li-one-btn").disabled = true; say(`${torch("loader")} Looking them up…`);
  let p = null, err = "";
  try { p = await lookupPerson(url); } catch (e) { err = e.message; }
  const f = personFields(p, url), c = newContact(f);
  if (c.email) { c.email_source = "apollo"; c.email_status = f.email_status; }
  if (!fullName(c)) c.first_name = "LinkedIn contact";
  c.added_via = "link";
  S.contacts.push(c); update(); pick(c.id);
  say(p ? `Added <b>${esc(nameOf(c))}</b>${c.position ? `, ${esc(c.position)}` : ""}${c.company ? ` at ${esc(c.company)}` : ""}${c.email ? ", with their work email" : ""}.`
        : `Added <b>${esc(nameOf(c))}</b> from the link. ${err ? esc(err) + " " : "Apollo.io didn't have more on them. "}Paste their profile in the Profile tab to fill in the rest.`);
}

/* ---------- Actions ---------- */
const byId = id => S.contacts.find(c => c.id === id);
function whoDraft(id) { pick(id); setTab("draft"); $("detail").scrollIntoView({ behavior: RM ? "auto" : "smooth" }); }
function whoSave(id) { const c = byId(id); c.saved = true; c.saved_at = nowIso(); update(); celebrate(`Saved ${nameOf(c)} for later.`); }
function whoSkip(id) { const c = byId(id); c.skipped = true; c.skipped_at = nowIso(); update(); celebrate(`Skipped ${nameOf(c)}.`); }
function whoUnsave(id) { delete byId(id).saved; update(); }
function whoUnskip(id) { delete byId(id).skipped; update(); }
function fillIn(id) {
  const c = byId(id), text = ($("fill-" + id)?.value || "").trim();
  if (!text) { $("fill-msg-" + id).textContent = "Paste their profile first."; return; }
  c.profile_text = text;
  if (!c.position && !c.company) c.position = headlineOf(text, c);
  update(); celebrate(`${nameOf(c)} filled in.`);
}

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
  throw new Error("There's no Connections.csv in that zip. On LinkedIn, choose \"Download larger data archive\", which includes connections.");
}
async function liAttach(file) {
  if (!file) return;
  const say = t => { if ($("li-msg")) $("li-msg").textContent = t; };
  say("Reading…");
  try {
    const text = /\.zip$/i.test(file.name) ? await csvFromZip(await file.arrayBuffer()) : await file.text();
    const imported = addedVia(parseLinkedinCsv(text), "csv");
    const [merged, added] = mergeImported(S.contacts, imported);
    S.contacts = merged; S.me.linkedin_imported = { at: nowIso(), count: imported.length }; update();
    celebrate(added ? `${added} connections added. Fill in a few to get suggestions.` : "No new connections in that file.", added >= 10);
    $("ranked")?.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
  } catch (e) { say(e.message); }
}

/* ---------- Rendering ---------- */
function renderLinkedinCard() {
  const card = $("li-card"); if (!card) return;
  const links = searchLinks().map(l => `<a class="btn" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("");
  const info = S.me.linkedin_imported;
  card.innerHTML = `
    <div class="card-head"><h2>Find people to contact</h2></div>
    <p class="muted" style="margin:0 0 var(--s2)">Add a whole page of people at once.</p>
    <ol class="li-steps">
      <li><span class="li-num">1</span><div><b>Open a LinkedIn search</b>
        <div class="row li-links">${links}
          <a class="btn" href="${LI_ALUMNI_URL}" target="_blank" rel="noopener">NYU Stern alumni page ↗</a>
          <a class="btn" href="${LI_CONNECTIONS_URL}" target="_blank" rel="noopener">My connections ↗</a></div></div></li>
      <li><span class="li-num">2</span><div><b>Copy the whole page</b> <span class="li-key">Cmd+A, then Cmd+C</span> <span class="li-why">Not the link. Windows: Ctrl+A, Ctrl+C.</span></div></li>
      <li><span class="li-num">3</span><div><b>Paste it below</b> <span class="li-why">Messy is fine. We keep only the people.</span></div></li>
    </ol>
    <label for="li-paste" class="sr-only">The copied LinkedIn page</label>
    <textarea id="li-paste" placeholder="Paste the copied page here" style="min-height:96px"></textarea>
    <div class="row" style="margin-top:var(--s2)"><button class="primary" onclick="addFromPaste()">Add everyone</button></div>
    <p id="li-msg" class="msg"></p>
    <p class="muted li-foot">Just looking? <button class="link" onclick="loadSample()">Try 3 sample contacts</button>.
      Have an old Connections.csv? <label for="li-file" class="link">Attach it</label>.
      ${info ? `${info.count} people came from a connections file on ${new Date(info.at).toLocaleDateString()}.` : ""}
      <input type="file" id="li-file" accept=".zip,.csv" hidden onchange="liAttach(this.files[0])"><br>
      We only read what you paste and never log in to LinkedIn.</p>`;
  $("li-paste").addEventListener("paste", grabProfileLinks);
}

function fillRow(c) {
  const li = c.linkedin_url && !/\/in\/sample-/.test(c.linkedin_url)
    ? `<a class="btn" href="${esc(c.linkedin_url)}" target="_blank" rel="noopener">Open profile ↗</a>` : "";
  return `<li class="fill"><span class="avatar">${esc(initials(c))}</span>
    <div class="li-main"><b>${esc(nameOf(c))}</b>
      <span class="who-hint">Open their profile, select all (Cmd+A / Ctrl+A), copy, and paste it here.</span>
      <textarea id="fill-${c.id}" rows="2" placeholder="Paste ${esc(c.first_name || "their")}'s LinkedIn profile"></textarea>
      <div class="row who-actions">${li}<button class="primary" onclick="fillIn('${c.id}')">Add</button>
        <button class="ghost" onclick="whoSkip('${c.id}')">Not interested</button><span id="fill-msg-${c.id}" class="msg"></span></div></div></li>`;
}

/* "80% match: NYU Stern alum +30, Works in your target role +25, ..." so the number explains itself. */
function matchWhy(r) {
  const keys = r.keys || score(byId(r.id), S.me)[2];
  return `${r.points}% match: ` + (keys.length ? keys.map(k => `${POINTS[k][1]} +${POINTS[k][0]}`).join(", ") : "we don't know much about them yet");
}
function whoCard(r, i = 0) {
  const c = byId(r.id), tags = personTags(c), isNew = !whoSeen.has(c.id), rec = i < WHO_PICKS;
  const li = c.linkedin_url && !/\/in\/sample-/.test(c.linkedin_url)
    ? `<a href="${esc(c.linkedin_url)}" target="_blank" rel="noopener">View on LinkedIn ↗</a>` : "";
  const hint = !c.profile_text ? `<span class="who-hint">Paste their profile (Profile tab) to check for NYU and clubs.${li ? " " + li : ""}</span>` : (li ? `<span class="who-hint">${li}</span>` : "");
  return `<li class="who${rec ? " rec" : ""}${isNew && whoSeen.size ? " enter" : ""}${c.id === selected ? " sel" : ""}">
    <span class="avatar">${esc(initials(c))}</span>
    <div class="li-main">${rec ? `<span class="who-rec">★ Recommended to reach out</span>` : ""}<b><a href="#" onclick="pick('${c.id}');return false">${esc(nameOf(c))}</a></b>
      <span class="who-desc">${esc(describe(c))}</span>
      <div>${tags.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>${hint}
      <span class="who-why">${esc(matchWhy(r))}</span>
      <div class="row who-actions"><button class="primary" onclick="whoDraft('${c.id}')">Draft</button>
        <button onclick="whoSave('${c.id}')">Save</button><button class="ghost" onclick="whoSkip('${c.id}')">Skip</button></div></div>
    <span class="pts match" title="${esc(matchWhy(r))}">${r.points}%<small>match</small></span></li>`;
}

/* Keep the list the height of the first 3 cards; the rest are a scroll away. */
function whoFit(n) {
  const ul = $("ranked"); if (!ul) return;
  let hint = $("who-scroll-hint");
  if (!hint) { hint = document.createElement("p"); hint.id = "who-scroll-hint"; hint.className = "muted"; ul.after(hint); }
  const more = n - WHO_VISIBLE;
  hint.textContent = more > 0 ? `Scroll for ${more} more match${more > 1 ? "es" : ""} ↓` : "";
  ul.classList.toggle("who-scroll", more > 0);
  ul.style.maxHeight = "";
  if (more <= 0) return;
  requestAnimationFrame(() => {
    const cards = [...ul.children].slice(0, WHO_VISIBLE + 1);
    if (cards.length <= WHO_VISIBLE || !cards[0].offsetHeight) return;
    // Show 3 full cards plus a sliver of the 4th, so it's clear there's more below.
    ul.style.maxHeight = (cards[WHO_VISIBLE].getBoundingClientRect().top - ul.getBoundingClientRect().top + ul.scrollTop + 28) + "px";
  });
}
addEventListener("resize", () => whoFit(whoNext().length));
function renderWho() {
  if ($("match-help") && !$("match-help").textContent) $("match-help").textContent = MATCH_HELP;
  const top = whoNext();
  const fill = toFill();
  $("ranked").innerHTML = top.length ? top.map(whoCard).join("")
    + (top.length < WHO_COUNT ? `<li class="empty">${fill.length ? "Fill in more people below to see more matches." : "That's everyone left to suggest. Search LinkedIn or add people."}</li>` : "")
    : `<li class="empty">${fill.length ? "Fill in a few people below and your top matches show up here." : S.contacts.length ? "No one new to suggest. Search LinkedIn, add people, or undo a skip below." : "Paste a LinkedIn search page into Find people to get your top matches."}</li>`;
  top.forEach(r => whoSeen.add(r.id));
  whoFit(top.length);

  const saved = S.contacts.filter(c => c.saved), skipped = S.contacts.filter(c => c.skipped);
  const row = (c, btns) => `<li><span class="avatar">${esc(initials(c))}</span><span class="li-main" title="${esc(nameOf(c))} · ${esc(describe(c))}"><b>${esc(nameOf(c))}</b><span class="li-sub">${esc(describe(c))}</span></span>
    <span class="li-acts"><span class="tag st-${c.status}">${label(c.status)}</span>${btns}</span></li>`;
  $("who-more").innerHTML =
    (fill.length ? `<h3>Fill in · ${fill.length} waiting</h3><p class="muted" style="margin:0 0 var(--s2)">We only have their names. Paste their profile and they join the ranking.</p>
      <ul class="list who-small">${fill.slice(0, 3).map(fillRow).join("")}</ul>${fill.length > 3 ? `<p class="muted">${fill.length - 3} more after these.</p>` : ""}` : "")
    + (saved.length ? `<h3>Saved for later · ${saved.length}</h3><ul class="list who-small">${saved.map(c => row(c,
      `<button onclick="whoDraft('${c.id}')">Draft</button><button class="ghost" onclick="whoUnsave('${c.id}')" aria-label="Remove ${esc(nameOf(c))} from saved">Remove</button>`)).join("")}</ul>` : "")
    + (skipped.length ? `<details><summary class="muted">Skipped · ${skipped.length}</summary><ul class="list who-small">${skipped.map(c => row(c,
      `<button class="ghost" onclick="whoUnskip('${c.id}')">Undo</button>`)).join("")}</ul></details>` : "");
}

(function setupSuggest() {
  const css = document.createElement("style");
  css.textContent = `
    #li-card.todo { border:2px dashed var(--accent); }
    .pts.match { display:flex; flex-direction:column; align-items:flex-end; line-height:1; min-width:52px; }
    .pts.match small { font:600 11px var(--font-ui); color:var(--muted); margin-top:2px; }
    .who-why { display:block; font-size:12px; color:var(--muted); margin-top:4px; }
    #li-card.drag { background:var(--accent-soft); }
    #ranked li.who { cursor:default; align-items:flex-start; padding:var(--s3); margin:0 0 var(--s2); border:1px solid var(--line); }
    #ranked li.who:hover { transform:none; }
    #ranked.who-scroll { overflow-y:auto; overscroll-behavior:contain; padding-right:4px; position:relative; }
    #ranked li.who.rec { border-color:var(--accent); background:var(--accent-soft); }
    .who-rec { display:inline-block; font:600 11px var(--font-ui); color:var(--accent); text-transform:uppercase; letter-spacing:.04em; margin:0 0 4px; }
    #who-scroll-hint { margin:var(--s1) 0 0; font-size:12px; text-align:center; }
    #who-scroll-hint:empty { display:none; }
    #ranked li.who b a { color:inherit; text-decoration:none; } #ranked li.who b a:hover { color:var(--accent); text-decoration:underline; }
    .who-desc { display:block; font-size:14px; color:var(--ink); margin:2px 0 2px; }
    .who-hint { display:block; font-size:12px; color:var(--muted); margin-top:var(--s1); }
    .who-actions { margin-top:var(--s2); gap:var(--s2); } .who-actions button { padding:6px 14px; font-size:13px; }
    #who-more h3 { margin:var(--s4) 0 var(--s1); font-size:14px; }
    #who-more details { margin-top:var(--s3); } #who-more summary { cursor:pointer; }
    .who-small li { cursor:default; align-items:center; } .who-small li:hover { transform:none; }
    .who-small button, .who-small .btn { padding:5px 12px; font-size:13px; }
    .li-steps { list-style:none; padding:0; margin:var(--s2) 0 var(--s3); display:grid; gap:var(--s3); }
    .li-steps li { align-items:center; } .li-steps li:first-child { align-items:flex-start; }
    #find-row { display:grid; gap:var(--s4); margin-bottom:var(--s4); }
    #find-row > .card { margin-bottom:0; min-width:0; }
    @media (min-width:900px) { #find-row { grid-template-columns:minmax(0,1fr) minmax(0,1fr); align-items:start; } }
    .add-one { padding:var(--s3); margin:0 0 var(--s3); border:1px solid var(--line); border-radius:var(--r-sm); }
    .add-one label { margin-top:0; font-weight:600; color:var(--ink); } .add-one .muted { font-size:13px; margin:2px 0 var(--s2); }
    .add-one .msg:empty { display:none; } .add-one .msg { margin:var(--s2) 0 0; }
    .li-steps li { display:flex; gap:var(--s2); align-items:flex-start; }
    .li-num { flex:0 0 24px; height:24px; border-radius:50%; background:var(--accent-fill); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:600; font-size:13px; }
    .li-steps .li-links { margin:var(--s2) 0 0; }
    .li-key { display:inline-block; font:600 12px var(--font-mono); padding:2px 8px; margin-left:4px; border:1px solid var(--line); border-radius:6px; background:var(--accent-soft); color:var(--ink); }
    .li-why { display:block; font-size:13px; color:var(--muted); margin-top:2px; }
    .li-foot { font-size:13px; margin:var(--s3) 0 0; }
    .link { display:inline; padding:0; margin:0; border:0; background:none; font:inherit; font-size:inherit; font-weight:600; color:var(--accent); text-decoration:underline; cursor:pointer; }
    .sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
    .li-links { gap:var(--s2); margin-bottom:var(--s2); } .li-links .btn { font-size:13px; padding:6px 12px; white-space:normal; max-width:100%; text-align:left; }
    .who-small li.fill { align-items:flex-start; } .fill textarea { margin-top:var(--s1); min-height:54px; }`;
  document.head.appendChild(css);

  const card = document.createElement("div");
  card.className = "card"; card.id = "li-card";
  // Find people on the left, Who to contact next on the right, so new people visibly land next door.
  const row = document.createElement("div"); row.id = "find-row";
  const slot = $("setup-slot");
  if (slot) slot.after(row); else document.querySelector("main").prepend(row);
  row.append(card);
  if ($("who-card")) row.append($("who-card"));

  // Add one person by link lives in Everyone.
  const one = document.createElement("div"); one.className = "add-one";
  one.innerHTML = `<label for="li-one">Add one person by their LinkedIn link</label>
    <p class="muted">On their LinkedIn profile, copy the link from the address bar and paste it here. We fill in their title, company, work email and past jobs (looked up with Apollo.io).</p>
    <div class="to-row"><input id="li-one" type="url" placeholder="linkedin.com/in/their-name" onkeydown="if(event.key==='Enter')addFromLink()">
      <button id="li-one-btn" class="primary" onclick="addFromLink()">Add</button></div>
    <p id="li-one-msg" class="msg"></p>`;
  if ($("filter")) $("filter").before(one);
  card.addEventListener("dragover", e => { e.preventDefault(); card.classList.add("drag"); });
  card.addEventListener("dragleave", () => card.classList.remove("drag"));
  card.addEventListener("drop", e => { e.preventDefault(); card.classList.remove("drag"); liAttach(e.dataTransfer.files[0]); });

  const more = document.createElement("div"); more.id = "who-more";
  $("ranked").after(more);

  draftTopPick = function () { const top = whoNext(1)[0]; if (top) whoDraft(top.id); };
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
    const saved = S; S = { me: ME, contacts: ["A", "B", "C", "D", "E", "F", "G", "H"].map(n => newContact({ first_name: n, company: "Firm " + n })) };
    const saved_ids = S.contacts.map(c => c.id), first = whoNext().map(r => r.id);
    S.contacts[0].skipped = true; S.contacts[1].saved = true;
    const after = whoNext().map(r => r.id);
    const recs = whoNext().map((r, i) => whoCard(r, i).includes("Recommended to reach out"));
    S = saved;
    check("The top 2 cards say 'Recommended to reach out', the rest don't", recs.join() === "true,true,false,false,false,false", recs);
    check("Skip and Save each free a spot, and the next person fills it (still 6)",
      first.length === 6 && after.join() === [2, 3, 4, 5, 6, 7].map(i => saved_ids[i]).join(), { first, after });
    const bare = newContact({ first_name: "Sam", last_name: "Park", linkedin_url: "https://www.linkedin.com/in/x" });
    S = { me: ME, contacts: [bare, newContact({ first_name: "Kim", company: "Lazard" })] };
    const filledOnly = whoNext().map(r => r.id), waiting = toFill().map(c => c.id);
    S = saved;
    check("Names-only people from LinkedIn's file wait in 'Fill in', not the top matches",
      filledOnly.length === 1 && waiting.length === 1 && waiting[0] === bare.id, { filledOnly, waiting });
    const h = headlineOf("Sam Park\nHe/Him\n· 1st\nAnalyst at Evercore | NYU Stern '24\nNew York, New York", bare);
    check("Fill-in reads the headline under their name", h === "Analyst at Evercore | NYU Stern '24", h);
    const links = searchLinks(ME);
    check("Search links use NYU Stern, the target role and the city",
      links[0].label === "NYU Stern · Investment Banking · New York" && links[0].url.endsWith("NYU%20Stern%20Investment%20Banking%20New%20York"), links[0]);
    const zip = Uint8Array.from(atob("UEsDBBQAAAAIADKwhF07yZQSnwAAAMIAAAAoAAAAQmFzaWNfTGlua2VkSW5EYXRhRXhwb3J0L0Nvbm5lY3Rpb25zLmNzdjXKQQrCQAxA0f2cYug6Wu3CRXdVVASxoniA0AkanMmUJlh7ewVx9/m8UzbS2hXvwrkdD2r+hIngiP+6XY6wTcjRNyEMpAqbnHqUCc5Z2TjLd4hQZxR8K66J9IYLv2hAeJj1WpflOI7zyPKkwDLvcipZSsXUR5rhl8+GH4d9jiGh+Ct2D4WDvEgtkZhfozxZ7r4RjJMaLCvfduarRbVyH1BLAwQUAAAACAAysIRdXG49zBIAAAAQAAAACwAAAFByb2ZpbGUuY3N2c8ssKi5R8EvMTeUKSS0u4QIAUEsBAhQDFAAAAAgAMrCEXTvJlBKfAAAAwgAAACgAAAAAAAAAAAAAAIABAAAAAEJhc2ljX0xpbmtlZEluRGF0YUV4cG9ydC9Db25uZWN0aW9ucy5jc3ZQSwECFAMUAAAACAAysIRdXG49zBIAAAAQAAAACwAAAAAAAAAAAAAAgAHlAAAAUHJvZmlsZS5jc3ZQSwUGAAAAAAIAAgCPAAAAIAEAAAAA"), ch => ch.charCodeAt(0));
    let fromZip = [];
    try { fromZip = parseLinkedinCsv(await csvFromZip(zip.buffer)); } catch (e) { fromZip = [String(e.message)]; }
    check("LinkedIn's .zip is opened in the browser and Connections.csv read", fromZip[0]?.company === "Goldman Sachs", fromZip);
    const SEARCH = "Search results\nJane Doe\nView Jane Doe’s profile\n• 2nd\n2nd degree connection\nInvestment Banking Analyst at Evercore | NYU Stern '24\nNew York, NY\nConnect\nTom Lee\nView Tom Lee’s profile\n• 3rd+\nAssociate at Blackstone\nGreater New York City Area\n12 mutual connections\nMessage\nJane Doe\nView Jane Doe’s profile\n• 2nd\nInvestment Banking Analyst at Evercore | NYU Stern '24";
    let ppl = parsePeoplePaste(SEARCH);
    check("One paste of LinkedIn search results finds each person once, with title, company and city",
      ppl.length === 2 && ppl[0].last_name === "Doe" && ppl[0].position === "Investment Banking Analyst" && ppl[0].company === "Evercore"
      && ppl[0].location === "New York, NY" && ppl[1].company === "Blackstone", ppl);
    ppl = parsePeoplePaste("My Network\nMember’s name\nPriya Shah\nMember’s occupation\nBusiness Analyst at McKinsey & Company\nConnected on December 1, 2026\nMessage\nMember’s name\nJordan Lee\nMember’s occupation\nProduct Manager at Google\nConnected on November 3, 2026");
    check("One paste of the Connections page reads every connection", ppl.length === 2 && ppl[0].company === "McKinsey & Company" && ppl[1].position === "Product Manager", ppl);
    ppl = parsePeoplePaste("Alumni\nMaria Gomez\n· 2nd\nVice President at JPMorgan Chase\nKevin Wu\n· 3rd\nNYU Stern MBA Candidate");
    check("Plain name-then-headline pages work too (the alumni page)", ppl.length === 2 && ppl[0].company === "JPMorgan Chase" && ppl[1].headline === "NYU Stern MBA Candidate", ppl);
    const REAL = "People\n1st\n2nd\n3rd+\nAll filters\nMia Tran  • 1st\nInvestment Banking Analyst at UBS\nNew York, New York, United States\nMessage\nInvestment Banking Analyst at UBS in New York for the last 5 months, with an NYU Stern School of Business BS. You both went to NYU Stern School of Business.\nAl Vega, Bo Kim & 34 other mutual connections\nRay P.  • 2nd\nMorgan Stanley M&A | NYU Stern\nNew York, New York, United States\nConnect\nIncoming Investment Banking Analyst at Morgan Stanley in New York, in the Mergers & Acquisitions Group; NYU Stern School of Business.\nAl Vega is a mutual connection\n · 3,720 followers\nLia Ono\nLia Ono • 2nd\nInvestment Banking Analyst @ Perella Weinberg Partners | NYU Stern\nNew York, New York, United States\nFollow\nAre these results helpful?\n1\n2\nNext";
    ppl = parsePeoplePaste(REAL);
    check("Today's LinkedIn search page (\"Name • 2nd\" lines) gives every person with title, company, city and summary",
      ppl.length === 3 && ppl[0].first_name === "Mia" && ppl[0].company === "UBS" && ppl[0].location === "New York, New York, United States"
      && ppl[0].summary.includes("NYU Stern") && ppl[1].last_name === "P." && ppl[1].headline === "Morgan Stanley M&A | NYU Stern"
      && ppl[2].company === "Perella Weinberg Partners" && ppl[2].position === "Investment Banking Analyst"
      && ppl[1].company === "Morgan Stanley" && ppl[1].position === "Incoming Investment Banking Analyst", ppl);
    check("When the headline has no company, the current job comes from LinkedIn's summary line",
      JSON.stringify(jobFromSummary("MBA Candidate at NYU Stern School of Business from August 2023 to May 2025, currently Investment Banking Associate at Bank of America since July 2025.")) === JSON.stringify(["Investment Banking Associate", "Bank of America"]),
      jobFromSummary("MBA Candidate at NYU Stern School of Business from August 2023 to May 2025, currently Investment Banking Associate at Bank of America since July 2025."));
    ppl = parsePeoplePaste("All filters\n[Mia Tran ](https://www.linkedin.com/in/mia-tran-x/) • 1st\nInvestment Banking Analyst at UBS\nNew York, New York, United States\n[Message](https://www.linkedin.com/messaging/compose/?x=1)\n* \n* \n[Al Vega](https://www.linkedin.com/in/alvega/) & [3 other mutual connections](https://www.linkedin.com/search/results/people/?x=1)\n[Ray P. ](https://www.linkedin.com/in/ray-p-123/) • 2nd\nMorgan Stanley M&A | NYU Stern\nNew York, New York, United States\n[Connect](https://www.linkedin.com/preload/x)");
    check("A paste that came through as Markdown links still works, and keeps each profile link",
      ppl.length === 2 && ppl[0].company === "UBS" && ppl[0].linkedin_url === "https://www.linkedin.com/in/mia-tran-x/" && ppl[1].linkedin_url === "https://www.linkedin.com/in/ray-p-123/", ppl);
    check("Text with no people adds no one", parsePeoplePaste("Hello world\nThis is not a LinkedIn page").length === 0);
    // Match %: Stern 30 + target role 25 + club 15 + city 10 + early career 10 = 90 (no email, no connection info).
    const md = newContact({ first_name: "Dana", company: "Goldman Sachs", position: "Managing Director, Investment Banking", profile_text: "NYU Stern MBA" });
    const [pa] = score(alex, ME), [pp] = score(priya, ME), [pm] = score(md, ME);
    check("Match %: a Stern alum in your role, club and city is 90%; a consultant with an email is 20%; a Stern MD is 57%",
      pa === 90 && pp === 20 && pm === 57, [pa, pp, pm]);
    const ib = newContact({ first_name: "Lee", company: "Evercore", position: "Analyst", degree: "x" }); ib.degree = "1st";
    check("Same field (Evercore = investment banking) and an existing connection count", score(ib, ME)[2].join() === "field,first,junior" && score(ib, ME)[0] === 32, score(ib, ME));
    check("The card explains its %", matchWhy({ id: alex.id, points: 90, keys: score(alex, ME)[2] }).startsWith("90% match: NYU Stern alum +30, Works in your target role +25"));
    check("A LinkedIn paste remembers the connection degree", parsePeoplePaste(REAL)[0].degree === "1st", parsePeoplePaste(REAL).map(p => p.degree));
    const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
    const passed = out.filter(l => l.startsWith("PASS")).length;
    t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n")
      + `\n\n${+m[1] + passed} of ${+m[2] + out.length} checks passed`;
  })();
})();
