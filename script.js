const $ = s => document.querySelector(s);
const make = (t, c, text) => Object.assign(document.createElement(t), { className: c || "", textContent: text || "" });
const caption = n => CONFIG.captions[n - 1] || "";

function photo(n) {
  const img = make("img"), types = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG"];
  let i = 0;
  img.alt = caption(n) || "Memory " + n;
  img.loading = n === 1 ? "eager" : "lazy";
  img.onerror = () => ++i < types.length ? img.src = `photos/${n}.${types[i]}` : img.replaceWith(make("span", "missing", `photos/${n}.jpg`));
  img.src = `photos/${n}.jpg`;
  return img;
}

// Petals, hearts and confetti
function drop(symbol, pop) {
  const el = make("i", pop ? "pop" : "", symbol);
  el.style.cssText = `left:${Math.random() * 95}%;font-size:${12 + Math.random() * 20}px;animation-duration:${pop ? 2 + Math.random() * 3 : 9 + Math.random() * 10}s;animation-delay:${pop ? Math.random() : -Math.random() * 15}s`;
  if (pop) el.onanimationend = () => el.remove();
  $("#petals").append(el);
}
const symbols = ["🌸", "💗", "🌷", "🎀", "🦋", "💕"];
for (let i = 0; i < (innerWidth < 700 ? 12 : 24); i++) drop(symbols[i % 6]);
const party = () => { for (let i = 0; i < 70; i++) drop(["💗", "🌸", "🎊", "🎀", "✨"][i % 5], true); };

// Music: music.mp3 if added, otherwise an original music-box melody
const song = new Audio("music.mp3");
song.loop = true;
let ac, gain, timer, synth = false, playing = false, step = 0;
const melody = [523,659,784,659,587,698,880,698,494,587,784,587,523,659,1047,784];
function note() {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = melody[step++ % melody.length];
  g.gain.setValueAtTime(.2, t);
  g.gain.exponentialRampToValueAtTime(.001, t + 1.4);
  o.connect(g).connect(gain); o.start(); o.stop(t + 1.4);
}
function volume() {
  song.volume = +$("#vol").value;
  if (gain) gain.gain.value = +$("#vol").value;
}
async function play() {
  volume();
  if (!synth) try { await song.play(); } catch (e) { if (e.name === "NotAllowedError") return; synth = true; }
  if (synth) {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); gain = ac.createGain(); gain.connect(ac.destination); volume(); }
    await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 300))]);
    if (ac.state !== "running") return;
    clearInterval(timer); timer = setInterval(note, 480);
  }
  playing = true; $("#toggle").textContent = "⏸";
}
function pause() { playing = false; song.pause(); clearInterval(timer); $("#toggle").textContent = "▶"; }
$("#toggle").onclick = () => playing ? pause() : play();
$("#vol").oninput = volume;
play();

// DOB lock. Birthday content is only built after a correct answer.
$("#dob").onsubmit = e => {
  e.preventDefault();
  if (!playing) play();
  const data = new FormData(e.target);
  if (!Object.entries(CONFIG.dob).every(([key, value]) => Number(data.get(key)) === value)) {
    $("#oops").textContent = "Oops! Try Again, Birthday Girl! 💗";
    const card = $("#lock .card");
    card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
    return;
  }
  e.target.querySelector("button").disabled = true;
  party(); build();
  setTimeout(() => { $("#lock").hidden = true; $("#welcome").hidden = false; }, 1800);
};
$("#go").onclick = () => { $("#welcome").hidden = true; $("main").hidden = false; scrollTo(0, 0); party(); };

function build() {
  document.querySelectorAll("[data-text]").forEach(el => el.textContent = CONFIG[el.dataset.text]);
  $(".frame").append(photo(1));
  for (let n = 1; n <= 21; n++) {
    const card = make("button", "polaroid");
    card.style.rotate = (n % 5 - 2) * 2.5 + "deg";
    card.style.animationDelay = -(n % 6) + "s";
    card.append(photo(n), make("div", "", caption(n)));
    card.onclick = () => show(n);
    card.onpointermove = e => {
      const r = card.getBoundingClientRect();
      card.style.transform = `perspective(600px) rotateY(${((e.clientX - r.left) / r.width - .5) * 18}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 18}deg)`;
    };
    card.onpointerleave = card.onpointercancel = () => card.style.transform = "";
    $("#gallery").append(card);
    $("#collage").append(photo(n));
  }
  CONFIG.timeline.forEach(([title, text, n]) => {
    const item = make("article");
    item.append(photo(n), make("h3", "", title), make("p", "hand", text));
    item.onclick = () => show(n);
    $("#timeline").append(item);
  });
  const watch = new IntersectionObserver(list => list.forEach(x => x.isIntersecting && x.target.classList.add("in")), { threshold: .02 });
  document.querySelectorAll("main section").forEach(s => watch.observe(s));
  $("#wish").textContent = "Tap each flame to blow it out.";
  for (let i = 0; i < 5; i++) {
    const candle = make("button", "candle");
    candle.setAttribute("aria-label", "Blow out candle");
    candle.onclick = () => {
      candle.classList.add("out");
      if (!$(".candle:not(.out)")) { $("#wish").textContent = "Yay! May your wish come true 🎂"; party(); }
    };
    $(".candles").append(candle);
  }
}

// Photo viewer
const viewer = $("#viewer");
let now = 1, startX = 0;
function show(n) {
  now = (n + 20) % 21 + 1;
  const fig = make("figure");
  fig.append(photo(now), make("figcaption", "hand", caption(now)));
  viewer.querySelector("figure").replaceWith(fig);
  if (!viewer.open) viewer.showModal();
}
$(".p").onclick = () => show(now - 1);
$(".n").onclick = () => show(now + 1);
$(".x").onclick = () => viewer.close();
viewer.onkeydown = e => { if (e.key === "ArrowLeft") show(now - 1); if (e.key === "ArrowRight") show(now + 1); };
viewer.ontouchstart = e => startX = e.touches[0].clientX;
viewer.ontouchend = e => { const d = e.changedTouches[0].clientX - startX; if (Math.abs(d) > 50) show(now + (d < 0 ? 1 : -1)); };

// Letter and gift
$("#envelope").onclick = () => {
  if ($("#envelope").classList.contains("open")) return;
  $("#envelope").classList.add("open");
  setTimeout(() => {
    $("#paper").hidden = false;
    const chars = [...CONFIG.letter];
    let i = 0;
    const typing = setInterval(() => {
      $("#paper").textContent += chars[i++];
      if (i >= chars.length) clearInterval(typing);
    }, 35);
  }, 900);
};
$("#gift").onclick = () => { $("#gift").classList.add("open"); $("#note").textContent = CONFIG.gift; party(); };
