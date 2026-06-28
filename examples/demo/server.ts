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
import { basename, join, resolve, sep } from 'node:path';
import index from './index.html';
import { ensureSamples, listSamples } from './samples';

const SAMPLES_DIR = ensureSamples(resolve(import.meta.dir, 'samples'));

// Minimal extension -> Content-Type map for inline rendering.
const MIME_BY_EXT: Record<string, string> = {
  '.md': 'text/markdown',
  '.txt': 'text/plain',
  '.ts': 'text/plain',
  '.js': 'text/plain',
  '.json': 'application/json',
  '.csv': 'text/plain',
  '.html': 'text/plain',
  '.xml': 'text/plain',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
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
  return dot === -1 ? '' : name.slice(dot).toLowerCase();
}

/** Resolve a client key to an absolute path inside SAMPLES_DIR, or null if it escapes. */
function safePath(key: string): string | null {
  const candidate = resolve(SAMPLES_DIR, key);
  if (candidate !== SAMPLES_DIR && !candidate.startsWith(SAMPLES_DIR + sep)) {
    return null;
  }
  return candidate;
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

  const path = safePath(key);
  if (!path) return json({ error: 'invalid key' }, 400);

  let size: number;
  try {
    const stat = statSync(path);
    if (!stat.isFile()) return json({ error: 'not found' }, 404);
    size = stat.size;
  } catch {
    return json({ error: 'not found' }, 404);
  }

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
    '/api/files/list': () =>
      json(
        listSamples(SAMPLES_DIR).map((name) => ({
          key: name,
          name,
          size: statSync(join(SAMPLES_DIR, name)).size,
        })),
      ),
    '/api/files/object': (req) => serveObject(req),
  },
});

console.log(`web-preview demo running at ${server.url}`);
console.log(`serving sample files from ${SAMPLES_DIR}`);
