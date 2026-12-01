# GitHub Pages

## Qué aloja GitHub Pages aquí

- `index.html` y `admin.html`: el administrador web. Es una página estática y se ejecuta en el navegador.
- Opcionalmente, `dist/`: una copia del paquete para inspeccionarlo o servirlo en pruebas.

## Qué no aloja GitHub Pages

- **El panel que ve el espectador en Twitch.** Twitch sirve el paquete de la extensión desde su propia infraestructura (Hosted Test y publicación). GitHub Pages no sustituye ese requisito; no debe asumirse que basta con enlazar la URL de Pages.
- Autenticación privada. Pages es público. El administrador no tiene protección real: cualquiera que conozca la URL puede abrirlo. Los datos de administración se guardan en el navegador de quien lo use.
- Secretos. No guardes tokens de Twitch ni de GitHub en el repositorio ni en el JavaScript.

## Publicar el administrador

1. En GitHub: Settings → Pages → Source: *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
2. Espera a que se publique. La URL será `https://<usuario>.github.io/<repositorio>/admin.html`.
3. Todas las rutas del proyecto son relativas, así que funciona bajo subcarpeta.

## Comprobaciones

- El administrador carga `data/characters.json` y `data/collection.json` sin errores 404 (los retratos que falten sí darán 404; es esperado mientras `assets/` esté vacío).
- Los cambios hechos en el administrador no llegan al panel de Twitch hasta que se exportan, se sustituyen en `data/collection.json` y se vuelve a publicar la extensión.
