// One Egg, One Legendary Breakfast — make.fun entry program.
//
// Copies the shipped breakfast photograph (entry.png, next to this file)
// to the output directory as /output/entry.png, after validating it
// against the competition gate: a whole PNG, at most 1,048,576 bytes,
// at most 1024 x 1024 pixels.
//
// Node standard library only. No network, no shell, no environment
// secrets: the only input is MAKEFUN_OUTPUT_DIR (default /output).

import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.png");
const destPath = join(outDir, "entry.png");

if (!existsSync(sourcePath)) {
  fail(`entry.png not found next to main.ts (${sourcePath})`);
}

const data = readFileSync(sourcePath);

if (data.length > MAX_BYTES) {
  fail(`entry.png is ${data.length} bytes, over the 1,048,576 byte gate`);
}

if (data.length < 33 || !data.subarray(0, 8).equals(PNG_MAGIC)) {
  fail("entry.png is not a whole PNG file (bad magic bytes)");
}

const width = data.readUInt32BE(16);
const height = data.readUInt32BE(20);
if (width === 0 || height === 0 || width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`entry.png is ${width}x${height}, over the 1024x1024 gate`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, destPath);
chmodSync(destPath, 0o644);

// Read the copy back and compare it byte for byte with the shipped
// file, so a truncated or corrupted write fails loudly here instead
// of silently shipping an entry the gate would reject.
const written = readFileSync(destPath);
if (!written.equals(data)) {
  fail(`read-back mismatch: ${destPath} differs from entry.png`);
}

console.log(`wrote ${destPath} (${width}x${height}, ${data.length} bytes)`);
