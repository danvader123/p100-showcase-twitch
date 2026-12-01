// Empaqueta la Panel Extension en dist/ con la estructura que espera Twitch:
// dist/viewer/index.html, dist/config/index.html y los recursos compartidos en la raíz del paquete.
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

for (const view of ['viewer', 'config']) {
  const from = join(root, 'extension', view);
  const to = join(dist, view);
  await cp(from, to, { recursive: true });
  // Las vistas están un nivel por debajo de la raíz del paquete: "../../" pasa a "../"
  for (const file of await readdir(to)) {
    if (!/\.(html|js)$/.test(file)) continue;
    const path = join(to, file);
    await writeFile(path, (await readFile(path, 'utf8')).replaceAll('../../', '../'));
  }
}

const emblemDir = join(dist, 'assets/prestige/prestige-100');
const has = async f => access(join(emblemDir, f)).then(() => true, () => false);
if (await has('p100-emblem.png')) console.log('Emblema: p100-emblem.png');
else if (await has('p100-emblem.svg')) console.log('Emblema: p100-emblem.svg (insignia de respaldo)');
else console.warn('AVISO: no hay emblema en assets/prestige/prestige-100/.');

console.log(`Extensión empaquetada en ${dist}`);
