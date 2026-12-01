// Importa retratos desde una carpeta de entrada a assets/characters/{survivors|killers}/<id>.png
//
// Uso:
//   node scripts/import-portraits.mjs [carpeta] [--dry-run] [--check]
//
//   carpeta    Carpeta con tus retratos (por defecto: portraits-inbox/)
//   --dry-run  Muestra qué haría, sin copiar nada
//   --check    Solo informa de los retratos que faltan en assets/
//
// Los nombres de archivo se emparejan con el catálogo (data/characters.json) ignorando
// mayúsculas, tildes, espacios y guiones: "Dwight Fairfield.png", "dwight_fairfield.jpg"
// y "dwight-fairfield.webp" son el mismo personaje.
//
// Conversión: si está instalado `sharp` (npm install sharp), todo se convierte a PNG y se
// limita a 992 px de alto (2× el panel). Sin `sharp`, los PNG se copian tal cual y el
// resto de formatos se indican para convertirlos a mano.
import { readFile, readdir, mkdir, copyFile, access } from 'node:fs/promises';
import { join, resolve, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const checkOnly = args.includes('--check');
const inbox = resolve(root, args.find(a => !a.startsWith('--')) || 'portraits-inbox');

const FOLDER = { survivor: 'survivors', killer: 'killers' };
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MAX_HEIGHT = 992;

const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const exists = p => access(p).then(() => true, () => false);
const target = c => join(root, 'assets/characters', FOLDER[c.category], `${c.id}.png`);

const { characters } = JSON.parse(await readFile(join(root, 'data/characters.json'), 'utf8'));

// Índice de claves aceptadas por personaje: id, nombre y nombre en español
const byKey = new Map();
for (const c of characters) {
  for (const key of [c.id, slug(c.name), c.nameEs && slug(c.nameEs)]) {
    if (key) byKey.set(key, c);
  }
}

async function reportMissing() {
  const missing = [];
  for (const c of characters) if (!(await exists(target(c)))) missing.push(c);
  const done = characters.length - missing.length;
  console.log(`\nRetratos en assets: ${done}/${characters.length}`);
  if (missing.length) {
    console.log('Faltan:');
    for (const c of missing) console.log(`  - ${c.nameEs || c.name}  →  ${FOLDER[c.category]}/${c.id}.png`);
  }
}

if (checkOnly) {
  await reportMissing();
  process.exit(0);
}

if (!(await exists(inbox))) {
  console.error(`No existe la carpeta de entrada: ${inbox}`);
  console.error('Crea portraits-inbox/ con tus retratos, o indica otra carpeta como argumento.');
  process.exit(1);
}

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.log('Aviso: `sharp` no está instalado. Los PNG se copian tal cual; el resto se omite.');
  console.log('       Para convertir JPG/WEBP y optimizar tamaños: npm install sharp\n');
}

const files = (await readdir(inbox)).filter(f => IMAGE_EXT.has(extname(f).toLowerCase()));
const imported = [];
const unmatched = [];
const skipped = [];
const seen = new Map();

for (const file of files) {
  const c = byKey.get(slug(basename(file, extname(file))));
  if (!c) { unmatched.push(file); continue; }
  if (seen.has(c.id)) {
    skipped.push(`${file} (duplicado de ${seen.get(c.id)})`);
    continue;
  }
  seen.set(c.id, file);

  const src = join(inbox, file);
  const dest = target(c);
  const isPng = extname(file).toLowerCase() === '.png';

  if (!sharp && !isPng) {
    skipped.push(`${file} (no es PNG; instala sharp o conviértelo a mano)`);
    continue;
  }

  if (!dryRun) {
    await mkdir(dirname(dest), { recursive: true });
    if (sharp) {
      await sharp(src)
        .resize({ height: MAX_HEIGHT, withoutEnlargement: true })
        .png({ compressionLevel: 9 })
        .toFile(dest);
    } else {
      await copyFile(src, dest);
    }
  }
  imported.push(`${file}  →  ${FOLDER[c.category]}/${c.id}.png`);
}

console.log(`${dryRun ? '[simulación] ' : ''}Importados: ${imported.length}`);
for (const line of imported) console.log(`  ✓ ${line}`);

if (unmatched.length) {
  console.log(`\nSin coincidencia en el catálogo (${unmatched.length}). Renómbralos con el id de data/characters.json:`);
  for (const f of unmatched) console.log(`  ? ${f}`);
}
if (skipped.length) {
  console.log(`\nOmitidos (${skipped.length}):`);
  for (const f of skipped) console.log(`  - ${f}`);
}

await reportMissing();
