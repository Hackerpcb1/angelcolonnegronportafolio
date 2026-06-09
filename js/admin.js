/* ============================================================
   admin.js — Panel de Administración Profesional
   Ángel A. Colón Negrón
   >>> Login DEMO solo front-end. Usar auth real en producción.
   ============================================================ */
(() => {
  "use strict";

  /* ============================================================
     CONSTANTES Y HELPERS
  ============================================================ */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const esc = s => DB.clean(String(s ?? ""));
  const fmt = d => d ? new Date(d).toLocaleDateString("es-PR", { day:"2-digit", month:"short", year:"numeric" }) : "—";
  const fmtFull = d => d ? new Date(d).toLocaleString("es-PR", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" }) : "—";
  const today = () => new Date().toISOString().slice(0, 10);

  const SESSION_KEY = "aacn_admin_session";
  let charts = {};
  let inactivityTimer = null;
  const INACTIVITY_MS = 30 * 60 * 1000; // 30 minutos

  /* Etiquetas */
  const STATUS_LBL  = { pending:"Pendiente", process:"En proceso", done:"Completado", cancelled:"Cancelado" };
  const STATUS_BADGE= { pending:"b-pending", process:"b-process", done:"b-done", cancelled:"b-rejected" };
  const PRIO_LBL    = { low:"Baja", normal:"Normal", medium:"Media", high:"Alta", urgent:"Urgente" };
  const PRIO_BADGE  = { low:"p-low", normal:"p-normal", medium:"p-medium", high:"p-high", urgent:"p-urgent" };
  const REV_LBL     = { pending:"Pendiente", approved:"Aprobada", rejected:"Rechazada" };
  const REV_BADGE   = { pending:"b-pending", approved:"b-approved", rejected:"b-rejected" };
  const CLI_LBL     = { new:"Nuevo", active:"Activo", frequent:"Frecuente", inactive:"Inactivo" };
  const CLI_BADGE   = { new:"cs-new", active:"cs-active", frequent:"cs-frequent", inactive:"cs-inactive" };
  const QUOT_LBL    = { draft:"Borrador", sent:"Enviada", approved:"Aprobada", rejected:"Rechazada", paid:"Pagada" };
  const QUOT_BADGE  = { draft:"b-draft", sent:"b-sent", approved:"b-approved", rejected:"b-rejected", paid:"b-paid" };
  const BLOG_LBL    = { draft:"Borrador", published:"Publicado", hidden:"Oculto" };
  const BLOG_BADGE  = { draft:"b-draft", published:"b-published", hidden:"b-hidden" };
  const PROJ_LBL    = { published:"Publicado", draft:"Borrador", maintenance:"Mantenimiento", hidden:"Oculto" };
  const PROJ_BADGE  = { published:"b-published", draft:"b-draft", maintenance:"b-maint", hidden:"b-hidden" };
  const CAT_LBL     = { school:"Escolar", system:"Sistema", event:"Evento", service:"Servicio", inst:"Institucional" };
  const TASK_CAT    = { programming:"💻 Programación", repair:"🔧 Reparación", client:"👤 Cliente", school:"🏫 Escuela", personal:"🧑 Personal" };
  const BLOG_CAT    = { tech:"Tecnología", repair:"Reparación", programming:"Programación", tips:"Consejos", projects:"Proyectos", news:"Noticias" };
  const FILE_CAT    = { project:"Proyecto", client:"Cliente", evidence:"Evidencia", logo:"Logo", document:"Documento" };
  const ACT_ICONS   = { login:"🔑", request:"📥", review:"⭐", project:"🗂️", service:"🛠️", client:"👤", quote:"💰", data:"📦", general:"📋", task:"✅", blog:"📝", event:"📅" };

  const VIEW_TITLES = {
    dashboard:"Dashboard", requests:"Solicitudes", clients:"Clientes",
    calendar:"Calendario", tasks:"Tareas", finances:"Cotizaciones",
    blog:"Blog", files:"Archivos", activity:"Actividad",
    reviews:"Reseñas", projects:"Proyectos", services:"Servicios",
    customization:"Personalización", seo:"SEO", settings:"Configuración",
  };

  /* ============================================================
     TOAST
  ============================================================ */
  function toast(title, msg, type = "ok") {
    const icons = { ok:"✅", err:"❌", warn:"⚠️", info:"ℹ️" };
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.innerHTML = `<span class="toast-ico">${icons[type]||"💬"}</span><div><b>${esc(title)}</b><span>${esc(msg)}</span></div>`;
    $("#toast-wrap").appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 3800);
  }

  /* ============================================================
     MODAL
  ============================================================ */
  function openModal(html, wide = false) {
    const modal = $("#modal");
    modal.innerHTML = html;
    modal.className = wide ? "modal modal-wide" : "modal";
    $("#modal-bg").classList.add("show");
  }
  function closeModal() { $("#modal-bg").classList.remove("show"); }

  /* ============================================================
     LOGIN / SESIÓN
  ============================================================ */
  let loginAttempts = 0;

  function isLogged() {
    try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch { return false; }
  }

  function openApp() {
    $("#login-screen").style.display = "none";
    $("#admin-app").style.display = "flex";
    const sec = DB.getSecurity();
    DB.saveSecurity({ lastAccess: new Date().toISOString(), failedAttempts: 0 });
    DB.logActivity("Inicio de sesión", "Sesión iniciada correctamente.", "login");
    DB.addNotification("Bienvenido al panel, Ángel.", "info");
    renderAll();
    resetInactivity();
  }

  function checkLogin(e) {
    e.preventDefault();
    const sec = DB.getSecurity();

    if (sec.lockedUntil && new Date(sec.lockedUntil) > new Date()) {
      const mins = Math.ceil((new Date(sec.lockedUntil) - new Date()) / 60000);
      toast("Bloqueado", `Demasiados intentos. Espera ${mins} min.`, "err"); return;
    }

    const u = $("#login-user").value.trim();
    const p = $("#login-pass").value;

    if (u === sec.user && p === sec.pass) {
      try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
      loginAttempts = 0;
      openApp();
    } else {
      loginAttempts++;
      DB.saveSecurity({ failedAttempts: (sec.failedAttempts || 0) + 1 });
      const err = $("#login-error");
      err.style.display = "block";
      err.textContent = `Credenciales incorrectas. Intento ${loginAttempts} de 5.`;
      $("#login-attempts").textContent = loginAttempts >= 5 ? "⚠️ Cuenta bloqueada 5 minutos." : "";
      if (loginAttempts >= 5) {
        const lockUntil = new Date(Date.now() + 5 * 60 * 1000).toISOString();
        DB.saveSecurity({ lockedUntil: lockUntil });
        toast("Bloqueado", "Demasiados intentos. Espera 5 minutos.", "err");
      } else {
        toast("Error", "Usuario o contraseña incorrectos.", "err");
      }
    }
  }

  function logout() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    location.reload();
  }

  /* ============================================================
     INACTIVIDAD
  ============================================================ */
  function resetInactivity() {
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
      toast("Sesión expirada", "Cerrando sesión por inactividad.", "warn");
      setTimeout(logout, 2000);
    }, INACTIVITY_MS);
  }

  /* ============================================================
     TEMA
  ============================================================ */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("#admin-theme").textContent = theme === "dark" ? "🌙" : "☀️";
    try { localStorage.setItem("aacn_theme", theme); } catch {}
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(cur);
    if (Object.keys(charts).length) renderCharts();
  }

  /* ============================================================
     NAVEGACIÓN
  ============================================================ */
  function switchView(view) {
    $$(".side-link[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
    $("#view-title").textContent = VIEW_TITLES[view] || "Panel";
    closeSidebar();
    closeAllDropdowns();
    if (view === "dashboard") renderDashboard();
    if (view === "calendar") renderCalendar();
    if (view === "customization") loadCustomization();
    if (view === "seo") loadSEO();
    if (view === "settings") loadSettings();
    if (view === "activity") renderActivity();
    if (view === "files") renderFiles();
  }

  /* ============================================================
     SIDEBAR MÓVIL
  ============================================================ */
  function openSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebar-overlay").classList.add("show");
  }
  function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebar-overlay").classList.remove("show");
  }
  function closeAllDropdowns() {
    $("#notif-dropdown").style.display = "none";
    $("#profile-dropdown").style.display = "none";
    $("#search-results").style.display = "none";
  }

  /* ============================================================
     BADGES DEL SIDEBAR
  ============================================================ */
  function renderBadges() {
    const rp = DB.getRequests().filter(r => r.status === "pending").length;
    const vp = DB.getReviews().filter(r => r.status === "pending").length;
    const tp = DB.getTasks().filter(t => t.status === "pending").length;
    $("#badge-req").textContent = rp || ""; $("#badge-req").style.display = rp ? "" : "none";
    $("#badge-rev").textContent = vp || ""; $("#badge-rev").style.display = vp ? "" : "none";
    $("#badge-tasks").textContent = tp || ""; $("#badge-tasks").style.display = tp ? "" : "none";
    renderNotifCount();
  }

  /* ============================================================
     NOTIFICACIONES
  ============================================================ */
  function renderNotifCount() {
    const unread = DB.getNotifications().filter(n => !n.read).length;
    const count = $("#notif-count");
    count.style.display = unread ? "" : "none";
    count.textContent = unread > 9 ? "9+" : unread;
  }

  function renderNotifList() {
    const list = DB.getNotifications();
    const el = $("#notif-list");
    if (!list.length) { el.innerHTML = `<div class="notif-empty">Sin notificaciones</div>`; return; }
    el.innerHTML = list.slice(0, 15).map(n => `
      <div class="notif-item ${n.read ? "" : "unread"}">
        <span class="notif-ico">${ACT_ICONS[n.type] || "🔔"}</span>
        <div class="notif-body">
          <div class="notif-text">${esc(n.text)}</div>
          <div class="notif-time">${fmtFull(n.date)}</div>
        </div>
      </div>`).join("");
  }

  /* ============================================================
     BUSCADOR GLOBAL
  ============================================================ */
  function globalSearch(q) {
    if (!q || q.length < 2) { $("#search-results").style.display = "none"; return; }
    const results = [];
    DB.getRequests().filter(r => r.name.toLowerCase().includes(q) || r.service.toLowerCase().includes(q))
      .slice(0, 3).forEach(r => results.push({ type:"Solicitud", label:r.name, sub:r.service, view:"requests", id:r.id }));
    DB.getClients().filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      .slice(0, 3).forEach(c => results.push({ type:"Cliente", label:c.name, sub:c.email, view:"clients", id:c.id }));
    DB.getProjects().filter(p => p.name.toLowerCase().includes(q))
      .slice(0, 2).forEach(p => results.push({ type:"Proyecto", label:p.name, sub:p.url, view:"projects", id:p.id }));
    DB.getServices().filter(s => s.name_es.toLowerCase().includes(q))
      .slice(0, 2).forEach(s => results.push({ type:"Servicio", label:s.name_es, sub:"", view:"services", id:s.id }));
    DB.getTasks().filter(t => t.title.toLowerCase().includes(q))
      .slice(0, 2).forEach(t => results.push({ type:"Tarea", label:t.title, sub:"", view:"tasks", id:t.id }));
    DB.getQuotes().filter(qt => qt.client.toLowerCase().includes(q) || qt.service.toLowerCase().includes(q))
      .slice(0, 2).forEach(qt => results.push({ type:"Cotización", label:qt.client, sub:qt.service, view:"finances", id:qt.id }));

    const res = $("#search-results");
    if (!results.length) {
      res.innerHTML = `<div class="search-empty">Sin resultados para "${esc(q)}"</div>`;
    } else {
      res.innerHTML = results.map(r => `
        <div class="search-item" data-view="${r.view}">
          <div style="flex:1;min-width:0">
            <div style="font-weight:500">${esc(r.label)}</div>
            ${r.sub ? `<div style="font-size:.74rem;color:var(--muted)">${esc(r.sub)}</div>` : ""}
          </div>
          <span class="search-item-type">${esc(r.type)}</span>
        </div>`).join("");
    }
    res.style.display = "block";
  }

  /* ============================================================
     DASHBOARD
  ============================================================ */
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function renderQuickActions() {
    const actions = [
      { act:"quick-request", ico:"📥", label:"Nueva Solicitud" },
      { act:"quick-client",  ico:"👤", label:"Nuevo Cliente" },
      { act:"quick-task",    ico:"✅", label:"Nueva Tarea" },
      { act:"quick-quote",   ico:"💰", label:"Nueva Cotización" },
      { act:"quick-project", ico:"🗂️", label:"Nuevo Proyecto" },
      { act:"quick-event",   ico:"📅", label:"Nuevo Evento" },
    ];
    $("#quick-actions").innerHTML = actions.map(a =>
      `<button class="quick-btn" data-act="${a.act}"><span>${a.ico}</span>${a.label}</button>`
    ).join("");
  }

  function renderStatCards() {
    const reqs  = DB.getRequests();
    const revs  = DB.getReviews();
    const tasks = DB.getTasks();
    const quots = DB.getQuotes();
    const cfg   = DB.getConfig();

    const todayStr = today();
    const newToday = reqs.filter(r => r.date === todayStr).length;
    const pending  = reqs.filter(r => r.status === "pending").length;
    const done     = reqs.filter(r => r.status === "done").length;
    const approved = revs.filter(r => r.status === "approved").length;
    const ratings  = revs.filter(r => r.status === "approved").map(r => +r.rating);
    const avgRating= ratings.length ? (ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1) : "0.0";
    const totalIncome = quots.filter(q => q.status === "paid").reduce((s, q) => s + (+q.price||0), 0);
    const pendIncome  = quots.filter(q => ["sent","approved"].includes(q.status)).reduce((s,q) => s + (+q.price||0), 0);
    const tasksPend   = tasks.filter(t => t.status === "pending").length;

    const svcCount = {};
    reqs.forEach(r => { if (r.service) svcCount[r.service] = (svcCount[r.service]||0)+1; });
    const topSvc = Object.entries(svcCount).sort((a,b)=>b[1]-a[1])[0];

    const cards = [
      { ico:"📥", num:reqs.length,           lbl:"Solicitudes totales",    trend:"+"+newToday+" hoy", up:true },
      { ico:"🆕", num:newToday,               lbl:"Nuevas hoy",             trend:"hoy", up:true },
      { ico:"⏳", num:pending,                lbl:"Solicitudes pendientes", trend:"esperando", up:false },
      { ico:"✅", num:done,                   lbl:"Solicitudes completadas",trend:"finalizadas", up:true },
      { ico:"⭐", num:approved,               lbl:"Reseñas aprobadas",      trend:avgRating+"★ promedio", up:true },
      { ico:"👥", num:DB.getClients().length, lbl:"Clientes registrados",   trend:"en CRM", up:true },
      { ico:"💰", num:"$"+totalIncome,        lbl:"Ingresos cobrados",       trend:"$"+pendIncome+" pendiente", up:true },
      { ico:"📋", num:quots.length,           lbl:"Cotizaciones totales",    trend:"total", up:true },
      { ico:"✏️", num:tasksPend,              lbl:"Tareas pendientes",       trend:"por hacer", up:false },
      { ico:"🗂️", num:DB.getActiveProjects().length, lbl:"Proyectos publicados", trend:"en línea", up:true },
      { ico:"🌐", num:(cfg.visits||0).toLocaleString("es"), lbl:"Visitas estimadas", trend:"simuladas", up:true },
      { ico:"🔝", num:topSvc ? topSvc[0].slice(0,14) : "—", lbl:"Servicio más solicitado", trend:(topSvc?"("+topSvc[1]+" veces)":""), up:true },
    ];

    $("#stat-grid").innerHTML = cards.map((c, i) => `
      <div class="stat-card" style="animation-delay:${i*0.04}s">
        <div class="sc-ico">${c.ico}</div>
        <div class="sc-num">${esc(String(c.num))}</div>
        <div class="sc-lbl">${c.lbl}</div>
        ${c.trend ? `<div class="sc-trend ${c.up?"up":"down"}">${c.up?"↑":"↓"} ${esc(c.trend)}</div>` : ""}
      </div>`).join("");
  }

  function makeChart(id, config) {
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
    const ctx = $("#" + id);
    if (!ctx || typeof Chart === "undefined") return;
    charts[id] = new Chart(ctx, config);
  }

  function renderCharts() {
    if (typeof Chart === "undefined") return;
    const reqs  = DB.getRequests();
    const revs  = DB.getReviews();
    const quots = DB.getQuotes();
    const text    = cssVar("--text") || "#e8eefc";
    const grid    = cssVar("--border") || "rgba(255,255,255,.1)";
    const accent  = cssVar("--accent") || "#3b82f6";
    const accent2 = cssVar("--accent-2") || "#22d3ee";
    const pal = [accent, accent2, "#f59e0b", "#22c55e", "#f87171", "#a78bfa", "#fb923c"];
    Chart.defaults.color = text;
    Chart.defaults.font.family = "Inter, sans-serif";

    // Solicitudes por estado
    const rByStatus = { pending:0, process:0, done:0, cancelled:0 };
    reqs.forEach(r => { if (rByStatus[r.status] !== undefined) rByStatus[r.status]++; });
    makeChart("chart-requests", {
      type:"doughnut",
      data: { labels:["Pendiente","En proceso","Completado","Cancelado"],
        datasets:[{ data:[rByStatus.pending,rByStatus.process,rByStatus.done,rByStatus.cancelled],
          backgroundColor:["#f59e0b",accent,"#22c55e","#f87171"], borderWidth:0 }] },
      options: { plugins:{ legend:{ position:"bottom", labels:{ boxWidth:10, padding:14 } } }, cutout:"64%" },
    });

    // Reseñas por estado
    const vByStatus = { pending:0, approved:0, rejected:0 };
    revs.forEach(r => { if (vByStatus[r.status]!==undefined) vByStatus[r.status]++; });
    makeChart("chart-reviews", {
      type:"doughnut",
      data: { labels:["Pendiente","Aprobada","Rechazada"],
        datasets:[{ data:[vByStatus.pending,vByStatus.approved,vByStatus.rejected],
          backgroundColor:["#f59e0b","#22c55e","#f87171"], borderWidth:0 }] },
      options: { plugins:{ legend:{ position:"bottom", labels:{ boxWidth:10, padding:14 } } }, cutout:"64%" },
    });

    // Servicios más solicitados
    const svcCount = {};
    reqs.forEach(r => { if (r.service) svcCount[r.service] = (svcCount[r.service]||0)+1; });
    let entries = Object.entries(svcCount).sort((a,b)=>b[1]-a[1]).slice(0,7);
    if (!entries.length) entries = [["Sin datos",0]];
    makeChart("chart-services", {
      type:"bar",
      data: { labels:entries.map(e=>e[0]),
        datasets:[{ label:"Solicitudes", data:entries.map(e=>e[1]),
          backgroundColor:entries.map((_,i)=>pal[i%pal.length]), borderRadius:6 }] },
      options: { indexAxis:"y", plugins:{ legend:{ display:false } },
        scales: { x:{ beginAtZero:true, ticks:{ precision:0 }, grid:{ color:grid } }, y:{ grid:{ display:false } } } },
    });

    // Ingresos por mes (simulado)
    const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
    const incomeData = Array(12).fill(0);
    quots.filter(q => q.status === "paid").forEach(q => {
      const m = new Date(q.date).getMonth();
      incomeData[m] += (+q.price || 0);
    });
    makeChart("chart-income", {
      type:"line",
      data: { labels:months,
        datasets:[{ label:"Ingresos $", data:incomeData,
          borderColor:accent, backgroundColor:"rgba(59,130,246,.1)",
          tension:.4, fill:true, pointRadius:3, pointBackgroundColor:accent }] },
      options: { plugins:{ legend:{ display:false } },
        scales: { y:{ beginAtZero:true, grid:{ color:grid }, ticks:{ callback:v=>"$"+v } }, x:{ grid:{ display:false } } } },
    });
  }

  function renderRecentRequests() {
    const list = DB.getRequests().slice(0, 6);
    const t = $("#table-recent-req");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="5">Sin solicitudes aún.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Cliente</th><th>Servicio</th><th>Prioridad</th><th>Estado</th><th>Fecha</th></tr></thead>
      <tbody>${list.map(r=>`<tr>
        <td><b>${esc(r.name)}</b></td>
        <td>${esc(r.service)||"—"}</td>
        <td><span class="badge ${PRIO_BADGE[r.priority||r.urgency]||"p-normal"}">${PRIO_LBL[r.priority||r.urgency]||"Normal"}</span></td>
        <td><span class="badge ${STATUS_BADGE[r.status]||"b-pending"}">${STATUS_LBL[r.status]||r.status}</span></td>
        <td class="cell-muted">${fmt(r.date)}</td>
      </tr>`).join("")}</tbody>`;
  }

  function renderDashActivity() {
    const list = DB.getActivity().slice(0, 8);
    const el = $("#dash-activity");
    if (!list.length) { el.innerHTML = `<p class="empty">Sin actividad registrada.</p>`; return; }
    el.innerHTML = list.map(a => `
      <div class="activity-item act-${a.type}">
        <div class="activity-ico">${ACT_ICONS[a.type]||"📋"}</div>
        <div class="activity-body">
          <div class="activity-action">${esc(a.action)}</div>
          <div class="activity-desc">${esc(a.description)}</div>
          <div class="activity-date">${fmtFull(a.date)}</div>
        </div>
      </div>`).join("");
  }

  function renderDashboard() {
    renderQuickActions();
    renderStatCards();
    renderCharts();
    renderRecentRequests();
    renderDashActivity();
  }

  /* ============================================================
     SOLICITUDES
  ============================================================ */
  function renderRequests() {
    const search   = ($("#req-search")?.value || "").toLowerCase();
    const fStatus  = $("#req-f-status")?.value || "";
    const fPrio    = $("#req-f-priority")?.value || "";
    let list = DB.getRequests();
    if (search) list = list.filter(r => r.name.toLowerCase().includes(search) || r.service.toLowerCase().includes(search) || r.phone.includes(search));
    if (fStatus) list = list.filter(r => r.status === fStatus);
    if (fPrio)   list = list.filter(r => (r.priority||r.urgency) === fPrio);
    const t = $("#table-requests");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="9">No hay solicitudes.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Cliente</th><th>Contacto</th><th>Servicio</th><th>Presupuesto</th>
      <th>Prioridad</th><th>Estado</th><th>Fecha</th><th>Notas</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(r=>`<tr>
        <td><b>${esc(r.name)}</b></td>
        <td>${esc(r.phone)||"—"}<br><span class="cell-muted">${esc(r.email)||""}</span></td>
        <td>${esc(r.service)||"—"}</td>
        <td class="cell-muted">${esc(r.budget)||"—"}</td>
        <td><span class="badge ${PRIO_BADGE[r.priority||r.urgency]||"p-normal"}">${PRIO_LBL[r.priority||r.urgency]||"Normal"}</span></td>
        <td><span class="badge ${STATUS_BADGE[r.status]||"b-pending"}">${STATUS_LBL[r.status]||r.status}</span></td>
        <td class="cell-muted">${fmt(r.date)}</td>
        <td class="cell-wrap cell-muted">${esc(r.notes)||"—"}</td>
        <td><div class="row-actions">
          <button class="act" data-act="view-req" data-id="${r.id}">Ver</button>
          <button class="act" data-act="st-process" data-id="${r.id}">Proceso</button>
          <button class="act ok" data-act="st-done" data-id="${r.id}">Completar</button>
          <button class="act info" data-act="req-wa" data-id="${r.id}">WhatsApp</button>
          <button class="act danger" data-act="del-req" data-id="${r.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function viewRequest(id) {
    const r = DB.getRequests().find(x=>x.id===id); if (!r) return;
    openModal(`<h3>Solicitud — ${esc(r.name)}</h3>
      <div class="detail-list">
        ${[["Cliente",r.name],["Email",r.email],["Teléfono",r.phone],["Servicio",r.service],
           ["Presupuesto",r.budget],["Urgencia",PRIO_LBL[r.urgency]||r.urgency],
           ["Prioridad",PRIO_LBL[r.priority]||r.priority||"Normal"],
           ["Contacto preferido",r.contact],["Fecha deseada",r.wantedDate],
           ["Recibida",r.date],["Estado",STATUS_LBL[r.status]||r.status],
           ["Descripción",r.desc],["Notas internas",r.notes||"—"]]
          .map(([l,v])=>`<div class="detail-row"><span class="dl">${l}</span><span class="dv">${esc(v)||"—"}</span></div>`).join("")}
      </div>
      <div class="form-grid" style="margin-top:12px">
        <div class="field full"><label>Notas internas</label>
          <textarea id="req-notes" rows="2">${esc(r.notes||"")}</textarea>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="st-pending" data-id="${r.id}">Pendiente</button>
        <button class="btn btn-ghost" data-act="st-process" data-id="${r.id}">En proceso</button>
        <button class="btn btn-primary" data-act="st-done" data-id="${r.id}">Completar</button>
        <button class="btn btn-ghost" data-act="req-save-notes" data-id="${r.id}">Guardar notas</button>
      </div>`);
  }

  function requestModal(id) {
    const r = id ? DB.getRequests().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nueva"} solicitud</h3>
      <div class="form-grid">
        <div class="field"><label>Nombre cliente</label><input id="m-name" value="${esc(r?.name||"")}" /></div>
        <div class="field"><label>Email</label><input id="m-email" type="email" value="${esc(r?.email||"")}" /></div>
        <div class="field"><label>Teléfono</label><input id="m-phone" value="${esc(r?.phone||"")}" /></div>
        <div class="field"><label>Servicio</label><input id="m-svc" value="${esc(r?.service||"")}" /></div>
        <div class="field"><label>Presupuesto</label><input id="m-budget" value="${esc(r?.budget||"")}" /></div>
        <div class="field"><label>Prioridad</label>
          <select id="m-prio">
            ${["low","normal","high","urgent"].map(p=>`<option value="${p}" ${(r?.priority||"normal")===p?"selected":""}>${PRIO_LBL[p]}</option>`).join("")}
          </select>
        </div>
        <div class="field full"><label>Descripción</label><textarea id="m-desc" rows="3">${esc(r?.desc||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="req-save" data-id="${id||""}">Guardar</button>
      </div>`);
  }

  function saveRequest(id) {
    const name = $("#m-name").value.trim();
    if (!name) { toast("Error","El nombre es obligatorio.","err"); return; }
    const data = {
      name, email: $("#m-email").value.trim(), phone: $("#m-phone").value.trim(),
      service: $("#m-svc").value.trim(), budget: $("#m-budget").value.trim(),
      priority: $("#m-prio").value, desc: $("#m-desc").value.trim(),
    };
    if (id) { DB.updateRequest(id, data); }
    else { DB.addRequest({ ...data, urgency: data.priority }); DB.addNotification(`Nueva solicitud de ${name}.`, "request"); }
    closeModal(); renderRequests(); renderBadges();
    DB.logActivity("Solicitud " + (id?"actualizada":"creada"), `${id?"Actualizada":"Nueva"} solicitud de ${name}.`, "request");
    toast("Guardado", "Solicitud guardada.");
  }

  /* ============================================================
     CLIENTES (CRM)
  ============================================================ */
  function renderClients() {
    const search  = ($("#client-search")?.value || "").toLowerCase();
    const fStatus = $("#client-f-status")?.value || "";
    let list = DB.getClients();
    if (search) list = list.filter(c => c.name.toLowerCase().includes(search) || c.email.toLowerCase().includes(search) || c.phone.includes(search));
    if (fStatus) list = list.filter(c => c.status === fStatus);
    const t = $("#table-clients");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="8">No hay clientes.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Cliente</th><th>Contacto</th><th>Servicio</th><th>Estado</th>
      <th>Solicitudes</th><th>Última</th><th>Notas</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(c=>`<tr>
        <td><b>${esc(c.name)}</b><br><span class="cell-muted">Desde ${fmt(c.created)}</span></td>
        <td>${esc(c.phone)||"—"}<br><span class="cell-muted">${esc(c.email)||""}</span></td>
        <td class="cell-wrap">${esc(c.service)||"—"}</td>
        <td><span class="badge ${CLI_BADGE[c.status]||"cs-new"}">${CLI_LBL[c.status]||c.status}</span></td>
        <td style="text-align:center">${c.requestCount||0}</td>
        <td class="cell-muted">${fmt(c.lastRequest)}</td>
        <td class="cell-wrap cell-muted">${esc(c.notes)||"—"}</td>
        <td><div class="row-actions">
          <button class="act" data-act="view-client" data-id="${c.id}">Ver</button>
          <button class="act" data-act="edit-client" data-id="${c.id}">Editar</button>
          <button class="act info" data-act="client-wa" data-id="${c.id}">WhatsApp</button>
          <button class="act danger" data-act="del-client" data-id="${c.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function clientModal(id) {
    const c = id ? DB.getClients().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nuevo"} cliente</h3>
      <div class="form-grid">
        <div class="field"><label>Nombre</label><input id="m-name" value="${esc(c?.name||"")}" /></div>
        <div class="field"><label>Teléfono</label><input id="m-phone" value="${esc(c?.phone||"")}" /></div>
        <div class="field"><label>Email</label><input id="m-email" type="email" value="${esc(c?.email||"")}" /></div>
        <div class="field"><label>Servicio principal</label><input id="m-svc" value="${esc(c?.service||"")}" /></div>
        <div class="field"><label>Estado</label>
          <select id="m-status">
            ${["new","active","frequent","inactive"].map(s=>`<option value="${s}" ${(c?.status||"new")===s?"selected":""}>${CLI_LBL[s]}</option>`).join("")}
          </select>
        </div>
        <div class="field full"><label>Notas internas</label><textarea id="m-notes" rows="3">${esc(c?.notes||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="client-save" data-id="${id||""}">Guardar</button>
      </div>`);
  }

  function saveClient(id) {
    const name = $("#m-name").value.trim();
    if (!name) { toast("Error","El nombre es obligatorio.","err"); return; }
    const data = {
      name, phone: $("#m-phone").value.trim(), email: $("#m-email").value.trim(),
      service: $("#m-svc").value.trim(), status: $("#m-status").value,
      notes: $("#m-notes").value.trim(),
    };
    DB.saveClient(id ? { ...data, id } : data);
    closeModal(); renderClients();
    if (!id) { DB.addNotification(`Nuevo cliente registrado: ${name}.`, "client"); DB.logActivity("Cliente creado", `Nuevo cliente: ${name}.`, "client"); }
    toast("Guardado", `Cliente ${id?"actualizado":"registrado"} correctamente.`);
  }

  function viewClient(id) {
    const c = DB.getClients().find(x=>x.id===id); if (!c) return;
    const reqs = DB.getRequests().filter(r => r.name === c.name);
    openModal(`<h3>Perfil — ${esc(c.name)}</h3>
      <div class="detail-list">
        ${[["Nombre",c.name],["Teléfono",c.phone],["Email",c.email],["Servicio",c.service],
           ["Estado",CLI_LBL[c.status]||c.status],["Cliente desde",fmt(c.created)],
           ["Última solicitud",fmt(c.lastRequest)],["Total solicitudes",c.requestCount||0],
           ["Notas",c.notes||"—"]]
          .map(([l,v])=>`<div class="detail-row"><span class="dl">${l}</span><span class="dv">${esc(v)||"—"}</span></div>`).join("")}
      </div>
      ${reqs.length ? `<h4 style="margin-top:14px;margin-bottom:10px;font-size:.9rem;color:var(--muted)">Historial de solicitudes</h4>
        ${reqs.map(r=>`<div style="padding:8px 0;border-bottom:1px solid var(--border);font-size:.84rem">
          <b>${esc(r.service)}</b> — ${fmt(r.date)} — <span class="badge ${STATUS_BADGE[r.status]}">${STATUS_LBL[r.status]}</span>
        </div>`).join("")}` : ""}
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="client-wa" data-id="${c.id}">📱 WhatsApp</button>
        <button class="btn btn-ghost" data-act="edit-client" data-id="${c.id}">Editar</button>
        <button class="btn btn-ghost" data-act="modal-close">Cerrar</button>
      </div>`, true);
  }

  /* ============================================================
     CALENDARIO
  ============================================================ */
  let calDate = new Date();

  function renderCalendar() {
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    const monthNames = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
    $("#cal-title").textContent = `${monthNames[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const events = DB.getEvents();
    const todayStr = today();

    let html = "";
    for (let i = 0; i < firstDay; i++) html += `<div class="cal-day empty"></div>`;
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
      const dayEvents = events.filter(e => e.date === dateStr);
      const isToday = dateStr === todayStr;
      html += `<div class="cal-day ${isToday?"today":""}" data-date="${dateStr}">
        <span class="cal-day-num">${d}</span>
        ${dayEvents.map(e=>`<span class="cal-event-dot" style="background:${e.color||"#3b82f6"}" title="${esc(e.service)}"></span>`).join("")}
      </div>`;
    }
    $("#cal-grid").innerHTML = html;
    renderDayEvents(todayStr);
  }

  function renderDayEvents(dateStr) {
    const events = DB.getEvents().filter(e => e.date === dateStr);
    const el = $("#day-events");
    const parts = dateStr.split("-");
    const label = parts.length===3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
    $("#cal-selected-day").textContent = label;
    if (!events.length) { el.innerHTML = `<p class="empty">Sin eventos este día.</p>`; return; }
    el.innerHTML = events.map(e => `
      <div class="cal-event-item" style="border-left-color:${e.color||"#3b82f6"}">
        <span class="cal-event-time">${esc(e.time)||"—"}</span>
        <div class="cal-event-body">
          <div class="cal-event-title">${esc(e.service)}</div>
          <div class="cal-event-sub">${esc(e.client)} — <span class="badge ${e.status==="completed"?"b-approved":"b-pending"}">${e.status==="completed"?"Completado":"Agendado"}</span></div>
          ${e.notes?`<div class="cal-event-sub" style="margin-top:3px">${esc(e.notes)}</div>`:""}
        </div>
        <div class="row-actions" style="flex-direction:column;gap:3px">
          <button class="act ok" data-act="event-done" data-id="${e.id}" style="font-size:.7rem">✓</button>
          <button class="act danger" data-act="del-event" data-id="${e.id}" style="font-size:.7rem">✕</button>
        </div>
      </div>`).join("");
  }

  function eventModal(dateStr) {
    openModal(`<h3>Nuevo evento</h3>
      <div class="form-grid">
        <div class="field"><label>Cliente</label><input id="m-client" placeholder="Nombre del cliente" /></div>
        <div class="field"><label>Servicio</label><input id="m-svc" placeholder="Tipo de servicio" /></div>
        <div class="field"><label>Fecha</label><input id="m-date" type="date" value="${dateStr||today()}" /></div>
        <div class="field"><label>Hora</label><input id="m-time" type="time" value="09:00" /></div>
        <div class="field"><label>Color</label><input id="m-color" type="color" value="#3b82f6" /></div>
        <div class="field full"><label>Notas</label><textarea id="m-notes" rows="2"></textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="event-save">Guardar evento</button>
      </div>`);
  }

  function saveEvent() {
    const client = $("#m-client").value.trim();
    const svc    = $("#m-svc").value.trim();
    const date   = $("#m-date").value;
    if (!client || !date) { toast("Error","Cliente y fecha son obligatorios.","err"); return; }
    DB.saveEvent({ client, service:svc, date, time:$("#m-time").value,
      color:$("#m-color").value, notes:$("#m-notes").value.trim(), status:"scheduled" });
    closeModal(); renderCalendar();
    DB.logActivity("Evento creado", `Cita con ${client} el ${fmt(date)}.`, "event");
    toast("Guardado","Evento guardado en el calendario.");
  }

  /* ============================================================
     TAREAS
  ============================================================ */
  function renderTasks() {
    const search  = ($("#task-search")?.value || "").toLowerCase();
    const fStatus = $("#task-f-status")?.value || "";
    const fPrio   = $("#task-f-priority")?.value || "";
    const fCat    = $("#task-f-cat")?.value || "";
    let list = DB.getTasks();
    if (search) list = list.filter(t => t.title.toLowerCase().includes(search) || t.desc.toLowerCase().includes(search));
    if (fStatus) list = list.filter(t => t.status === fStatus);
    if (fPrio)   list = list.filter(t => t.priority === fPrio);
    if (fCat)    list = list.filter(t => t.category === fCat);
    const el = $("#tasks-grid");
    if (!list.length) { el.innerHTML = `<p class="empty" style="grid-column:1/-1">No hay tareas.</p>`; return; }
    const isOverdue = t => t.status !== "done" && t.dueDate && t.dueDate < today();
    el.innerHTML = list.map(t => `
      <div class="task-card ${t.status==="done"?"done":""} ${isOverdue(t)?"overdue":""}">
        <div class="task-hd">
          <div class="task-title ${t.status==="done"?"done-text":""}">${esc(t.title)}</div>
          <span class="badge ${PRIO_BADGE[t.priority]||"p-normal"}">${PRIO_LBL[t.priority]||""}</span>
        </div>
        <div class="task-desc">${esc(t.desc)||"Sin descripción."}</div>
        <div class="task-meta">
          <span class="badge b-off">${TASK_CAT[t.category]||t.category}</span>
          ${t.dueDate?`<span class="task-due ${isOverdue(t)?"overdue":""}">📅 ${fmt(t.dueDate)}</span>`:""}
        </div>
        <div class="task-actions">
          <button class="act ${t.status==="done"?"":"ok"}" data-act="toggle-task" data-id="${t.id}">${t.status==="done"?"↩ Reabrir":"✓ Completar"}</button>
          <button class="act" data-act="edit-task" data-id="${t.id}">Editar</button>
          <button class="act danger" data-act="del-task" data-id="${t.id}">Eliminar</button>
        </div>
      </div>`).join("");
  }

  function taskModal(id) {
    const t = id ? DB.getTasks().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nueva"} tarea</h3>
      <div class="form-grid">
        <div class="field full"><label>Título</label><input id="m-title" value="${esc(t?.title||"")}" /></div>
        <div class="field full"><label>Descripción</label><textarea id="m-desc" rows="2">${esc(t?.desc||"")}</textarea></div>
        <div class="field"><label>Prioridad</label>
          <select id="m-prio">
            ${["low","medium","high","urgent"].map(p=>`<option value="${p}" ${(t?.priority||"medium")===p?"selected":""}>${PRIO_LBL[p]}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Categoría</label>
          <select id="m-cat">
            ${Object.entries(TASK_CAT).map(([v,l])=>`<option value="${v}" ${(t?.category||"programming")===v?"selected":""}>${l}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Fecha límite</label><input id="m-due" type="date" value="${t?.dueDate||""}" /></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="task-save" data-id="${id||""}">Guardar</button>
      </div>`);
  }

  function saveTask(id) {
    const title = $("#m-title").value.trim();
    if (!title) { toast("Error","El título es obligatorio.","err"); return; }
    const data = { title, desc:$("#m-desc").value.trim(), priority:$("#m-prio").value,
      category:$("#m-cat").value, dueDate:$("#m-due").value };
    DB.saveTask(id ? { ...data, id } : data);
    closeModal(); renderTasks(); renderBadges();
    if (!id) DB.addNotification(`Nueva tarea: ${title}.`, "task");
    toast("Guardado", `Tarea ${id?"actualizada":"creada"}.`);
  }

  /* ============================================================
     FINANZAS / COTIZACIONES
  ============================================================ */
  function renderFinStats() {
    const quots = DB.getQuotes();
    const total   = quots.reduce((s,q)=>s+(+q.price||0),0);
    const paid    = quots.filter(q=>q.status==="paid").reduce((s,q)=>s+(+q.price||0),0);
    const pending = quots.filter(q=>["sent","approved"].includes(q.status)).reduce((s,q)=>s+(+q.price||0),0);
    const paidCnt = quots.filter(q=>q.status==="paid").length;
    const pendCnt = quots.filter(q=>q.status==="sent").length;
    $("#fin-stats").innerHTML = [
      { ico:"💵", num:"$"+total.toLocaleString("es"), lbl:"Total estimado", cls:"fin-total" },
      { ico:"✅", num:"$"+paid.toLocaleString("es"), lbl:"Total cobrado", cls:"fin-paid" },
      { ico:"⏳", num:"$"+pending.toLocaleString("es"), lbl:"Total pendiente", cls:"fin-pending" },
      { ico:"📋", num:quots.length, lbl:"Cotizaciones totales", cls:"fin-card" },
      { ico:"💳", num:paidCnt, lbl:"Pagos recibidos", cls:"fin-card" },
      { ico:"📤", num:pendCnt, lbl:"Enviadas pendientes", cls:"fin-card" },
    ].map(c=>`<div class="fin-card ${c.cls}"><div class="fc-ico">${c.ico}</div>
      <div class="fc-num">${c.num}</div><div class="fc-lbl">${c.lbl}</div></div>`).join("");
  }

  function renderIncomeChart() {
    const quots = DB.getQuotes();
    const months = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
    const paid   = Array(12).fill(0);
    const sent   = Array(12).fill(0);
    quots.forEach(q => {
      const m = new Date(q.date).getMonth();
      if (q.status==="paid") paid[m] += (+q.price||0);
      else if (["sent","approved"].includes(q.status)) sent[m] += (+q.price||0);
    });
    const accent = cssVar("--accent") || "#3b82f6";
    const grid = cssVar("--border") || "rgba(255,255,255,.1)";
    makeChart("chart-income-main", {
      type:"bar",
      data: { labels:months, datasets:[
        { label:"Cobrado $", data:paid, backgroundColor:"#22c55e", borderRadius:6 },
        { label:"Pendiente $", data:sent, backgroundColor:"rgba(245,158,11,.7)", borderRadius:6 },
      ] },
      options: { plugins:{ legend:{ position:"bottom", labels:{ boxWidth:12, padding:14 } } },
        scales: { x:{ grid:{ display:false } }, y:{ beginAtZero:true, grid:{ color:grid }, ticks:{ callback:v=>"$"+v } } } },
    });
  }

  function renderQuotes() {
    const search  = ($("#quote-search")?.value || "").toLowerCase();
    const fStatus = $("#quote-f-status")?.value || "";
    let list = DB.getQuotes();
    if (search) list = list.filter(q => q.client.toLowerCase().includes(search) || q.service.toLowerCase().includes(search));
    if (fStatus) list = list.filter(q => q.status === fStatus);
    const t = $("#table-quotes");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="7">No hay cotizaciones.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Cliente</th><th>Servicio</th><th>Descripción</th><th>Precio</th><th>Estado</th><th>Fecha</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(q=>`<tr>
        <td><b>${esc(q.client)}</b></td>
        <td>${esc(q.service)||"—"}</td>
        <td class="cell-wrap cell-muted">${esc(q.desc)||"—"}</td>
        <td><b>$${(+q.price||0).toLocaleString("es")}</b></td>
        <td><span class="badge ${QUOT_BADGE[q.status]||"b-draft"}">${QUOT_LBL[q.status]||q.status}</span></td>
        <td class="cell-muted">${fmt(q.date)}</td>
        <td><div class="row-actions">
          <button class="act" data-act="edit-quote" data-id="${q.id}">Editar</button>
          <button class="act ok" data-act="quote-paid" data-id="${q.id}">Pagada</button>
          <button class="act info" data-act="quote-wa" data-id="${q.id}">WhatsApp</button>
          <button class="act info" data-act="quote-copy" data-id="${q.id}">Copiar</button>
          <button class="act danger" data-act="del-quote" data-id="${q.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function quoteModal(id) {
    const q = id ? DB.getQuotes().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nueva"} cotización</h3>
      <div class="form-grid">
        <div class="field"><label>Cliente</label><input id="m-client" value="${esc(q?.client||"")}" /></div>
        <div class="field"><label>Servicio</label><input id="m-svc" value="${esc(q?.service||"")}" /></div>
        <div class="field"><label>Precio ($)</label><input id="m-price" type="number" min="0" value="${q?.price||""}" /></div>
        <div class="field"><label>Estado</label>
          <select id="m-status">
            ${["draft","sent","approved","rejected","paid"].map(s=>`<option value="${s}" ${(q?.status||"draft")===s?"selected":""}>${QUOT_LBL[s]}</option>`).join("")}
          </select>
        </div>
        <div class="field full"><label>Descripción</label><textarea id="m-desc" rows="3">${esc(q?.desc||"")}</textarea></div>
        <div class="field full"><label>Notas</label><textarea id="m-notes" rows="2">${esc(q?.notes||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="quote-save" data-id="${id||""}">Guardar</button>
      </div>`);
  }

  function saveQuote(id) {
    const client = $("#m-client").value.trim();
    if (!client) { toast("Error","El cliente es obligatorio.","err"); return; }
    const data = { client, service:$("#m-svc").value.trim(), price:parseFloat($("#m-price").value)||0,
      status:$("#m-status").value, desc:$("#m-desc").value.trim(), notes:$("#m-notes").value.trim() };
    DB.saveQuote(id ? { ...data, id } : data);
    closeModal(); renderFinances();
    if (!id) { DB.addNotification(`Nueva cotización para ${client}.`, "quote"); DB.logActivity("Cotización creada", `Cotización de $${data.price} para ${client}.`, "quote"); }
    toast("Guardado", `Cotización ${id?"actualizada":"creada"}.`);
  }

  function quoteWA(id) {
    const q = DB.getQuotes().find(x=>x.id===id); if (!q) return;
    const cfg = DB.getConfig();
    const msg = `Hola ${q.client}, te envío la cotización para ${q.service}:\n\nDescripción: ${q.desc}\nPrecio: $${q.price}\n\nPara confirmar o si tienes preguntas, escríbeme. — Ángel A. Colón`;
    const wa = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(wa, "_blank");
  }

  function quoteCopy(id) {
    const q = DB.getQuotes().find(x=>x.id===id); if (!q) return;
    const msg = `Cotización para ${q.client}\nServicio: ${q.service}\n${q.desc}\nPrecio: $${q.price}`;
    navigator.clipboard?.writeText(msg).then(() => toast("Copiado","Mensaje de cotización copiado.","info")).catch(()=>toast("Error","No se pudo copiar.","err"));
  }

  function renderFinances() {
    renderFinStats();
    renderIncomeChart();
    renderQuotes();
  }

  /* ============================================================
     BLOG
  ============================================================ */
  function renderBlog() {
    const search  = ($("#blog-search")?.value || "").toLowerCase();
    const fStatus = $("#blog-f-status")?.value || "";
    const fCat    = $("#blog-f-cat")?.value || "";
    let list = DB.getBlogPosts();
    if (search) list = list.filter(p => p.title.toLowerCase().includes(search));
    if (fStatus) list = list.filter(p => p.status === fStatus);
    if (fCat)   list = list.filter(p => p.category === fCat);
    const el = $("#blog-grid");
    if (!list.length) { el.innerHTML = `<p class="empty" style="grid-column:1/-1">No hay publicaciones.</p>`; return; }
    el.innerHTML = list.map(p => `
      <div class="blog-card">
        <div class="blog-card-header">
          <span class="badge b-off">${BLOG_CAT[p.category]||p.category}</span>
          <span class="badge ${BLOG_BADGE[p.status]||"b-draft"}">${BLOG_LBL[p.status]||p.status}</span>
        </div>
        <div class="blog-card-body">
          <div class="blog-card-title">${esc(p.title)}</div>
          <div class="blog-card-excerpt">${esc(p.content)}</div>
          <div class="blog-card-meta">📅 ${fmt(p.date)}</div>
          <div class="blog-card-actions">
            <button class="act" data-act="edit-post" data-id="${p.id}">Editar</button>
            <button class="act ok" data-act="post-publish" data-id="${p.id}">${p.status==="published"?"Ocultar":"Publicar"}</button>
            <button class="act danger" data-act="del-post" data-id="${p.id}">Eliminar</button>
          </div>
        </div>
      </div>`).join("");
  }

  function blogModal(id) {
    const p = id ? DB.getBlogPosts().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nueva"} publicación</h3>
      <div class="form-grid">
        <div class="field full"><label>Título</label><input id="m-title" value="${esc(p?.title||"")}" /></div>
        <div class="field"><label>Categoría</label>
          <select id="m-cat">
            ${Object.entries(BLOG_CAT).map(([v,l])=>`<option value="${v}" ${(p?.category||"tech")===v?"selected":""}>${l}</option>`).join("")}
          </select>
        </div>
        <div class="field"><label>Estado</label>
          <select id="m-status">
            ${["draft","published","hidden"].map(s=>`<option value="${s}" ${(p?.status||"draft")===s?"selected":""}>${BLOG_LBL[s]}</option>`).join("")}
          </select>
        </div>
        <div class="field full"><label>Contenido</label><textarea id="m-content" rows="6">${esc(p?.content||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="post-save" data-id="${id||""}">Guardar</button>
      </div>`, true);
  }

  function saveBlogPost(id) {
    const title = $("#m-title").value.trim();
    if (!title) { toast("Error","El título es obligatorio.","err"); return; }
    const data = { title, category:$("#m-cat").value, status:$("#m-status").value,
      content:$("#m-content").value.trim(), visible:$("#m-status").value==="published" };
    DB.saveBlogPost(id ? { ...data, id } : data);
    closeModal(); renderBlog();
    toast("Guardado", `Publicación ${id?"actualizada":"creada"}.`);
  }

  /* ============================================================
     ARCHIVOS
  ============================================================ */
  function renderFiles() {
    const search = ($("#file-search")?.value || "").toLowerCase();
    const fCat   = $("#file-f-cat")?.value || "";
    let list = DB.getFiles();
    if (search) list = list.filter(f => f.name.toLowerCase().includes(search));
    if (fCat)   list = list.filter(f => f.category === fCat);
    const el = $("#files-grid");
    if (!list.length) { el.innerHTML = `<div class="file-empty">No hay archivos guardados.</div>`; return; }
    el.innerHTML = list.map(f => {
      const isImage = f.type && f.type.startsWith("image/");
      const preview = f.dataUrl
        ? `<img src="${f.dataUrl}" alt="${esc(f.name)}" />`
        : (isImage ? "🖼️" : f.type?.includes("pdf") ? "📄" : f.type?.includes("text") ? "📝" : "📁");
      return `<div class="file-card">
        <div class="file-card-preview">${preview}</div>
        <div class="file-card-name" title="${esc(f.name)}">${esc(f.name)}</div>
        <div class="file-card-meta">${FILE_CAT[f.category]||f.category} · ${f.sizeStr||""}</div>
        <div class="row-actions" style="justify-content:center">
          <button class="act danger" data-act="del-file" data-id="${f.id}">Eliminar</button>
        </div>
      </div>`;
    }).join("");
  }

  function handleFileUpload(files) {
    const catOpts = Object.entries(FILE_CAT).map(([v,l])=>`<option value="${v}">${l}</option>`).join("");
    openModal(`<h3>Subir archivo(s)</h3>
      <p class="muted" style="font-size:.85rem;margin-bottom:12px">Se guardará metadata. Las imágenes pequeñas se previewan.</p>
      <div class="field">
        <label>Categoría</label>
        <select id="m-file-cat"><option value="">Selecciona categoría</option>${catOpts}</select>
      </div>
      <div id="file-list-preview" style="margin-top:12px;font-size:.85rem;color:var(--muted)">
        ${[...files].map(f=>`<div>📎 ${esc(f.name)} (${(f.size/1024).toFixed(1)} KB)</div>`).join("")}
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="files-confirm">Confirmar subida</button>
      </div>`);
    // Guardar referencia temporal
    window._pendingFiles = files;
  }

  function confirmFileUpload() {
    const files = window._pendingFiles;
    const cat = $("#m-file-cat").value || "document";
    if (!files) return;
    let done = 0;
    const total = files.length;
    [...files].forEach(f => {
      const isSmallImage = f.type.startsWith("image/") && f.size < 500 * 1024;
      if (isSmallImage) {
        const reader = new FileReader();
        reader.onload = () => {
          DB.saveFile({ name:f.name, type:f.type, sizeStr:(f.size/1024).toFixed(1)+"KB", category:cat, dataUrl:reader.result });
          done++;
          if (done===total) { closeModal(); renderFiles(); toast("Subido","Archivos guardados."); }
        };
        reader.readAsDataURL(f);
      } else {
        DB.saveFile({ name:f.name, type:f.type, sizeStr:(f.size/1024).toFixed(1)+"KB", category:cat, dataUrl:"" });
        done++;
        if (done===total) { closeModal(); renderFiles(); toast("Subido","Archivos guardados."); }
      }
    });
    window._pendingFiles = null;
  }

  /* ============================================================
     ACTIVIDAD
  ============================================================ */
  function renderActivity() {
    const list = DB.getActivity();
    const el = $("#activity-list");
    if (!list.length) { el.innerHTML = `<p class="empty">No hay actividad registrada.</p>`; return; }
    el.innerHTML = list.map(a => `
      <div class="activity-item act-${a.type}">
        <div class="activity-ico">${ACT_ICONS[a.type]||"📋"}</div>
        <div class="activity-body">
          <div class="activity-action">${esc(a.action)}</div>
          <div class="activity-desc">${esc(a.description)}</div>
          <div class="activity-date">${fmtFull(a.date)} · por ${esc(a.user)}</div>
        </div>
      </div>`).join("");
  }

  /* ============================================================
     RESEÑAS
  ============================================================ */
  function renderReviews() {
    const search  = ($("#rev-search")?.value || "").toLowerCase();
    const fStatus = $("#rev-f-status")?.value || "";
    let list = DB.getReviews();
    if (search) list = list.filter(r => r.name.toLowerCase().includes(search) || r.comment.toLowerCase().includes(search));
    if (fStatus) list = list.filter(r => r.status === fStatus);
    const t = $("#table-reviews");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="7">No hay reseñas.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Cliente</th><th>Servicio</th><th>Calificación</th><th>Comentario</th><th>Respuesta</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(r=>`<tr>
        <td><b>${esc(r.name)}</b><br><span class="cell-muted">${fmt(r.date)}</span></td>
        <td>${esc(r.service)||"—"}</td>
        <td><span class="stars">${"★".repeat(+r.rating)}${"☆".repeat(5-r.rating)}</span></td>
        <td class="cell-wrap">${esc(r.comment)}</td>
        <td class="cell-wrap cell-muted">${esc(r.reply)||"—"}</td>
        <td><span class="badge ${REV_BADGE[r.status]||"b-pending"}">${REV_LBL[r.status]||r.status}</span></td>
        <td><div class="row-actions">
          <button class="act ok" data-act="rev-approve" data-id="${r.id}">Aprobar</button>
          <button class="act" data-act="rev-reject" data-id="${r.id}">Rechazar</button>
          <button class="act info" data-act="rev-reply" data-id="${r.id}">Responder</button>
          <button class="act danger" data-act="rev-del" data-id="${r.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function replyModal(id) {
    const r = DB.getReviews().find(x=>x.id===id); if (!r) return;
    openModal(`<h3>Responder reseña de ${esc(r.name)}</h3>
      <div class="detail-row" style="margin-bottom:12px"><span class="dl">Comentario</span><span class="dv">${esc(r.comment)}</span></div>
      <div class="field full"><label>Tu respuesta</label><textarea id="m-reply" rows="4">${esc(r.reply||"")}</textarea></div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="rev-save-reply" data-id="${id}">Guardar respuesta</button>
      </div>`);
  }

  /* ============================================================
     PROYECTOS
  ============================================================ */
  function renderProjects() {
    const search  = ($("#proj-search")?.value || "").toLowerCase();
    const fStatus = $("#proj-f-status")?.value || "";
    let list = DB.getProjects();
    if (search) list = list.filter(p => p.name.toLowerCase().includes(search));
    if (fStatus) list = list.filter(p => p.status === fStatus || (fStatus==="published"&&p.active));
    const t = $("#table-projects");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="8">No hay proyectos.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Proyecto</th><th>Categoría</th><th>Tecnologías</th><th>Estado</th><th>Visitas</th><th>Destacado</th><th>URL</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(p=>`<tr>
        <td><b>${esc(p.name)}</b><br><span class="cell-muted">${esc(p.client)||""}</span></td>
        <td>${CAT_LBL[p.cat]||esc(p.cat)}</td>
        <td class="cell-muted">${esc(p.tech)||"—"}</td>
        <td><span class="badge ${PROJ_BADGE[p.status]||"b-published"}">${PROJ_LBL[p.status]||(p.active?"Publicado":"Oculto")}</span></td>
        <td class="cell-muted">${p.visits||0}</td>
        <td>${p.featured?"⭐":"—"}</td>
        <td><a href="${esc(p.url)}" target="_blank" rel="noopener" class="cell-muted">Abrir ↗</a></td>
        <td><div class="row-actions">
          <button class="act" data-act="proj-edit" data-id="${p.id}">Editar</button>
          <button class="act" data-act="proj-toggle" data-id="${p.id}">${p.active?"Ocultar":"Mostrar"}</button>
          <button class="act danger" data-act="proj-del" data-id="${p.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function projectModal(id) {
    const p = id ? DB.getProjects().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nuevo"} proyecto</h3>
      <div class="form-grid">
        <div class="field full"><label>Nombre</label><input id="m-name" value="${esc(p?.name||"")}" /></div>
        <div class="field full"><label>URL</label><input id="m-url" type="url" value="${esc(p?.url||"")}" /></div>
        <div class="field"><label>Cliente</label><input id="m-client" value="${esc(p?.client||"")}" /></div>
        <div class="field"><label>Tecnologías</label><input id="m-tech" placeholder="HTML, CSS, JS" value="${esc(p?.tech||"")}" /></div>
        <div class="field"><label>Categoría</label>
          <select id="m-cat">${Object.entries(CAT_LBL).map(([v,l])=>`<option value="${v}" ${p?.cat===v?"selected":""}>${l}</option>`).join("")}</select>
        </div>
        <div class="field"><label>Estado</label>
          <select id="m-status">${Object.entries(PROJ_LBL).map(([v,l])=>`<option value="${v}" ${(p?.status||"published")===v?"selected":""}>${l}</option>`).join("")}</select>
        </div>
        <div class="field"><label>Fecha</label><input id="m-date" type="date" value="${p?.date||today()}" /></div>
        <div class="field" style="align-items:center;justify-content:center;gap:8px">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
            <input id="m-featured" type="checkbox" ${p?.featured?"checked":""} style="width:16px;height:16px" />
            Destacado
          </label>
        </div>
        <div class="field full"><label>Descripción (Español)</label><textarea id="m-des" rows="2">${esc(p?.desc_es||"")}</textarea></div>
        <div class="field full"><label>Description (English)</label><textarea id="m-den" rows="2">${esc(p?.desc_en||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="proj-save" data-id="${id||""}">Guardar</button>
      </div>`, true);
  }

  function saveProject(id) {
    const name = $("#m-name").value.trim();
    const url  = $("#m-url").value.trim();
    if (!name||!url) { toast("Error","Nombre y URL son obligatorios.","err"); return; }
    const status = $("#m-status").value;
    DB.saveProject({ id:id||undefined, name, url, client:$("#m-client").value.trim(),
      tech:$("#m-tech").value.trim(), cat:$("#m-cat").value, status,
      active:status==="published", date:$("#m-date").value,
      featured:$("#m-featured").checked,
      desc_es:$("#m-des").value.trim(), desc_en:$("#m-den").value.trim() });
    closeModal(); renderProjects(); renderBadges();
    DB.logActivity("Proyecto "+(id?"actualizado":"creado"), `Proyecto: ${name}.`, "project");
    toast("Guardado","Proyecto guardado.");
  }

  /* ============================================================
     SERVICIOS
  ============================================================ */
  function renderServices() {
    const list = DB.getServices();
    const t = $("#table-services");
    if (!list.length) { t.innerHTML = `<tbody><tr><td class="empty-cell" colspan="7">No hay servicios.</td></tr></tbody>`; return; }
    t.innerHTML = `<thead><tr><th>Servicio</th><th>Categoría</th><th>Descripción</th><th>Precio desde</th><th>Popular</th><th>Estado</th><th>Acciones</th></tr></thead>
      <tbody>${list.map(s=>`<tr>
        <td><span style="font-size:1.2rem">${esc(s.icon||"🛠️")}</span> <b>${esc(s.name_es)}</b><br><span class="cell-muted">${esc(s.name_en)}</span></td>
        <td class="cell-muted">${s.category==="web"?"🌐 Web":"🔧 Técnico"}</td>
        <td class="cell-wrap cell-muted">${esc(s.desc_es)}</td>
        <td>${s.price?`$${s.price}`:"—"}</td>
        <td>${s.popular?"⭐":"—"}</td>
        <td><span class="badge ${s.active?"b-approved":"b-off"}">${s.active?"Activo":"Inactivo"}</span></td>
        <td><div class="row-actions">
          <button class="act" data-act="svc-edit" data-id="${s.id}">Editar</button>
          <button class="act" data-act="svc-toggle" data-id="${s.id}">${s.active?"Desactivar":"Activar"}</button>
          <button class="act danger" data-act="svc-del" data-id="${s.id}">Eliminar</button>
        </div></td>
      </tr>`).join("")}</tbody>`;
  }

  function serviceModal(id) {
    const s = id ? DB.getServices().find(x=>x.id===id) : {};
    openModal(`<h3>${id?"Editar":"Nuevo"} servicio</h3>
      <div class="form-grid">
        <div class="field"><label>Icono (emoji)</label><input id="m-icon" value="${esc(s?.icon||"🛠️")}" /></div>
        <div class="field"><label>Nombre (Español)</label><input id="m-nes" value="${esc(s?.name_es||"")}" /></div>
        <div class="field"><label>Name (English)</label><input id="m-nen" value="${esc(s?.name_en||"")}" /></div>
        <div class="field"><label>Precio desde ($)</label><input id="m-price" type="number" min="0" value="${s?.price||""}" /></div>
        <div class="field"><label>Duración estimada</label><input id="m-duration" value="${esc(s?.duration||"")}" placeholder="Ej: 2-3 días" /></div>
        <div class="field"><label>Categoría</label>
          <select id="m-cat">
            <option value="web" ${s?.category==="web"?"selected":""}>🌐 Web</option>
            <option value="tech" ${s?.category==="tech"?"selected":""}>🔧 Técnico</option>
          </select>
        </div>
        <div class="field" style="align-items:center;justify-content:center;gap:8px">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
            <input id="m-popular" type="checkbox" ${s?.popular?"checked":""} style="width:16px;height:16px" />
            Servicio popular
          </label>
        </div>
        <div class="field full"><label>Descripción (Español)</label><textarea id="m-des" rows="2">${esc(s?.desc_es||"")}</textarea></div>
        <div class="field full"><label>Description (English)</label><textarea id="m-den" rows="2">${esc(s?.desc_en||"")}</textarea></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-primary" data-act="svc-save" data-id="${id||""}">Guardar</button>
      </div>`, true);
  }

  function saveService(id) {
    const name_es = $("#m-nes").value.trim();
    if (!name_es) { toast("Error","El nombre es obligatorio.","err"); return; }
    DB.saveService({ id:id||undefined, icon:$("#m-icon").value.trim()||"🛠️",
      name_es, name_en:$("#m-nen").value.trim()||name_es,
      price:parseFloat($("#m-price").value)||0, duration:$("#m-duration").value.trim(),
      category:$("#m-cat").value, popular:$("#m-popular").checked,
      desc_es:$("#m-des").value.trim(), desc_en:$("#m-den").value.trim(),
      active:id?DB.getServices().find(x=>x.id===id)?.active??true:true });
    closeModal(); renderServices();
    DB.logActivity("Servicio "+(id?"actualizado":"creado"), `Servicio: ${name_es}.`, "service");
    toast("Guardado","Servicio guardado.");
  }

  /* ============================================================
     PERSONALIZACIÓN
  ============================================================ */
  function loadCustomization() {
    const c = DB.getConfig();
    $("#pg-hero-es").value    = c.heroDesc_es || "";
    $("#pg-hero-en").value    = c.heroDesc_en || "";
    $("#pg-about-es").value   = c.aboutText_es || "";
    $("#pg-about-en").value   = c.aboutText_en || "";
    $("#pg-years").value      = c.years ?? "";
    $("#pg-color").value      = c.primaryColor || "#3b82f6";
    $("#pg-theme").value      = c.defaultTheme || "dark";
    $("#pg-lang").value       = c.defaultLang || "es";
    $("#pg-contact-es").value = c.contactText_es || "";
    $("#pg-contact-en").value = c.contactText_en || "";
    $("#vis-projects").checked = c.visProjects !== false;
    $("#vis-services").checked = c.visServices !== false;
    $("#vis-reviews").checked  = c.visReviews !== false;
    $("#vis-contact").checked  = c.visContact !== false;
    updatePreview();
  }

  function saveCustomization() {
    DB.saveConfig({
      heroDesc_es: $("#pg-hero-es").value.trim(),
      heroDesc_en: $("#pg-hero-en").value.trim(),
      aboutText_es: $("#pg-about-es").value.trim(),
      aboutText_en: $("#pg-about-en").value.trim(),
      years: parseFloat($("#pg-years").value)||0,
      primaryColor: $("#pg-color").value,
      defaultTheme: $("#pg-theme").value,
      defaultLang: $("#pg-lang").value,
      contactText_es: $("#pg-contact-es").value.trim(),
      contactText_en: $("#pg-contact-en").value.trim(),
      visProjects: $("#vis-projects").checked,
      visServices: $("#vis-services").checked,
      visReviews:  $("#vis-reviews").checked,
      visContact:  $("#vis-contact").checked,
    });
    DB.logActivity("Personalización actualizada","Cambios guardados en la página pública.","config");
    toast("Guardado","Cambios guardados. Recarga el sitio para verlos.");
    updatePreview();
  }

  function updatePreview() {
    const color = $("#pg-color")?.value || "#3b82f6";
    const heroText = $("#pg-hero-es")?.value || "Desarrollador web...";
    const prev = $("#prev-name-grad");
    if (prev) prev.style.background = `linear-gradient(135deg, ${color}, #22d3ee)`;
    if (prev) { prev.style.webkitBackgroundClip = "text"; prev.style.backgroundClip = "text"; prev.style.color = "transparent"; }
    const prevBtn = $("#prev-btn-p");
    if (prevBtn) prevBtn.style.background = `linear-gradient(135deg, ${color}, #22d3ee)`;
    const heroDesc = $("#prev-hero-text");
    if (heroDesc) heroDesc.textContent = heroText.slice(0, 80) + (heroText.length>80?"...":"");
  }

  /* ============================================================
     SEO
  ============================================================ */
  function loadSEO() {
    const c = DB.getConfig();
    $("#seo-title").value    = c.seoTitle || "";
    $("#seo-desc").value     = c.seoDesc || "";
    $("#seo-keywords").value = c.seoKeywords || "";
    $("#seo-author").value   = c.seoAuthor || "";
    $("#seo-url").value      = c.seoUrl || "";
    $("#seo-image").value    = c.seoImage || "";
    updateSEOPreview();
  }

  function saveSEO() {
    DB.saveConfig({
      seoTitle:    $("#seo-title").value.trim(),
      seoDesc:     $("#seo-desc").value.trim(),
      seoKeywords: $("#seo-keywords").value.trim(),
      seoAuthor:   $("#seo-author").value.trim(),
      seoUrl:      $("#seo-url").value.trim(),
      seoImage:    $("#seo-image").value.trim(),
    });
    toast("Guardado","Configuración SEO guardada.");
    updateSEOPreview();
  }

  function updateSEOPreview() {
    const title = $("#seo-title")?.value || "Título del sitio";
    const desc  = $("#seo-desc")?.value || "Descripción del sitio...";
    const el1 = $("#seo-g-title"); if (el1) el1.textContent = title.slice(0,60);
    const el2 = $("#seo-g-desc");  if (el2) el2.textContent = desc.slice(0,155);
    const el3 = $("#seo-s-title"); if (el3) el3.textContent = title.slice(0,60);
    const el4 = $("#seo-s-desc");  if (el4) el4.textContent = desc.slice(0,100);
  }

  /* ============================================================
     CONFIGURACIÓN GENERAL
  ============================================================ */
  function loadSettings() {
    const c = DB.getConfig();
    const s = DB.getSecurity();
    $("#set-name").value     = c.siteName || "";
    $("#set-email").value    = c.email || "";
    $("#set-phone").value    = c.phone || "";
    $("#set-wa").value       = c.whatsapp || "";
    const social = c.social || {};
    $("#set-github").value   = social.github || "";
    $("#set-linkedin").value = social.linkedin || "";
    $("#set-facebook").value = social.facebook || "";
    $("#set-instagram").value= social.instagram || "";
    $("#set-maint").checked  = !!c.maintenance;
    $("#set-maint-msg").value = c.maintMessage || "";
    const maintDate = $("#set-maint-date"); if (maintDate) maintDate.value = c.maintDate || "";
    const maintWa = $("#set-maint-wa"); if (maintWa) maintWa.checked = c.maintWa !== false;
    const maintEmail = $("#set-maint-email"); if (maintEmail) maintEmail.checked = c.maintEmail !== false;
    toggleMaintOptions(!!c.maintenance);
    // Seguridad
    $("#sec-last").textContent  = s.lastAccess ? fmtFull(s.lastAccess) : "—";
    $("#sec-fails").textContent = s.failedAttempts || 0;
    $("#sec-user").value = s.user || "admin";
    updateMaintPreview();
  }

  function toggleMaintOptions(show) {
    $("#maint-options").style.display = show ? "block" : "none";
  }

  function saveSettings() {
    DB.saveConfig({
      siteName:  $("#set-name").value.trim(),
      email:     $("#set-email").value.trim(),
      phone:     $("#set-phone").value.trim(),
      whatsapp:  $("#set-wa").value.replace(/\D/g, ""),
      social: {
        github:   $("#set-github").value.trim(),
        linkedin: $("#set-linkedin").value.trim(),
        facebook: $("#set-facebook").value.trim(),
        instagram:$("#set-instagram").value.trim(),
      },
    });
    DB.logActivity("Configuración actualizada","Datos generales actualizados.","config");
    toast("Guardado","Configuración guardada.");
  }

  function saveMaint() {
    DB.saveConfig({
      maintenance:  $("#set-maint").checked,
      maintMessage: $("#set-maint-msg").value.trim(),
      maintDate:    $("#set-maint-date").value,
      maintWa:      $("#set-maint-wa").checked,
      maintEmail:   $("#set-maint-email").checked,
    });
    toast("Guardado","Configuración de mantenimiento guardada.");
    updateMaintPreview();
  }

  function updateMaintPreview() {
    const msg  = $("#set-maint-msg")?.value || "Sitio en mantenimiento. Vuelve pronto.";
    const date = $("#set-maint-date")?.value;
    const el1 = $("#maint-prev-title"); if (el1) el1.textContent = msg;
    const el2 = $("#maint-prev-date");  if (el2) el2.textContent = date ? "Regresa el " + fmt(date) : "";
  }

  function saveSecurity() {
    const user = $("#sec-user").value.trim();
    const pass = $("#sec-pass").value.trim();
    if (!user) { toast("Error","El usuario es obligatorio.","err"); return; }
    DB.saveSecurity({ user, pass: pass || DB.getSecurity().pass });
    toast("Guardado","Credenciales demo actualizadas. Recarga para aplicar.","warn");
  }

  /* ============================================================
     EXPORTAR / IMPORTAR / RESET
  ============================================================ */
  function exportData() {
    const blob = new Blob([DB.exportAll()], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "portafolio-datos.json"; a.click();
    URL.revokeObjectURL(a.href);
    DB.logActivity("Datos exportados","Exportación completa en JSON.","data");
    toast("Exportado","Datos descargados en JSON.");
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = () => {
      openModal(`<h3>Confirmar importación</h3>
        <p class="muted" style="margin-bottom:12px">⚠️ Esto reemplazará todos los datos actuales con los del archivo. Esta acción no se puede deshacer.</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
          <button class="btn btn-primary" data-act="import-confirm">Sí, importar</button>
        </div>`);
      window._importData = reader.result;
    };
    reader.readAsText(file);
  }

  function resetDemo() {
    openModal(`<h3>⚠️ Restaurar datos demo</h3>
      <p class="muted" style="margin-bottom:12px">Esto borrará TODOS los datos actuales y restaurará los datos demo de ejemplo. No se puede deshacer.</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
        <button class="btn btn-ghost" data-act="reset-confirm2" style="border-color:rgba(248,113,113,.4);color:#f87171">Confirmar restauración</button>
      </div>`);
  }

  function exportCSV(type) {
    let rows, cols, filename;
    if (type==="requests") {
      rows = DB.getRequests();
      cols = [{key:"name",label:"Nombre"},{key:"email",label:"Email"},{key:"phone",label:"Teléfono"},{key:"service",label:"Servicio"},{key:"status",label:"Estado"},{key:"date",label:"Fecha"}];
      filename = "solicitudes.csv";
    } else if (type==="clients") {
      rows = DB.getClients();
      cols = [{key:"name",label:"Nombre"},{key:"email",label:"Email"},{key:"phone",label:"Teléfono"},{key:"service",label:"Servicio"},{key:"status",label:"Estado"}];
      filename = "clientes.csv";
    } else if (type==="quotes") {
      rows = DB.getQuotes();
      cols = [{key:"client",label:"Cliente"},{key:"service",label:"Servicio"},{key:"price",label:"Precio"},{key:"status",label:"Estado"},{key:"date",label:"Fecha"}];
      filename = "cotizaciones.csv";
    } else {
      rows = DB.getReviews();
      cols = [{key:"name",label:"Nombre"},{key:"service",label:"Servicio"},{key:"rating",label:"Calificación"},{key:"status",label:"Estado"},{key:"date",label:"Fecha"}];
      filename = "reseñas.csv";
    }
    DB.downloadCSV(DB.toCSV(rows, cols), filename);
    toast("Exportado","CSV descargado.");
  }

  function printReport() {
    const c = DB.getConfig();
    const reqs = DB.getRequests();
    const done = reqs.filter(r=>r.status==="done").length;
    const inc  = DB.getQuotes().filter(q=>q.status==="paid").reduce((s,q)=>s+(+q.price||0),0);
    const w = window.open("","_blank");
    w.document.write(`<html><head><title>Reporte Mensual</title><style>
      body{font-family:Arial,sans-serif;padding:30px;color:#1e293b}
      h1{color:#1d4ed8}h2{color:#334155;margin-top:20px}
      table{width:100%;border-collapse:collapse;margin-top:10px}
      th,td{text-align:left;padding:8px 12px;border:1px solid #e2e8f0}
      th{background:#f8fafc;font-weight:600}
      .stat{display:inline-block;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 20px;margin:6px;text-align:center}
      .stat b{display:block;font-size:1.5rem;color:#1d4ed8}
      @media print{body{padding:0}}
    </style></head><body>
    <h1>${esc(c.siteName)} — Reporte Mensual</h1>
    <p>Generado el ${new Date().toLocaleDateString("es-PR",{day:"2-digit",month:"long",year:"numeric"})}</p>
    <div>
      <div class="stat"><b>${reqs.length}</b>Solicitudes totales</div>
      <div class="stat"><b>${done}</b>Completadas</div>
      <div class="stat"><b>$${inc}</b>Ingresos cobrados</div>
      <div class="stat"><b>${DB.getClients().length}</b>Clientes</div>
    </div>
    <h2>Solicitudes recientes</h2>
    <table><tr><th>Cliente</th><th>Servicio</th><th>Estado</th><th>Fecha</th></tr>
      ${reqs.slice(0,10).map(r=>`<tr><td>${r.name}</td><td>${r.service}</td><td>${STATUS_LBL[r.status]}</td><td>${r.date}</td></tr>`).join("")}
    </table>
    </body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 400);
  }

  /* ============================================================
     RENDER ALL (init de cada sección al cargar)
  ============================================================ */
  function renderAll() {
    renderBadges();
    renderDashboard();
    renderRequests();
    renderClients();
    renderReviews();
    renderProjects();
    renderServices();
    renderTasks();
    renderFinances();
    renderBlog();
    renderFiles();
    renderActivity();
    loadSettings();
    loadCustomization();
    loadSEO();
  }

  /* ============================================================
     DELEGACIÓN DE ACCIONES
  ============================================================ */
  function handleAction(e) {
    const btn = e.target.closest("[data-act]"); if (!btn) return;
    const id  = btn.dataset.id;
    const act = btn.dataset.act;
    resetInactivity();

    switch (act) {
      /* Solicitudes */
      case "view-req":        viewRequest(id); break;
      case "st-pending":      DB.updateRequest(id,{status:"pending"}); renderRequests(); renderBadges(); closeModal(); toast("Actualizado","Marcada como pendiente."); break;
      case "st-process":      DB.updateRequest(id,{status:"process"}); renderRequests(); renderBadges(); closeModal(); toast("Actualizado","Marcada en proceso."); break;
      case "st-done":         DB.updateRequest(id,{status:"done"});    renderRequests(); renderBadges(); closeModal(); DB.logActivity("Solicitud completada","Solicitud marcada como completada.","request"); toast("Completado","Solicitud completada."); break;
      case "del-req":         DB.deleteRequest(id); renderRequests(); renderBadges(); toast("Eliminado","Solicitud eliminada."); break;
      case "req-save":        saveRequest(id||undefined); break;
      case "req-wa":          { const r=DB.getRequests().find(x=>x.id===id); if(r){ const cfg=DB.getConfig(); window.open(`https://wa.me/${r.phone.replace(/\D/g,"")}?text=${encodeURIComponent("Hola "+r.name+", te contacto sobre tu solicitud de "+r.service+".")}`, "_blank"); } } break;
      case "req-save-notes":  { const notes=$("#req-notes")?.value||""; DB.updateRequest(id,{notes}); closeModal(); renderRequests(); toast("Guardado","Notas guardadas."); } break;

      /* Clientes */
      case "view-client":     viewClient(id); break;
      case "edit-client":     closeModal(); clientModal(id); break;
      case "client-save":     saveClient(id||undefined); break;
      case "del-client":      DB.deleteClient(id); renderClients(); toast("Eliminado","Cliente eliminado."); break;
      case "client-wa":       { const c=DB.getClients().find(x=>x.id===id); if(c){ window.open(`https://wa.me/${c.phone.replace(/\D/g,"")}?text=${encodeURIComponent("Hola "+c.name+", te contacto de Ángel.dev.")}`, "_blank"); } } break;

      /* Calendario */
      case "event-save":      saveEvent(); break;
      case "event-done":      { const evs=DB.getEvents(); DB.saveEvent({...evs.find(x=>x.id===id),status:"completed"}); renderCalendar(); toast("Completado","Evento completado."); } break;
      case "del-event":       DB.deleteEvent(id); renderCalendar(); toast("Eliminado","Evento eliminado."); break;

      /* Tareas */
      case "edit-task":       taskModal(id); break;
      case "task-save":       saveTask(id||undefined); break;
      case "toggle-task":     DB.toggleTask(id); renderTasks(); renderBadges(); toast("Actualizado","Tarea actualizada."); break;
      case "del-task":        DB.deleteTask(id); renderTasks(); renderBadges(); toast("Eliminado","Tarea eliminada."); break;

      /* Cotizaciones */
      case "edit-quote":      quoteModal(id); break;
      case "quote-save":      saveQuote(id||undefined); break;
      case "del-quote":       DB.deleteQuote(id); renderFinances(); toast("Eliminado","Cotización eliminada."); break;
      case "quote-paid":      DB.updateQuoteStatus(id,"paid"); renderFinances(); DB.logActivity("Cotización pagada",`Cotización marcada como pagada.`,"quote"); toast("Pagada","Cotización marcada como pagada."); break;
      case "quote-wa":        quoteWA(id); break;
      case "quote-copy":      quoteCopy(id); break;

      /* Blog */
      case "edit-post":       blogModal(id); break;
      case "post-save":       saveBlogPost(id||undefined); break;
      case "post-publish":    { const p=DB.getBlogPosts().find(x=>x.id===id); if(p){ DB.saveBlogPost({...p,status:p.status==="published"?"hidden":"published",visible:p.status!=="published"}); renderBlog(); toast("Actualizado","Estado de publicación cambiado."); } } break;
      case "del-post":        DB.deleteBlogPost(id); renderBlog(); toast("Eliminado","Publicación eliminada."); break;

      /* Archivos */
      case "del-file":        DB.deleteFile(id); renderFiles(); toast("Eliminado","Archivo eliminado."); break;
      case "files-confirm":   confirmFileUpload(); break;

      /* Reseñas */
      case "rev-approve":     DB.setReviewStatus(id,"approved"); renderReviews(); renderBadges(); DB.logActivity("Reseña aprobada","Reseña aprobada y publicada.","review"); toast("Aprobada","La reseña ya aparece en el sitio."); break;
      case "rev-reject":      DB.setReviewStatus(id,"rejected"); renderReviews(); renderBadges(); toast("Rechazada","La reseña fue rechazada."); break;
      case "rev-del":         DB.deleteReview(id); renderReviews(); renderBadges(); toast("Eliminado","Reseña eliminada."); break;
      case "rev-reply":       replyModal(id); break;
      case "rev-save-reply":  { const reply=$("#m-reply")?.value||""; DB.updateReview(id,{reply}); closeModal(); renderReviews(); toast("Guardado","Respuesta guardada."); } break;

      /* Proyectos */
      case "proj-edit":       projectModal(id); break;
      case "proj-save":       saveProject(id||undefined); break;
      case "proj-toggle":     DB.toggleProject(id); renderProjects(); toast("Actualizado","Visibilidad cambiada."); break;
      case "proj-del":        DB.deleteProject(id); renderProjects(); renderBadges(); toast("Eliminado","Proyecto eliminado."); break;

      /* Servicios */
      case "svc-edit":        serviceModal(id); break;
      case "svc-save":        saveService(id||undefined); break;
      case "svc-toggle":      DB.toggleService(id); renderServices(); toast("Actualizado","Estado del servicio cambiado."); break;
      case "svc-del":         DB.deleteService(id); renderServices(); toast("Eliminado","Servicio eliminado."); break;

      /* Quick actions del dashboard */
      case "quick-request":   switchView("requests"); setTimeout(()=>requestModal(null), 100); break;
      case "quick-client":    switchView("clients");  setTimeout(()=>clientModal(null), 100); break;
      case "quick-task":      switchView("tasks");    setTimeout(()=>taskModal(null), 100); break;
      case "quick-quote":     switchView("finances"); setTimeout(()=>quoteModal(null), 100); break;
      case "quick-project":   switchView("projects"); setTimeout(()=>projectModal(null), 100); break;
      case "quick-event":     switchView("calendar"); setTimeout(()=>eventModal(today()), 100); break;

      /* Importar / Reset */
      case "import-confirm":  { try { DB.importAll(window._importData); closeModal(); renderAll(); DB.logActivity("Datos importados","Importación desde JSON.","data"); toast("Importado","Datos importados correctamente."); } catch { toast("Error","JSON inválido.","err"); } window._importData=null; } break;
      case "reset-confirm2":  { openModal(`<h3>⚠️ ¿Estás seguro?</h3><p class="muted">Esta es la confirmación final. Todos los datos se perderán.</p><div class="modal-actions"><button class="btn btn-ghost" data-act="modal-close">Cancelar</button><button class="btn btn-ghost" data-act="reset-final" style="border-color:rgba(248,113,113,.4);color:#f87171">Borrar todo y restaurar</button></div>`); } break;
      case "reset-final":     DB.resetDemo(); closeModal(); renderAll(); toast("Restaurado","Datos demo restaurados."); break;

      /* Navegación desde profile dropdown */
      case "modal-close":     closeModal(); break;
    }
  }

  /* ============================================================
     INIT
  ============================================================ */
  function init() {
    // Tema
    const savedTheme = (() => { try { return localStorage.getItem("aacn_theme"); } catch { return null; } })();
    applyTheme(savedTheme || DB.getConfig().defaultTheme || "dark");

    // Login
    $("#login-form").addEventListener("submit", checkLogin);
    $("#toggle-pass").addEventListener("click", () => {
      const inp = $("#login-pass");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    // Sidebar y navegación
    $$(".side-link[data-view]", $("#side-nav")).forEach(b =>
      b.addEventListener("click", () => switchView(b.dataset.view)));
    $$(".profile-item[data-view]").forEach(b =>
      b.addEventListener("click", () => { closeAllDropdowns(); switchView(b.dataset.view); }));
    $("#open-sidebar").addEventListener("click", openSidebar);
    $("#close-sidebar").addEventListener("click", closeSidebar);
    $("#sidebar-overlay").addEventListener("click", closeSidebar);
    $("#logout").addEventListener("click", logout);
    $("#view-site").addEventListener("click", () => window.location.href = "index.html");
    $("#profile-logout").addEventListener("click", logout);
    $("#admin-theme").addEventListener("click", toggleTheme);

    // Topbar dropdowns
    $("#notif-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      const dd = $("#notif-dropdown");
      const isOpen = dd.style.display !== "none";
      closeAllDropdowns();
      if (!isOpen) { renderNotifList(); dd.style.display = "block"; }
    });
    $("#profile-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      const dd = $("#profile-dropdown");
      const isOpen = dd.style.display !== "none";
      closeAllDropdowns();
      if (!isOpen) dd.style.display = "block";
    });
    $("#mark-read-btn").addEventListener("click", () => { DB.markNotifsRead(); renderNotifCount(); renderNotifList(); });
    $("#clear-notifs-btn").addEventListener("click", () => { DB.clearNotifications(); renderNotifCount(); renderNotifList(); });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".notif-wrap") && !e.target.closest(".profile-wrap")) closeAllDropdowns();
      if (!e.target.closest(".search-wrap")) $("#search-results").style.display = "none";
    });

    // Buscador global
    $("#global-search").addEventListener("input", (e) => {
      globalSearch(e.target.value.trim().toLowerCase());
    });
    document.addEventListener("click", (e) => {
      const item = e.target.closest(".search-item[data-view]");
      if (item) { $("#global-search").value = ""; $("#search-results").style.display = "none"; switchView(item.dataset.view); }
    });

    // Botones de agregar
    $("#add-project").addEventListener("click",    () => projectModal(null));
    $("#add-service").addEventListener("click",    () => serviceModal(null));
    $("#add-request-btn").addEventListener("click",() => requestModal(null));
    $("#add-client-btn").addEventListener("click", () => clientModal(null));
    $("#add-task-btn").addEventListener("click",   () => taskModal(null));
    $("#add-quote-btn").addEventListener("click",  () => quoteModal(null));
    $("#add-post-btn").addEventListener("click",   () => blogModal(null));
    $("#add-event-btn").addEventListener("click",  () => eventModal(today()));

    // Archivos
    $("#file-input").addEventListener("change", (e) => {
      if (e.target.files.length) { handleFileUpload(e.target.files); e.target.value = ""; }
    });

    // Filtros en tiempo real
    $$("[id$='-search'],[id^='req-f'],[id^='client-f'],[id^='task-f'],[id^='quote-f'],[id^='rev-f'],[id^='proj-f'],[id^='blog-f'],[id^='file-f']").forEach(el => {
      el.addEventListener("input", () => {
        const view = el.closest(".view")?.id?.replace("view-","");
        if (view==="requests") renderRequests();
        else if (view==="clients") renderClients();
        else if (view==="tasks") renderTasks();
        else if (view==="finances") renderQuotes();
        else if (view==="reviews") renderReviews();
        else if (view==="projects") renderProjects();
        else if (view==="blog") renderBlog();
        else if (view==="files") renderFiles();
      });
    });

    // Calendario
    $("#cal-prev").addEventListener("click", () => { calDate.setMonth(calDate.getMonth()-1); renderCalendar(); });
    $("#cal-next").addEventListener("click", () => { calDate.setMonth(calDate.getMonth()+1); renderCalendar(); });
    document.addEventListener("click", (e) => {
      const day = e.target.closest(".cal-day:not(.empty)");
      if (day && day.dataset.date) {
        $$(".cal-day").forEach(d=>d.classList.remove("selected"));
        day.classList.add("selected");
        renderDayEvents(day.dataset.date);
      }
    });

    // Personalización
    $("#save-page").addEventListener("click", saveCustomization);
    $("#update-preview").addEventListener("click", updatePreview);
    $$(".prev-tab").forEach(tab => tab.addEventListener("click", () => {
      $$(".prev-tab").forEach(t=>t.classList.remove("active"));
      tab.classList.add("active");
      const frame = $("#prev-frame");
      frame.dataset.device = tab.dataset.device;
    }));

    // SEO
    $("#save-seo").addEventListener("click", saveSEO);
    ["seo-title","seo-desc"].forEach(id => {
      const el = $("#"+id); if(el) el.addEventListener("input", updateSEOPreview);
    });

    // Settings
    $("#save-settings").addEventListener("click", saveSettings);
    $("#save-maint").addEventListener("click", saveMaint);
    $("#save-security").addEventListener("click", saveSecurity);
    $("#set-maint").addEventListener("change", () => toggleMaintOptions($("#set-maint").checked));
    ["set-maint-msg","set-maint-date"].forEach(id => {
      const el = $("#"+id); if(el) el.addEventListener("input", updateMaintPreview);
    });

    // Datos
    $("#export-data").addEventListener("click", exportData);
    $("#import-data").addEventListener("click", () => $("#import-file").click());
    $("#import-file").addEventListener("change", (e) => { if(e.target.files[0]) importData(e.target.files[0]); e.target.value=""; });
    $("#reset-data").addEventListener("click", resetDemo);
    $("#export-req-csv").addEventListener("click",  () => exportCSV("requests"));
    $("#export-cli-csv").addEventListener("click",  () => exportCSV("clients"));
    $("#export-quot-csv").addEventListener("click", () => exportCSV("quotes"));
    $("#export-rev-csv").addEventListener("click",  () => exportCSV("reviews"));
    $("#print-report").addEventListener("click",    printReport);
    $("#clear-activity-btn").addEventListener("click", () => {
      openModal(`<h3>Limpiar actividad</h3><p class="muted">¿Eliminar todo el registro de actividad?</p>
        <div class="modal-actions">
          <button class="btn btn-ghost" data-act="modal-close">Cancelar</button>
          <button class="btn btn-primary" id="confirm-clear-act">Limpiar</button>
        </div>`);
      setTimeout(() => {
        const btn = $("#confirm-clear-act");
        if (btn) btn.addEventListener("click", () => { DB.clearActivity(); closeModal(); renderActivity(); toast("Limpiado","Registro de actividad limpiado."); });
      }, 50);
    });

    // Delegación global
    document.addEventListener("click", handleAction);
    document.addEventListener("keydown", (e) => { if (e.key==="Escape") closeModal(); });
    $("#modal-bg").addEventListener("click", (e) => { if(e.target.id==="modal-bg") closeModal(); });

    // Inactividad
    ["mousedown","mousemove","keydown","touchstart","scroll"].forEach(ev =>
      document.addEventListener(ev, resetInactivity, { passive:true }));

    // Auto-login si hay sesión
    if (isLogged()) openApp();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
