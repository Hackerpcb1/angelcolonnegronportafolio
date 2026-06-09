/* ============================================================
   main.js — Lógica de la página principal
   ============================================================ */

(() => {
  const cfg = DB.getConfig();
  const html = document.documentElement;
  let lang = localStorage.getItem("aacn_lang") || cfg.defaultLang || "es";
  let theme = localStorage.getItem("aacn_theme") || cfg.defaultTheme || "dark";

  /* ---------- Color de acento personalizado desde el panel ---------- */
  if (cfg.primaryColor) html.style.setProperty("--accent", cfg.primaryColor);

  /* ---------- MODO MANTENIMIENTO ---------- */
  if (cfg.maintenance) {
    document.getElementById("maintenance").classList.add("show");
  }

  /* =====================================================
     IDIOMA
  ===================================================== */
  function applyLang() {
    html.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      el.textContent = t(el.dataset.i18n, lang);
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(el => {
      el.placeholder = t(el.dataset.i18nPh, lang);
    });
    document.querySelectorAll("[data-i18n-title]").forEach(el => {
      el.title = t(el.dataset.i18nTitle, lang);
    });
    // textos que vienen de configuración (editables desde el panel)
    document.getElementById("hero-desc").textContent = lang === "en" ? cfg.heroDesc_en : cfg.heroDesc_es;
    document.getElementById("about-p1").textContent = lang === "en" ? cfg.aboutText_en : cfg.aboutText_es;
    document.getElementById("contact-msg").textContent = lang === "en" ? cfg.contactText_en : cfg.contactText_es;
    // re-render de bloques dependientes del idioma
    renderServices(); renderProjects(currentFilter); renderReviews(); renderFAQ();
    fillRequestServiceSelect();
    resetChat();
  }

  function setLang(l) {
    console.log('[i18n] setLang called with', l);
    lang = l;
    try {
      localStorage.setItem("aacn_lang", l);
    } catch (err) {
      console.error('[i18n] could not persist aacn_lang to localStorage:', err && err.message ? err.message : err);
      // fallback: continue without persistence so UI still updates
    }
    applyLang();
  }

  document.getElementById("lang-toggle").addEventListener("click", () => setLang(lang === "es" ? "en" : "es"));

  // Delegated handler: maneja cualquier clic en elementos con `data-set-lang`
  document.addEventListener("click", (e) => {
    const btn = e.target.closest && e.target.closest('[data-set-lang]');
    if (!btn) return;
    const val = btn.dataset.setLang;
    console.log('[i18n] click detected on', btn, 'value=', val);
    if (!val) return;
    setLang(val);
    const popup = document.getElementById("lang-popup");
    popup && popup.classList.remove("show");
    // cerrar menú móvil si estaba abierto
    if (mobileMenu) { mobileMenu.classList.remove("open"); mobileMenu.setAttribute("aria-hidden", "true"); }
    if (hamburger) hamburger.classList.remove("open");
  });

  // Refuerzo: añadir listeners directos a botones `.lang-opt` por si acaso
  document.querySelectorAll('.lang-opt').forEach(b => {
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      const v = b.dataset.setLang;
      console.log('[i18n] direct lang-opt click', v, b);
      if (!v) return;
      setLang(v);
      const popup = document.getElementById('lang-popup');
      popup && popup.classList.remove('show');
      if (mobileMenu) { mobileMenu.classList.remove('open'); mobileMenu.setAttribute('aria-hidden', 'true'); }
      if (hamburger) hamburger.classList.remove('open');
    });
  });

  /* Popup de idioma: solo la primera visita */
  if (!localStorage.getItem("aacn_lang")) {
    setTimeout(() => document.getElementById("lang-popup").classList.add("show"), 600);
  }

  /* =====================================================
     TEMA CLARO / OSCURO
  ===================================================== */
  function applyTheme() {
    html.dataset.theme = theme;
    document.getElementById("theme-toggle").textContent = theme === "dark" ? "🌙" : "☀️";
  }
  document.getElementById("theme-toggle").addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("aacn_theme", theme);
    applyTheme();
  });
  applyTheme();

  /* =====================================================
     NAVBAR (scroll, hamburger, progreso)
  ===================================================== */
  const navbar = document.getElementById("navbar");
  const navLinks = document.getElementById("nav-links");
  const hamburger = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileClose = document.getElementById("mobile-close");
  const progress = document.getElementById("scroll-progress");
  const toTop = document.getElementById("to-top");

  hamburger.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    hamburger.classList.toggle("open", open);
    mobileMenu.setAttribute("aria-hidden", !open);
  });

  // cerrar desde el botón de cierre
  mobileClose && mobileClose.addEventListener("click", () => {
    mobileMenu.classList.remove("open"); hamburger.classList.remove("open"); mobileMenu.setAttribute("aria-hidden", "true");
  });

  // cerrar al pulsar cualquier enlace dentro del menú o en la navegación principal
  navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    hamburger.classList.remove("open"); navLinks.classList.remove("open"); mobileMenu.classList.remove("open"); mobileMenu.setAttribute("aria-hidden", "true");
  }));
  document.querySelectorAll("#mobile-menu a, #mobile-menu .lang-opt").forEach(a => a.addEventListener("click", () => {
    mobileMenu.classList.remove("open"); hamburger.classList.remove("open"); mobileMenu.setAttribute("aria-hidden", "true");
  }));

  function onScroll() {
    const y = window.scrollY;
    navbar.classList.toggle("scrolled", y > 30);
    toTop.classList.toggle("show", y > 500);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  /* =====================================================
     REVEAL AL HACER SCROLL + CONTADORES
  ===================================================== */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        if (e.target.classList.contains("count")) animateCount(e.target);
        e.target.querySelectorAll && e.target.querySelectorAll(".bar i").forEach(setBar);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.18 });

  function observeReveals() {
    document.querySelectorAll(".reveal:not(.in), .count").forEach(el => io.observe(el));
  }

  function setBar(bar) { bar.style.width = (bar.dataset.pct || 0) + "%"; }

  function animateCount(el) {
    const target = parseFloat(el.dataset.target) || 0;
    const dec = parseInt(el.dataset.dec) || 0;
    const suffix = el.dataset.suffix || "";
    let start = 0; const dur = 1400; const t0 = performance.now();
    function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      const val = (target * (1 - Math.pow(1 - p, 3)));
      el.textContent = (dec ? val.toFixed(dec) : Math.round(val)) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* =====================================================
     HERO: TEXTO DINÁMICO (typewriter)
  ===================================================== */
  const typedEl = document.getElementById("typed");
  let tIdx = 0, cIdx = 0, deleting = false;
  function typeLoop() {
    const phrases = ["type_1", "type_2", "type_3", "type_4"].map(k => t(k, lang));
    const word = phrases[tIdx % phrases.length];
    typedEl.textContent = word.slice(0, cIdx);
    if (!deleting && cIdx < word.length) { cIdx++; setTimeout(typeLoop, 70); }
    else if (!deleting) { deleting = true; setTimeout(typeLoop, 1600); }
    else if (cIdx > 0) { cIdx--; setTimeout(typeLoop, 35); }
    else { deleting = false; tIdx++; setTimeout(typeLoop, 300); }
  }

  /* =====================================================
     CONTENIDO ESTÁTICO CON i18n (skills, proceso, ventajas)
  ===================================================== */
  const SKILLS_A = [
    { name: "HTML", pct: 95 }, { name: "CSS", pct: 92 }, { name: "JavaScript", pct: 85 },
    { name: "Responsive Design", pct: 90 }, { name: "UI / UX", pct: 80 },
  ];
  const SKILLS_B = [
    { name: "Soporte Técnico", pct: 90 }, { name: "Reparación de Computadoras", pct: 88 },
    { name: "Organización de Sistemas", pct: 85 }, { name: "Administración de páginas", pct: 87 },
    { name: "Automatización", pct: 75 },
  ];
  function renderSkills() {
    const tpl = s => `<div class="skill"><div class="skill-top"><span>${s.name}</span><span>${s.pct}%</span></div>
      <div class="bar"><i data-pct="${s.pct}"></i></div></div>`;
    document.getElementById("skills-col-a").innerHTML = SKILLS_A.map(tpl).join("");
    document.getElementById("skills-col-b").innerHTML = SKILLS_B.map(tpl).join("");
  }

  function renderProcess() {
    const steps = [1, 2, 3, 4, 5];
    document.getElementById("process-grid").innerHTML = steps.map(n => `
      <div class="card reveal d${(n - 1) % 4}">
        <span class="ico" style="font-family:var(--font-mono);color:var(--accent-2)">0${n}</span>
        <h3>${t("proc_" + n + "_t", lang)}</h3>
        <p>${t("proc_" + n + "_d", lang)}</p>
      </div>`).join("");
  }

  function renderWhy() {
    const icons = ["✅", "📂", "⭐", "🎨", "💬", "🎯"];
    document.getElementById("why-grid").innerHTML = [1, 2, 3, 4, 5, 6].map(n => `
      <div class="card reveal d${(n - 1) % 3}">
        <span class="ico">${icons[n - 1]}</span>
        <h3>${t("why_" + n + "_t", lang)}</h3>
        <p>${t("why_" + n + "_d", lang)}</p>
      </div>`).join("");
  }

  /* =====================================================
     SERVICIOS (desde DB)
  ===================================================== */
  function renderServices() {
    const list = DB.getActiveServices();
    document.getElementById("services-grid").innerHTML = list.map(s => `
      <div class="card reveal">
        <span class="ico">${s.icon || "🔧"}</span>
        <h3>${lang === "en" ? s.name_en : s.name_es}</h3>
        <p>${lang === "en" ? s.desc_en : s.desc_es}</p>
        <a href="#request" class="btn btn-ghost" style="margin-top:16px" data-svc="${(lang === "en" ? s.name_en : s.name_es)}">${t("svc_request", lang)}</a>
      </div>`).join("");
    // al hacer clic en "Solicitar" preselecciona el servicio
    document.querySelectorAll("[data-svc]").forEach(b => b.addEventListener("click", () => {
      const sel = document.getElementById("req-service");
      [...sel.options].forEach(o => { if (o.value === b.dataset.svc) sel.value = b.dataset.svc; });
    }));
    observeReveals();
  }

  function fillRequestServiceSelect() {
    const sel = document.getElementById("req-service");
    if (!sel) return;
    const list = DB.getActiveServices();
    sel.innerHTML = `<option value="">${t("f_select", lang)}</option>` +
      list.map(s => { const n = lang === "en" ? s.name_en : s.name_es; return `<option value="${n}">${n}</option>`; }).join("");
  }

  /* =====================================================
     PROYECTOS (desde DB) + FILTROS
  ===================================================== */
  let currentFilter = "all";
  const catLabel = c => ({ school: "filter_school", system: "filter_system", event: "filter_event", service: "filter_service", inst: "filter_inst" }[c] || "filter_all");

  function renderProjects(filter) {
    currentFilter = filter || "all";
    let list = DB.getActiveProjects();
    if (currentFilter !== "all") list = list.filter(p => p.cat === currentFilter);
    document.getElementById("projects-grid").innerHTML = list.map(p => {
      const initials = p.name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
      const thumb = p.img ? `<img src="${p.img}" alt="${p.name}">` : `<span>${initials}<br><small style="font-size:.7rem;opacity:.7">${p.name}</small></span>`;
      return `<div class="card project reveal">
        <div class="thumb">${thumb}</div>
        <div class="project-body">
          <span class="cat-badge">// ${t(catLabel(p.cat), lang)}</span>
          <span class="status">● ${t("proj_active", lang)}</span>
          <h3>${p.name}</h3>
          <p>${lang === "en" ? p.desc_en : p.desc_es}</p>
          <a href="${p.url}" target="_blank" rel="noopener" class="btn btn-primary">${t("proj_view", lang)} ↗</a>
        </div>
      </div>`;
    }).join("") || `<p class="muted">—</p>`;
    observeReveals();
  }

  document.querySelectorAll("#project-filters .filter-btn").forEach(btn =>
    btn.addEventListener("click", () => {
      document.querySelectorAll("#project-filters .filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderProjects(btn.dataset.filter);
    }));

  /* =====================================================
     RESEÑAS (solo aprobadas en la página)
  ===================================================== */
  function renderReviews() {
    const list = DB.getApprovedReviews();
    const grid = document.getElementById("reviews-grid");
    if (!list.length) { grid.innerHTML = `<p class="muted" style="grid-column:1/-1;text-align:center">${t("rev_empty", lang)}</p>`; return; }
    grid.innerHTML = list.map(r => {
      const initials = (r.name || "?").slice(0, 1).toUpperCase();
      const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
      // r.name / r.comment ya vienen sanitizados desde DB.clean
      return `<div class="card review reveal">
        <div class="head"><div class="avatar">${initials}</div><div><div class="name">${r.name}</div><div class="svc">${r.service}</div></div></div>
        <div class="rate">${stars}</div>
        <p>${r.comment}</p>
        <div class="date">${r.date}</div>
      </div>`;
    }).join("");
    observeReveals();
  }

  /* =====================================================
     FAQ (acordeón)
  ===================================================== */
  function renderFAQ() {
    const items = [1, 2, 3, 4, 5, 6, 7];
    document.getElementById("faq-list").innerHTML = items.map(n => `
      <div class="faq-item">
        <button class="faq-q">${t("faq_q" + n, lang)}<span class="plus">+</span></button>
        <div class="faq-a"><p>${t("faq_a" + n, lang)}</p></div>
      </div>`).join("");
    document.querySelectorAll(".faq-q").forEach(q => q.addEventListener("click", () => {
      const item = q.parentElement;
      const open = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach(i => { i.classList.remove("open"); i.querySelector(".faq-a").style.maxHeight = null; });
      if (!open) { item.classList.add("open"); item.querySelector(".faq-a").style.maxHeight = item.querySelector(".faq-a").scrollHeight + "px"; }
    }));
  }

  /* =====================================================
     CONFIG: contacto, redes, footer, whatsapp
  ===================================================== */
  function renderConfigBits() {
    document.getElementById("ct-email").textContent = cfg.email;
    document.getElementById("ct-phone").textContent = cfg.phone;
    document.getElementById("year").textContent = new Date().getFullYear();

    const socials = [
      { k: "github", em: "🐙", url: cfg.social.github },
      { k: "linkedin", em: "💼", url: cfg.social.linkedin },
      { k: "facebook", em: "📘", url: cfg.social.facebook },
      { k: "instagram", em: "📸", url: cfg.social.instagram },
    ];
    // Usar imágenes SVG para los logos y mantener emoji como fallback visible si la imagen falla
    const socialHTML = socials.map(s => {
      const cdn = `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${s.k}.svg`;
      return `
      <a href="${s.url || "#"}" target="_blank" rel="noopener" title="${s.k}">
        <img src="${cdn}" alt="${s.k}" class="social-icon" onload="this.nextElementSibling.style.display='none'" onerror="this.onerror=null; this.src='img/social/${s.k}.svg'; this.nextElementSibling.style.display='inline-block'" />
        <span class="social-emoji">${s.em}</span>
      </a>`;
    }).join("");
    document.getElementById("social-row").innerHTML = socialHTML;
    document.getElementById("footer-social").innerHTML = socials.map(s => {
      const cdn = `https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/${s.k}.svg`;
      return `
      <a href="${s.url || "#"}" target="_blank" rel="noopener">
        <img src="${cdn}" alt="${s.k}" class="footer-social-icon" onload="this.nextSibling && (this.nextSibling.style.display='none')" onerror="this.onerror=null; this.src='img/social/${s.k}.svg'" /> ${s.k}
      </a>`;
    }).join("");

    const wa = document.getElementById("wa-float");
    wa.href = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp.replace(/\D/g, "")}` : "#";

    // Inline social SVGs so we can style their fill via CSS (use currentColor)
    function inlineSVGs(selector) {
      document.querySelectorAll(selector).forEach(img => {
        const src = img.getAttribute('src');
        if (!src) return;
        fetch(src).then(r => r.text()).then(text => {
          const parser = new DOMParser();
          const doc = parser.parseFromString(text, 'image/svg+xml');
          const svg = doc.querySelector('svg');
          if (!svg) return;
          // Ensure paths use currentColor so CSS can recolor
          svg.querySelectorAll('path, circle, rect, polygon').forEach(p => {
            if (!p.getAttribute('fill') || p.getAttribute('fill') === '#000' || p.getAttribute('fill') === '#000000') {
              p.setAttribute('fill', 'currentColor');
            }
          });
          svg.setAttribute('role', 'img');
          svg.classList.add('inlined-social-svg');
          img.replaceWith(svg);
        }).catch(() => { /* leave the img if fetch fails */ });
      });
    }
    // inline both top-row and footer icons
    inlineSVGs('#social-row img.social-icon');
    inlineSVGs('#footer-social img.footer-social-icon');
  }

  /* =====================================================
     TOAST / NOTIFICACIONES
  ===================================================== */
  function toast(title, msg, type = "ok") {
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = `<b>${title}</b><span>${msg}</span>`;
    document.getElementById("toast-wrap").appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 450); }, 4000);
  }

  /* =====================================================
     VALIDACIÓN DE FORMULARIOS
  ===================================================== */
  function showError(field, msg) {
    const span = field.parentElement.querySelector(".err");
    if (span) span.textContent = msg || "";
    field.style.borderColor = msg ? "#f87171" : "";
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function validateForm(form, rules) {
    let ok = true;
    rules.forEach(r => {
      const f = form.elements[r.name];
      if (!f) return;
      const v = (f.value || "").trim();
      let err = "";
      if (r.required && !v) err = lang === "en" ? "Required field" : "Campo obligatorio";
      else if (r.email && v && !validEmail(v)) err = lang === "en" ? "Invalid email" : "Correo inválido";
      if (err) ok = false;
      showError(f, err);
    });
    return ok;
  }

  /* --- Formulario: Solicitar servicio --- */
  document.getElementById("request-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const ok = validateForm(form, [
      { name: "name", required: true }, { name: "email", required: true, email: true },
      { name: "phone", required: true }, { name: "service", required: true }, { name: "desc", required: true },
    ]);
    if (!ok) return;
    DB.addRequest({
      name: form.name.value, email: form.email.value, phone: form.phone.value,
      service: form.service.value, budget: form.budget.value, urgency: form.urgency.value,
      desc: form.desc.value, contact: form.contact.value, wantedDate: form.wantedDate.value,
    });
    form.reset();
    toast("✅", t("req_ok", lang), "ok");
  });

  /* --- Estrellas de reseña --- */
  const starInput = document.getElementById("star-input");
  function paintStars(v) { starInput.querySelectorAll(".star").forEach(s => s.classList.toggle("on", +s.dataset.v <= v)); }
  paintStars(5);
  starInput.querySelectorAll(".star").forEach(s => {
    s.addEventListener("mouseenter", () => paintStars(+s.dataset.v));
    s.addEventListener("mouseleave", () => paintStars(+document.querySelector("#review-form [name=rating]").value));
    s.addEventListener("click", () => { document.querySelector("#review-form [name=rating]").value = s.dataset.v; paintStars(+s.dataset.v); });
  });

  /* --- Formulario: Reseña (no aparece hasta aprobación) --- */
  document.getElementById("review-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const ok = validateForm(form, [{ name: "name", required: true }, { name: "service", required: true }, { name: "comment", required: true }]);
    if (!ok) return;
    DB.addReview({ name: form.name.value, service: form.service.value, rating: form.rating.value, comment: form.comment.value });
    form.reset();
    document.querySelector("#review-form [name=rating]").value = 5; paintStars(5);
    toast("⭐", t("rev_ok", lang), "ok");
  });

  /* --- Formulario: Contacto --- */
  document.getElementById("contact-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const ok = validateForm(form, [{ name: "name", required: true }, { name: "email", required: true, email: true }, { name: "message", required: true }]);
    if (!ok) return;
    // >>> BACKEND: aquí enviarías el mensaje con EmailJS o tu API
    form.reset();
    toast("📨", t("c_ok", lang), "ok");
  });

  /* =====================================================
     CHATBOT
  ===================================================== */
  const chatToggle = document.getElementById("chat-toggle");
  const chatWindow = document.getElementById("chat-window");
  const chatBody = document.getElementById("chat-body");
  const chatInput = document.getElementById("chat-input");

  chatToggle.addEventListener("click", () => chatWindow.classList.toggle("open"));
  document.getElementById("chat-close").addEventListener("click", () => chatWindow.classList.remove("open"));

  function addMsg(text, who) {
    const el = document.createElement("div");
    el.className = "msg " + who;
    el.textContent = text;
    chatBody.appendChild(el);
    chatBody.scrollTop = chatBody.scrollHeight;
  }
  function botReply(text) {
    const typing = document.createElement("div");
    typing.className = "typing"; typing.innerHTML = "<i></i><i></i><i></i>";
    chatBody.appendChild(typing); chatBody.scrollTop = chatBody.scrollHeight;
    setTimeout(() => { typing.remove(); addMsg(Chatbot.answer(text, lang), "bot"); }, 700 + Math.random() * 500);
  }
  function sendChat() {
    const v = chatInput.value.trim();
    if (!v) return;
    addMsg(v, "user"); chatInput.value = "";
    botReply(v);
  }
  document.getElementById("chat-send").addEventListener("click", sendChat);
  chatInput.addEventListener("keydown", e => { if (e.key === "Enter") sendChat(); });

  function resetChat() {
    chatBody.innerHTML = "";
    addMsg(t("chat_welcome", lang), "bot");
    const sug = document.createElement("div");
    sug.className = "chat-suggest";
    const labels = lang === "en"
      ? ["Services", "Experience", "Projects", "Request"]
      : ["Servicios", "Experiencia", "Proyectos", "Solicitar"];
    sug.innerHTML = labels.map(l => `<button>${l}</button>`).join("");
    sug.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { addMsg(b.textContent, "user"); botReply(b.textContent); }));
    chatBody.appendChild(sug);
  }

  /* =====================================================
     CODE RAIN — efecto canvas en el navbar
  ===================================================== */
  function initCodeRain() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.getElementById('code-rain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const CHARS = '{}[]<>/\\=+|!01ABCDabcd;:.,λπ∑δ';
    const FS = 10;
    const GAP = 13;
    let drops = [];

    function buildDrops() {
      const cols = Math.max(1, Math.floor(canvas.width / GAP));
      drops = Array.from({ length: cols }, (_, i) => ({
        x: i * GAP + 1,
        y: Math.random() * canvas.height * 2 - canvas.height,
        speed: 45 + Math.random() * 55,
        trail: Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]),
        tick: 0
      }));
    }

    function resize() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      buildDrops();
    }
    resize();
    window.addEventListener('resize', resize);

    let last = 0;
    function frame(ts) {
      const dt = Math.min((ts - last) / 1000, 0.05);
      last = ts;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = FS + 'px "JetBrains Mono",monospace';
      const isDark = document.documentElement.dataset.theme !== 'light';
      const head = isDark ? '#e0f2fe' : '#1d4ed8';
      const body = isDark ? '#22d3ee' : '#60a5fa';

      drops.forEach(d => {
        d.y += d.speed * dt;
        d.tick += dt;
        if (d.tick > 0.09) {
          d.trail[Math.floor(Math.random() * d.trail.length)] =
            CHARS[Math.floor(Math.random() * CHARS.length)];
          d.tick = 0;
        }
        d.trail.forEach((ch, j) => {
          const cy = d.y - j * FS;
          if (cy < 0 || cy > canvas.height) return;
          ctx.globalAlpha = j === 0 ? 1 : Math.max(0, (d.trail.length - j) / d.trail.length * 0.55);
          ctx.fillStyle = j === 0 ? head : body;
          ctx.fillText(ch, d.x, cy);
        });
        if (d.y - d.trail.length * FS > canvas.height) {
          d.y = -FS * 2;
          d.speed = 45 + Math.random() * 55;
        }
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* =====================================================
     INIT
  ===================================================== */
  renderSkills();
  renderProcess();
  renderWhy();
  renderConfigBits();
  applyLang();          // renderiza services/projects/reviews/faq + chat
  observeReveals();
  onScroll();
  typeLoop();
  initCodeRain();
  // Si por alguna razón la lista de servicios queda vacía (storage limpio), resembrar y re-renderizar
  try {
    const sg = document.getElementById('services-grid');
    if (sg && sg.children.length === 0) {
      console.warn('[boot] services-grid empty — re-initializing DB and re-rendering');
      DB.init();
      applyLang();
      observeReveals();
    }
  } catch (e) { console.error('[boot] error checking services-grid', e); }
})();
