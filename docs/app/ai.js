/* ============================================================
   Free AI drafting, built into the page. No key, no account, no cost.
   The student picks a tone and clicks one button. We use, in order:
   1. An OpenRouter key, only if the student saved one in Settings (bigger model).
   2. Chrome's built-in AI (Gemini Nano), when this computer has it.
   3. A small open model (Qwen2.5 1.5B) that runs inside this browser with
      WebLLM. The first time, the browser downloads it once (about 1 GB) and
      keeps it; after that drafts start in seconds and work offline.
   With 2 and 3 nothing about the student or the contact leaves the computer.
   Every draft still goes through the fact check before it can be copied.
   Loaded after the main script; uses SYSTEM_PROMPT, buildUserPrompt, store, KEY.
   ============================================================ */
/* The team's shared AI (a Cloudflare Worker that holds our OpenRouter key; see
   shared-ai/worker.js). Empty = not set up, so we go straight to the free AI below. */
const SHARED_AI_URL = "https://na-ai.jx2884.workers.dev";
const WEBLLM_URL = "https://esm.run/@mlc-ai/web-llm@0.2.89";
const LOCAL_MODEL = "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";
let localEngine = null, localEnginePromise = null, localStatus = () => {};

async function chromeAiStatus() {
  try { return self.LanguageModel ? await LanguageModel.availability() : "unavailable"; } catch { return "unavailable"; }
}
async function pickEngine() {
  if (store.get(KEY + "-key")) return "openrouter";
  if (["available", "downloadable", "downloading"].includes(await chromeAiStatus())) return "chrome";
  const adapter = navigator.gpu ? await navigator.gpu.requestAdapter().catch(() => null) : null;
  return adapter ? "local" : "none";
}

async function writeWithChrome(system, user, onStatus) {
  const session = await LanguageModel.create({
    initialPrompts: [{ role: "system", content: system }],
    monitor(m) { m.addEventListener("downloadprogress", e => onStatus(`Getting Chrome's free AI ready… ${Math.round(e.loaded * 100)}%`)); },
  });
  onStatus("Writing your email…");
  try { return await session.prompt(user); } finally { session.destroy?.(); }
}

async function loadLocal(onStatus) {
  localStatus = onStatus;
  if (localEngine) return localEngine;
  if (!localEnginePromise) localEnginePromise = (async () => {
    localStatus("Loading the free AI…");
    const webllm = await import(WEBLLM_URL);
    const adapter = await navigator.gpu.requestAdapter();
    const id = adapter?.features.has("shader-f16") ? LOCAL_MODEL : LOCAL_MODEL.replace("q4f16_1", "q4f32_1");
    const cached = await webllm.hasModelInCache(id).catch(() => false);
    localEngine = await webllm.CreateMLCEngine(id, { initProgressCallback: p => localStatus(cached
      ? `Starting the free AI… ${Math.round(p.progress * 100)}%`
      : `First time only: downloading the free AI (about 1 GB)… ${Math.round(p.progress * 100)}%`) });
    return localEngine;
  })().catch(e => { localEnginePromise = null; throw e; });
  return localEnginePromise;
}
async function writeLocally(system, user, onStatus) {
  const engine = await loadLocal(onStatus);
  onStatus("Writing your email…");
  const r = await engine.chat.completions.create({ temperature: 0.4, max_tokens: 450,
    messages: [{ role: "system", content: system }, { role: "user", content: user }] });
  return r.choices?.[0]?.message?.content || "";
}

/* Small models don't always reply in JSON. Accept JSON, "Subject: ..." or plain text. */
function parseAnyReply(text) {
  const t = String(text || "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  let [subject, body] = parseReply(t);
  if (!subject && /^\{\s*"subject"/.test(t)) {   // JSON that was cut off before the end
    const field = k => (t.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)`)) || [])[1] || "";
    const un = x => { try { return JSON.parse(`"${x.replace(/\\$/, "")}"`); } catch { return x.replace(/\\n/g, "\n").replace(/\\"/g, '"'); } };
    subject = un(field("subject")); body = un(field("body"));
  }
  if (!subject) {
    const m = body.match(/^\s*\**subject\**\s*:\s*(.+)$/im);
    if (m) { subject = m[1].trim(); body = body.replace(m[0], "").trim(); }
  }
  body = body.replace(/^\s*\**body\**\s*:\s*/i, "").trim();
  return [subject, body];
}

/* Small models can mix up who is writing to whom. Say it plainly, then make sure
   the email greets the contact and is signed by the student. */
function rolesLine(c, me) {
  const to = fullName(c), from = me.name || "[Your name]";
  return `\n\nYou are writing AS ${from} (the student) TO ${to}. Start with "Hi ${to.split(" ")[0]}," and end with "Best," then "${from}". `
    + `Do not ask ${to.split(" ")[0]} for a job; ask for a 15-minute chat about their path. `
    + `In the subject, capitalize the first word, and write every name exactly as <profile> or <student> writes it (for example "NYU Stern"). `
    + `Reply with JSON only: {"subject": "...", "body": "..."}`;
}

/* Fix a name the model typed in odd capitals in the subject ("NyU" -> "NYU"), using how
   the profile or the student's background writes it. Words in normal case are left alone. */
function fixSubject(subject, c, me) {
  const src = [profileForCheck(c), me.name, me.background, (me.clubs || []).join(" ")].filter(Boolean).join(" ");
  const known = new Map();
  for (const w of src.match(/[A-Za-z][A-Za-z&.]*/g) || []) if (/[A-Z]/.test(w)) known.set(w.toLowerCase(), w);
  return String(subject || "").replace(/[A-Za-z][A-Za-z&.]*/g, w => {
    const normal = w === w.toLowerCase() || w === w.toUpperCase() || w === w[0].toUpperCase() + w.slice(1).toLowerCase();
    return normal ? w : known.get(w.toLowerCase()) || w;
  });
}
function fixRoles(body, c, me) {
  const first = fullName(c).split(" ")[0], from = me.name || "";
  let b = body.replace(/^\s*(hi|hello|dear|hey)\b[^\n]*\n/i, `Hi ${first},\n`)
    .replace(/\n\s*(thank you|thanks)[^\n]{0,30},\s*\n\s*(best,)/i, "\n\n$2")   // one sign-off, not "Thank you," then "Best,"
    .replace(/\b(thank you for considering)\./gi, "$1 it.")   // "Thank you for considering." is missing "it"
    .replace(/\b([Aa]) (NYU|MBA)\b/g, "$1n $2");          // "a NYU" -> "an NYU"
  if (!/^\s*(hi|hello|dear|hey)\b/i.test(b)) b = `Hi ${first},\n\n` + b.trim();
  if (from) b = b.replace(new RegExp("(\\n\\s*)" + fullName(c).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*$"), "$1" + from);
  return b.trim();
}

async function writeShared(system, user, onStatus) {
  onStatus("Writing your email…");
  const r = await fetch(SHARED_AI_URL, { method: "POST", headers: typeof authHeaders === "function" ? await authHeaders() : { "Content-Type": "application/json" },
    body: JSON.stringify({ system, user }), signal: AbortSignal.timeout(30000) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.text) throw new Error(data.error || `Shared AI error ${r.status}`);
  return data.text;
}

/* One call for the page: returns { subject, body, by }. */
async function writeEmail(c, me, onStatus) {
  const user = buildUserPrompt(c, me) + toneLine(me);
  if (SHARED_AI_URL && !store.get(KEY + "-key")) {
    try {
      let [subject, body] = parseAnyReply(await writeShared(SYSTEM_PROMPT, user + rolesLine(c, me), onStatus));
      if (body) return { subject: fixSubject(subject, c, me), body: fixRoles(body, c, me), by: "the app's AI" };
    } catch (e) { onStatus(`Our AI didn't answer (${e.message}), so we're using the slower free one on your computer…`); }
  }
  const engine = await pickEngine();
  if (engine === "openrouter") {
    const model = store.get(KEY + "-model") || DEFAULT_MODEL;
    onStatus("Writing your email…");
    const [subject, body] = await callModel(c, me, store.get(KEY + "-key"), model);
    return { subject, body, by: model };
  }
  if (engine === "none") throw new Error("This browser can't run the free AI. Open the app in Chrome or Edge on a laptop, or use Copy prompt.");
  const ask = user + rolesLine(c, me);
  const text = engine === "chrome" ? await writeWithChrome(SYSTEM_PROMPT, ask, onStatus) : await writeLocally(SYSTEM_PROMPT, ask, onStatus);
  let [subject, body] = parseAnyReply(text);
  if (!body) throw new Error("The AI came back empty. Try again.");
  body = fixRoles(body, c, me);
  return { subject: fixSubject(subject, c, me), body, by: engine === "chrome" ? "Chrome's built-in AI" : "a free AI running on your computer" };
}

if (new URLSearchParams(location.search).has("test")) {
  const out = [];
  const check = (name, pass, detail) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}${pass ? "" : "  " + JSON.stringify(detail)}`);
  let r = parseAnyReply('```json\n{"subject": "Quick question", "body": "Hi Alex,\\nThanks!"}\n```');
  check("Free AI reply in JSON gives subject and body", r[0] === "Quick question" && r[1] === "Hi Alex,\nThanks!", r);
  r = parseAnyReply("Subject: Coffee chat?\n\nHi Alex,\n\nWould you have 15 minutes?\n\nBest,\nSam");
  check("Free AI reply as 'Subject:' plus text also works", r[0] === "Coffee chat?" && r[1].startsWith("Hi Alex") && !r[1].includes("Subject"), r);
  r = parseAnyReply('{"subject": "Quick chat?", "body": "Hi Alex,\\n\\nI\'m a student and I\'d love');
  check("A cut-off JSON reply still gives a clean subject and body", r[0] === "Quick chat?" && r[1].startsWith("Hi Alex,\n\nI'm a student") && !r[1].includes("{"), r);
  { const [su, bo] = parseAnyReply('{\n"subject": "Stern student interested in banking",\n"body": "Hi Cathy,\\n\\nI hope you\u2019re well.\\n\\nBest,\\nGia"\n}');
  check("A pasted ChatGPT JSON reply splits into subject and a clean email", su === "Stern student interested in banking" && bo === "Hi Cathy,\n\nI hope you\u2019re well.\n\nBest,\nGia", [su, bo]); }
  { const [su, bo] = parseAnyReply("Subject: Quick question\n\nHi Cathy,\n\nBest,\nGia");
  check("A pasted plain reply with a Subject line splits too", su === "Quick question" && bo === "Hi Cathy,\n\nBest,\nGia", [su, bo]); }
  const fc = { first_name: "Alex", last_name: "Rivera" }, fm = { name: "Sam Lee" };
  r = fixRoles("Hi Sam Lee,\n\nWould you have 15 minutes?\n\nBest,\nAlex Rivera", fc, fm);
  check("A name in odd capitals in the subject is fixed from the profile (NyU -> NYU)",
    fixSubject("NyU Stern student hoping to chat", { profile_text: "NYU Stern School of Business" }, fm) === "NYU Stern student hoping to chat");
  check("A draft signed off twice keeps only \"Best,\"",
    fixRoles("Hi Alex,\n\nWould you have 15 minutes?\n\nThank you,\n\nBest,\nSam Lee", fc, fm) === "Hi Alex,\n\nWould you have 15 minutes?\n\nBest,\nSam Lee");
  check("Small wording slips are fixed (\"a NYU\", \"Thank you for considering.\")",
    fixRoles("Hi Alex,\n\nI'm a NYU Stern sophomore.\n\nThank you for considering.\n\nBest,\nSam Lee", fc, fm) === "Hi Alex,\n\nI'm an NYU Stern sophomore.\n\nThank you for considering it.\n\nBest,\nSam Lee");
  check("Free AI draft always greets the contact and is signed by the student", r.startsWith("Hi Alex,") && r.endsWith("Sam Lee") && !r.includes("Rivera"), r);
  const t = $("tests"), m = t.textContent.match(/(\d+) of (\d+) checks passed$/);
  if (m) t.textContent = t.textContent.replace(/\n\n\d+ of \d+ checks passed$/, "") + "\n" + out.join("\n")
    + `\n\n${+m[1] + out.filter(l => l.startsWith("PASS")).length} of ${+m[2] + out.length} checks passed`;
}
