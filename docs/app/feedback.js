/* ============================================================
   Feedback & contact: a "Feedback" button in the top bar opens a panel where
   people write to the team and find each of us on LinkedIn or by email.
   Send posts the note to our Google Form ("Networking Assistant feedback",
   owned by the Stern account); Google emails us each new response.
   Copy message is the fallback if the post fails.
   Loaded after index.html's main script; uses $, esc, celebrate.
   ============================================================ */
const TEAM = [
  { name: "Jia Xie-Tang", linkedin: "https://www.linkedin.com/in/jia-xie-tang-5b432a279/", email: "jx2884@stern.nyu.edu" },
  { name: "Maverick Fu", linkedin: "https://www.linkedin.com/in/maverick-fu-a51b803aa/", email: "xf926@nyu.edu" },
];
const FEEDBACK_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSf7RS0k0zNfYkhpFUbJ8p295A5NcVtPCkYu41x_JOguGBvEEQ/formResponse";
const FEEDBACK_FIELD = "entry.1774730429";

// Opens a new Gmail message to this address in a new tab.
const gmailTo = email => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent("About Warmail")}`;
function teamInitials(name) {
  return name.replace(/\[.*?\]/g, "").trim().split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase() || "?";
}
function feedbackBody() {
  const msg = $("fb-msg").value.trim();
  return `${msg}\n\n—\nSent from Warmail (${location.origin + location.pathname}), screen ${innerWidth}×${innerHeight}`;
}
function openFeedback() {
  feedbackReturn = document.activeElement;
  $("fb-sheet").hidden = false;
  setTimeout(() => $("fb-msg").focus(), 50);
}
let feedbackReturn = null;
function closeFeedback() { $("fb-sheet").hidden = true; feedbackReturn?.focus?.(); }
function feedbackInput() {
  const n = $("fb-msg").value.trim().length;
  $("fb-send").disabled = !n; $("fb-copy").disabled = !n;
}
async function sendFeedback() {
  const btn = $("fb-send"), note = $("fb-note");
  btn.disabled = true; btn.textContent = "Sending…"; note.textContent = "";
  try {
    // Google Forms doesn't let us read the reply (no-cors), so a finished request counts as sent.
    await fetch(FEEDBACK_FORM, { method: "POST", mode: "no-cors", body: new URLSearchParams({ [FEEDBACK_FIELD]: feedbackBody() }) });
    // Also keep a copy in our database, so the manager page can list it. Best effort.
    if (/\.github\.io$/.test(location.hostname) && !window.wmDemo && typeof SUPABASE_URL === "string")
      fetch(SUPABASE_URL + "/rest/v1/feedback", { method: "POST", keepalive: true,
        headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ message: $("fb-msg").value.trim().slice(0, 4000) }) }).catch(() => {});
    $("fb-msg").value = "";
    note.textContent = "Thanks! We got it.";
    celebrate("Thanks for the feedback!");
  } catch {
    note.textContent = "Couldn't send. Check your connection, or press Copy message and send it to us on LinkedIn or by email.";
  }
  btn.textContent = "Send feedback"; feedbackInput();
}
async function copyFeedback() {
  try { await navigator.clipboard.writeText(feedbackBody()); $("fb-note").textContent = "Copied. Paste it into an email or a LinkedIn message to us."; }
  catch { $("fb-note").textContent = "Couldn't copy. Your browser blocked the clipboard."; }
}

(function setupFeedback() {
  const css = document.createElement("style");
  css.textContent = `
    .fb-intro { margin:0 0 var(--s3); }
    #fb-msg { min-height:120px; }
    .fb-actions { display:flex; flex-wrap:wrap; gap:var(--s2); align-items:center; margin:var(--s2) 0 0; }
    .fb-team { list-style:none; padding:0; margin:var(--s2) 0 0; display:grid; gap:var(--s3); }
    .fb-person { display:flex; gap:var(--s3); align-items:center; padding:var(--s3); border:1px solid var(--line); border-radius:var(--r);
                 transition:transform var(--base) var(--ease), box-shadow var(--base) var(--ease), border-color var(--base) var(--ease); }
    .fb-person:hover { transform:translateY(-2px); box-shadow:var(--shadow-lift); border-color:var(--accent); }
    .fb-person .avatar { width:48px; height:48px; font-size:16px; flex:none; }
    .fb-who { flex:1; min-width:0; } .fb-who b { display:block; }
    .fb-links { display:flex; flex-wrap:wrap; gap:var(--s1) var(--s3); margin-top:4px; font-size:13px; }
    .fb-links .todo { color:var(--muted); font-weight:600; }
    #nav-feedback .fb-short { display:none; }
    @media (max-width:900px) { .top nav > button, .top nav > a { padding-left:8px; padding-right:8px; } }
    @media (max-width:900px) { #nav-feedback .fb-long { display:none; } #nav-feedback .fb-short { display:inline; } }
    @media (max-width:420px) { .top nav > button, .top nav > a { padding-left:4px; padding-right:4px; } }`;
  document.head.appendChild(css);

  const link = (href, text, label) => href ? `<a class="li-link" href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}">${text}</a>` : `<span class="todo">[${text.replace(/ ↗$/, "")} link]</span>`;
  const sheet = document.createElement("div");
  sheet.className = "sheet"; sheet.id = "fb-sheet"; sheet.hidden = true;
  sheet.onclick = e => { if (e.target === sheet) closeFeedback(); };
  sheet.innerHTML = `
    <div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="fb-title">
      <div class="card-head"><h2 id="fb-title">Feedback</h2><button class="ghost" onclick="closeFeedback()" aria-label="Close feedback">✕</button></div>
      <p class="muted fb-intro">Found a bug, got confused, or have an idea? Tell us. We read every message.</p>
      <label for="fb-msg">Your feedback</label>
      <textarea id="fb-msg" placeholder="What should we fix, add or keep?" oninput="feedbackInput()"></textarea>
      <div class="fb-actions">
        <button class="primary" id="fb-send" onclick="sendFeedback()" disabled>Send feedback</button>
        <button class="ghost" id="fb-copy" onclick="copyFeedback()" disabled>Copy message</button>
      </div>
      <p class="muted" style="font-size:13px;margin:var(--s2) 0 0">It goes straight to us. We don't see your name or email unless you write them in.</p>
      <p id="fb-note" class="msg" aria-live="polite"></p>
      <h3>Meet the team</h3>
      <p class="muted" style="margin:0;font-size:14px">Want to chat about the app, or about recruiting? Reach out.</p>
      <ul class="fb-team">${TEAM.map(t => `
        <li class="fb-person"><span class="avatar">${esc(teamInitials(t.name))}</span>
          <div class="fb-who"><b>${esc(t.name)}</b>
            <div class="fb-links">${link(t.linkedin, "LinkedIn ↗", `${t.name} on LinkedIn`)}${link(t.email ? gmailTo(t.email) : "", "Email ↗", `Email ${t.name} in Gmail`)}</div></div></li>`).join("")}
      </ul>
    </div>`;
  document.body.appendChild(sheet);

  const btn = document.createElement("button");
  btn.className = "ghost"; btn.id = "nav-feedback"; btn.onclick = openFeedback;
  btn.setAttribute("aria-label", "Feedback");
  btn.innerHTML = `<span class="fb-long">Feedback</span><span class="fb-short" aria-hidden="true">💬</span>`;
  const about = document.querySelector(".top nav a[href='../']");
  about ? about.before(btn) : document.querySelector(".top nav")?.appendChild(btn);

  addEventListener("keydown", e => { if (e.key === "Escape" && !$("fb-sheet").hidden) closeFeedback(); });
})();
