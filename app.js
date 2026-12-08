/* Trads Kitchen app.js
   All content comes from data.json. */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rupiah = n => "IDR " + n.toLocaleString("en-US");
  const pad = n => String(n).padStart(2, "0");
  const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fmtID = d => d.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const store = {
    get(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let D; // data

  /* ---------- Snow ---------- */
  function snow() {
    const c = $("#snow"); if (reduce || !c.getContext) { c.remove(); return; }
    const ctx = c.getContext("2d");
    const dpr = 1;
    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 2;
    let W, H, flakes = [], raf, running = true;
    const size = () => {
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(W / (lowEnd ? 30 : 20), lowEnd ? 28 : 60));
      while (flakes.length < n) flakes.push(mk(true));
      flakes.length = n;
    };
    const mk = init => ({
      x: Math.random() * W, y: init ? Math.random() * H : -10,
      r: Math.random() * 2.4 + .6, s: Math.random() * .6 + .35,
      w: Math.random() * Math.PI * 2, ws: Math.random() * .015 + .004, o: Math.random() * .5 + .4
    });
    let last = 0;
    const tick = t => {
      raf = requestAnimationFrame(tick);
      if (t - last < 32) return;
      const dt = Math.min((t - last) / 16.7, 3); last = t;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#fff"; ctx.globalAlpha = .75; ctx.beginPath();
      for (const f of flakes) {
        f.w += f.ws * dt; f.y += f.s * dt * (1 + f.r * .25); f.x += Math.sin(f.w) * .45 * dt;
        if (f.y > H + 6) Object.assign(f, mk(false));
        if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
        ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, 6.283);
      }
      ctx.fill();
    };
    size(); addEventListener("resize", size, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { cancelAnimationFrame(raf); running = false; }
      else if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    raf = requestAnimationFrame(tick);
  }

  /* ---------- Nav ---------- */
  function nav() {
    const n = $("#nav"), links = $("#links"), b = $("#burger");
    const onS = () => n.classList.toggle("is-solid", scrollY > 40);
    addEventListener("scroll", onS, { passive: true }); onS();
    b.addEventListener("click", () => { const o = links.classList.toggle("open"); b.setAttribute("aria-expanded", o); });
    links.addEventListener("click", e => { if (e.target.closest("a")) { links.classList.remove("open"); b.setAttribute("aria-expanded", false); } });
  }

  /* ---------- Reveal + parallax + counters ---------- */
  function observe() {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.dataset.count) countUp(e.target);
      io.unobserve(e.target);
    }), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    $$("[data-r],[data-r-self],[data-count]").forEach(el => io.observe(el));

    if (reduce) return;
    const par = $$("[data-par]");
    const visible = new Set();
    const pio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    par.forEach(el => pio.observe(el));
    let ticking = false;
    const run = () => {
      ticking = false;
      const h = innerHeight;
      visible.forEach(el => {
        const r = el.getBoundingClientRect();
        const p = (r.top + r.height / 2 - h / 2) / h; // -1..1
        el.style.transform = `translate3d(0,${(-p * (+el.dataset.par) * 100).toFixed(2)}%,0)`;
      });
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }
  function countUp(el) {
    const to = +el.dataset.count, dur = 1600, t0 = performance.now();
    const step = t => {
      const k = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e).toLocaleString("en-US") + (k === 1 && to >= 1000 ? "+" : "");
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Render ---------- */
  function render() {
    const { brand, season, contact } = D;
    $("#aboutText").textContent = brand.intro;
    $("#heroScript").textContent = `${season.title} ${season.year}`;
    $("#xmasYear").textContent = season.year;
    const tk = [season.banner, brand.orderNote, "Freshly baked with fine ingredients", `Order by Instagram DM ${contact.instagramHandle}`];
    $("#ticker").innerHTML = [...tk, ...tk].map(t => `<span>${t}</span>`).join("");

    // hampers
    $("#hampers").innerHTML = D.christmas.map((p, i) => `
      <article class="hamper">
        <div class="hamper__media" data-r="${i % 2 ? "right" : "left"}">
          <div class="main"><img src="${p.images[0]}" alt="${p.name}, ${p.desc}" loading="lazy" decoding="async"></div>
          ${p.images[1] ? `<div class="sub" data-par="0.12"><img src="${p.images[1]}" alt="" loading="lazy" decoding="async"></div>` : ""}
        </div>
        <div data-r>
          <p class="hamper__num">${season.title} ${season.year}</p>
          <h3 class="hamper__name">${p.name}</h3>
          <p class="hamper__desc">${p.desc}</p>
          <p class="hamper__price">${rupiah(p.price)}</p>
          <p class="hamper__story">${p.story}</p>
          <ul class="tags">${p.specs.map(s => `<li>${s}</li>`).join("")}</ul>
          ${p.variants ? `<div class="flav-strip">${p.variants.options.map(o => `<img src="${o.img}" alt="${o.name}" title="${o.name}" loading="lazy">`).join("")}</div>` : ""}
          <button class="btn btn--light" data-open="${p.id}">Order ${p.name}</button>
        </div>
      </article>`).join("");

    // menu
    const groups = ["All", ...new Set(D.menu.map(m => m.group))];
    $("#tabs").innerHTML = groups.map((g, i) => `<button class="tab${i ? "" : " on"}" role="tab" data-g="${g}">${g}</button>`).join("");
    $("#menuGrid").innerHTML = D.menu.map((m, i) => `
      <div class="card" data-r style="transition-delay:${(i % 4) * 90}ms" data-group="${m.group}">
        <div class="card__stage"><img src="${m.img}" alt="${m.name}" loading="lazy" decoding="async"></div>
        <span class="card__name">${m.name}</span>
        <p class="card__note">${m.note}</p>
      </div>`).join("");
    $("#tabs").addEventListener("click", e => {
      const t = e.target.closest(".tab"); if (!t) return;
      $$(".tab").forEach(x => x.classList.toggle("on", x === t));
      $$("#menuGrid .card").forEach(c => c.classList.toggle("hide", t.dataset.g !== "All" && c.dataset.group !== t.dataset.g));
    });

    // magic
    $("#points").innerHTML = D.magic.points.map((p, i) => `<div data-r style="transition-delay:${i * 100}ms"><b>${p.k}</b><p>${p.v}</p></div>`).join("");
    const mq = D.magic.marquee.map(m => `<span>${m}</span>`).join("");
    $("#marquee").innerHTML = mq + mq;

    // faq
    $("#faqList").innerHTML = D.faq.map((f, i) => `
      <div class="qa${i ? "" : " open"}">
        <button aria-expanded="${!i}">${f.q}<i></i></button>
        <div class="qa__a"><div><p>${f.a}</p></div></div>
      </div>`).join("");
    $("#faqList").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const q = b.parentElement, open = !q.classList.contains("open");
      $$(".qa").forEach(x => { x.classList.remove("open"); $("button", x).setAttribute("aria-expanded", false); });
      q.classList.toggle("open", open); b.setAttribute("aria-expanded", open);
    });

    // socials + footer
    const ic = {
      ig: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor"/>',
      tt: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46V8.5A6.5 6.5 0 1 0 17 14.5V9a7 7 0 0 0 4 1.3V7.2A4 4 0 0 1 17 3h-3Z" fill="currentColor"/>',
      sp: '<path d="M5 8h14l-1 12H6L5 8Z M9 8a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.8"/>'
    };
    const soc = [["ig", "Instagram", contact.instagram], ["tt", "TikTok", contact.tiktok], ["sp", "Shopee", contact.shopee]];
    $("#socials").innerHTML = soc.map(([k, n, u]) => `<a class="soc" href="${u}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24">${ic[k]}</svg>${n}</a>`).join("");
    $("#footLinks").innerHTML = soc.map(([, n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join("");
    $("#footNote").textContent = `© ${season.year} ${D.brand.name}, ${D.brand.location}. ${D.brand.orderNote}.`;

    calendar(); countdown();
    $("#hampers").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) openModal(b.dataset.open); });
  }

  /* ---------- Calendar ---------- */
  function calendar() {
    const s = D.season, first = parseD(s.firstShip), last = parseD(s.lastShip);
    const y = first.getFullYear(), m = first.getMonth();
    $("#monthName").textContent = first.toLocaleDateString("en-US", { month: "long" });
    const today = fmtISO(new Date());
    const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let h = dows.map(d => `<div class="dow">${d}</div>`).join("");
    const start = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < start; i++) h += "<div></div>";
    for (let d = 1; d <= dim; d++) {
      const dt = new Date(y, m, d), iso = fmtISO(dt);
      const open = isShip(dt);
      let cls = open ? "ship" : "off";
      if (iso === s.firstShip || iso === s.lastShip) cls = "mark";
      if (iso === today) cls += " today";
      h += `<div class="${cls}" data-day="${iso}" title="${open ? "Delivery available" : "No delivery"}">${d}</div>`;
    }
    $("#days").innerHTML = h;
    $("#days").onclick = e => { const v = e.target.dataset.day; if (!v) return; const no = why(parseD(v)); if (no) return toast(no); setDate(v); openDrawer(); };
  }

  /* ---------- Countdown ---------- */
  function countdown() {
    const s = D.season;
    const deadline = parseD(s.lastShip); deadline.setDate(deadline.getDate() - s.leadDays); deadline.setHours(23, 59, 59);
    const el = $("#countdown"), lb = $("#cdLabel");
    const dl = deadline.toLocaleDateString("en-US", { month: "long", day: "numeric" });
    const upd = () => {
      let ms = deadline - Date.now();
      if (ms <= 0) {
        el.innerHTML = ""; lb.textContent = `Christmas ${s.year} orders are closed. Thank you! Our regular menu is still available.`;
        return clearInterval(iv);
      }
      const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60, se = Math.floor(ms / 1e3) % 60;
      el.innerHTML = [[d, "Days"], [h, "Hours"], [mi, "Minutes"], [se, "Seconds"]].map(([v, l]) => `<div><b>${pad(v)}</b><span>${l}</span></div>`).join("");
      lb.textContent = `Order Christmas hampers by ${dl}`;
    };
    const iv = setInterval(upd, 1000); upd();
  }

  /* ---------- Modal ---------- */
  const M = { p: null, mix: {}, qty: 1, img: 0, timer: null };
  function openModal(id) {
    const p = D.christmas.find(x => x.id === id); if (!p) return;
    Object.assign(M, { p, mix: {}, qty: 1, img: 0 });
    $("#mName").textContent = p.name; $("#mDesc").textContent = p.desc;
    $("#mPrice").textContent = rupiah(p.price); $("#mStory").textContent = p.story;
    const g = $("#mGal");
    $$("img", g).forEach(i => i.remove());
    p.images.forEach((src, i) => g.insertAdjacentHTML("afterbegin", `<img src="${src}" alt="${p.name} ${i + 1}" data-i="${i}" decoding="async">`));
    $("#mDots").innerHTML = p.images.map((_, i) => `<button aria-label="Photo ${i + 1}" data-i="${i}"></button>`).join("");
    showImg(0);
    if (p.variants) {
      p.variants.options.forEach(o => M.mix[o.name] = 0);
      $("#mPicker").innerHTML = `<h4>${p.variants.label} <span id="mixInfo"></span></h4>` +
        p.variants.options.map(o => `<div class="flav"><img src="${o.img}" alt=""><span>${o.name}</span>
          <div class="qty"><button data-f="${o.name}" data-d="-1" aria-label="Decrease ${o.name}">−</button><output data-o="${o.name}">0</output><button data-f="${o.name}" data-d="1" aria-label="Increase ${o.name}">+</button></div></div>`).join("");
    } else $("#mPicker").innerHTML = "";
    $("#mHint").textContent = p.availableFrom ? `${p.name} ships from ${short(parseD(p.availableFrom))}.` : "";
    syncModal();
    $("#modal").classList.add("on"); $("#scrim").classList.add("on"); document.body.style.overflow = "hidden";
    clearInterval(M.timer);
    if (!reduce && p.images.length > 1) M.timer = setInterval(() => showImg((M.img + 1) % p.images.length), 3800);
    setTimeout(() => $("#mClose").focus(), 50);
  }
  function showImg(i) {
    M.img = i;
    $$("#mGal img").forEach(im => im.classList.toggle("on", +im.dataset.i === i));
    $$("#mDots button").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
  }
  function syncModal() {
    const p = M.p, v = p.variants;
    $("#bxQty").textContent = M.qty; $("#bxMinus").disabled = M.qty <= 1;
    let ok = true;
    if (v) {
      const sum = Object.values(M.mix).reduce((a, b) => a + b, 0);
      Object.entries(M.mix).forEach(([k, n]) => { $(`output[data-o="${k}"]`).textContent = n; });
      $$("#mPicker button").forEach(b => {
        const n = M.mix[b.dataset.f];
        b.disabled = b.dataset.d === "1" ? sum >= v.pick : n <= 0;
      });
      $("#mixInfo").textContent = `${sum}/${v.pick} per box`;
      ok = sum === v.pick;
    }
    const add = $("#mAdd");
    add.disabled = !ok;
    add.textContent = ok ? `Add to order, ${rupiah(p.price * M.qty)}` : `Choose ${v.pick} flavors first`;
  }
  function closeModal() {
    $("#modal").classList.remove("on"); clearInterval(M.timer);
    if (!$("#drawer").classList.contains("on")) { $("#scrim").classList.remove("on"); document.body.style.overflow = ""; }
  }
  function modalEvents() {
    $("#mClose").onclick = closeModal;
    $("#mDots").onclick = e => { const b = e.target.closest("button"); if (b) { clearInterval(M.timer); showImg(+b.dataset.i); } };
    $("#mPicker").onclick = e => { const b = e.target.closest("button[data-f]"); if (!b) return; M.mix[b.dataset.f] += +b.dataset.d; syncModal(); };
    $("#bxMinus").onclick = () => { M.qty = Math.max(1, M.qty - 1); syncModal(); };
    $("#bxPlus").onclick = () => { M.qty = Math.min(50, M.qty + 1); syncModal(); };
    $("#mAdd").onclick = () => {
      const p = M.p;
      const mix = p.variants ? Object.entries(M.mix).filter(([, n]) => n).map(([k, n]) => `${n}x ${k}`).join(", ") : "";
      const key = p.id + "|" + mix;
      const ex = cart.find(l => l.key === key);
      if (ex) ex.qty += M.qty; else cart.push({ key, id: p.id, name: p.name, desc: p.desc, price: p.price, img: p.images[0], mix, qty: M.qty });
      saveCart(); closeModal(); toast(`${p.name} added ✦`); bump(); drawPicker(); dispatchEvent(new Event("trads:add"));
    };
  }

  /* ---------- Cart / drawer ---------- */
  let cart = store.get("trads-cart-en", []);
  const saveCart = () => { store.set("trads-cart-en", cart); drawCart(); drawPicker(); };
  function bump() {
    const b = $("#cartCount");
    if (!reduce && b.animate) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 450, easing: "ease-out" });
  }
  function drawCart() {
    const n = cart.reduce((a, l) => a + l.qty, 0);
    ["#cartCount", "#fabCount"].forEach(s => { const b = $(s); b.textContent = n; b.classList.toggle("on", n > 0); });
    const total = cart.reduce((a, l) => a + l.price * l.qty, 0);
    $("#dTotal").textContent = rupiah(total);
    $("#dList").innerHTML = cart.length ? cart.map((l, i) => `
      <div class="line"><img src="${l.img}" alt="">
        <div><h5>${l.name}</h5><p>${l.desc}${l.mix ? "<br>" + l.mix : ""}</p><button class="rm" data-rm="${i}">Remove</button></div>
        <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Decrease">−</button><output>${l.qty}</output><button data-q="${i}" data-d="1" aria-label="Increase">+</button></div>
      </div>`).join("")
      : `<div class="empty"><span class="script">Still empty</span><p>Choose a hamper from our Christmas catalog, or chat with us.</p><br><a class="btn btn--red" href="#christmas" data-close>View catalog</a></div>`;
    $("#sendDm").lastChild.textContent = cart.length ? " Copy order for Instagram DM" : " Message us on Instagram";
    $("#dmBox").hidden = true;
  }
  function openDrawer() { $("#drawer").classList.add("on"); $("#scrim").classList.add("on"); document.body.style.overflow = "hidden"; }
  function closeDrawer() { $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); document.body.style.overflow = ""; }
  function minDate() {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + D.season.leadDays); return d;
  }
  const short = d => d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const isShip = d => {
    const s = D.season;
    return d >= parseD(s.firstShip) && d <= parseD(s.lastShip) && (!s.noShipDays.includes(d.getDay()) || (s.extraShipDays || []).includes(fmtISO(d)));
  };
  function why(d) {
    if (d < minDate()) return `Please order ${D.season.leadDays} days ahead. Earliest date is ${short(minDate())}.`;
    if (!isShip(d)) return "No delivery on this date.";
    for (const l of cart) {
      const p = D.christmas.find(x => x.id === l.id);
      if (p?.availableFrom && d < parseD(p.availableFrom)) return `${p.name} ships from ${short(parseD(p.availableFrom))}.`;
    }
    return "";
  }
  const validDate = v => v ? why(parseD(v)) : "Please choose a delivery date.";
  function openDates() {
    const out = [], d = parseD(D.season.firstShip), end = parseD(D.season.lastShip);
    for (; d <= end; d.setDate(d.getDate() + 1)) if (!why(d)) out.push(fmtISO(d));
    return out;
  }
  function setDate(v) { $("#fDate").value = v; store.set("trads-date", v); $("#fErr").textContent = ""; drawPicker(); }
  function drawPicker() {
    const f = $("#fDate"), first = parseD(D.season.firstShip), y = first.getFullYear(), m = first.getMonth();
    if (f.value && why(parseD(f.value))) f.value = "";
    let h = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(x => `<i>${x}</i>`).join("") + "<i></i>".repeat(new Date(y, m, 1).getDay());
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const d = new Date(y, m, n), iso = fmtISO(d), no = why(d);
      h += `<button type="button" data-date="${iso}" class="${iso === f.value ? "sel" : ""}" aria-pressed="${iso === f.value}" aria-label="${short(d)}${no ? ", unavailable" : ""}" title="${no || "Available"}" ${no ? "disabled" : ""}>${n}</button>`;
    }
    const next = openDates()[0];
    $("#picker").innerHTML = `<div class="dp__head"><b>${first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</b>${next ? `<button type="button" data-date="${next}">Earliest: ${short(parseD(next))}</button>` : ""}</div>
      <div class="dp__grid">${h}</div><p class="dp__out">${f.value ? "🎁 Delivery on " + fmtID(parseD(f.value)) : next ? "Choose a highlighted date" : "Christmas delivery is now closed"}</p>`;
  }
  function drawerEvents() {
    $("#cartBtn").onclick = openDrawer;
    $("#fab").onclick = openDrawer;
    $("#dClose").onclick = closeDrawer;
    $("#scrim").onclick = () => { closeModal(); closeDrawer(); };
    addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); closeDrawer(); } });
    $("#dList").onclick = e => {
      if (e.target.closest("[data-close]")) return closeDrawer();
      const rm = e.target.closest("[data-rm]"), q = e.target.closest("[data-q]");
      if (rm) cart.splice(+rm.dataset.rm, 1);
      else if (q) { const l = cart[+q.dataset.q]; l.qty += +q.dataset.d; if (l.qty < 1) cart.splice(+q.dataset.q, 1); }
      else return;
      saveCart();
    };
    const f = $("#fDate");
    f.value = store.get("trads-date", "");
    $("#fName").value = store.get("trads-name", "");
    drawPicker();
    $("#picker").onclick = e => { const b = e.target.closest("[data-date]"); if (b) setDate(b.dataset.date); };
    $("#fName").onchange = e => store.set("trads-name", e.target.value);
    $("#sendDm").onclick = async () => {
      if (!cart.length) return window.open(D.contact.instagramDM, "_blank", "noopener");
      const err = validDate(f.value); $("#fErr").textContent = err; if (err) return $("#picker").scrollIntoView({ block: "center" });
      const name = $("#fName").value.trim(), note = $("#fNote").value.trim();
      const total = cart.reduce((a, l) => a + l.price * l.qty, 0);
      const lines = cart.map((l, i) => `${i + 1}. ${l.name} (${l.desc}) x${l.qty}: ${rupiah(l.price * l.qty)}${l.mix ? `\n   Flavors per box: ${l.mix}` : ""}`);
      const msg = [`Hello ${D.brand.name}! 🎄 I would like to order:`, "", ...lines, "", `Subtotal: ${rupiah(total)} (shipping not included)`,
        `Delivery date: ${fmtID(parseD(f.value))}`, name ? `Name: ${name}` : null, note ? `Notes: ${note}` : null, "", "Please send me the total with shipping. Thank you!"]
        .filter(x => x !== null).join("\n");
      $("#dmText").value = msg; $("#dmLink").href = D.contact.instagramDM; $("#dmBox").hidden = false;
      try { await navigator.clipboard.writeText(msg); $("#dmState").textContent = "Order copied. Open our DM, paste it and send."; }
      catch { $("#dmText").select(); $("#dmState").textContent = "Select and copy the text below, then paste it into our DM."; }
      $("#dmBox").scrollIntoView({ block: "end" });
    };
  }

  function toast(t) {
    const el = $("#toast"); el.textContent = t; el.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200);
  }

  function fab() {
    const io = new IntersectionObserver(([e]) => $("#fab").classList.toggle("show", !e.isIntersecting), { threshold: .1 });
    io.observe($(".hero"));
  }

  /* ---------- Boot ---------- */
  requestAnimationFrame(() => document.body.classList.add("loaded"));
  nav();
  if ("requestIdleCallback" in window) requestIdleCallback(snow, { timeout: 800 }); else setTimeout(snow, 300);

  fetch("data.json")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      D = data;
      render(); modalEvents(); drawerEvents(); drawCart(); observe(); fab();
    })
    .catch(err => {
      console.error("Failed to load data.json", err);
      $("#hampers").innerHTML = `<p style="text-align:center;padding:2rem">The catalog could not load. Open the site through a web server and check data.json.</p>`;
      observe();
    });
})();
