# Instalación y uso local

## Requisitos

- Git.
- Node.js 18 o superior (servidor local, empaquetado y scripts). No hace falta nada más.

No hay bases de datos, cuentas ni servicios de pago.

## Ejecutar en local

```bash
cd dbd-prestige-showcase
npm run serve
```

Abre `http://localhost:8080/admin.html` para el administrador, y `http://localhost:8080/extension/viewer/index.html` para ver el panel.

## Empaquetar la extensión

```bash
npm run build:extension
```

O directamente el zip listo para subir a Twitch:

```bash
npm run package:extension
```

`build:extension` genera `dist/` con:

- `dist/viewer.html`: vista del espectador (Panel Viewer Path en Twitch: `viewer.html`).
- `dist/config.html`: vista de configuración (Config Path en Twitch: `config.html`).
- `dist/css`, `dist/js`, `dist/data`, `dist/assets`: recursos compartidos.

Sube el contenido de `dist/` a la consola de desarrollador de Twitch. Ver [TWITCH-EXTENSION.md](TWITCH-EXTENSION.md).

## Añadir o cambiar personajes

1. Añade el personaje a `data/characters.json` **solo con su nombre oficial verificado**.
2. Coloca su retrato en `assets/characters/survivors/<id>.png` o `assets/characters/killers/<id>.png`.
3. Abre el administrador, ajusta zoom y posición, exporta el JSON y sustituye `data/collection.json`.

No hace falta editar código JavaScript.

## Importar retratos

1. Crea la carpeta `portraits-inbox/` en la raíz del proyecto (está en `.gitignore`).
2. Copia ahí tus retratos. El nombre de archivo puede ser el nombre del personaje o su `id`:
   `Dwight Fairfield.png`, `dwight_fairfield.jpg` y `dwight-fairfield.webp` valen igual.
3. Opcional, para convertir JPG/WEBP a PNG y limitar el alto a 992 px:

```bash
npm install sharp
```

4. Prueba primero sin copiar nada:

```bash
node scripts/import-portraits.mjs --dry-run
```

5. Importa:

```bash
npm run portraits
```

6. Comprueba cuáles faltan en cualquier momento:

```bash
npm run portraits:check
```

El script avisa de los archivos que no coinciden con ningún personaje y de los duplicados. Usa retratos con fondo transparente y que tengas derecho a usar.
