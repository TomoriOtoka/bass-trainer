# Práctica de bajo

- `index.html`: la app del alumno
- `teacher.html`: tu panel
- `config.js`: canción, acordes, rutina, tempos, objetivos

## Pruébala
    python3 -m http.server 8000
Abre http://localhost:8000. Usa un servidor, no doble clic: los videos de YouTube fallan desde `file://`.

## Publícala
Sube la carpeta a cualquier alojamiento estático (GitHub Pages, Netlify, Cloudflare Pages).

## Sincronización contigo (opcional, gratis)
1. Crea una hoja de Google. Extensiones > Apps Script. Pega `apps-script.gs` y cambia las dos claves.
2. Implementar > Nueva implementación > Aplicación web. Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
3. Pon la URL de la aplicación web en `syncUrl` y tu WRITE_KEY en `writeKey` dentro de `config.js`. Vuelve a subir.
4. Abre `teacher.html`, escribe la TEACHER_KEY y pulsa «Cargar sincronización».

Sin sincronización, él pulsa «Exportar mis datos», te envía el archivo y tú lo importas.

## Ten en cuenta los límites
- El progreso y la racha viven en un solo navegador. Debe usar siempre el mismo dispositivo.
- La clave de escritura la puede ver cualquiera que abra el sitio, así que no está protegido contra manipulaciones.
- El tiempo del módulo B cuenta mientras corre el cronómetro. No puede saber si de verdad está tocando.
- Avísale (o a sus padres, si es menor de edad) de que puedes ver sus datos de práctica.
