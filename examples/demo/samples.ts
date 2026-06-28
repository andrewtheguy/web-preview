/**
 * Generates a handful of sample files into ./samples on first run, so the demo
 * has something to preview without committing binary blobs to the repo.
 *
 * Everything here is synthesized in code (text, a valid PNG, a valid WAV) so it
 * is fully reproducible. Delete the ./samples directory to regenerate.
 */
import { deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// --- CRC32 (needed for PNG chunks) ----------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

/** Build a small RGBA PNG with a diagonal color gradient. */
function makePng(width: number, height: number): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  // bytes 10-12 default to 0 (compression, filter, interlace)

  // Raw image: each scanline is prefixed with a filter byte (0 = none).
  const raw = Buffer.alloc(height * (1 + width * 4));
  let p = 0;
  for (let y = 0; y < height; y++) {
    raw[p++] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      raw[p++] = Math.round((x / (width - 1)) * 255); // R
      raw[p++] = Math.round((y / (height - 1)) * 255); // G
      raw[p++] = 0x99; // B
      raw[p++] = 0xff; // A
    }
  }

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Build a ~1s 16-bit PCM mono WAV containing a 440 Hz sine tone. */
function makeWav(): Buffer {
  const sampleRate = 8000;
  const seconds = 1;
  const numSamples = sampleRate * seconds;
  const bitsPerSample = 16;
  const numChannels = 1;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataLen = numSamples * blockAlign;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataLen, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataLen, 40);

  const data = Buffer.alloc(dataLen);
  for (let i = 0; i < numSamples; i++) {
    const amplitude = Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 0.3;
    data.writeInt16LE(Math.round(amplitude * 0x7fff), i * blockAlign);
  }

  return Buffer.concat([header, data]);
}

const README = `# web-preview demo

This file is served by the demo backend and rendered as Markdown by the
preview UI. The browser never touches storage directly — the Bun server streams
these bytes and sets the headers (\`Content-Type\`, \`Content-Disposition\`,
\`Accept-Ranges\`) that let the UI render them inline.

Try the other sample files in the list:

- \`example.ts\` — syntax-highlighted code
- \`data.json\` — pretty JSON
- \`pixel.png\` — an inline image
- \`tone.wav\` — audio you can play and seek (proves HTTP Range works)
`;

const EXAMPLE_TS = `// A small TypeScript sample to show off syntax highlighting.
import { createHttpAdapter } from '@andrewtheguy/web-preview';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });

export async function loadReadme(): Promise<string> {
  return adapter.getObjectText('readme.md');
}

const primes = [2, 3, 5, 7, 11].filter((n) => n % 2 !== 0);
console.log('odd primes:', primes);
`;

const DATA_JSON = JSON.stringify(
  {
    library: '@andrewtheguy/web-preview',
    kind: 'server-assisted in-browser preview',
    supports: ['text', 'image', 'audio', 'video', 'pdf'],
    nested: { ok: true, count: 3, items: ['a', 'b', 'c'] },
  },
  null,
  2,
);

/**
 * Ensure the samples directory exists and is populated. Returns the directory
 * path. Idempotent: only writes files that are missing.
 */
export function ensureSamples(dir: string): string {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const writeIfMissing = (name: string, contents: Buffer | string) => {
    const path = join(dir, name);
    if (!existsSync(path)) writeFileSync(path, contents);
  };

  writeIfMissing('readme.md', README);
  writeIfMissing('example.ts', EXAMPLE_TS);
  writeIfMissing('data.json', DATA_JSON);
  writeIfMissing('pixel.png', makePng(64, 64));
  writeIfMissing('tone.wav', makeWav());

  return dir;
}

/** List the sample files currently on disk (non-recursive, files only). */
export function listSamples(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}
