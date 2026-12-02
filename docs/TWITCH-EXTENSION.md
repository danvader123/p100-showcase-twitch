# Twitch Panel Extension: estado y procedimiento

## Estado actual

| Elemento | Estado |
|---|---|
| Viewer (`extension/viewer/`) | Implementado. Probado en Chromium local. **No probado dentro de Twitch.** |
| Configuration View (`extension/config/`) | Implementado. La llamada `Twitch.ext.configuration.set` **pendiente de verificar** en la documentación vigente. |
| Empaquetado (`npm run build:extension`) | Implementado. Genera `dist/` con `viewer/` y `config/` en la raíz del paquete. |
| Hosted Test en Twitch | **Pendiente.** Requiere cuenta de desarrollador de Twitch y acceso a `dev.twitch.tv`. |
| Publicación | **Pendiente.** Requiere revisión de Twitch. |

## Dimensiones del panel (valores aportados por el responsable del proyecto)

Según las Panel Extension Guidelines, tal como los indicó el responsable del proyecto. No los he podido comprobar en la fuente oficial desde este entorno:

| Propiedad | Valor |
|---|---|
| Ancho máximo | 318 px |
| Alto mínimo | 100 px |
| Alto máximo | 500 px |
| Alto predeterminado | 300 px |
| Margen interior recomendado | 10 px |

Decisiones técnicas aplicadas:

- Área de diseño de referencia: **318 × 496 px**. Dentro del rango permitido.
- `width: 100%` en el contenedor; ningún elemento usa anchos fijos que puedan desbordarse.
- `html, body` y `.stage` con `overflow: hidden`: sin barras de desplazamiento.
- Retrato con `object-fit: cover` y posición `50% 100%`: ocupa todo el panel sin deformarse. Los ajustes por personaje (`scale`, `positionX`, `positionY`) se aplican encima de esa base, así que los valores de ejemplo deben recalibrarse.
- Elementos decorativos y emblema posicionados en relación con el contenedor, con margen interior de 10 px.
- Verificado en Chromium a 318 × 496, 250 × 400 y 420 × 700: sin scroll horizontal ni vertical y sin errores de JavaScript.
- La **Base URI** debe terminar en `/`. Se configura en la consola de Twitch, no en el código del proyecto.

## Lo que no se pudo verificar

El entorno donde se desarrolló bloquea `dev.twitch.tv`. Por eso, lo siguiente sale de búsquedas en fuentes secundarias y debe confirmarse en la documentación oficial antes de publicar:

- Dimensiones del panel: se usa **318 px de ancho**. La altura la elige el desarrollador dentro de un rango; una fuente indica 100–500 px. Confirmar en *Panel Extension Guidelines*.
- Hosting: en Hosted Test y en Local Test, Twitch sirve el contenido del paquete. Los recursos externos al paquete quedan bloqueados por la Content Security Policy. Por eso el retrato y el emblema deben estar **dentro del paquete** (`dist/assets/`), no en un CDN externo.
- Requisito de HTTPS: Local Test usa `https://localhost:8080/` por defecto. Una alternativa HTTP existe solo como solución temporal y no sirve para Hosted Test.
- El Extension Helper se carga desde `https://extension-files.twitch.tv/helper/v1/twitch-ext.min.js`. Confirmar la URL en la documentación.

## Flujo de datos

El viewer **no** lee el `localStorage` del administrador. El panel se sirve desde un origen de Twitch distinto del administrador, así que el estado no se comparte. El flujo real es:

1. Ajustar la colección en `admin.html`.
2. Exportar JSON desde el administrador.
3. Sustituir `data/collection.json` en el repositorio.
4. Ejecutar `npm run build:extension`.
5. Subir `dist/` como nueva versión de la extensión en la consola de desarrollador de Twitch.
6. Probar en Hosted Test; después publicar según el proceso de revisión.

La configuración de cada canal viaja por Twitch mediante la Configuration View y el viewer la aplica encima de `collection.json`:

- Ajustes del carrusel: duración, transición, modo, categorías y rotación automática.
- **Personajes que se muestran y su orden.** Cada streamer elige los suyos desde la configuración de la extensión, sin subir versiones nuevas. El paquete incluye los retratos de todo el catálogo.

- **Encuadre de cada retrato** (zoom y posición), con vista previa del panel. Solo se guardan los ajustes que difieren del paquete, en formato compacto (`["id", zoom, x, y]`), para no superar los 5 KB de Twitch.

`collection.json` sigue aportando la selección por defecto y el encuadre por defecto de cada retrato, para canales que aún no han guardado configuración. Añadir personajes nuevos al catálogo sí requiere una versión nueva de la extensión.

## Pasos pendientes para cerrar la fase 7

1. Crear la extensión en la consola de desarrollador de Twitch (tipo Panel) y anotar el Client ID.
2. Configurar las rutas: Panel Viewer Path `viewer.html` y Config Path `config.html` (sin "/" al principio).
3. Subir `dist/` y probar en Hosted Test.
4. Confirmar que `Twitch.ext.configuration.set` acepta el formato de versión que usa `config.js`.
5. Medir rendimiento y ausencia de errores en consola dentro del panel real.
