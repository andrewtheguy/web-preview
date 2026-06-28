# web-preview demo

A minimal, self-contained local backend that drives
[`@andrewtheguy/web-preview`](../../packages/web-preview/README.md) end-to-end. One [Bun](https://bun.sh)
process serves both the React app and an object endpoint that implements the
server contract in [`SPEC.md`](../../packages/web-preview/SPEC.md).

## Run

From the **repo root** (the library must be built first — the demo imports the
built package, not `src/`):

```bash
bun install          # installs the whole workspace
bun run build        # builds the library -> packages/web-preview/dist
```

Then start the demo (either from the repo root or from this directory):

```bash
bun run dev          # from the repo root (delegates to this package)
# or
cd examples/demo && bun run dev
```

Open the printed URL (default <http://localhost:3000>). Sample files are
generated into `examples/demo/samples/` on first run.

## What to try

- `readme.md`, `example.ts`, `data.json` → text / syntax-highlighted / JSON previews
- `pixel.png` → inline image
- `tone.wav` → audio player; scrubbing works because the backend honors HTTP
  Range requests (`206 Partial Content`)
- The **Download** button forces a download via `disposition=attachment`

Drop any other file (e.g. an `.mp4`, a `.pdf`, an image) into `samples/` and it
appears in the list automatically.

## How it works

- `server.ts` — `Bun.serve` with three routes:
  - `/` serves the bundled React SPA (Bun's HTML import).
  - `/api/files/list` lists the sample files (the demo's own concern, *not* part
    of the preview contract).
  - `/api/files/object` is the [`SPEC.md`](../../packages/web-preview/SPEC.md) contract: streams bytes
    with `Bun.file`, honors `Range` (`206` + `Content-Range`), validates the
    `contentType` override, and sets `Content-Disposition`.
- `frontend.tsx` — builds the adapter with `createHttpAdapter({ baseUrl:
  '/api/files' })` and renders `<FilePreview>`.
- `samples.ts` — synthesizes the sample files (including a valid PNG and WAV) so
  no binaries are committed.

## Verify the contract from the CLI

```bash
curl -sI 'http://localhost:3000/api/files/object?key=pixel.png'
#   -> Content-Type: image/png, Accept-Ranges: bytes

curl -sI -H 'Range: bytes=0-99' 'http://localhost:3000/api/files/object?key=tone.wav'
#   -> HTTP/1.1 206 Partial Content, Content-Range: bytes 0-99/<size>

curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:3000/api/files/object?key=missing'
#   -> 404
```
