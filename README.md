# DBD Prestige Showcase

Carrusel de personajes de Dead by Daylight con Prestigio 100, pensado como Twitch Panel Extension. Un personaje por diapositiva, composición orgánica iridiscente y un administrador web para gestionar la colección.

## Componentes

- **Panel Viewer** (`extension/viewer/`): lo que ve el espectador en Twitch.
- **Configuration View** (`extension/config/`): ajustes del broadcaster (duración, transición, modo, categorías).
- **Administrador** (`admin.html`): catálogo, selección, orden, ajuste individual (zoom y posición), simulador del panel, importación y exportación JSON.

## Estado del proyecto

| Fase | Estado |
|---|---|
| 1. Investigación y arquitectura | Hecha, con límites (ver `docs/TWITCH-EXTENSION.md`) |
| 2. Catálogo | **Parcial.** 12 personajes de partida, sin verificar contra la fuente oficial. Retratos pendientes. |
| 3. Composición gráfica | Implementada con SVG y CSS. **Emblema P100 pendiente**: no se incluye ni se recrea. |
| 4. Editor individual | Implementado (zoom, posición, restablecer, guardar por personaje). |
| 5. Carrusel | Implementado (fade, slide, zoom; duración; precarga; reduced-motion). |
| 6. Administrador | Implementado (dashboard, búsqueda, filtros, selección, orden, import/export). |
| 7. Integración Twitch | **Pendiente de prueba real.** Sin acceso a `dev.twitch.tv` desde el entorno de desarrollo. |
| 8. Publicación | **Pendiente.** Ver `docs/GITHUB-PAGES.md` y `docs/TWITCH-EXTENSION.md`. |

## Documentación

- [docs/INSTALLATION.md](docs/INSTALLATION.md): cómo ejecutar, empaquetar y añadir personajes.
- [docs/TWITCH-EXTENSION.md](docs/TWITCH-EXTENSION.md): estado de la extensión y pasos pendientes en Twitch.
- [docs/GITHUB-PAGES.md](docs/GITHUB-PAGES.md): qué aloja GitHub Pages y qué no.

## Limitaciones conocidas

- No hay retratos ni emblema oficial en el repositorio. Ver `assets/README.md`.
- El catálogo es parcial y debe completarse con nombres verificados.
- Los valores de la configuración de ejemplo (`scale`, `positionX`, `positionY`) son ilustrativos y deben ajustarse por personaje.
- Las posiciones se expresan en porcentaje del alto de la tarjeta, no en píxeles.
- El viewer usa el `css/` compartido en lugar de `viewer.css` separado; el empaquetado copia los recursos compartidos.
- `js/characters.js` del plan original no existe: su lógica está en `js/configuration.js`.

## Caché del navegador

Las URL de los CSS y JS llevan un parámetro de versión (`?v=...`) en `admin.html`, `index.html` y las vistas de `extension/`. Al publicar cambios en CSS o JS, sube ese número en los cuatro HTML para que los navegadores descarguen la versión nueva y no mezclen archivos antiguos con nuevos.
