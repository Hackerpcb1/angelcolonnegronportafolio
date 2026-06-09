# Portafolio — Ángel A. Colón Negrón

Portafolio profesional bilingüe (ES/EN) con panel de administración.
HTML + CSS + JavaScript puro. Sin frameworks. Datos en `localStorage`.

## Estructura
```
portfolio/
├── index.html          Sitio público
├── admin.html          Panel de administración
├── css/
│   ├── style.css       Estilos del sitio
│   └── admin.css       Estilos del panel
└── js/
    ├── translations.js Diccionario ES / EN
    ├── storage.js      Capa de datos (localStorage → migrable a backend)
    ├── chatbot.js      Respuestas del chatbot (sin API externa)
    ├── main.js         Lógica del sitio público
    └── admin.js        Lógica del panel
```

## Cómo ejecutar
Recomendado: servidor local (evita restricciones del navegador).
- VS Code: extensión **Live Server** → "Open with Live Server".
- O terminal en la carpeta `portfolio`:
  ```
  python -m http.server 5500
  ```
  Luego abre http://localhost:5500
También funciona abriendo `index.html` directamente (doble clic), porque no usa módulos ni `fetch`.

## Panel de administración
- Abre `admin.html`.
- Usuario: **admin** · Contraseña: **admin123**
- (Demo. NO es seguro para producción — sustituye el login por autenticación real.)

### Qué puedes hacer en el panel
- **Solicitudes:** ver detalle, marcar pendiente/en proceso/completada, eliminar.
- **Reseñas:** aprobar, rechazar o eliminar. Solo las **aprobadas** aparecen en el sitio.
- **Proyectos / Servicios:** agregar, editar, mostrar/ocultar, eliminar.
- **Personalización:** cambiar textos del hero, "Sobre mí", contacto (ES/EN), años, color, tema e idioma por defecto.
- **Configuración:** nombre, correo, teléfono, WhatsApp, redes, modo mantenimiento, y exportar / importar / restaurar datos (JSON).

Los cambios se guardan al instante; recarga `index.html` para verlos en el sitio.

## Conectar un backend (futuro)
En `js/storage.js` cada función (`addRequest`, `addReview`, etc.) está aislada.
Sustituye el cuerpo por llamadas a Firebase, Supabase, MongoDB, Google Sheets o EmailJS
manteniendo los mismos nombres y el resto del código sigue funcionando.
