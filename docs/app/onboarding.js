/* ============================================================
   First-visit setup: 3 short steps so drafts know who the student is.
   1. Job goals: roles (pick all that fit, or type your own) and locations.
   2. Resume: upload a PDF or .txt, or paste it. Read in this browser only.
   3. "Anything we should know about you": copy a prompt into the AI chat
      you use most, paste its answer back.
   Everything is saved in S.me (this browser only). Skippable. The main page
   shows the 3 steps at the top until all are done; each opens from there.
   Loaded after the main script, so it uses S, $, esc, list and update.
   ============================================================ */
const ROLE_OPTIONS = ["Investment Banking", "Sales & Trading", "Private Equity", "Asset Management", "Hedge Funds",
  "Venture Capital", "Consulting", "Product Management", "Software Engineering", "Data Science",
  "Marketing", "Accounting", "Real Estate"];
const LOCATION_OPTIONS = ["New York", "San Francisco", "Chicago", "Boston", "Los Angeles", "London", "Hong Kong", "Remote"];
const ABOUT_ME_PROMPT = `I'm a college student recruiting for internships. Based on everything you know about me from our conversations, write a short profile of me (150-250 words) that I can give to an AI assistant that helps with my job applications and networking emails.

Include: my school, year and major; my career goals and target roles; past experience, projects and skills; clubs and activities; interests and hobbies that could help me connect with people; and how I like to write (tone).

Only include things you actually know about me. If you don't know something, leave it out rather than guessing. Write it in the first person as plain text.`;
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";

let obStep = 0;

/* The 3 steps as shown on the main page: [title, what it's for, is it done?] */
const OB_STEPS = [
  ["Job goals", "Pick the roles and cities you're recruiting for", me => (me.target_roles || []).length > 0],
  ["Resume", "Upload it so drafts can use your real experience and GPA", me => !!me.resume_text],
  ["About you", "Copy our prompt into ChatGPT (or any AI chat) and paste its answer back", me => !!me.about_me],
];
function setupCardHtml() {
  const done = OB_STEPS.map(s => s[2](S.me)), n = done.filter(Boolean).length;
  if (n === 3) return `<div class="row"><span class="msg" style="color:var(--ok)"><b>✓ Profile set up.</b> ${esc(obSummary())}</span><button onclick="openOnboarding()">Edit</button></div>`;
  return `<h2>First, set up your profile <span class="muted" style="font-weight:normal">(${n} of 3 done, about 5 minutes)</span></h2>
    <p class="muted" style="margin-top:0">Drafts, the fact check and "Who to contact next" all use this. Without it, drafts can't say anything true about you.</p>
    <div class="setup-steps">${OB_STEPS.map(([title, what], i) => `<div class="setup-step ${done[i] ? "done" : ""}">
      <div class="setup-num">${done[i] ? "✓" : i + 1}</div>
      <div class="setup-text"><b>${title}</b><br><span class="muted">${what}</span></div>
      <button class="${done[i] ? "" : "primary"}" onclick="openOnboarding(${i})">${done[i] ? "Edit" : "Start"}</button></div>`).join("")}</div>`;
}
function obRenderCard() {
  const card = $("setup-card"); if (!card) return;
  card.classList.toggle("todo", !OB_STEPS.every(s => s[2](S.me)));
  card.innerHTML = setupCardHtml();
}

/* GPA like "GPA: 3.85", "GPA 3.8/4.0", "3.7 GPA". Returns "" if none. */
function findGpa(text) {
  const m = String(text || "").match(/\bGPA\b[^0-9\n]{0,15}([0-4]\.\d{1,2})(\s*\/\s*4(\.0+)?)?/i)
    || String(text || "").match(/\b([0-4]\.\d{1,2})(\s*\/\s*4(\.0+)?)?\s*(cumulative\s+)?GPA\b/i);
  return m ? m[1] : "";
}

function obChips(name, options, chosen) {
  const lower = chosen.map(s => s.toLowerCase());
  return options.map(o => `<label class="chip"><input type="checkbox" name="${name}" value="${esc(o)}" ${lower.includes(o.toLowerCase()) ? "checked" : ""}> ${esc(o)}</label>`).join("");
}
const obOthers = (options, chosen) => chosen.filter(s => !options.some(o => o.toLowerCase() === s.toLowerCase())).join(", ");
const obPicked = name => [...document.querySelectorAll(`#ob input[name="${name}"]:checked`)].map(i => i.value);

function obRender() {
  const me = S.me, steps = ["Job goals", "Resume", "About you"];
  const dots = steps.map((s, i) => `<span class="ob-dot ${i === obStep ? "on" : ""}">${i + 1}. ${s}</span>`).join("");
  let body = "";
  if (obStep === 0) body = `
    <h2>What are you recruiting for?</h2>
    <label>Your name</label><input id="ob-name" value="${esc(me.name)}" placeholder="First and last name">
    <label>Roles: pick all that fit</label><div class="chips">${obChips("ob-role", ROLE_OPTIONS, me.target_roles || [])}</div>
    <label>Other roles or firms (comma separated)</label><input id="ob-role-other" value="${esc(obOthers(ROLE_OPTIONS, me.target_roles || []))}" placeholder="e.g. Restructuring, Evercore">
    <label>Where do you want to work? Pick all that fit</label><div class="chips">${obChips("ob-loc", LOCATION_OPTIONS, me.locations || [])}</div>
    <label>Other locations (comma separated)</label><input id="ob-loc-other" value="${esc(obOthers(LOCATION_OPTIONS, me.locations || []))}" placeholder="e.g. Singapore">
    <p class="muted">Contacts who work in these roles get +2 in "Who to contact next".</p>`;
  if (obStep === 1) body = `
    <h2>Add your resume</h2>
    <p class="muted" style="margin-top:0">We use it so drafts can mention your real experience, school and GPA, and so the fact check accepts them. The file is read in this browser. Only its text is kept, with the rest of your work (and in your private sync copy if you turn on sync).</p>
    <input type="file" id="ob-file" accept=".pdf,.txt,.md">
    <p id="ob-file-msg" class="msg"></p>
    <label>Resume text (check it, or paste your resume here)</label><textarea id="ob-resume" style="min-height:160px">${esc(me.resume_text)}</textarea>
    <label>GPA (found in your resume, edit if wrong, leave blank to keep it out of drafts)</label><input id="ob-gpa" value="${esc(me.gpa)}" style="max-width:120px">`;
  if (obStep === 2) body = `
    <h2>Anything we should know about you?</h2>
    <p class="muted" style="margin-top:0">Go to the AI chat that knows you best (the one you use most). Our prompt asks it to describe you.</p>
    <ol class="ob-how">
      <li><button onclick="obCopy()">Copy prompt</button> <span id="ob-copy-msg" class="msg"></span>
        <details><summary class="muted">See the prompt</summary><div class="note" style="white-space:pre-wrap">${esc(ABOUT_ME_PROMPT)}</div></details></li>
      <li>Paste it into your main AI chat (the one you use most, so it already knows you): <a href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a>, <a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a> or <a href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini</a> ↗</li>
      <li>Paste the AI's answer below (not the prompt)</li>
    </ol>
    <label>The AI's answer (delete anything that isn't true)</label><textarea id="ob-about" style="min-height:140px" placeholder="Paste what the AI wrote about you" oninput="obAboutCheck()">${esc(me.about_me)}</textarea>
    <p id="ob-about-msg" class="msg"></p>`;
  $("ob-body").innerHTML = `<div class="ob-steps">${dots}</div>${body}`;
  $("ob-back").hidden = obStep === 0;
  $("ob-next").textContent = obStep === 2 ? "Done" : "Next";
  if (obStep === 1) $("ob-file").onchange = e => obReadFile(e.target.files[0]);
  if (obStep === 2) obAboutCheck();
}

/* Save what's on the current step into S.me. */
function obCollect() {
  const me = S.me;
  if (obStep === 0) {
    me.name = $("ob-name").value.trim();
    const roles = [...obPicked("ob-role"), ...list($("ob-role-other").value)];
    me.target_roles = [...new Map(roles.map(r => [r.toLowerCase(), r])).values()];
    const locs = [...obPicked("ob-loc"), ...list($("ob-loc-other").value)];
    me.locations = [...new Map(locs.map(r => [r.toLowerCase(), r])).values()];
  }
  if (obStep === 1) { me.resume_text = $("ob-resume").value.trim(); me.gpa = $("ob-gpa").value.trim(); }
  if (obStep === 2) me.about_me = $("ob-about").value.trim();
  save();
}

async function obReadFile(file) {
  if (!file) return;
  const msg = $("ob-file-msg"); msg.textContent = "Reading...";
  try {
    let text;
    if (/\.pdf$/i.test(file.name)) text = await obPdfText(file);
    else text = await file.text();
    text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (!text) { msg.textContent = "We couldn't find any text in that file (a scanned PDF?). Paste your resume below instead."; return; }
    $("ob-resume").value = text;
    const gpa = findGpa(text); if (gpa && !$("ob-gpa").value) $("ob-gpa").value = gpa;
    msg.textContent = `Read ${file.name}${gpa ? `. Found GPA ${gpa}.` : ". No GPA found."} Check the text below.`;
  } catch (e) { msg.textContent = "Couldn't read that file. Paste your resume below instead."; }
}

async function obPdfText(file) {
  if (!window.pdfjsLib) await new Promise((ok, fail) => {
    const s = document.createElement("script"); s.src = PDFJS + "pdf.min.js"; s.onload = ok; s.onerror = fail; document.head.appendChild(s);
  });
  pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js";
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const items = (await (await pdf.getPage(p)).getTextContent()).items;
    let line = "", out = [], lastY = null;
    for (const it of items) {
      const y = it.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) { out.push(line); line = ""; }
      line += it.str; if (it.hasEOL) { out.push(line); line = ""; }
      lastY = y;
    }
    out.push(line); pages.push(out.map(l => l.trim()).filter(Boolean).join("\n"));
  }
  return pages.join("\n\n");
}

/* Testers pasted our prompt straight into the box. Catch that and say what to do instead. */
const isOurPrompt = t => /based on everything you know about me|write a short profile of me/i.test(t || "");
function obAboutCheck() {
  const bad = isOurPrompt($("ob-about")?.value);
  if ($("ob-about-msg")) $("ob-about-msg").textContent = bad ? "That's our prompt. Paste it into the AI chat that knows you best, then paste its answer here." : "";
  return !bad;
}
async function obCopy() {
  try { await navigator.clipboard.writeText(ABOUT_ME_PROMPT); $("ob-copy-msg").textContent = "Copied. Now paste it into the AI chat that knows you best."; }
  catch { $("ob-copy-msg").textContent = "Couldn't copy. Select the text above and copy it."; }
}

function obNext() {
  if (obStep === 2 && !obAboutCheck()) return;
  obCollect();
  if (obStep < 2) { obStep++; obRender(); return; }
  S.me.onboarded = true; obClose();
}
function obBack() { obCollect(); obStep = Math.max(0, obStep - 1); obRender(); }
function obSkip() { if (obStep === 2 && isOurPrompt($("ob-about").value)) $("ob-about").value = ""; obCollect(); S.me.onboarded = true; obClose(); }
function obClose() { $("ob").hidden = true; update(); }
function openOnboarding(step = 0) { obStep = step; $("ob").hidden = false; obRender(); }

/* Short summary shown in About me. */
function obSummary() {
  const me = S.me, parts = [];
  if (me.target_roles?.length) parts.push("Roles: " + me.target_roles.join(", "));
  if (me.locations?.length) parts.push("Locations: " + me.locations.join(", "));
  parts.push(me.resume_text ? `Resume added (${me.resume_text.split(/\s+/).length} words${me.gpa ? ", GPA " + me.gpa : ""})` : "No resume yet");
  parts.push(me.about_me ? "AI profile added" : "No AI profile yet");
  return parts.join(" · ");
}

(function setupOnboarding() {
  const css = document.createElement("style");
  css.textContent = `
    #ob { position:fixed; inset:0; background:rgba(0,0,0,.35); display:flex; align-items:flex-start; justify-content:center; padding:40px 12px; overflow:auto; z-index:10; }
    #ob[hidden] { display:none; }
    #ob .card { width:100%; max-width:620px; margin:0; }
    .ob-how { margin:0 0 12px; padding-left:22px; line-height:1.5; }
    .ob-how li { margin:0 0 8px; }
    .ob-how details { margin-top:6px; }
    .ob-how summary { cursor:pointer; font-size:13px; }
    .ob-steps { display:flex; gap:12px; font-size:12px; color:var(--muted); margin-bottom:12px; flex-wrap:wrap; }
    .ob-dot.on { color:var(--accent); font-weight:600; }
    .chips { display:flex; flex-wrap:wrap; gap:6px; }
    .chip { display:inline-flex; align-items:center; gap:5px; margin:0; padding:4px 10px; border:1px solid var(--line); border-radius:16px; font-size:13px; color:var(--ink); cursor:pointer; }
    .chip input { width:auto; margin:0; }
    .chip:has(input:checked) { border-color:var(--accent); background:#f3ebf9; }
    #setup-card { grid-column:1 / -1; }
    #setup-card.todo { border:2px solid var(--accent); }
    .setup-steps { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; }
    @media (max-width: 800px) { .setup-steps { grid-template-columns:1fr; } }
    .setup-step { display:flex; align-items:center; gap:10px; padding:10px; border:1px solid var(--line); border-radius:8px; }
    .setup-step.done { background:var(--okbg); border-color:#abefc6; }
    .setup-text { flex:1; font-size:14px; }
    .setup-num { flex:0 0 28px; height:28px; border-radius:50%; background:var(--accent); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:600; }
    .setup-step.done .setup-num { background:var(--ok); }`;
  document.head.appendChild(css);
  const wrap = document.createElement("div");
  wrap.id = "ob"; wrap.hidden = true;
  wrap.innerHTML = `<div class="card" role="dialog" aria-label="Set up your profile">
    <div id="ob-body"></div>
    <p class="row" style="justify-content:space-between">
      <button onclick="obSkip()">Skip for now</button>
      <span class="row" style="flex:0 0 auto"><button id="ob-back" onclick="obBack()">Back</button> <button class="primary" id="ob-next" onclick="obNext()">Next</button></span>
    </p></div>`;
  document.body.appendChild(wrap);

  // The 3 steps on the main page, above everything else, until they're done.
  const card = document.createElement("div");
  card.className = "card"; card.id = "setup-card";
  ($("setup-slot") || document.querySelector("main")).prepend(card);

  // "Redo setup" in About me, with a one-line summary that refreshes on every render.
  const me = $("d-me");
  if (me) {
    const p = document.createElement("p");
    p.innerHTML = `<span id="ob-summary" class="muted"></span><br><button onclick="openOnboarding()" style="margin-top:6px">Redo setup: job goals, resume, AI profile</button>`;
    me.querySelector("summary").after(p);
    const oldRender = render;
    render = function () { oldRender(); $("ob-summary").textContent = obSummary(); obRenderCard(); };
    render();
  }

  const params = new URLSearchParams(location.search);
  if (params.has("test")) {
    const out = [];
    const check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
    check("Setup finds the GPA in a resume", findGpa("Education\nNYU Stern, BS Finance, May 2028\nGPA: 3.85/4.0") === "3.85", findGpa("GPA: 3.85/4.0"));
    check("Setup catches our own prompt pasted as the answer", isOurPrompt(ABOUT_ME_PROMPT) && !isOurPrompt("I'm a sophomore at NYU Stern studying finance."));
    check("Setup finds no GPA when there is none", findGpa("NYU Stern, BS Finance, 2028") === "", findGpa("NYU Stern, BS Finance, 2028"));
    const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
    const passed = out.filter(l => l.startsWith("PASS")).length;
    t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n")
      + `\n\n${+m[1] + passed} of ${+m[2] + out.length} checks passed`;
  } else if (!S.me.onboarded) (window.onFirstVisit || openOnboarding)();
})();
