PRODUCTIVIDAD LOGÍSTICA
=========================

Aplicación web para control de horas hombre, personal, tareas, eventualidades y reportes.

ACCESO INICIAL
Usuario: administrador
Contraseña: admin123

IMPORTANTE
- Cambiá la contraseña desde Administración al ingresar por primera vez.
- Los datos se guardan en el navegador del dispositivo mediante localStorage.
- Esta versión funciona sin servidor y se puede publicar gratis en GitHub Pages, Netlify o Cloudflare Pages.
- Para usuarios múltiples conectados desde distintos dispositivos y recuperación de contraseña se necesita agregar una base de datos y autenticación en la nube.

USO LOCAL
Abrí index.html con un navegador moderno. Para mayor compatibilidad, podés servir la carpeta con:
python -m http.server 8000

PUBLICACIÓN EN GITHUB PAGES
1. Crear un repositorio llamado productividad-logistica.
2. Subir index.html, styles.css y app.js.
3. En Settings > Pages, elegir Deploy from a branch y la rama main.
4. El enlace quedará como:
   https://TU-USUARIO.github.io/productividad-logistica/

FUNCIONES
- Panel con indicadores.
- Alta y edición de trabajadores.
- Gestión de tareas por prioridad, estado y vencimiento.
- Cronómetro de horas hombre.
- Eventualidades y conflictos.
- Reportes por trabajador.
- Exportación CSV.
- Backup y restauración JSON.
- Modo claro/oscuro.
- Perfil administrador.
