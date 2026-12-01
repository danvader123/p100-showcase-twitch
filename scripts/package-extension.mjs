// Empaqueta la extensión y la comprime en extension.zip, lista para subir a Twitch.
// El zip contiene el CONTENIDO de dist/ (viewer/, config/, css/, js/, data/, assets/ en la raíz).
// Uso: npm run package:extension
import { execFileSync } from 'node:child_process';
import { rm, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const zip = join(root, 'extension.zip');

execFileSync(process.execPath, [join(root, 'scripts/build-extension.mjs')], { stdio: 'inherit' });
await rm(zip, { force: true });

try {
  if (process.platform === 'win32') {
    execFileSync('powershell', ['-NoProfile', '-Command',
      `Compress-Archive -Path '${dist}\\*' -DestinationPath '${zip}' -Force`], { stdio: 'inherit' });
  } else {
    execFileSync('zip', ['-qr', zip, '.'], { cwd: dist, stdio: 'inherit' });
  }
} catch (err) {
  console.error('No se pudo crear el zip automáticamente. Comprime a mano el CONTENIDO de la carpeta dist/.');
  process.exit(1);
}

const { size } = await stat(zip);
console.log(`Listo: extension.zip (${(size / 1024 / 1024).toFixed(1)} MB). Súbelo en la consola de Twitch.`);
