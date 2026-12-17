/* Quadleo — smooth scrolling and micro interactions (no dependencies) */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const headerOffset = () => (window.innerWidth < 760 ? 76 : 96);

  /* ---------- Smooth inertial scrolling (mouse wheel and trackpad on desktop) ---------- */
  const smooth = { on: fine && !reduce, cur: window.scrollY, target: window.scrollY, running: false, last: 0, k: 9 };

  const maxScroll = () => root.scrollHeight - window.innerHeight;

  const canScrollInside = (el, dy) => {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (!/(auto|scroll)/.test(cs.overflowY) || el.scrollHeight <= el.clientHeight + 1) continue;
      if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
    return false;
  };

  const step = (now) => {
    const dt = Math.min(0.05, (now - (smooth.last || now)) / 1000) || 0.016;
    smooth.last = now;
    smooth.cur += (smooth.target - smooth.cur) * (1 - Math.exp(-smooth.k * dt));
    if (Math.abs(smooth.target - smooth.cur) < 0.4) smooth.cur = smooth.target;
    window.scrollTo(0, smooth.cur);
    if (smooth.cur !== smooth.target) requestAnimationFrame(step);
    else { smooth.running = false; smooth.last = 0; smooth.k = 9; }
  };
  const run = () => { if (!smooth.running) { smooth.running = true; requestAnimationFrame(step); } };

  const scrollToY = (y, k = 6) => {
    if (!smooth.on) { window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); return; }
    if (!smooth.running) smooth.cur = window.scrollY;
    smooth.target = clamp(y, 0, maxScroll());
    smooth.k = k; run();
  };

  if (smooth.on) {
    root.classList.add("has-smooth");
    window.addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.defaultPrevented || document.body.classList.contains("menu-open")) return;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16; else if (e.deltaMode === 2) dy *= window.innerHeight;
      if (Math.abs(e.deltaX) > Math.abs(dy)) return; // sideways swipes stay native
      if (canScrollInside(e.target, dy)) return;
      e.preventDefault();
      if (!smooth.running) smooth.cur = window.scrollY;
      smooth.target = clamp(smooth.target + dy, 0, maxScroll());
      if (Math.abs(smooth.target - smooth.cur) > window.innerHeight * 3) smooth.target = smooth.cur + Math.sign(dy) * window.innerHeight * 3;
      smooth.k = 9; run();
    }, { passive: false });
    // keyboard, scrollbar and find-in-page keep working: re-sync when we are idle
    window.addEventListener("scroll", () => { if (!smooth.running) smooth.cur = smooth.target = window.scrollY; }, { passive: true });
    window.addEventListener("resize", () => { smooth.target = clamp(smooth.target, 0, maxScroll()); });
  }

  /* Same-page anchor links glide to their section */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = a.getAttribute("href");
    if (id.length < 2 || a.classList.contains("skip-link")) return;
    const el = document.getElementById(id.slice(1));
    if (!el) return;
    e.preventDefault();
    scrollToY(el.getBoundingClientRect().top + window.scrollY - headerOffset());
    history.replaceState(null, "", id);
  });

  /* ---------- Reading progress bar ---------- */
  const bar = document.createElement("div");
  bar.className = "mi-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let barQueued = false;
  const drawBar = () => { barQueued = false; const m = maxScroll(); bar.style.transform = `scaleX(${m > 0 ? clamp(window.scrollY / m, 0, 1) : 0})`; };
  window.addEventListener("scroll", () => { if (!barQueued) { barQueued = true; requestAnimationFrame(drawBar); } }, { passive: true });
  drawBar();

  /* ---------- Button ripple on press ---------- */
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".btn");
    if (!b || reduce) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2;
    const dot = document.createElement("span");
    dot.className = "mi-ripple";
    dot.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(dot);
    dot.addEventListener("animationend", () => dot.remove());
  });

  if (!fine || reduce) return; // the rest needs a mouse

  /* ---------- Magnetic buttons ---------- */
  $$(".btn, .menu-toggle, .socials a, .icon-btn, .wa-float").forEach((el) => {
    const pull = el.classList.contains("btn") ? 0.22 : 0.35;
    el.classList.add("mi-mag");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * pull, y = (e.clientY - r.top - r.height / 2) * pull;
      el.style.translate = `${clamp(x, -10, 10)}px ${clamp(y, -8, 8)}px`;
    });
    el.addEventListener("pointerleave", () => { el.style.translate = ""; });
  });

  /* ---------- 3D tilt with a light glare on cards ---------- */
  const tiltSel = ".vcard, .step, .stat, .fw, .sv-feat__media, .faq-item, .ccard, .pmini, .card-lite, .ctile";
  $$(tiltSel).forEach((el) => {
    if (el.closest(".deck, .pflow-track")) return;
    const max = el.matches(".sv-feat__media") ? 4 : el.matches(".faq-item") ? 1.5 : 7;
    const glare = document.createElement("span");
    glare.className = "mi-glare"; glare.setAttribute("aria-hidden", "true");
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.classList.add("mi-tilt"); el.appendChild(glare);
    let raf = 0, px = 0.5, py = 0.5;
    const apply = () => {
      raf = 0;
      el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateY(-3px)`;
      el.style.setProperty("--gx", `${px * 100}%`); el.style.setProperty("--gy", `${py * 100}%`);
    };
    el.addEventListener("pointerenter", () => el.classList.add("is-tilting"));
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      px = clamp((e.clientX - r.left) / r.width, 0, 1); py = clamp((e.clientY - r.top) / r.height, 0, 1);
      if (!raf) raf = requestAnimationFrame(apply);
    });
    el.addEventListener("pointerleave", () => { el.classList.remove("is-tilting"); el.style.transform = ""; });
  });

  /* Glare only (no tilt) on the product cards, which already move in 3D */
  $$(".pfc").forEach((el) => {
    const glare = document.createElement("span");
    glare.className = "mi-glare"; glare.setAttribute("aria-hidden", "true");
    el.appendChild(glare);
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });

  /* ---------- Spotlight that follows the mouse on dark panels ---------- */
  $$("main > section.cta, main > section.section--dark").forEach((sec) => {
    const spot = document.createElement("div");
    spot.className = "mi-spot"; spot.setAttribute("aria-hidden", "true");
    sec.appendChild(spot);
    sec.addEventListener("pointermove", (e) => {
      const r = sec.getBoundingClientRect();
      spot.style.setProperty("--sx", `${e.clientX - r.left}px`);
      spot.style.setProperty("--sy", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- FAQ opens and closes with a smooth height change ---------- */
  $$(".faq-item").forEach((d) => {
    const sum = d.querySelector("summary"), body = sum && sum.nextElementSibling;
    if (!body) return;
    sum.addEventListener("click", (e) => {
      e.preventDefault();
      if (d.dataset.anim) return;
      d.dataset.anim = "1";
      const from = d.offsetHeight;
      const opening = !d.open;
      if (opening) d.open = true;
      const to = opening ? d.offsetHeight : sum.offsetHeight + 2;
      d.style.height = `${from}px`; d.style.overflow = "hidden";
      void d.offsetHeight; // commit the start height so the change can animate
      d.style.transition = "height .45s cubic-bezier(.22,1,.36,1), box-shadow .3s, border-color .3s";
      d.style.height = `${to}px`;
      const done = () => {
        if (!opening) d.open = false;
        d.style.height = d.style.overflow = d.style.transition = "";
        delete d.dataset.anim;
      };
      d.addEventListener("transitionend", function te(ev) { if (ev.propertyName === "height") { d.removeEventListener("transitionend", te); done(); } });
      setTimeout(() => { if (d.dataset.anim) done(); }, 700);
    });
  });
})();
