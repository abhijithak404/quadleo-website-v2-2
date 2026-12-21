/* Quadleo — site behaviour v2 (no dependencies) */
(() => {
  "use strict";
  const root = document.documentElement;
  root.classList.add("js");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Split headings into words / letters ---------- */
  const split = (el) => {
    const mode = el.dataset.split || "words";
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          const parts = mode === "letters" ? Array.from(child.textContent) : child.textContent.split(/(\s+)/);
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement("span");
            s.className = "sw"; s.style.setProperty("--i", i++); s.textContent = part;
            frag.appendChild(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      });
    };
    walk(el);
  };
  $$("[data-split]").forEach(split);

  /* ---------- Reveal on view ---------- */
  const revealEls = $$("[data-reveal], [data-split], [data-inview]");
  if (reduce || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      e.target.dispatchEvent(new CustomEvent("inview"));
      io.unobserve(e.target);
    }), { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));
  }
  const onView = (el, fn) => {
    if (!el) return;
    if (el.classList.contains("is-in")) fn(); else el.addEventListener("inview", fn, { once: true });
  };

  /* ---------- Header hide on scroll ---------- */
  const header = $(".site-header");
  let lastY = window.scrollY, ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      if (header && !document.body.classList.contains("menu-open") && !$(".nav-item.is-open")) header.classList.toggle("is-hidden", y > lastY && y > 240);
      lastY = y; ticking = false;
    });
  }, { passive: true });

  /* ---------- Mega menus ---------- */
  const items = $$(".nav-item[data-mega]");
  const setOpen = (it, open) => { it.classList.toggle("is-open", open); $(".nav-link", it).setAttribute("aria-expanded", String(open)); };
  items.forEach((item) => {
    const trigger = $(".nav-link", item); let t;
    trigger.addEventListener("click", (e) => { e.preventDefault(); const open = !item.classList.contains("is-open"); items.forEach((o) => setOpen(o, false)); setOpen(item, open); });
    if (finePointer) {
      item.addEventListener("mouseenter", () => { clearTimeout(t); items.forEach((o) => o !== item && setOpen(o, false)); setOpen(item, true); });
      item.addEventListener("mouseleave", () => { t = setTimeout(() => setOpen(item, false), 160); });
    }
    item.addEventListener("focusout", (e) => { if (!item.contains(e.relatedTarget)) setOpen(item, false); });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".nav-item[data-mega]")) items.forEach((o) => setOpen(o, false)); });

  /* ---------- Mobile menu ---------- */
  const toggle = $(".menu-toggle"), menu = $("#mobile-menu");
  const toggleMenu = (force) => {
    if (!toggle || !menu) return;
    const open = typeof force === "boolean" ? force : toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open); menu.inert = !open;
    document.body.classList.toggle("menu-open", open);
    root.style.overflow = open ? "hidden" : "";
    if (open) header.classList.remove("is-hidden"); else toggle.focus();
  };
  if (toggle && menu) { menu.inert = true; toggle.addEventListener("click", () => toggleMenu()); $$("a", menu).forEach((a) => a.addEventListener("click", () => toggleMenu(false))); }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openItem = $(".nav-item.is-open");
    if (openItem) { items.forEach((o) => setOpen(o, false)); $(".nav-link", openItem).focus(); }
    if (document.body.classList.contains("menu-open")) toggleMenu(false);
  });

  /* ---------- Hero hub: gentle parallax on pointer ---------- */
  const hub = $(".hub");
  if (hub && finePointer && !reduce) {
    const nodes = $$(".hub-node", hub);
    hub.closest("section").addEventListener("pointermove", (e) => {
      const r = hub.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      nodes.forEach((n, k) => { const depth = 6 + (k % 3) * 5; n.style.transform = `translate(${dx * depth}px, ${dy * depth}px)`; });
    });
  }

  /* ---------- Converge: tiles spread out with scroll ---------- */
  const converge = $(".converge");
  if (converge && !reduce) {
    const tiles = $$(".ctile", converge);
    const update = () => {
      const r = converge.getBoundingClientRect();
      const total = converge.offsetHeight - window.innerHeight;
      const raw = Math.min(1, Math.max(0, -r.top / (total || 1)));
      const p = Math.min(1, raw / 0.6);
      const eased = 1 - Math.pow(1 - p, 3);
      const drift = Math.max(0, raw - 0.6) / 0.4;
      tiles.forEach((t, k) => { t.style.setProperty("--p", eased.toFixed(4)); t.style.setProperty("--drift", `${(-drift * (30 + (k % 4) * 22)).toFixed(1)}px`); });
    };
    window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Bento: toast stack ---------- */
  $$("[data-toasts]").forEach((stack) => {
    const toasts = $$(".toast", stack);
    const layout = (start) => toasts.forEach((t, k) => { const o = (k - start + toasts.length) % toasts.length; t.style.setProperty("--o", Math.min(o, 3)); t.classList.remove("is-out"); t.style.visibility = o > 2 ? "hidden" : ""; });
    let i = 0; layout(0);
    if (reduce) return;
    onView(stack, () => setInterval(() => {
      if (document.hidden) return;
      const cur = toasts[i]; cur.classList.add("is-out");
      setTimeout(() => { i = (i + 1) % toasts.length; layout(i); }, 450);
    }, 2800));
  });

  /* ---------- Bento: deploy pipeline ---------- */
  $$("[data-pipeline]").forEach((pl) => {
    const stages = $$(".stage", pl); let k = 0;
    const draw = () => stages.forEach((s, n) => {
      s.classList.toggle("is-done", n < k); s.classList.toggle("is-run", n === k);
      const em = $("em", s); if (em) em.textContent = n < k ? em.dataset.done : n === k ? "running…" : "queued";
      const ic = $(".si i", s); if (ic) ic.className = n < k ? "fa-solid fa-check" : n === k ? "fa-solid fa-circle-notch" : ic.dataset.icon;
    });
    stages.forEach((s) => { const ic = $(".si i", s); if (ic) ic.dataset.icon = ic.className; });
    if (reduce) { k = stages.length; draw(); return; }
    draw();
    onView(pl, () => setInterval(() => { if (document.hidden) return; k = (k + 1) % (stages.length + 1); draw(); }, 1300));
  });

  /* ---------- Counters ---------- */
  $$("[data-count]").forEach((el) => {
    const target = +el.dataset.count;
    const run = () => {
      if (reduce) { el.textContent = target; return; }
      const t0 = performance.now(), dur = 1600;
      const step = (now) => { const p = Math.min(1, (now - t0) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const host = el.closest("[data-inview]") || el;
    if (!host.hasAttribute("data-inview")) { host.setAttribute("data-inview", ""); }
    if (reduce || !("IntersectionObserver" in window)) run();
    else { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: .5 }); io.observe(el); }
  });

  /* ---------- Fan carousel ---------- */
  $$("[data-fan]").forEach((fan) => {
    const itemsF = $$(".fan-item", fan);
    const cap = $(".fan-caption", fan.parentElement);
    const dots = $(".fan-dots", fan.parentElement);
    const n = itemsF.length; let i = 0, timer = null, paused = false;
    const pauseBtn = $("[data-fan-pause]", fan.parentElement);
    if (dots) itemsF.forEach((it, k) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", `Show ${it.dataset.name}`); b.addEventListener("click", () => go(k, true)); dots.appendChild(b); });
    const render = () => {
      itemsF.forEach((it, k) => {
        let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
        it.style.setProperty("--o", o); it.style.setProperty("--ao", Math.abs(o));
        it.classList.toggle("is-active", o === 0); it.classList.toggle("is-far", Math.abs(o) > 2);
        it.setAttribute("aria-pressed", String(o === 0)); it.tabIndex = Math.abs(o) > 2 ? -1 : 0;
      });
      if (dots) $$("button", dots).forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
      if (cap) {
        cap.classList.add("is-swapping");
        setTimeout(() => {
          const it = itemsF[i];
          $("h3", cap).textContent = it.dataset.name; $("p", cap).textContent = it.dataset.desc;
          const a = $("a", cap); if (a) { if (it.dataset.href) { a.href = it.dataset.href; a.hidden = false; $("span", a).textContent = it.dataset.cta || "Learn more"; } else a.hidden = true; }
          cap.classList.remove("is-swapping");
        }, reduce ? 0 : 280);
      }
    };
    const go = (k, user) => { i = (k + n) % n; render(); if (user) restart(); };
    const restart = () => { clearInterval(timer); if (!paused && !reduce) timer = setInterval(() => { if (!document.hidden) go(i + 1); }, 3200); };
    itemsF.forEach((it, k) => it.addEventListener("click", () => go(k, true)));
    $("[data-fan-prev]", fan.parentElement)?.addEventListener("click", () => go(i - 1, true));
    $("[data-fan-next]", fan.parentElement)?.addEventListener("click", () => go(i + 1, true));
    fan.addEventListener("mouseenter", () => clearInterval(timer));
    fan.addEventListener("mouseleave", restart);
    fan.addEventListener("focusin", () => clearInterval(timer));
    if (pauseBtn) {
      if (reduce) pauseBtn.hidden = true;
      pauseBtn.addEventListener("click", () => {
        paused = !paused; pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.setAttribute("aria-label", paused ? "Play carousel" : "Pause carousel");
        $("i", pauseBtn).className = paused ? "fa-solid fa-play" : "fa-solid fa-pause";
        paused ? clearInterval(timer) : restart();
      });
    }
    render(); restart();
  });

  /* ---------- Letters: envelope → deck ---------- */
  $$("[data-letters]").forEach((wrap) => {
    const cards = $$(".letter", wrap); const n = cards.length; let i = 0;
    const render = () => cards.forEach((c, k) => {
      let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      c.style.setProperty("--o", o); c.style.setProperty("--ao", Math.abs(o));
      c.classList.toggle("is-active", o === 0); c.classList.toggle("is-far", Math.abs(o) > 1);
      c.setAttribute("aria-hidden", String(o !== 0));
      c.style.zIndex = 10 - Math.abs(o);
    });
    render();
    const open = () => wrap.classList.add("is-open");
    open();
    const ctr = wrap.nextElementSibling;
    const go = (d) => { i = (i + d + n) % n; render(); };
    // Auto-advance every 5s while on screen; pause on hover/focus, restart after a manual click
    let timer = null, visible = false, held = false;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); if (!reduce && visible && !held && !document.hidden) timer = setInterval(() => go(1), 5000); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { threshold: 0.3 }).observe(wrap);
    const hold = (v) => () => { held = v; start(); };
    [wrap, ctr].forEach((el) => {
      if (!el) return;
      el.addEventListener("mouseenter", hold(true)); el.addEventListener("mouseleave", hold(false));
      el.addEventListener("focusin", hold(true)); el.addEventListener("focusout", hold(false));
    });
    document.addEventListener("visibilitychange", start);
    if (ctr) {
      $("[data-prev]", ctr)?.addEventListener("click", () => { open(); go(-1); start(); });
      $("[data-next]", ctr)?.addEventListener("click", () => { open(); go(1); start(); });
    }
  });

  /* ---------- Marquee pause ---------- */
  $$("[data-marquee-pause]").forEach((btn) => {
    const m = document.getElementById(btn.getAttribute("aria-controls"));
    if (reduce) { btn.hidden = true; return; }
    btn.addEventListener("click", () => {
      const p = m.classList.toggle("is-paused");
      btn.setAttribute("aria-pressed", String(p));
      btn.setAttribute("aria-label", p ? "Play logo scroll" : "Pause logo scroll");
      $("i", btn).className = p ? "fa-solid fa-play" : "fa-solid fa-pause";
    });
  });

  /* ---------- Hero deck: settle after reveal, then on scroll fold into a stack that travels down into the products section ---------- */
  const deck = $(".deck");
  const storyEl = $("[data-story]");
  const storyCards = $("[data-story-cards]");
  const wide = () => window.innerWidth >= 1000 && !reduce;
  let clones = [];
  if (deck) {
    const slots = $$(".dslot", deck);
    onView(deck, () => setTimeout(() => deck.classList.add("is-settled"), reduce ? 0 : 2200));
    if (storyCards) {
      slots.forEach((sl) => {
        const w = document.createElement("div");
        w.className = "scard2";
        w.appendChild($(".dcard", sl).cloneNode(true));
        storyCards.appendChild(w);
      });
      clones = $$(".scard2", storyCards);
    }
    let base = [], endY = 1;
    const measure = () => {
      slots.forEach((sl) => (sl.style.transform = "none"));
      base = slots.map((sl) => { const r = sl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + window.scrollY, n: +getComputedStyle(sl).getPropertyValue("--n") }; });
      if (storyCards) storyCards.style.setProperty("--cw", slots[0].offsetWidth + "px");
      endY = storyEl ? storyEl.getBoundingClientRect().top + window.scrollY : deck.closest("section").offsetHeight * 0.6;
    };
    const update = () => {
      if (!wide()) { slots.forEach((sl) => (sl.style.transform = "")); deck.style.visibility = ""; return; }
      const s = window.scrollY;
      const t = Math.min(1, Math.max(0, s / endY));
      const e = t * t * (3 - 2 * t);
      const H = window.innerHeight, VW = document.documentElement.clientWidth;
      slots.forEach((sl, i) => {
        const b = base[i]; if (!b) return;
        const tx = VW / 2 + (i * 18 - 36), ty = H / 2 + (-0.12 * H + i * 12);
        const fx = tx - b.x, fy = ty - (b.y - endY) - b.n * b.n * 8;
        const r = (4 - b.n * 6) * e;
        const sg = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
        const ez = (v) => v * v * (3 - 2 * v);
        const ex = ez(sg(t, 0, 0.4)), back = ez(sg(t, 0.6, 1)), ey = ez(sg(t, 0.15, 1));
        const side = VW * 0.4 * (ex - back);
        sl.style.transform = `translate(${(fx * ey + side).toFixed(1)}px, ${(fy * ey).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(1 - 0.2 * e).toFixed(3)})`;
      });
      deck.style.visibility = storyEl && s >= endY - 1 ? "hidden" : "";
    };
    measure(); update();
    window.addEventListener("resize", () => { measure(); update(); });
    window.addEventListener("load", () => { measure(); update(); });
    window.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  }

  /* ---------- Products story: words light up over a stack (like the hero's), stack → staircase → drops into the grid ---------- */
  const story = $("[data-story]");
  if (story) {
    const text = $("[data-story-text]", story);
    const parts = text.textContent.split(/(\s+)/);
    text.textContent = "";
    parts.forEach((p) => { if (/^\s+$/.test(p)) text.appendChild(document.createTextNode(p)); else if (p) { const sp = document.createElement("span"); sp.className = "w"; sp.textContent = p; text.appendChild(sp); } });
    const words = $$(".w", text);
    const cards = clones;
    const mq = window.matchMedia("(max-width: 900px)");
    const lerp = (a, b, t) => a + (b - a) * t;
    const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    const ease = (t) => t * t * (3 - 2 * t);
    const run = () => {
      if (mq.matches || reduce) return;
      const r = story.getBoundingClientRect();
      const total = story.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      const W = Math.min(story.clientWidth - 64, 1240), H = window.innerHeight;
      const lit = Math.round(seg(p, 0.02, 0.32) * words.length);
      words.forEach((w, i) => w.classList.toggle("is-on", i < lit));
      story.style.setProperty("--txt", (1 - seg(p, 0.34, 0.44)).toFixed(3));
      story.style.setProperty("--tag", (seg(p, 0.42, 0.52) * (1 - seg(p, 0.66, 0.74))).toFixed(3));
      story.style.setProperty("--head", seg(p, 0.74, 0.9).toFixed(3));
      const a = ease(seg(p, 0.32, 0.58)), b = ease(seg(p, 0.64, 0.86));
      cards.forEach((c, i) => {
        // start: the hero's collapsed diagonal stack
        const s0 = { x: i * 18 - 36, y: -0.12 * H + i * 12, r: 4, s: 0.8, o: 1 };
        // middle: staircase across the screen
        const s1 = { x: (-0.38 + i * 0.19) * W, y: (-0.18 + i * 0.09) * H, r: -2 + i, s: 0.9, o: 1 };
        // end: gather into a stack and drop towards the grid below
        const s2 = { x: -40 + i * 18, y: 0.62 * H + i * 10, r: 4, s: 0.7, o: 0 };
        const m = { x: lerp(s0.x, s1.x, a), y: lerp(s0.y, s1.y, a), r: lerp(s0.r, s1.r, a), s: lerp(s0.s, s1.s, a) };
        const f = { x: lerp(m.x, s2.x, b), y: lerp(m.y, s2.y, b), r: lerp(m.r, s2.r, b), s: lerp(m.s, s2.s, b), o: lerp(1, s2.o, b) };
        c.style.transform = `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px) rotate(${f.r.toFixed(2)}deg) scale(${f.s.toFixed(3)})`;
        c.style.opacity = (r.top <= 0.5 ? f.o : 0).toFixed(3);
        c.style.zIndex = a > 0.5 ? i + 1 : 10 - (i - 2) * (i - 2);
      });
    };
    window.addEventListener("scroll", () => requestAnimationFrame(run), { passive: true });
    window.addEventListener("resize", run);
    run();
  }

  /* ---------- Dock magnification ---------- */
  $$("[data-dock]").forEach((dock) => {
    if (!finePointer || reduce) return;
    const items = $$(".dock-item", dock);
    dock.addEventListener("pointermove", (e) => {
      items.forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = Math.abs(e.clientX - (r.left + r.width / 2));
        it.style.setProperty("--s", (1 + Math.max(0, 1 - d / 140) * 0.45).toFixed(3));
      });
    });
    dock.addEventListener("pointerleave", () => items.forEach((it) => it.style.setProperty("--s", 1)));
  });

  /* ---------- Band pause ---------- */
  $$("[data-band-pause]").forEach((btn) => {
    const band = btn.closest(".band");
    if (reduce) { btn.hidden = true; return; }
    btn.addEventListener("click", () => {
      const p = band.classList.toggle("is-paused");
      btn.setAttribute("aria-pressed", String(p));
      btn.setAttribute("aria-label", p ? "Play scrolling text" : "Pause scrolling text");
      $("i", btn).className = p ? "fa-solid fa-play" : "fa-solid fa-pause";
    });
  });

  /* ---------- About: chapters ---------- */
  const chapters = $$("[data-chapter]");
  if (chapters.length && "IntersectionObserver" in window) {
    const marks = $$(".chapter-progress span");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const k = chapters.indexOf(e.target);
      chapters.forEach((c, j) => c.classList.toggle("is-on", j === k));
      marks.forEach((m, j) => m.classList.toggle("is-on", j === k));
    }), { rootMargin: "-45% 0px -45% 0px" });
    chapters.forEach((c) => io.observe(c));
  }

  /* ---------- Contact form ---------- */
  const form = $("#contact-form");
  if (form) {
    const status = $(".form-status", form);
    const rules = {
      first_name: (v) => v.trim() ? "" : "Enter your first name.",
      last_name: (v) => v.trim() ? "" : "Enter your last name.",
      form_phone: (v) => /^[+\d][\d\s()-]{6,}$/.test(v.trim()) ? "" : "Enter a phone number we can call.",
      form_email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Enter an email address like name@company.com.",
      form_message: (v) => v.trim().length >= 10 ? "" : "Tell us a little about the project (at least 10 characters).",
      form_captcha: (v) => v.trim() ? "" : "Type the security code shown in the image.",
    };
    const check = (input) => {
      const rule = rules[input.name]; if (!rule) return true;
      const msg = rule(input.value), field = input.closest(".field"), err = $(".field-error", field);
      field.classList.toggle("has-error", !!msg); input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) err.textContent = msg; return !msg;
    };
    $$("input, textarea", form).forEach((el) => {
      el.addEventListener("blur", () => el.value && check(el));
      el.addEventListener("input", () => el.closest(".field")?.classList.contains("has-error") && check(el));
    });
    const captchaImg = $("[data-captcha]", form);
    const refreshCaptcha = () => { if (captchaImg) captchaImg.src = captchaImg.src.split("?")[0] + "?" + Date.now(); };
    $("[data-captcha-refresh]", form)?.addEventListener("click", refreshCaptcha);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status"; status.textContent = "";
      const invalid = $$("input, textarea", form).filter((el) => !check(el));
      if (invalid.length) { invalid[0].focus(); return; }
      const btn = $("button[type=submit]", form), label = btn.innerHTML;
      btn.classList.add("is-loading"); btn.textContent = "Sending…";
      try {
        const data = new FormData(form);
        const services = data.getAll("service");
        if (services.length) data.set("form_message", `[Interested in: ${services.join(", ")}]\n\n` + data.get("form_message"));
        const res = await fetch(form.action, { method: "POST", body: data, headers: { "X-Requested-With": "XMLHttpRequest" } });
        const body = await res.text(); let ok = res.ok;
        try { const j = JSON.parse(body); if (j.status !== undefined) ok = j.status === "true" || j.status === true || j.status === "success"; } catch (_) {}
        if (!ok) throw new Error("send failed");
        status.className = "form-status is-ok";
        status.textContent = "Thanks — your message reached us. We reply within one working day.";
        form.reset(); refreshCaptcha();
      } catch (err) {
        status.className = "form-status is-err";
        status.innerHTML = 'We couldn’t send your message just now. Please email <a class="link" href="mailto:info@quadleo.com">info@quadleo.com</a> or call +91 70127 33393.';
      } finally { btn.classList.remove("is-loading"); btn.innerHTML = label; }
    });
  }

  /* ---------- Services: alternating feature rows play in as they enter ---------- */
  const svFeats = $$("[data-feat]");
  if (svFeats.length) {
    if (reduce || !("IntersectionObserver" in window)) svFeats.forEach((f) => f.classList.add("in"));
    else {
      document.documentElement.classList.add("sv-ready");
      const svIO = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); svIO.unobserve(e.target); }
      }), { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
      svFeats.forEach((f) => svIO.observe(f));
    }
    // stacked cards: the card underneath shrinks and fades back as the next one slides over it
    const stackOn = () => window.matchMedia("(min-width: 901px) and (min-height: 640px)").matches && !reduce;
    let svQueued = false;
    const svDraw = () => {
      svQueued = false;
      const on = stackOn();
      svFeats.forEach((f, i) => {
        const next = svFeats[i + 1];
        if (!on || !next) { f.style.transform = f.style.opacity = ""; return; }
        const top = parseFloat(getComputedStyle(f).top) || 0;
        const q = Math.min(1, Math.max(0, 1 - (next.getBoundingClientRect().top - top) / f.offsetHeight));
        f.style.transform = q > 0 ? `scale(${(1 - q * 0.06).toFixed(4)})` : "";
        f.style.opacity = q > 0 ? (1 - q * 0.4).toFixed(3) : "";
      });
    };
    const svQueue = () => { if (!svQueued) { svQueued = true; requestAnimationFrame(svDraw); } };
    window.addEventListener("scroll", svQueue, { passive: true });
    window.addEventListener("resize", svQueue);
    svDraw();
  }

  /* ---------- Home services: side pager for the stacked cards ---------- */
  const svpList = $(".sv-feats");
  const svpCards = svpList ? $$("[data-feat]", svpList) : [];
  if (svpCards.length > 1) {
    const names = { ai: "AI & automation", launch: "Startup Launchpad", web: "Websites", shop: "Ecommerce",
      app: "Software & apps", cloud: "Cloud & DevOps", grow: "SEO & marketing", brand: "Branding" };
    const pad = (n) => String(n).padStart(2, "0");
    const nav = document.createElement("nav");
    nav.className = "svp";
    nav.setAttribute("aria-label", "Services");
    const count = document.createElement("div");
    count.className = "svp-count";
    count.setAttribute("aria-hidden", "true");
    const roll = document.createElement("span");
    roll.className = "svp-roll";
    svpCards.forEach((_, i) => { const b = document.createElement("b"); b.textContent = pad(i + 1); roll.appendChild(b); });
    const of = document.createElement("i");
    of.textContent = "/" + pad(svpCards.length);
    count.append(roll, of);
    const list = document.createElement("ol");
    list.className = "svp-list";
    const dots = svpCards.map((c, i) => {
      const h = $("h3", c);
      const label = names[c.dataset.svc] || (h ? h.textContent.trim() : "Service " + (i + 1));
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "svp-dot";
      btn.setAttribute("aria-label", label);
      const tip = document.createElement("span");
      tip.className = "svp-tip";
      tip.setAttribute("aria-hidden", "true");
      tip.textContent = label;
      btn.appendChild(tip);
      li.appendChild(btn);
      list.appendChild(li);
      btn.addEventListener("click", () => {
        // a pinned card reports its sticky spot, so work out its place from the cards before it
        const gap = parseFloat(getComputedStyle(svpList).rowGap) || 0;
        let y = svpList.getBoundingClientRect().top + window.scrollY;
        for (let j = 0; j < i; j++) y += svpCards[j].offsetHeight + gap;
        const top = parseFloat(getComputedStyle(svpCards[i]).top) || 96;
        window.scrollTo({ top: y - top, behavior: "smooth" });
      });
      return btn;
    });
    const bar = document.createElement("div");
    bar.className = "svp-bar";
    bar.setAttribute("aria-hidden", "true");
    bar.appendChild(document.createElement("span"));
    nav.append(count, list, bar);
    document.body.appendChild(nav);

    const svpOn = () => window.matchMedia("(min-width: 1100px) and (min-height: 640px)").matches && !reduce;
    let cur = -1;
    let svpQ = false;
    const svpDraw = () => {
      svpQ = false;
      // only when the pager fits in the margin beside the cards
      const room = window.innerWidth - svpList.getBoundingClientRect().right;
      if (!svpOn() || room < nav.offsetWidth + (parseFloat(getComputedStyle(nav).right) || 0) + 10) { nav.classList.remove("is-on"); return; }
      const vh = window.innerHeight;
      const box = svpList.getBoundingClientRect();
      nav.classList.toggle("is-on", box.top < vh * 0.55 && box.bottom > vh * 0.6);
      let i = 0;
      svpCards.forEach((c, k) => { if (c.getBoundingClientRect().top < vh * 0.5) i = k; });
      const first = svpCards[0].getBoundingClientRect().top;
      const last = svpCards[svpCards.length - 1].getBoundingClientRect().top;
      const done = Math.min(1, Math.max(0, (vh * 0.5 - first) / ((last - first) || 1)));
      nav.style.setProperty("--p", done.toFixed(4));
      if (i !== cur) {
        cur = i;
        nav.style.setProperty("--i", i);
        dots.forEach((d, k) => {
          d.classList.toggle("is-active", k === i);
          d.classList.toggle("is-past", k < i);
          if (k === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current");
        });
        nav.classList.remove("is-flash");
        void nav.offsetWidth;
        nav.classList.add("is-flash");
      }
    };
    const svpQueue = () => { if (!svpQ) { svpQ = true; requestAnimationFrame(svpDraw); } };
    window.addEventListener("scroll", svpQueue, { passive: true });
    window.addEventListener("resize", svpQueue);
    svpDraw();
  }

  /* ---------- Home products: pinned 3D card row ---------- */
  const pfSec = $("[data-pflow]");
  if (pfSec) {
    const pfTrack = $("[data-pflow-track]", pfSec), pfBar = $("[data-pflow-bar]", pfSec);
    const pfCards = $$(".pfc", pfSec);
    const pfOn = () => window.innerWidth >= 1000 && !reduce;
    const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    let pfQueued = false;
    const pfDraw = () => {
      pfQueued = false;
      if (!pfOn()) { pfTrack.style.transform = ""; pfCards.forEach((c) => { c.style.transform = c.style.opacity = c.style.zIndex = ""; }); return; }
      const vw = window.innerWidth, vh = window.innerHeight, r = pfSec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = cl(-r.top / (r.height - vh));
      const tx = -p * (pfTrack.scrollWidth - vw);
      pfTrack.style.transform = `translate3d(${tx}px,0,0)`;
      if (pfBar) pfBar.style.transform = `scaleX(${p})`;
      pfCards.forEach((c) => {
        const d = cl((c.offsetLeft + c.offsetWidth / 2 + tx - vw / 2) / (vw / 2), -1.6, 1.6), ad = Math.abs(d);
        c.style.transform = `translateZ(${-ad * 220}px) rotateY(${-d * 38}deg) translateY(${ad * 18}px)`;
        c.style.opacity = cl(1.25 - ad * 0.5, 0.35, 1).toFixed(3);
        c.style.zIndex = 10 - Math.round(ad * 5);
      });
    };
    const pfQueue = () => { if (!pfQueued) { pfQueued = true; requestAnimationFrame(pfDraw); } };
    window.addEventListener("scroll", pfQueue, { passive: true });
    window.addEventListener("resize", pfQueue);
    pfDraw();
  }
})();

/* Technology section: logos gather around the big word as you scroll */
(() => {
  const tech = document.querySelector("[data-tech]");
  if (!tech || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let raf = 0;
  const update = () => {
    raf = 0;
    const r = tech.getBoundingClientRect(), vh = window.innerHeight;
    const tp = clamp((-r.top / Math.max(1, tech.offsetHeight - vh)) * 1.25 + 0.05);
    tech.style.setProperty("--tp", easeOut(tp).toFixed(4));
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req);
  update();
})();
