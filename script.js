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
  document.body.dataset.screen = id;
  const order = ["s-boot", "s-scan", "s-puzzle", "s-hunt", "s-story", "s-cake", "s-game", "s-gallery", "s-letter"];
  const n = order.indexOf(id);
  $("levelbar").textContent = n > 0 ? "LEVEL " + n + "/" + (order.length - 1) : "";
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
  countdown();
}
// นับถอยหลังถึงวันเกิด (เติม ?preview=1 ท้ายลิงก์เพื่อข้าม)
function countdown() {
  const left = Math.ceil((Date.parse(CONFIG.openAt) - Date.now()) / 1000);
  if (!(left > 0) || new URLSearchParams(location.search).has("preview")) {
    $("countdown").textContent = ""; $("start").hidden = false; return;
  }
  const two = n => String(n).padStart(2, "0");
  $("countdown").textContent = "ปลดล็อกใน " + two(Math.floor(left / 3600)) + ":" + two(Math.floor(left / 60) % 60) + ":" + two(left % 60);
  setTimeout(countdown, 500);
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
    chime(); $("code").blur(); $("hbd").textContent = "Happy Birthday " + CONFIG.name; show("s-hunt");
    return;
  }
  tries++; tone(140, .3, "sawtooth", .08);
  $("err").textContent = tries < 3 ? "ACCESS DENIED ลองอีกครั้ง" : "ใบ้เพิ่ม: วันที่ 31 เดือน 7 เรียงเป็น DDMM";
  $("lock").classList.remove("shake"); void $("lock").offsetWidth; $("lock").classList.add("shake");
  $("code").value = "";
};

// ตามหาโทรศัพท์
[["ว.6", "ว่างเปล่า ลองห้องอื่น"], ["ว.9", ""], ["สนามกีฬาสี", "เจอแต่เสื้อบ้านสีแดง"]].forEach(([room, miss]) => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn ghost"; b.textContent = room;
  b.onclick = () => {
    if (miss) { tone(140, .25, "sawtooth", .07); $("huntText").textContent = miss; return; }
    chime();
    $("huntText").textContent = "สัญญาณอยู่ที่นี่ แต่ห้องล็อก... ไม่เป็นไร เดี๋ยวหากุญแจให้เอง";
    $("toCake").hidden = false;
  };
  $("rooms").append(b);
});
$("toCake").onclick = () => { show("s-story"); nextStory(); };
let step = 0;
function nextStory() {
  const [title, text] = CONFIG.story[step++];
  const li = document.createElement("li"), b = document.createElement("b");
  b.textContent = title; li.append(b, document.createElement("br"), text);
  $("story").append(li); tone(520 + step * 60, .15, "triangle", .06);
  if (step === CONFIG.story.length) $("storyNext").textContent = "ไปเป่าเทียน";
  if (step > 1) li.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
$("storyNext").onclick = () => step < CONFIG.story.length ? nextStory() : show("s-cake");

// เค้กและไมค์
let micStream, blown = false;
function stopMic() { if (micStream) micStream.getTracks().forEach(t => t.stop()); micStream = null; }
function blowOut() {
  if (blown) return;
  blown = true; stopMic(); $("meter").hidden = true;
  $("flame").classList.add("off");
  $("wish").textContent = "ขอให้คำอธิษฐานของเธอเป็นจริง";
  $("blow").hidden = $("mic").hidden = true; $("toGame").hidden = false;
  document.body.classList.remove("dark");
  burst(); hearts(innerWidth / 2, innerHeight / 2, 24); confetti(); balloons(); startMusic();
}
$("blow").onclick = blowOut;
$("mic").onclick = async () => {
  $("mic").disabled = true;
  stopMusic();
  const retry = msg => { stopMic(); $("mic").disabled = false; $("wish").textContent = msg; };
  try {
    // สร้างและเปิดเสียงทันทีตอนแตะ (iPhone ต้องการแบบนี้)
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    // ปิดตัวตัดเสียงรบกวน ไม่งั้นเสียงลมจะถูกกรองทิ้ง
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (blown) return stopMic();
    await audio.resume();
    const an = audio.createAnalyser(); an.fftSize = 1024;
    audio.createMediaStreamSource(micStream).connect(an);
    const buf = new Uint8Array(an.fftSize), start = performance.now();
    let base = 0, samples = 0, loud = 0, last = start;
    $("wish").textContent = "รอแป๊บนึง...";
    $("meter").hidden = false;
    (function listen(now = performance.now()) {
      if (!micStream) return;
      an.getByteTimeDomainData(buf);
      const rms = Math.sqrt(buf.reduce((n, v) => n + (v - 128) ** 2, 0) / buf.length);
      const dt = Math.min(now - last, 100); last = now;
      if (now - start < 500) { base += rms; samples++; }
      else {
        // เกณฑ์ปรับตามเสียงรอบข้าง
        const need = Math.min(30, Math.max(6, (base / (samples || 1)) * 2.5));
        $("level").style.width = Math.min(100, rms / need * 100) + "%";
        $("wish").textContent = "เป่าแรง ๆ ใกล้รูไมค์ (ด้านล่างของมือถือ)";
        loud = rms > need ? loud + dt : Math.max(0, loud - dt / 2);
        if (loud > 250) return blowOut();
        if (now - start > 15000) { $("meter").hidden = true; return retry("ยังไม่ได้ยินเสียงเป่า ลองใหม่หรือกดปุ่มเป่าเทียน"); }
      }
      requestAnimationFrame(listen);
    })();
  } catch (e) { retry("ใช้ไมค์ไม่ได้ (" + e.name + ") อนุญาตไมค์ หรือเปิดใน Safari/Chrome"); }
};

// เพลงสังเคราะห์ (แต่งใหม่) เล่นวน
let music;
function startMusic() {
  if (music) return;
  // ทำนอง Happy Birthday to You (สาธารณสมบัติ): [ความถี่, จังหวะ]
  const G = 392, A = 440, B = 494, C = 523, D = 587, E = 659, F = 698, G2 = 784;
  const song = [[G,.75],[G,.25],[A,1],[G,1],[C,1],[B,2],[G,.75],[G,.25],[A,1],[G,1],[D,1],[C,2],
    [G,.75],[G,.25],[G2,1],[E,1],[C,1],[B,1],[A,2],[F,.75],[F,.25],[E,1],[C,1],[D,1],[C,3]];
  let i = 0;
  (function next() {
    const [f, beats] = song[i];
    tone(f, beats * .5, "triangle", .07);
    i = (i + 1) % song.length;
    music = setTimeout(next, beats * 500 + (i === 0 ? 2000 : 0));
  })();
}
function stopMusic() { clearTimeout(music); music = null; }

// กล่องของขวัญ ธง ลูกโป่ง คอนเฟตตี
const colors = ["#ff5fa2", "#ffd166", "#c77dff", "#7ad7f0", "#ffc2da"];
"HAPPY BIRTHDAY".split(" ").forEach(word => {
  const row = document.createElement("div");
  [...word].forEach((ch, i) => {
    const flag = document.createElement("b");
    flag.textContent = ch; flag.style.background = colors[i % colors.length]; row.append(flag);
  });
  $("bunting").append(row);
});
$("cakeName").textContent = CONFIG.name;
$("gift").onclick = () => {
  $("gift").hidden = true; $("party").hidden = false;
  if (!blown) document.body.classList.add("dark");
  chime(); hearts(innerWidth / 2, innerHeight / 2, 16);
};
function balloons() {
  $("balloons").hidden = false;
  CONFIG.balloons.forEach((wish, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "balloon"; b.setAttribute("aria-label", "ลูกโป่งคำอวยพร");
    b.style.setProperty("--c", colors[i % colors.length]); b.style.animationDelay = i * .15 + "s";
    b.onclick = () => { tone(1200, .06, "square", .08); $("balloonText").textContent = wish; b.style.visibility = "hidden"; };
    $("balloons").append(b);
  });
  $("balloonText").textContent = "แตะลูกโป่งดูสิ";
}
function confetti() {
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw"; c.style.background = colors[i % colors.length];
    c.style.animationDelay = Math.random() + "s";
    document.body.append(c);
    setTimeout(() => c.remove(), 4500);
  }
}

// มินิเกม
let score = 0, timer, fails = 0;
function move() {
  $("heart").style.left = Math.random() * ($("arena").clientWidth - 64) + "px";
  $("heart").style.top = Math.random() * ($("arena").clientHeight - 64) + "px";
}
function end(won) {
  clearInterval(timer); $("heart").hidden = true;
  if (won) { $("gameText").textContent = "เธอชนะ! เค้ายอมแพ้แล้ว"; chime(); burst(); }
  else { fails++; $("gameText").textContent = "Velox ชนะรอบนี้ แก้มือไหม"; $("play").hidden = false; $("play").textContent = "แก้มือ"; }
  $("toGallery").hidden = !won; $("skip").hidden = won || fails < 2;
}
$("toGame").onclick = () => show("s-game");
$("play").onclick = () => {
  let left = 15; score = 0;
  $("score").textContent = 0; $("time").textContent = left; $("gameText").textContent = "";
  $("play").hidden = $("skip").hidden = true; $("heart").hidden = false; move();
  timer = setInterval(() => { $("time").textContent = --left; if (left <= 0) end(false); }, 1000);
};
$("heart").onpointerdown = () => {
  tone(600 + score * 40); $("score").textContent = ++score;
  score >= 15 ? end(true) : move();
};
function gallery() { show("s-gallery"); }
$("toGallery").onclick = $("skip").onclick = () => { clearInterval(timer); gallery(); };
CONFIG.photos.forEach(([n, caption], i) => {
  const card = document.createElement("figure"), text = document.createElement("figcaption");
  card.style.setProperty("--tilt", (i % 2 ? 2 : -2) + "deg");
  text.textContent = caption;
  if (n) {
    const img = new Image();
    img.alt = caption; img.onerror = () => img.remove(); img.src = "photos/" + n + ".jpg?v=11";
    card.append(img);
  }
  card.append(text); $("gallery").append(card);
});
$("ending").textContent = CONFIG.ending;

// หัวใจลอย
function hearts(x, y, count) {
  for (let i = 0; i < count; i++) {
    const h = document.createElement("i");
    h.className = "float";
    h.style.left = x + "px"; h.style.top = y + "px";
    h.style.setProperty("--dx", (count > 1 ? Math.random() * 300 - 150 : 0) + "px");
    h.style.setProperty("--dy", -(80 + Math.random() * 220) + "px");
    document.body.append(h);
    setTimeout(() => h.remove(), 1200);
  }
}
addEventListener("pointerdown", e => { if (!e.target.closest("button,a,input,textarea,#arena")) hearts(e.clientX, e.clientY, 1); });

// ใช้เบอร์จากลิงก์ (#tel=...) ก่อน ถ้าไม่มีใช้จาก config.js
const tel = (location.hash.match(/^#tel=(\+?\d{9,15})$/) || [])[1] || atob(CONFIG.tel || "");
const sms = text => "sms:" + tel + "?&body=" + encodeURIComponent(text);
if (tel) {
  $("contact").hidden = false;
  $("call").href = "tel:" + tel;
  const update = () => $("sendWish").href = sms("คำอธิษฐานวันเกิด: " + $("wishText").value);
  $("wishText").oninput = update; update();
}

// คูปอง
let used = [];
try { used = JSON.parse(localStorage.getItem("coupons")) || []; } catch (e) {}
CONFIG.coupons.forEach(text => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "coupon";
  const mark = () => { b.disabled = used.includes(text); b.textContent = b.disabled ? text + " (ใช้แล้ว)" : text; };
  b.onclick = () => {
    if (!confirm("ใช้คูปองนี้เลยไหม")) return;
    used.push(text); try { localStorage.setItem("coupons", JSON.stringify(used)); } catch (e) {}
    mark();
    if (tel) location.href = sms("ขอใช้คูปอง: " + text);
  };
  mark(); $("coupons").append(b);
});

let typing = false;
$("toLetter").onclick = () => {
  $("myMessage").textContent = CONFIG.myMessage;
  show("s-letter");
  const [y, m, d] = CONFIG.startDate.split("-").map(Number), n = new Date();
  $("days").textContent = Math.max(0, Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(y, m - 1, d)) / 864e5));
};
$("envelope").onclick = async () => {
  $("envelope").hidden = true; $("opened").hidden = false; chime();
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
