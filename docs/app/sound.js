/* ============================================================
   Sound effects. Made in the browser with Web Audio: no audio files.
   Short and quiet. The 🔊 button in the top bar turns them off; the choice is saved in this browser.
   pop   = small win (contact added, note saved…)       draft = a draft is ready and passed the fact check
   flag  = the fact check flagged something             sent  = marked sent and other big wins (with confetti)
   heat  = the inbox warms up after a send
   ============================================================ */
const SOUND_KEY = KEY + "-sound", SOUND_VOL = 0.35;
let sfxCtx = null;
const soundOn = () => store.get(SOUND_KEY) !== "off";

function sfxOut() {
  sfxCtx = sfxCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (sfxCtx.state === "suspended") sfxCtx.resume();
  const g = sfxCtx.createGain(); g.gain.value = SOUND_VOL; g.connect(sfxCtx.destination); return g;
}
/* One note: wave type, frequency, when it starts (seconds from now), length, peak loudness, and how fast it fades in. */
function sfxTone(type, freq, at, len, peak, rise = 0.008) {
  const out = sfxOut(), c = sfxCtx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + rise); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}
function sfxPop() {   // a short upward blip
  const out = sfxOut(), c = sfxCtx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.09);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.15);
}
const SOUNDS = {
  pop: sfxPop,
  draft: () => { sfxTone("sine", 880, 0, 1.1, .25); sfxTone("sine", 1760, 0, .6, .08); sfxTone("sine", 2640, 0, .3, .03); },   // ding
  flag: () => { sfxTone("triangle", 494, 0, .18, .2); sfxTone("triangle", 370, .14, .3, .2); },                                  // two notes down
  sent: () => { [262, 330, 392, 523, 659].forEach(f => sfxTone("triangle", f, 0, 1.4, .1)); sfxTone("sine", 1047, .05, 1, .05); },   // big chord
  heat: (at = 0) => [262, 330, 392].forEach(f => sfxTone("sine", f, at, 1.6, .12, .5)),                                          // warm swell
};
/* Play a sound by name. Never during the self-test, never when muted, and never lets a sound error break the app. */
function sfx(name, ...args) {
  if (TESTING || !soundOn() || !SOUNDS[name]) return;
  try { SOUNDS[name](...args); } catch {}
}

/* The page warms up when an email is marked sent: swell in under the "sent" chord. */
const _warmUpForSound = warmUp;
warmUp = function (now) { if (now === undefined) sfx("heat", 0.5); return _warmUpForSound.apply(this, arguments); };

function renderSoundBtn() {
  const b = $("sound-btn"); if (!b) return;
  b.textContent = soundOn() ? "🔊" : "🔇";
  b.setAttribute("aria-label", soundOn() ? "Turn sound off" : "Turn sound on");
  b.title = soundOn() ? "Sound on" : "Sound off";
}
function toggleSound() {
  store.set(SOUND_KEY, soundOn() ? "off" : "on"); renderSoundBtn();
  if (soundOn()) sfx("pop");
}
renderSoundBtn();
