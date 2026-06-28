# Server Backend Contract

`@andrewtheguy/web-preview` is backend-agnostic. The React UI talks to your
server through a small [`ServerAdapter`](./src/types.ts) interface. Any server,
in any language (Python, Go, Rust, Node, …), can drive the preview UI as long as
it implements the HTTP contract below. The bundled
[`createHttpAdapter`](./src/adapters/httpAdapter.ts) targets exactly this
contract, so if your backend conforms you do not need to write an adapter at
all.

## Why "server-assisted"

The browser cannot read private object storage directly. The server sits in
front of the storage, streams bytes through to the browser, and — crucially —
controls the response headers (`Content-Type`, `Content-Disposition`,
`Accept-Ranges`). Those headers are what let `<img>`, `<video>`, `<audio>`, and
`<iframe>` render the object *inline* instead of triggering a download, and what
let media players seek. That header control is the "assist".

## The object endpoint

```
GET {baseUrl}/object?key={key}[&versionId=...][&disposition=inline|attachment][&contentType=...]
```

### Query parameters

| Param         | Required | Meaning |
|---------------|----------|---------|
| `key`         | yes      | Backend-addressable identifier for the object. Treat as opaque; URL-decode once. |
| `versionId`   | no       | Optional version selector, forwarded verbatim. |
| `disposition` | no       | `inline` (render in place) or `attachment` (force download). Absent ⇒ backend default. |
| `contentType` | no       | Overrides the Content-Type the backend would otherwise send (see below). |

### Required response behavior

1. **Stream the object body.** Do not buffer the whole object in memory; stream
   it. A 64 KiB chunk size is a reasonable default.

2. **Honor HTTP `Range` requests.** When the request carries a `Range` header,
   respond `206 Partial Content` with a correct `Content-Range` header and only
   the requested bytes. Always advertise `Accept-Ranges: bytes`. This is
   mandatory for video/audio seeking and large files; without it, players in
   some browsers will refuse to play.

3. **Set `Content-Type`.** If the `contentType` query param is present, use it
   verbatim. Otherwise use the object's stored type, falling back to
   `application/octet-stream`. The UI sends `contentType` to coerce ambiguous
   types — e.g. it forces `.csv`, `.html`, and `.xml` to `text/plain` so the
   browser previews them as text instead of downloading or executing them.
   **Validate** any client-supplied `contentType` against a `type/subtype`
   shape and reject malformed values; never reflect arbitrary header bytes.

4. **Set `Content-Disposition`.** Map `disposition=attachment` to
   `attachment; filename="..."` and `disposition=inline` to `inline`. Use
   RFC 5987/2231 encoding for non-ASCII file names.

5. **Errors.** Return appropriate status codes (`404` missing, `403`
   unauthorized, `416` unsatisfiable range). The UI surfaces non-2xx text
   fetches as an error message.

### Text previews

For text/code files the UI issues the **same** `GET …/object?key=…` request
*without* a `disposition` param and reads the response body as text. There is no
separate endpoint. The default adapter caps text previews at 2 MiB client-side
(configurable), so the backend need not special-case size, but you may reject
oversized text reads if you wish.

## Optional: presigned / shareable links

The `PreviewPanel` can render "copy link" buttons, but generating those links is
**not** part of this core contract — it is entirely a UI callback
(`onCopyUrl(key, ttl, versionId?)`). If your backend can mint time-limited URLs
(e.g. S3 presigned URLs), wire that endpoint up in the callback. If it can't,
omit the prop and the buttons don't render.

## Minimal adapter example

If your endpoint matches the shape above:

```ts
import { createHttpAdapter } from '@andrewtheguy/web-preview';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });
// GET /api/files/object?key=...&disposition=inline&contentType=...
```

If it differs, implement the two-method interface directly:

```ts
import type { ServerAdapter } from '@andrewtheguy/web-preview';

const adapter: ServerAdapter = {
  buildObjectUrl(key, opts) {
    const p = new URLSearchParams({ path: key });
    if (opts?.disposition) p.set('mode', opts.disposition);
    if (opts?.contentType) p.set('mime', opts.contentType);
    return `/my/serve?${p}`;
  },
  async getObjectText(key, opts) {
    const res = await fetch(`/my/serve?path=${encodeURIComponent(key)}`, { signal: opts?.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  },
};
```
