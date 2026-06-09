/* ============================================================
   chatbot.js — Asistente local (sin API externa)
   Responde por palabras clave en ES/EN y simula escritura.
   Para añadir respuestas: agrega un bloque a KB con
   keywords (es/en) y answer (es/en).
   ============================================================ */

const Chatbot = (() => {
  const cfg = DB.getConfig();

  // Base de conocimiento: cada intención tiene palabras clave y respuesta
  const KB = [
    {
      keys: { es: ["hola", "buenas", "saludos", "hey"], en: ["hi", "hello", "hey"] },
      ans: { es: "¡Hola! 👋 ¿En qué puedo ayudarte? Puedes preguntarme por servicios, experiencia o proyectos.",
             en: "Hi! 👋 How can I help? Ask me about services, experience or projects." },
    },
    {
      keys: { es: ["quién", "quien", "ángel", "angel", "sobre"], en: ["who", "about"] },
      ans: { es: "Ángel A. Colón Negrón es programador y técnico de computadoras con 3 años y medio de experiencia creando páginas web y dando soporte técnico.",
             en: "Ángel A. Colón Negrón is a programmer and computer technician with 3.5 years of experience building websites and providing tech support." },
    },
    {
      keys: { es: ["servicio", "servicios", "ofreces", "haces"], en: ["service", "services", "offer", "do you"] },
      ans: { es: "Ofrezco creación y rediseño de páginas web, mantenimiento, formularios, paneles administrativos, páginas para negocios y escuelas, además de diagnóstico, reparación y optimización de computadoras.",
             en: "I offer website creation and redesign, maintenance, forms, admin panels, business and school pages, plus computer diagnostics, repair and optimization." },
    },
    {
      keys: { es: ["experiencia", "años", "tiempo"], en: ["experience", "years"] },
      ans: { es: "Tengo 3 años y medio de experiencia como programador y técnico, trabajando en proyectos escolares, de negocios y soporte técnico.",
             en: "I have 3.5 years of experience as a programmer and technician, working on school, business and tech-support projects." },
    },
    {
      keys: { es: ["proyecto", "proyectos", "portafolio", "trabajos"], en: ["project", "projects", "portfolio", "work"] },
      ans: { es: "Puedes ver todos mis proyectos en la sección “Proyectos”, con enlace directo a cada uno. Incluyen PCB System, Casa Abierta, DECA Coop, Gaming Day y más.",
             en: "You can see all my projects in the “Projects” section, each with a direct link. They include PCB System, Casa Abierta, DECA Coop, Gaming Day and more." },
    },
    {
      keys: { es: ["solicitar", "cotización", "cotizacion", "precio", "contratar", "cómo pido", "como pido"], en: ["request", "quote", "price", "hire", "how do i"] },
      ans: { es: "Para solicitar un servicio, usa el botón “Solicitar servicio” o ve a la sección del formulario. Llena tus datos y te respondo con una cotización.",
             en: "To request a service, use the “Request service” button or go to the form section. Fill in your details and I'll reply with a quote." },
    },
    {
      keys: { es: ["tecnología", "tecnologias", "lenguaje", "herramientas", "stack"], en: ["technology", "language", "tools", "stack"] },
      ans: { es: "Trabajo principalmente con HTML, CSS y JavaScript, diseño responsive y paneles administrativos.",
             en: "I mainly work with HTML, CSS and JavaScript, responsive design and admin panels." },
    },
    {
      keys: { es: ["reparar", "reparación", "reparacion", "computadora", "laptop", "técnico", "tecnico"], en: ["repair", "fix", "computer", "laptop", "technician"] },
      ans: { es: "Sí, reparo y optimizo computadoras: diagnóstico, limpieza de software, instalación de programas y solución de problemas.",
             en: "Yes, I repair and optimize computers: diagnostics, software cleanup, program installation and troubleshooting." },
    },
    {
      keys: { es: ["contacto", "correo", "email", "teléfono", "telefono", "whatsapp"], en: ["contact", "email", "phone", "whatsapp"] },
      ans: { es: `Puedes contactarme por correo (${cfg.email}) o por WhatsApp. También por la sección de Contacto.`,
             en: `You can reach me by email (${cfg.email}) or WhatsApp. Also via the Contact section.` },
    },
    {
      keys: { es: ["gracias", "genial", "perfecto"], en: ["thanks", "thank you", "great"] },
      ans: { es: "¡Con gusto! 😊 Si necesitas algo más, aquí estoy.",
             en: "You're welcome! 😊 If you need anything else, I'm here." },
    },
  ];

  const FALLBACK = {
    es: "Puedo ayudarte con: servicios, experiencia, proyectos, tecnologías, reparación de computadoras y cómo solicitar un servicio. ¿Qué te gustaría saber?",
    en: "I can help with: services, experience, projects, technologies, computer repair and how to request a service. What would you like to know?",
  };

  function answer(text, lang) {
    const q = (text || "").toLowerCase();
    for (const item of KB) {
      const keys = item.keys[lang] || item.keys.es;
      if (keys.some(k => q.includes(k))) return item.ans[lang] || item.ans.es;
    }
    return FALLBACK[lang] || FALLBACK.es;
  }

  return { answer };
})();
