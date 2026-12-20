// Packs extension/ into public/lights-on-extension.zip (stored, no compression: the files are tiny).
// Run: node scripts/pack-extension.mjs   — deterministic: same files in, same bytes out.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync, crc32 } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "extension");
const outFile = join(root, "public", "lights-on-extension.zip");

function walk(dir) {
  return readdirSync(dir).sort().flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

// Fixed timestamp (2026-12-20 00:00) so the zip is reproducible.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (12 << 5) | 20;

const entries = walk(srcDir).map((full) => {
  const name = relative(srcDir, full).split("\\").join("/");
  const data = readFileSync(full);
  const packed = deflateRawSync(data, { level: 9 });
  return { name: Buffer.from(name), data, packed, crc: crc32(data) >>> 0 };
});

const chunks = [];
const central = [];
let offset = 0;
for (const e of entries) {
  const head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50, 0);
  head.writeUInt16LE(20, 4);
  head.writeUInt16LE(0x0800, 6); // UTF-8 names
  head.writeUInt16LE(8, 8); // deflate
  head.writeUInt16LE(DOS_TIME, 10);
  head.writeUInt16LE(DOS_DATE, 12);
  head.writeUInt32LE(e.crc, 14);
  head.writeUInt32LE(e.packed.length, 18);
  head.writeUInt32LE(e.data.length, 22);
  head.writeUInt16LE(e.name.length, 26);
  chunks.push(head, e.name, e.packed);
  const c = Buffer.alloc(46);
  c.writeUInt32LE(0x02014b50, 0);
  c.writeUInt16LE(20, 4);
  c.writeUInt16LE(20, 6);
  c.writeUInt16LE(0x0800, 8);
  c.writeUInt16LE(8, 10);
  c.writeUInt16LE(DOS_TIME, 12);
  c.writeUInt16LE(DOS_DATE, 14);
  c.writeUInt32LE(e.crc, 16);
  c.writeUInt32LE(e.packed.length, 20);
  c.writeUInt32LE(e.data.length, 24);
  c.writeUInt16LE(e.name.length, 28);
  c.writeUInt32LE(offset, 42);
  central.push(c, e.name);
  offset += 30 + e.name.length + e.packed.length;
}
const centralBuf = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(entries.length, 8);
end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(centralBuf.length, 12);
end.writeUInt32LE(offset, 16);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, Buffer.concat([...chunks, centralBuf, end]));
console.log(`packed ${entries.length} files -> ${relative(root, outFile)}`);
