const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
let audio, muted = false;

function tone(freq, dur = 0.08, type = "square", vol = 0.04, delay = 0) {
  if (muted || !audio) return;
  const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + dur);
}
const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, "triangle", .08, i * .14));

function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  scrollTo(0, 0);
}
async function type(el, text, speed, beep) {
  el.textContent = "";
  for (const [i, c] of Array.from(text).entries()) {
    el.textContent += c;
    if (beep && i % 3 === 0) tone(900, .02);
    await wait(speed);
  }
}

async function boot() {
  await type($("boot"), "> booting LOVE.EXE ...\n> loading memories ... OK\n> date check: 29 DEC\n> remote connection (simulated) ... OK\n> target: " + CONFIG.name + "\n> surprise package ready", 28);
  $("start").hidden = false;
}

$("start").onclick = async () => {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {}
  show("s-scan");
  const steps = ["ตรวจสอบตัวตน...", "วิเคราะห์ความเก่ง... สูงมาก", "วิเคราะห์ความน่ารัก... เกินขีดจำกัด", "ยืนยันแล้ว: " + CONFIG.name];
  for (let p = 0; p <= 100; p += 2) {
    $("fill").style.width = p + "%";
    $("scanText").textContent = steps[Math.min(3, Math.floor(p / 30))] + " " + p + "%";
    if (p % 10 === 0) tone(400 + p * 6);
    await wait(90);
  }
  $("toPuzzle").hidden = false;
};
$("toPuzzle").onclick = () => show("s-puzzle");

let tries = 0;
$("lock").onsubmit = e => {
  e.preventDefault();
  if ($("code").value === CONFIG.code) {
    chime(); $("code").blur(); $("hbd").textContent = "Happy Birthday " + CONFIG.name; show("s-cake");
    return;
  }
  tries++; tone(140, .3, "sawtooth", .08);
  $("err").textContent = tries < 3 ? "ACCESS DENIED ลองอีกครั้ง" : "ใบ้เพิ่ม: วันที่ 31 เดือน 7 เรียงเป็น DDMM";
  $("lock").classList.remove("shake"); void $("lock").offsetWidth; $("lock").classList.add("shake");
  $("code").value = "";
};

$("blow").onclick = () => {
  $("flame").classList.add("off");
  $("wish").textContent = "ขอให้คำอธิษฐานของเธอเป็นจริง";
  $("blow").hidden = true; $("toLetter").hidden = false;
  chime();
  burst();
};

let typing = false;
$("toLetter").onclick = async () => {
  show("s-letter");
  const [y, m, d] = CONFIG.startDate.split("-").map(Number), n = new Date();
  $("days").textContent = Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(y, m - 1, d)) / 864e5));
  if (typing) return;
  typing = true; await type($("letter"), CONFIG.letter, 55, true); typing = false;
};
$("again").onclick = () => location.reload();
$("mute").onclick = () => { muted = !muted; $("mute").textContent = "SOUND: " + (muted ? "OFF" : "ON"); };

// พื้นหลังอนุภาคและพลุ
const cv = $("bg"), cx = cv.getContext("2d");
let dots = [], sparks = [];
function resize() {
  cv.width = innerWidth; cv.height = innerHeight;
  dots = Array.from({ length: 60 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, v: .2 + Math.random() * .6 }));
}
function burst() {
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * 6.28, s = 1 + Math.random() * 6;
    sparks.push({ x: cv.width / 2, y: cv.height / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 90 });
  }
}
function draw() {
  cx.clearRect(0, 0, cv.width, cv.height);
  cx.fillStyle = "#ff5fa2";
  dots.forEach(p => { p.y -= p.v; if (p.y < 0) p.y = cv.height; cx.fillRect(p.x, p.y, 2, 2); });
  sparks = sparks.filter(p => p.life-- > 0);
  sparks.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .07; cx.fillStyle = p.life % 2 ? "#ffc2da" : "#ff5fa2"; cx.fillRect(p.x, p.y, 4, 4); });
  requestAnimationFrame(draw);
}
addEventListener("resize", resize);
resize(); draw(); boot();
