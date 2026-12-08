/* Extra animation and background music */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.getElementById("bar");
  let max = 1, wait = false;
  new ResizeObserver(() => max = Math.max(1, document.documentElement.scrollHeight - innerHeight)).observe(document.body);
  addEventListener("scroll", () => {
    if (wait) return; wait = true;
    requestAnimationFrame(() => { bar.style.transform = `scaleX(${scrollY / max})`; wait = false; });
  }, { passive: true });

  const lights = document.createElement("div"); lights.className = "lights";
  lights.innerHTML = Array.from({ length: 18 }, (_, i) => `<b style="--c:${["#ffd36b", "#ff5a5a", "#7fe0a0"][i % 3]};animation-delay:${i % 3 * .6}s"></b>`).join("");
  document.getElementById("christmas").prepend(lights);

  addEventListener("trads:add", () => {
    if (calm) return;
    for (let i = 0; i < 24; i++) {
      const s = document.createElement("span"); s.className = "spark"; s.textContent = ["✦", "❄", "★"][i % 3];
      s.style.left = "50%"; s.style.top = "55%"; document.body.append(s);
      const a = i / 24 * 6.283, r = 90 + Math.random() * 140;
      s.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(220deg)`, opacity: 0 }], { duration: 900, easing: "ease-out" }).onfinish = () => s.remove();
    }
  });

  // Pause animations that are off screen
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("paused", !e.isIntersecting)), { rootMargin: "100px" });
  document.querySelectorAll(".ticker, main > section").forEach(el => io.observe(el));

  // Silent Night (public domain): music box, warm choir pad, winter wind and chimes
  const btn = document.getElementById("snd");
  const BEAT = .62, hz = n => 261.63 * 2 ** (n / 12);
  const A = "9:2 9:1 12:1.5 11:.5 9:1 7:1.5 9:.5 7:1 4:3";
  const song = `7:1.5 9:.5 7:1 4:3 7:1.5 9:.5 7:1 4:3 14:2 14:1 11:3 12:2 12:1 7:3 ${A} ${A} 14:2 14:1 17:1.5 14:.5 11:1 12:3 16:3 12:1 7:1 4:1 7:1.5 5:.5 2:1 0:6`
    .split(" ").map(x => x.split(":").map(Number));
  const chords = [..."CCCCGGCCFFCCFFCCGGCCCGCC"];
  const PAD = { C: [-12, -5, 4], F: [-7, 0, 9], G: [-5, 2, 11] };
  let ctx, out, on = false, note = 0, bar_ = 0, tNote, tBar;

  function tone(f, t, len, vol, attack = .01, pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    let end = g;
    if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; g.connect(end); }
    o.connect(g); end.connect(out); o.start(t); o.stop(t + len + .05);
  }
  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.connect(ctx.destination);
    const echo = ctx.createDelay(), back = ctx.createGain(), soft = ctx.createBiquadFilter();
    echo.delayTime.value = .31; back.gain.value = .38; soft.frequency.value = 2200;
    out.connect(echo); echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), wg = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    wind.buffer = buf; wind.loop = true; band.type = "bandpass"; band.frequency.value = 450; band.Q.value = 1.2;
    wg.gain.value = .012; lfo.frequency.value = .08; depth.gain.value = 220;
    lfo.connect(depth); depth.connect(band.frequency); wind.connect(band); band.connect(wg); wg.connect(out);
    wind.start(); lfo.start();
    tNote = tBar = ctx.currentTime + .1;
  }
  function schedule() {
    if (!on) return;
    const until = ctx.currentTime + 1.5;
    while (tNote < until) {
      const [n, len] = song[note];
      tone(hz(n + 12), tNote, len * BEAT + 1.2, .05);
      tone(hz(n + 24), tNote, .7, .012, .005, .4);
      tNote += len * BEAT; note = (note + 1) % song.length;
    }
    while (tBar < until) {
      PAD[chords[bar_]].forEach((n, i) => tone(hz(n), tBar, BEAT * 3 + .8, .018, .7, (i - 1) * .6));
      if (bar_ % 4 === 3) [24, 28, 31, 36].forEach((n, i) => tone(hz(n), tBar + i * .12, 1.4, .008, .005, i % 2 ? .7 : -.7));
      tBar += BEAT * 3; bar_ = (bar_ + 1) % chords.length;
    }
  }
  setInterval(schedule, 400);
  const set = v => {
    on = v;
    btn.textContent = v ? "♪ Music on" : "♪ Music off"; btn.setAttribute("aria-pressed", v);
    if (!v) return ctx?.suspend();
    if (!ctx) setup();
    ctx.resume();
    out.gain.setValueAtTime(0, ctx.currentTime); out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    schedule();
  };
  let muted = false; try { muted = localStorage.getItem("trads-muted") === "1"; } catch {}
  const first = e => {
    removeEventListener("click", first, true); removeEventListener("keydown", first, true);
    if (!muted && !btn.contains(e.target)) set(true);
  };
  addEventListener("click", first, true); addEventListener("keydown", first, true);
  btn.onclick = () => { set(!on); try { localStorage.setItem("trads-muted", on ? "0" : "1"); } catch {} };
  document.addEventListener("visibilitychange", () => on && (document.hidden ? ctx.suspend() : ctx.resume()));
})();
