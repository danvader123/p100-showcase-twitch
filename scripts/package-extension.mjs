// Empaqueta la extensión y la comprime en extension.zip, lista para subir a Twitch.
// El zip contiene el CONTENIDO de dist/ (viewer/, config/, css/, js/, data/, assets/ en la raíz).
//
// El zip se escribe con Node (sin PowerShell ni `zip`) para garantizar rutas con "/".
// Compress-Archive de Windows PowerShell 5.1 guarda las rutas con "\" y Twitch no
// encuentra entonces viewer/index.html.
//
// Uso: npm run package:extension
import { execFileSync } from 'node:child_process';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const zipPath = join(root, 'extension.zip');

// CRC-32 (tabla estándar), compatible con Node 18+
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function listFiles(dir) {
  const out = [];
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

async function writeZip(files, baseDir, target) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const { time, day } = dosDateTime(new Date());

  for (const file of files) {
    const name = Buffer.from(relative(baseDir, file).split(sep).join('/'), 'utf8');
    const data = await readFile(file);
    const crc = crc32(data);
    const deflated = deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);          // versión necesaria
    local.writeUInt16LE(0x0800, 6);      // nombres en UTF-8
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, name, body);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(method, 10);
    cen.writeUInt16LE(time, 12);
    cen.writeUInt16LE(day, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(body.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);

    offset += local.length + name.length + body.length;
  }

  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  await writeFile(target, Buffer.concat([...chunks, centralBuf, end]));
}

execFileSync(process.execPath, [join(root, 'scripts/build-extension.mjs')], { stdio: 'inherit' });

const files = await listFiles(dist);
const names = files.map(f => relative(dist, f).split(sep).join('/'));
for (const required of ['viewer/index.html', 'config/index.html']) {
  if (!names.includes(required)) {
    console.error(`ERROR: falta ${required} en dist/. No se ha creado el zip.`);
    process.exit(1);
  }
}

await writeZip(files, dist, zipPath);
const { size } = await stat(zipPath);
console.log(`Listo: extension.zip (${(size / 1024 / 1024).toFixed(1)} MB, ${files.length} archivos).`);
console.log('En la consola de Twitch usa exactamente estas rutas (sin "/" al principio):');
console.log('  Panel Viewer Path: viewer/index.html');
console.log('  Config Path:       config/index.html');
