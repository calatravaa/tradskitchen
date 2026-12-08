/* Extra animation and background music */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.getElementById("bar");
  addEventListener("scroll", () => bar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`, { passive: true });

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

  // Soft music box playing Jingle Bells (public domain), generated in the browser
  const btn = document.getElementById("snd");
  const F = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };
  const song = "E E E2 E E E2 E G C D E4 F F F F F E E E E D D E D2 G2".split(" ");
  let ctx, timer, i = 0, on = false;
  const play = () => {
    const n = song[i++ % song.length], len = (+n[1] || 1) * .32, t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = F[n[0]];
    g.gain.setValueAtTime(.035, t); g.gain.exponentialRampToValueAtTime(.001, t + len + .25);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .3);
    timer = setTimeout(play, (len + (i % song.length ? 0 : 2)) * 1000);
  };
  const set = v => {
    on = v; clearTimeout(timer);
    btn.textContent = v ? "♪ Music on" : "♪ Music off"; btn.setAttribute("aria-pressed", v);
    if (!v) return ctx?.suspend();
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); play();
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
