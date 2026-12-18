# Tests de orientación

Cada persona escribe su nombre y su correo, hace el test y, al terminar, el resultado se envía a una hoja de Google y a tu correo.

## Activar el envío (una sola vez)

1. Crea una hoja de Google nueva, por ejemplo «Tests de orientación · Resultados».
2. En la hoja: Extensiones → Apps Script. Borra lo que haya y pega el contenido de `apps-script.gs`.
3. Implementar → Nueva implementación → Aplicación web. Ejecutar como: tú. Acceso: cualquier usuario. Acepta los permisos.
4. Copia la URL que termina en `/exec` y pégala en `config.js`, entre las comillas.

Mientras `config.js` esté vacío, el test funciona pero no envía nada: la página lo avisa y ofrece copiar el resultado.
