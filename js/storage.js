/* ============================================================
   storage.js — Capa de datos (localStorage)
   Centraliza todo acceso a datos. Diseñada para migrar a backend.
   >>> MIGRACIÓN: reemplaza funciones con llamadas async a Firebase/Supabase/MongoDB.
   ============================================================ */

const DB = (() => {
  const KEYS = {
    requests:      "aacn_requests",
    reviews:       "aacn_reviews",
    projects:      "aacn_projects",
    services:      "aacn_services",
    config:        "aacn_config",
    clients:       "aacn_clients",
    tasks:         "aacn_tasks",
    quotes:        "aacn_quotes",
    blog:          "aacn_blog",
    files:         "aacn_files",
    activity:      "aacn_activity",
    events:        "aacn_events",
    notifications: "aacn_notifications",
    security:      "aacn_security",
  };

  const read = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (err) { console.error("[DB] write error:", k, err?.message); return false; }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function clean(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ============================================================
     SEED DATA DEMO
  ============================================================ */
  const SEED_PROJECTS = [
    { id: uid(), name: "PCB System", url: "https://pcbsystempr-cyber.github.io/pcbsystem/",
      cat: "system", status: "published", active: true, client: "Escuela PCB", tech: "HTML, CSS, JS",
      date: "2024-09-01", featured: true, visits: 342,
      desc_es: "Sistema digital de la Escuela Superior Vocacional Pablo Colón Berdecia.",
      desc_en: "Digital system for Escuela Superior Vocacional Pablo Colón Berdecia." },
    { id: uid(), name: "Casa Abierta Official", url: "https://pcbsystempr-cyber.github.io/Casa_Abierta_Official/",
      cat: "school", status: "published", active: true, client: "Escuela PCB", tech: "HTML, CSS, JS",
      date: "2024-11-10", featured: false, visits: 178,
      desc_es: "Página de la Casa Abierta escolar: talleres e información.",
      desc_en: "School open-house page: workshops and key info." },
    { id: uid(), name: "DECA Coop de Barranquitas", url: "https://decacoopdebarranquitas.vercel.app/",
      cat: "inst", status: "published", active: true, client: "DECA Barranquitas", tech: "HTML, CSS, JS",
      date: "2025-01-15", featured: true, visits: 95,
      desc_es: "Página profesional de DECA y la Cooperativa de Barranquitas.",
      desc_en: "Professional page for DECA and the Barranquitas Co-op." },
    { id: uid(), name: "Recursos para Estudiantes", url: "https://pcbsystempr-cyber.github.io/Recursos-para-estudiantes-oficial/",
      cat: "school", status: "published", active: true, client: "Escuela PCB", tech: "HTML, CSS, JS",
      date: "2025-02-20", featured: false, visits: 214,
      desc_es: "Plataforma de recursos educativos para estudiantes.",
      desc_en: "Educational resources platform for students." },
    { id: uid(), name: "Servicio Técnico", url: "https://pcbsystempr-cyber.github.io/Servicio-Tecnico/",
      cat: "service", status: "published", active: true, client: "Personal", tech: "HTML, CSS, JS",
      date: "2025-03-10", featured: false, visits: 67,
      desc_es: "Página para gestionar y presentar servicios técnicos.",
      desc_en: "Page to manage and present tech services." },
    { id: uid(), name: "Copias PCB", url: "https://pcbsystempr-cyber.github.io/CopiasPCB/",
      cat: "service", status: "draft", active: false, client: "Escuela PCB", tech: "HTML, CSS, JS",
      date: "2025-03-25", featured: false, visits: 28,
      desc_es: "Sistema de copias, documentos y servicios escolares.",
      desc_en: "System for copies, documents and school services." },
    { id: uid(), name: "Gaming Day", url: "https://pcbsystempr-cyber.github.io/Day-Gaming_Day-FinalA/",
      cat: "event", status: "published", active: true, client: "Escuela PCB", tech: "HTML, CSS, JS",
      date: "2025-04-05", featured: true, visits: 134,
      desc_es: "Página para el evento Gaming Day: diseño llamativo e interacción.",
      desc_en: "Page for the Gaming Day event: striking design and interaction." },
  ];

  const SEED_SERVICES = [
    { id: uid(), icon: "🌐", active: true, popular: true, price: 150, duration: "3-7 días",
      category: "web", requestCount: 14,
      name_es: "Creación de páginas web", name_en: "Website creation",
      desc_es: "Sitios modernos, rápidos y responsive a tu medida.", desc_en: "Modern, fast and responsive custom sites." },
    { id: uid(), icon: "🎨", active: true, popular: false, price: 80, duration: "2-4 días",
      category: "web", requestCount: 7,
      name_es: "Rediseño de páginas web", name_en: "Website redesign",
      desc_es: "Renuevo el diseño de tu sitio actual.", desc_en: "I refresh your current site's design." },
    { id: uid(), icon: "🛠️", active: true, popular: false, price: 40, duration: "1-2 días",
      category: "web", requestCount: 9,
      name_es: "Mantenimiento web", name_en: "Web maintenance",
      desc_es: "Actualizaciones, mejoras y soporte continuo.", desc_en: "Updates, improvements and ongoing support." },
    { id: uid(), icon: "📊", active: true, popular: true, price: 200, duration: "5-10 días",
      category: "web", requestCount: 5,
      name_es: "Paneles administrativos", name_en: "Admin panels",
      desc_es: "Dashboards para gestionar tu información.", desc_en: "Dashboards to manage your data." },
    { id: uid(), icon: "💻", active: true, popular: false, price: 30, duration: "Mismo día",
      category: "tech", requestCount: 18,
      name_es: "Soporte técnico", name_en: "Technical support",
      desc_es: "Ayuda y asistencia con tus equipos.", desc_en: "Help and assistance with your devices." },
    { id: uid(), icon: "🔍", active: true, popular: false, price: 25, duration: "Mismo día",
      category: "tech", requestCount: 11,
      name_es: "Diagnóstico de computadoras", name_en: "Computer diagnostics",
      desc_es: "Detecto qué le pasa a tu equipo.", desc_en: "I find out what's wrong with your device." },
    { id: uid(), icon: "⚡", active: true, popular: true, price: 35, duration: "1 día",
      category: "tech", requestCount: 15,
      name_es: "Optimización de computadoras", name_en: "Computer optimization",
      desc_es: "Tu equipo más rápido y estable.", desc_en: "A faster, more stable device." },
    { id: uid(), icon: "📦", active: true, popular: false, price: 20, duration: "Mismo día",
      category: "tech", requestCount: 8,
      name_es: "Instalación de programas", name_en: "Software installation",
      desc_es: "Instalo y configuro el software que necesitas.", desc_en: "I install and set up the software you need." },
  ];

  const SEED_REVIEWS = [
    { id: uid(), name: "María Rodríguez", service: "Creación de páginas web", rating: 5,
      comment: "Ángel hizo la página de mi negocio y quedó increíble. Muy responsable y profesional.",
      date: "2025-03-12", status: "approved", reply: "" },
    { id: uid(), name: "Escuela PCB", service: "Páginas escolares", rating: 5,
      comment: "Excelente trabajo con los sistemas de la escuela. Muy organizado y puntual.",
      date: "2025-04-02", status: "approved", reply: "" },
    { id: uid(), name: "Luis Pérez", service: "Reparación de computadoras", rating: 4,
      comment: "Me arregló la laptop el mismo día. Muy recomendado.",
      date: "2025-05-20", status: "pending", reply: "" },
    { id: uid(), name: "Carmen Torres", service: "Optimización de computadoras", rating: 5,
      comment: "Mi computadora quedó como nueva. Servicio rápido y económico.",
      date: "2025-05-28", status: "approved", reply: "¡Gracias Carmen! Fue un placer ayudarte." },
    { id: uid(), name: "Roberto Medina", service: "Creación de páginas web", rating: 5,
      comment: "La página quedó exactamente como quería. Excelente comunicación.",
      date: "2025-06-01", status: "approved", reply: "" },
  ];

  const SEED_REQUESTS = [
    { id: uid(), name: "María Rodríguez", email: "maria@ejemplo.com", phone: "787-555-0001",
      service: "Creación de páginas web", budget: "$100-$300", urgency: "normal",
      desc: "Necesito una página web para mi negocio de repostería.", contact: "WhatsApp",
      wantedDate: "2025-07-01", date: "2025-06-01", status: "done", priority: "normal", notes: "" },
    { id: uid(), name: "Carlos Vélez", email: "carlos@ejemplo.com", phone: "787-555-0002",
      service: "Soporte técnico", budget: "Menos de $50", urgency: "urgent",
      desc: "Mi computadora no prende y tengo trabajo urgente.", contact: "Llamada",
      wantedDate: "2025-06-10", date: "2025-06-03", status: "done", priority: "urgent", notes: "Reparado - motherboard dañada" },
    { id: uid(), name: "Ana Ortiz", email: "ana@ejemplo.com", phone: "787-555-0003",
      service: "Mantenimiento web", budget: "$50-$100", urgency: "low",
      desc: "Necesito actualizar el contenido de mi página.", contact: "Email",
      wantedDate: "2025-07-15", date: "2025-06-05", status: "process", priority: "low", notes: "" },
    { id: uid(), name: "José Rivera", email: "jose@ejemplo.com", phone: "787-555-0004",
      service: "Optimización de computadoras", budget: "Menos de $50", urgency: "normal",
      desc: "Mi laptop está muy lenta. Necesito que la optimicen.", contact: "WhatsApp",
      wantedDate: "2025-06-20", date: "2025-06-07", status: "pending", priority: "normal", notes: "" },
    { id: uid(), name: "Laura Sánchez", email: "laura@ejemplo.com", phone: "787-555-0005",
      service: "Paneles administrativos", budget: "$200-$500", urgency: "normal",
      desc: "Quiero un panel para administrar mi inventario.", contact: "Email",
      wantedDate: "2025-08-01", date: "2025-06-08", status: "pending", priority: "high", notes: "" },
    { id: uid(), name: "Pedro Colón", email: "pedro@ejemplo.com", phone: "787-555-0006",
      service: "Creación de páginas web", budget: "$100-$300", urgency: "high",
      desc: "Necesito página para mi barbería con sección de citas.", contact: "WhatsApp",
      wantedDate: "2025-06-25", date: "2025-06-08", status: "process", priority: "high", notes: "Diseño aprobado, en desarrollo" },
    { id: uid(), name: "Sofía Martínez", email: "sofia@ejemplo.com", phone: "787-555-0007",
      service: "Diagnóstico de computadoras", budget: "Menos de $50", urgency: "urgent",
      desc: "Mi PC hace ruido extraño y se apaga sola.", contact: "Llamada",
      wantedDate: "2025-06-10", date: "2025-06-08", status: "pending", priority: "urgent", notes: "" },
    { id: uid(), name: "Miguel Torres", email: "miguel@ejemplo.com", phone: "787-555-0008",
      service: "Instalación de programas", budget: "Menos de $50", urgency: "low",
      desc: "Necesito que instalen Office y antivirus en mi computadora.", contact: "WhatsApp",
      wantedDate: "2025-06-15", date: "2025-06-08", status: "pending", priority: "low", notes: "" },
  ];

  const SEED_CLIENTS = [
    { id: uid(), name: "María Rodríguez", phone: "787-555-0001", email: "maria@ejemplo.com",
      service: "Creación de páginas web", status: "frequent", notes: "Cliente excelente. Pago puntual.",
      created: "2025-03-01", lastRequest: "2025-06-01", requestCount: 3 },
    { id: uid(), name: "Carlos Vélez", phone: "787-555-0002", email: "carlos@ejemplo.com",
      service: "Soporte técnico", status: "active", notes: "Técnico urgente regularmente.",
      created: "2025-05-10", lastRequest: "2025-06-03", requestCount: 2 },
    { id: uid(), name: "Ana Ortiz", phone: "787-555-0003", email: "ana@ejemplo.com",
      service: "Mantenimiento web", status: "active", notes: "Página de negocio de moda.",
      created: "2025-04-15", lastRequest: "2025-06-05", requestCount: 2 },
    { id: uid(), name: "Pedro Colón", phone: "787-555-0006", email: "pedro@ejemplo.com",
      service: "Creación de páginas web", status: "active", notes: "Barbería Los Primos en Barranquitas.",
      created: "2025-06-01", lastRequest: "2025-06-08", requestCount: 1 },
    { id: uid(), name: "Carmen Torres", phone: "787-555-0009", email: "carmen@ejemplo.com",
      service: "Optimización de computadoras", status: "inactive", notes: "No ha contactado en 2 meses.",
      created: "2025-02-10", lastRequest: "2025-04-05", requestCount: 1 },
    { id: uid(), name: "Escuela PCB", phone: "787-555-0010", email: "pcb@escuela.edu",
      service: "Páginas escolares / Sistemas", status: "frequent", notes: "Cliente institucional principal.",
      created: "2024-08-01", lastRequest: "2025-05-30", requestCount: 6 },
  ];

  const SEED_TASKS = [
    { id: uid(), title: "Terminar diseño barbería Pedro", desc: "Completar sección de citas y galería.",
      priority: "high", category: "programming", status: "pending",
      dueDate: "2025-06-20", created: "2025-06-08", checklist: ["Diseño citas", "Galería", "Formulario contacto"] },
    { id: uid(), title: "Actualizar contenido PCB System", desc: "Añadir nuevos eventos escolares.",
      priority: "medium", category: "client", status: "pending",
      dueDate: "2025-06-15", created: "2025-06-07", checklist: ["Eventos junio", "Calendario", "Noticias"] },
    { id: uid(), title: "Reparar laptop de Sofía", desc: "Diagnóstico por apagado repentino.",
      priority: "urgent", category: "repair", status: "pending",
      dueDate: "2025-06-10", created: "2025-06-08", checklist: ["Diagnóstico inicial", "Limpieza interna", "Prueba de carga"] },
    { id: uid(), title: "Preparar cotización panel inventario", desc: "Cotización detallada para Laura Sánchez.",
      priority: "high", category: "client", status: "pending",
      dueDate: "2025-06-12", created: "2025-06-08", checklist: ["Requerimientos", "Estimado de horas", "Precio final"] },
    { id: uid(), title: "Aprender Supabase", desc: "Migrar storage.js a base de datos real.",
      priority: "low", category: "programming", status: "done",
      dueDate: "2025-07-01", created: "2025-06-01", checklist: ["Tutorial oficial", "Proyecto prueba", "Auth"] },
  ];

  const SEED_QUOTES = [
    { id: uid(), client: "Pedro Colón", service: "Creación de páginas web", price: 250,
      desc: "Página para barbería con sección de citas, galería y formulario de contacto.",
      status: "approved", date: "2025-06-05", notes: "Incluye dominio primer año." },
    { id: uid(), client: "Laura Sánchez", service: "Panel administrativo", price: 400,
      desc: "Panel para manejo de inventario con reportes y exportación CSV.",
      status: "sent", date: "2025-06-08", notes: "Pendiente confirmación cliente." },
    { id: uid(), client: "María Rodríguez", service: "Mantenimiento web", price: 60,
      desc: "Actualización mensual de contenido y corrección de errores.",
      status: "paid", date: "2025-05-01", notes: "Pagado vía ATH Móvil." },
    { id: uid(), client: "Carlos Vélez", service: "Soporte técnico", price: 45,
      desc: "Diagnóstico y reparación de laptop Lenovo (motherboard).",
      status: "paid", date: "2025-06-03", notes: "Pagado en efectivo." },
  ];

  const SEED_BLOG = [
    { id: uid(), title: "Cómo mantener tu computadora rápida", category: "repair",
      content: "Limpia el polvo cada 6 meses, desinstala programas que no uses, y asegúrate de tener espacio libre en el disco duro.",
      image: "", status: "published", date: "2025-05-15", visible: true },
    { id: uid(), title: "Por qué tu negocio necesita una página web", category: "tips",
      content: "Una página web profesional aumenta tu credibilidad, te da presencia 24/7 y te permite llegar a más clientes.",
      image: "", status: "published", date: "2025-06-01", visible: true },
    { id: uid(), title: "HTML, CSS y JavaScript: la base del desarrollo web", category: "programming",
      content: "Todo desarrollador web comienza con estos tres lenguajes. HTML para estructura, CSS para diseño y JS para interactividad.",
      image: "", status: "draft", date: "2025-06-08", visible: false },
  ];

  const SEED_EVENTS = [
    { id: uid(), client: "Pedro Colón", service: "Revisión de diseño web",
      date: "2025-06-12", time: "10:00", status: "scheduled", notes: "Primera revisión del diseño de la barbería.", color: "#3b82f6" },
    { id: uid(), client: "Sofía Martínez", service: "Reparación computadora",
      date: "2025-06-10", time: "14:00", status: "scheduled", notes: "Reparación urgente - apagado repentino.", color: "#f87171" },
    { id: uid(), client: "Laura Sánchez", service: "Reunión cotización",
      date: "2025-06-13", time: "11:00", status: "scheduled", notes: "Presentar cotización del panel de inventario.", color: "#f59e0b" },
    { id: uid(), client: "Ana Ortiz", service: "Actualización web",
      date: "2025-06-11", time: "15:30", status: "scheduled", notes: "Actualizar contenido y fotos del sitio.", color: "#22c55e" },
    { id: uid(), client: "Escuela PCB", service: "Revisión PCB System",
      date: "2025-06-18", time: "09:00", status: "scheduled", notes: "Agregar módulo de eventos de junio.", color: "#a78bfa" },
  ];

  const SEED_ACTIVITY = [
    { id: uid(), action: "Inicio de sesión", description: "Sesión iniciada correctamente.",
      date: "2025-06-08T09:00:00", type: "login", user: "admin" },
    { id: uid(), action: "Solicitud creada", description: "Nueva solicitud de Laura Sánchez: Panel administrativo.",
      date: "2025-06-08T09:15:00", type: "request", user: "sistema" },
    { id: uid(), action: "Cotización enviada", description: "Cotización enviada a Laura Sánchez por $400.",
      date: "2025-06-08T09:30:00", type: "quote", user: "admin" },
    { id: uid(), action: "Reseña aprobada", description: "Reseña de Carmen Torres aprobada y publicada.",
      date: "2025-06-07T14:00:00", type: "review", user: "admin" },
    { id: uid(), action: "Proyecto actualizado", description: "Proyecto 'PCB System' actualizado.",
      date: "2025-06-06T11:00:00", type: "project", user: "admin" },
    { id: uid(), action: "Cliente creado", description: "Nuevo cliente registrado: Pedro Colón.",
      date: "2025-06-05T10:00:00", type: "client", user: "admin" },
    { id: uid(), action: "Servicio editado", description: "Servicio 'Creación de páginas web' actualizado.",
      date: "2025-06-04T16:00:00", type: "service", user: "admin" },
    { id: uid(), action: "Datos exportados", description: "Exportación completa en JSON.",
      date: "2025-06-03T09:00:00", type: "data", user: "admin" },
  ];

  const SEED_CONFIG = {
    siteName: "Ángel A. Colón Negrón",
    email: "angelcolonnegron@gmail.com",
    phone: "(787) 313-8268",
    whatsapp: "17873138268",
    social: { github: "#", linkedin: "#", facebook: "#", instagram: "#" },
    heroDesc_es: "Transformo ideas en soluciones digitales. Desarrollo web, sistemas administrativos y soporte técnico en Puerto Rico.",
    heroDesc_en: "I turn ideas into digital solutions. Web development, admin systems and tech support in Puerto Rico.",
    aboutText_es: "Soy Ángel A. Colón Negrón, programador y técnico de computadoras con experiencia en desarrollo web y soporte técnico.",
    aboutText_en: "I'm Ángel A. Colón Negrón, programmer and computer technician with experience in web development and technical support.",
    years: 3.5,
    primaryColor: "#3b82f6",
    defaultTheme: "dark",
    defaultLang: "es",
    contactText_es: "¿Tienes un proyecto en mente? Escríbeme y lo hablamos.",
    contactText_en: "Have a project in mind? Write me and let's talk.",
    maintenance: false,
    maintMessage: "Sitio en mantenimiento. Vuelve pronto.",
    maintDate: "",
    maintWa: true,
    maintEmail: true,
    visProjects: true,
    visServices: true,
    visReviews: true,
    visContact: true,
    seoTitle: "Ángel A. Colón Negrón — Programador & Técnico de Computadoras",
    seoDesc: "Portafolio profesional de Ángel A. Colón Negrón. Desarrollo web, sistemas administrativos y reparación de computadoras en Puerto Rico.",
    seoKeywords: "programador, técnico, Puerto Rico, desarrollo web, HTML, CSS, JavaScript",
    seoAuthor: "Ángel A. Colón Negrón",
    seoImage: "",
    seoUrl: "",
    visits: 1240,
    chatInteractions: 318,
  };

  const SEED_SECURITY = {
    user: "admin",
    pass: "admin123",
    lastAccess: null,
    failedAttempts: 0,
    lockedUntil: null,
  };

  /* ============================================================
     INIT
  ============================================================ */
  function init() {
    // Si la clave no existe o es un array vacío, resembramos para asegurar contenido
    const req = read(KEYS.requests, null);
    if (!Array.isArray(req)) write(KEYS.requests, SEED_REQUESTS);
    const rev = read(KEYS.reviews, null);
    if (!Array.isArray(rev) || rev.length === 0) write(KEYS.reviews, SEED_REVIEWS);
    const prj = read(KEYS.projects, null);
    if (!Array.isArray(prj) || prj.length === 0) write(KEYS.projects, SEED_PROJECTS);
    const svc = read(KEYS.services, null);
    if (!Array.isArray(svc) || svc.length === 0) write(KEYS.services, SEED_SERVICES);
    const cfg = read(KEYS.config, null);
    if (!cfg || Object.keys(cfg).length === 0) write(KEYS.config, SEED_CONFIG);
    const cls = read(KEYS.clients, null);
    if (!Array.isArray(cls)) write(KEYS.clients, SEED_CLIENTS);
    const tsk = read(KEYS.tasks, null);
    if (!Array.isArray(tsk)) write(KEYS.tasks, SEED_TASKS);
    const q = read(KEYS.quotes, null);
    if (!Array.isArray(q)) write(KEYS.quotes, SEED_QUOTES);
    const bl = read(KEYS.blog, null);
    if (!Array.isArray(bl)) write(KEYS.blog, SEED_BLOG);
    const ev = read(KEYS.events, null);
    if (!Array.isArray(ev)) write(KEYS.events, SEED_EVENTS);
    const act = read(KEYS.activity, null);
    if (!Array.isArray(act)) write(KEYS.activity, SEED_ACTIVITY);
    const fls = read(KEYS.files, null);
    if (!Array.isArray(fls)) write(KEYS.files, []);
    const nots = read(KEYS.notifications, null);
    if (!Array.isArray(nots)) write(KEYS.notifications, []);
    const sec = read(KEYS.security, null);
    if (!sec || Object.keys(sec).length === 0) write(KEYS.security, SEED_SECURITY);
  }

  /* ============================================================
     API PÚBLICA
  ============================================================ */
  return {
    init, clean, uid, KEYS,

    /* --- Solicitudes --- */
    getRequests: () => read(KEYS.requests, []),
    addRequest(data) {
      const list = read(KEYS.requests, []);
      const item = {
        id: uid(), status: "pending", priority: "normal",
        date: new Date().toISOString().slice(0, 10), notes: "",
        name: clean(data.name), email: clean(data.email), phone: clean(data.phone),
        service: clean(data.service), budget: clean(data.budget), urgency: clean(data.urgency),
        desc: clean(data.desc), contact: clean(data.contact), wantedDate: clean(data.wantedDate),
      };
      list.unshift(item);
      write(KEYS.requests, list);
      return item;
    },
    updateRequest(id, fields) {
      write(KEYS.requests, read(KEYS.requests, []).map(r => r.id === id ? { ...r, ...fields } : r));
    },
    deleteRequest(id) { write(KEYS.requests, read(KEYS.requests, []).filter(r => r.id !== id)); },

    /* --- Reseñas --- */
    getReviews: () => read(KEYS.reviews, []),
    getApprovedReviews: () => read(KEYS.reviews, []).filter(r => r.status === "approved"),
    addReview(data) {
      const list = read(KEYS.reviews, []);
      const item = {
        id: uid(), status: "pending", date: new Date().toISOString().slice(0, 10), reply: "",
        name: clean(data.name), service: clean(data.service),
        rating: Math.min(5, Math.max(1, parseInt(data.rating) || 5)),
        comment: clean(data.comment),
      };
      list.unshift(item);
      write(KEYS.reviews, list);
      return item;
    },
    updateReview(id, fields) {
      write(KEYS.reviews, read(KEYS.reviews, []).map(r => r.id === id ? { ...r, ...fields } : r));
    },
    setReviewStatus(id, status) {
      write(KEYS.reviews, read(KEYS.reviews, []).map(r => r.id === id ? { ...r, status } : r));
    },
    deleteReview(id) { write(KEYS.reviews, read(KEYS.reviews, []).filter(r => r.id !== id)); },

    /* --- Proyectos --- */
    getProjects: () => read(KEYS.projects, []),
    getActiveProjects: () => read(KEYS.projects, []).filter(p => p.active),
    saveProject(data) {
      const list = read(KEYS.projects, []);
      if (data.id) {
        write(KEYS.projects, list.map(p => p.id === data.id ? { ...p, ...data } : p));
      } else {
        list.unshift({ ...data, id: uid(), active: true, status: "published", visits: 0 });
        write(KEYS.projects, list);
      }
    },
    deleteProject(id) { write(KEYS.projects, read(KEYS.projects, []).filter(p => p.id !== id)); },
    toggleProject(id) {
      write(KEYS.projects, read(KEYS.projects, []).map(p =>
        p.id === id ? { ...p, active: !p.active, status: !p.active ? "published" : "hidden" } : p));
    },

    /* --- Servicios --- */
    getServices: () => read(KEYS.services, []),
    getActiveServices: () => read(KEYS.services, []).filter(s => s.active),
    saveService(data) {
      const list = read(KEYS.services, []);
      if (data.id) {
        write(KEYS.services, list.map(s => s.id === data.id ? { ...s, ...data } : s));
      } else {
        list.unshift({ ...data, id: uid(), active: true, requestCount: 0 });
        write(KEYS.services, list);
      }
    },
    deleteService(id) { write(KEYS.services, read(KEYS.services, []).filter(s => s.id !== id)); },
    toggleService(id) {
      write(KEYS.services, read(KEYS.services, []).map(s => s.id === id ? { ...s, active: !s.active } : s));
    },

    /* --- Config --- */
    getConfig: () => read(KEYS.config, SEED_CONFIG),
    saveConfig(cfg) { write(KEYS.config, { ...read(KEYS.config, SEED_CONFIG), ...cfg }); },

    /* --- Clientes --- */
    getClients: () => read(KEYS.clients, []),
    saveClient(data) {
      const list = read(KEYS.clients, []);
      if (data.id) {
        write(KEYS.clients, list.map(c => c.id === data.id ? { ...c, ...data } : c));
      } else {
        list.unshift({ ...data, id: uid(), created: new Date().toISOString().slice(0, 10),
          requestCount: 0, lastRequest: "" });
        write(KEYS.clients, list);
      }
    },
    deleteClient(id) { write(KEYS.clients, read(KEYS.clients, []).filter(c => c.id !== id)); },

    /* --- Tareas --- */
    getTasks: () => read(KEYS.tasks, []),
    saveTask(data) {
      const list = read(KEYS.tasks, []);
      if (data.id) {
        write(KEYS.tasks, list.map(t => t.id === data.id ? { ...t, ...data } : t));
      } else {
        list.unshift({ ...data, id: uid(), status: "pending",
          created: new Date().toISOString().slice(0, 10) });
        write(KEYS.tasks, list);
      }
    },
    deleteTask(id) { write(KEYS.tasks, read(KEYS.tasks, []).filter(t => t.id !== id)); },
    toggleTask(id) {
      write(KEYS.tasks, read(KEYS.tasks, []).map(t =>
        t.id === id ? { ...t, status: t.status === "done" ? "pending" : "done" } : t));
    },

    /* --- Cotizaciones --- */
    getQuotes: () => read(KEYS.quotes, []),
    saveQuote(data) {
      const list = read(KEYS.quotes, []);
      if (data.id) {
        write(KEYS.quotes, list.map(q => q.id === data.id ? { ...q, ...data } : q));
      } else {
        list.unshift({ ...data, id: uid(), date: new Date().toISOString().slice(0, 10) });
        write(KEYS.quotes, list);
      }
    },
    deleteQuote(id) { write(KEYS.quotes, read(KEYS.quotes, []).filter(q => q.id !== id)); },
    updateQuoteStatus(id, status) {
      write(KEYS.quotes, read(KEYS.quotes, []).map(q => q.id === id ? { ...q, status } : q));
    },

    /* --- Blog --- */
    getBlogPosts: () => read(KEYS.blog, []),
    saveBlogPost(data) {
      const list = read(KEYS.blog, []);
      if (data.id) {
        write(KEYS.blog, list.map(p => p.id === data.id ? { ...p, ...data } : p));
      } else {
        list.unshift({ ...data, id: uid(), date: new Date().toISOString().slice(0, 10) });
        write(KEYS.blog, list);
      }
    },
    deleteBlogPost(id) { write(KEYS.blog, read(KEYS.blog, []).filter(p => p.id !== id)); },

    /* --- Archivos --- */
    getFiles: () => read(KEYS.files, []),
    saveFile(data) {
      const list = read(KEYS.files, []);
      list.unshift({ ...data, id: uid(), date: new Date().toISOString().slice(0, 10) });
      write(KEYS.files, list);
    },
    deleteFile(id) { write(KEYS.files, read(KEYS.files, []).filter(f => f.id !== id)); },

    /* --- Actividad --- */
    getActivity: () => read(KEYS.activity, []),
    logActivity(action, description, type = "general") {
      const list = read(KEYS.activity, []);
      list.unshift({
        id: uid(), action, description, type, user: "admin",
        date: new Date().toISOString(),
      });
      write(KEYS.activity, list.slice(0, 200)); // máximo 200 registros
    },
    clearActivity() { write(KEYS.activity, []); },

    /* --- Eventos del calendario --- */
    getEvents: () => read(KEYS.events, []),
    saveEvent(data) {
      const list = read(KEYS.events, []);
      if (data.id) {
        write(KEYS.events, list.map(e => e.id === data.id ? { ...e, ...data } : e));
      } else {
        list.push({ ...data, id: uid() });
        write(KEYS.events, list);
      }
    },
    deleteEvent(id) { write(KEYS.events, read(KEYS.events, []).filter(e => e.id !== id)); },

    /* --- Notificaciones --- */
    getNotifications: () => read(KEYS.notifications, []),
    addNotification(text, type = "info") {
      const list = read(KEYS.notifications, []);
      list.unshift({ id: uid(), text, type, date: new Date().toISOString(), read: false });
      write(KEYS.notifications, list.slice(0, 50));
    },
    markNotifsRead() {
      write(KEYS.notifications, read(KEYS.notifications, []).map(n => ({ ...n, read: true })));
    },
    clearNotifications() { write(KEYS.notifications, []); },

    /* --- Seguridad --- */
    getSecurity: () => read(KEYS.security, SEED_SECURITY),
    saveSecurity(data) { write(KEYS.security, { ...read(KEYS.security, SEED_SECURITY), ...data }); },

    /* --- Exportar / Importar / Reset --- */
    exportAll() {
      return JSON.stringify({
        requests: read(KEYS.requests, []), reviews: read(KEYS.reviews, []),
        projects: read(KEYS.projects, []), services: read(KEYS.services, []),
        config: read(KEYS.config, SEED_CONFIG), clients: read(KEYS.clients, []),
        tasks: read(KEYS.tasks, []), quotes: read(KEYS.quotes, []),
        blog: read(KEYS.blog, []), events: read(KEYS.events, []),
        activity: read(KEYS.activity, []),
      }, null, 2);
    },
    importAll(json) {
      const d = JSON.parse(json);
      if (d.requests) write(KEYS.requests, d.requests);
      if (d.reviews)  write(KEYS.reviews, d.reviews);
      if (d.projects) write(KEYS.projects, d.projects);
      if (d.services) write(KEYS.services, d.services);
      if (d.config)   write(KEYS.config, d.config);
      if (d.clients)  write(KEYS.clients, d.clients);
      if (d.tasks)    write(KEYS.tasks, d.tasks);
      if (d.quotes)   write(KEYS.quotes, d.quotes);
      if (d.blog)     write(KEYS.blog, d.blog);
      if (d.events)   write(KEYS.events, d.events);
      if (d.activity) write(KEYS.activity, d.activity);
    },
    resetDemo() {
      Object.values(KEYS).forEach(k => localStorage.removeItem(k));
      init();
    },

    /* --- Utilidades CSV --- */
    toCSV(rows, cols) {
      const header = cols.map(c => c.label).join(",");
      const body = rows.map(r =>
        cols.map(c => `"${String(r[c.key] ?? "").replace(/"/g, '""')}"`).join(",")
      ).join("\n");
      return header + "\n" + body;
    },
    downloadCSV(csv, filename) {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
    },
  };
})();

DB.init();
