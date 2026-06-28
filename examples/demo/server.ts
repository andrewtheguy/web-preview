/**
 * Minimal Bun fullstack demo backend for @andrewtheguy/web-preview.
 *
 * One process serves:
 *   - the bundled React app (via the HTML import)
 *   - GET /api/files/list   -> the demo's own file listing (not part of the lib contract)
 *   - GET /api/files/object -> the object-serving contract documented in SPEC.md
 *
 * Run: bun run dev   (after `bun run build` at the repo root)
 */
import { statSync } from 'node:fs';
import { basename, resolve, sep } from 'node:path';
import index from './index.html';
import { ensureSamples, listDir } from './samples';

// Two served roots: committed real media + generated text/code fixtures.
const MEDIA_DIR = resolve(import.meta.dir, 'media');
const SAMPLES_DIR = ensureSamples(resolve(import.meta.dir, 'samples'));
const ROOTS = [MEDIA_DIR, SAMPLES_DIR];

// Extension -> Content-Type. Mirrors the library's getMimeType() so downloads
// (disposition=attachment, which carries no contentType override) get the right
// type. For inline media the UI sends a validated `contentType` param anyway.
const MIME_BY_EXT: Record<string, string> = {
  // images
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
  // video
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mov: 'video/quicktime',
  // audio
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  flac: 'audio/flac',
  aac: 'audio/aac',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/opus',
  // pdf
  pdf: 'application/pdf',
  // common text
  md: 'text/markdown; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  csv: 'text/plain; charset=utf-8',
  json: 'application/json',
  xml: 'text/plain; charset=utf-8',
  html: 'text/plain; charset=utf-8',
  css: 'text/css; charset=utf-8',
};

const CONTENT_TYPE_SHAPE = /^[\w.+-]+\/[\w.+-]+$/;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function extOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

/**
 * Resolve a client key to an existing file inside one of the served roots, or
 * null if it escapes every root or matches no file. Guards against traversal.
 */
function resolveKey(key: string): string | null {
  for (const root of ROOTS) {
    const candidate = resolve(root, key);
    if (candidate !== root && !candidate.startsWith(root + sep)) continue;
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // not in this root; try the next
    }
  }
  return null;
}

function contentDisposition(disposition: string | null, name: string): string | null {
  if (disposition === 'inline') return 'inline';
  if (disposition === 'attachment') {
    // RFC 5987/2231: ASCII fallback plus UTF-8 filename* for non-ASCII names.
    const asciiFallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    const encoded = encodeURIComponent(name);
    return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
  }
  return null;
}

/** GET /api/files/object — the SPEC.md contract. */
function serveObject(req: Request): Response {
  const url = new URL(req.url);
  const key = url.searchParams.get('key');
  if (!key) return json({ error: 'missing required query param: key' }, 400);

  // Reject keys that would escape every served root (path traversal).
  const escapesAll = ROOTS.every((root) => {
    const c = resolve(root, key);
    return c !== root && !c.startsWith(root + sep);
  });
  if (escapesAll) return json({ error: 'invalid key' }, 400);

  const path = resolveKey(key);
  if (!path) return json({ error: 'not found' }, 404);

  const size = statSync(path).size;
  const name = basename(path);

  // 1. Content-Type: validated client override > extension map > octet-stream.
  const requested = url.searchParams.get('contentType');
  let contentType: string;
  if (requested) {
    if (!CONTENT_TYPE_SHAPE.test(requested)) {
      return json({ error: 'malformed contentType' }, 400);
    }
    contentType = requested;
  } else {
    contentType = MIME_BY_EXT[extOf(name)] ?? 'application/octet-stream';
  }

  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Accept-Ranges', 'bytes');
  const disposition = contentDisposition(url.searchParams.get('disposition'), name);
  if (disposition) headers.set('Content-Disposition', disposition);

  const file = Bun.file(path);

  // 2. Range requests -> 206 Partial Content.
  const range = req.headers.get('Range');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      const [, rawStart, rawEnd] = match;
      let start: number;
      let end: number;
      if (rawStart === '') {
        // suffix range: last N bytes
        const suffix = Number(rawEnd);
        start = Math.max(0, size - suffix);
        end = size - 1;
      } else {
        start = Number(rawStart);
        end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1);
      }

      if (start > end || start >= size) {
        return new Response('range not satisfiable', {
          status: 416,
          headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' },
        });
      }

      headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
      headers.set('Content-Length', String(end - start + 1));
      return new Response(file.slice(start, end + 1), { status: 206, headers });
    }
  }

  // 3. Full body.
  headers.set('Content-Length', String(size));
  return new Response(file, { status: 200, headers });
}

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  development: true,
  routes: {
    '/': index,
    '/api/files/list': () => {
      const seen = new Set<string>();
      const files = ROOTS.flatMap((root) =>
        listDir(root).map((name) => ({ name, root })),
      )
        .filter(({ name }) => (seen.has(name) ? false : seen.add(name)))
        .map(({ name, root }) => ({
          key: name,
          name,
          size: statSync(resolve(root, name)).size,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      return json(files);
    },
    '/api/files/object': (req) => serveObject(req),
  },
});

console.log(`web-preview demo running at ${server.url}`);
console.log(`serving media from   ${MEDIA_DIR}`);
console.log(`serving samples from ${SAMPLES_DIR}`);
