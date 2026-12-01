// Empaqueta la Panel Extension en dist/ con una estructura plana:
// dist/viewer.html y dist/config.html en la raíz, junto a css/, js/, data/ y assets/.
// En la consola de Twitch: Panel Viewer Path = viewer.html, Config Path = config.html.
// Uso: node scripts/build-extension.mjs
import { cp, rm, readFile, writeFile, readdir, access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

await rm(dist, { recursive: true, force: true });

for (const dir of ['css', 'js', 'data', 'assets']) {
  await cp(join(root, dir), join(dist, dir), { recursive: true });
}

// Cada vista se copia a la raíz del paquete: su index.html pasa a <vista>.html y sus
// scripts quedan junto a él. Las rutas "../../" (vistas a dos niveles en el repo) pasan a "".
for (const view of ['viewer', 'config']) {
  const from = join(root, 'extension', view);
  for (const file of await readdir(from)) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    const name = file === 'index.html' ? `${view}.html` : file;
    const text = (await readFile(join(from, file), 'utf8')).replaceAll('../../', '');
    await writeFile(join(dist, name), text);
  }
}

const emblemDir = join(dist, 'assets/prestige/prestige-100');
const has = async f => access(join(emblemDir, f)).then(() => true, () => false);
if (await has('p100-emblem.png')) console.log('Emblema: p100-emblem.png');
else if (await has('p100-emblem.svg')) console.log('Emblema: p100-emblem.svg (insignia de respaldo)');
else console.warn('AVISO: no hay emblema en assets/prestige/prestige-100/.');

console.log(`Extensión empaquetada en ${dist}`);
