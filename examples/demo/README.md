# web-preview demo

A self-contained local backend that drives
[`@andrewtheguy/web-preview`](../../packages/web-preview/README.md) end-to-end. One [Bun](https://bun.sh)
process serves both the React app and an object endpoint that implements the
server contract in [`SPEC.md`](../../packages/web-preview/SPEC.md).

It ships **exhaustive examples for every supported preview type** — images
(`png/jpg/jpeg/gif/webp/bmp/ico/svg`), video (`mp4/webm/ogv/mov`), audio
(`mp3/wav/flac/aac/m4a/ogg/oga/opus`), `pdf`, and a wide range of
syntax-highlighted text/code — grouped by type in the sidebar.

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

Open the printed URL (default <http://localhost:3000>).

## What to try

- **Text & code** — Markdown, TS/TSX/JS/JSX, JSON/JSONL, Python, YAML, XML, HTML,
  CSS, SQL, Bash, `Dockerfile`, plus plain text/config (`.txt/.csv/.toml/.ini/.env`)
  and special filenames (`Makefile`, `LICENSE`, `.gitignore`) — syntax-highlighted
  where supported.
- **Images** — `png/jpg/jpeg/gif/webp/bmp/ico/svg` render inline.
- **Audio / Video** — players for every supported format; scrubbing works because
  the backend honors HTTP `Range` requests (`206 Partial Content`).
- **PDF** — `sample-document.pdf` renders in an embedded viewer.
- The **Download** button forces a download via `disposition=attachment`.

Drop any other file into `media/` (or `samples/`) and it appears in the list
automatically.

## How it works

- `server.ts` — `Bun.serve` with three routes:
  - `/` serves the bundled React SPA (Bun's HTML import).
  - `/api/files/list` lists files from both served roots (the demo's own concern,
    *not* part of the preview contract).
  - `/api/files/object` is the [`SPEC.md`](../../packages/web-preview/SPEC.md) contract: streams bytes
    with `Bun.file`, honors `Range` (`206` + `Content-Range`), validates the
    `contentType` override, and sets `Content-Disposition`.
- `frontend.tsx` — builds the adapter with `createHttpAdapter({ baseUrl:
  '/api/files' })`, groups files by `getEmbedType()`, and renders `<FilePreview>`.
- Sample files (all named `sample-*`, except the special filenames the library
  matches by exact name) come from two committed directories:
  - **`media/`** — real binary fixtures (images, audio, video, PDF). These can't
    be reproducibly synthesized without codecs.
  - **`samples/`** — text/code fixtures. `samples.ts` regenerates any that are
    missing on startup, so you can delete the directory to refresh it.

## Verify the contract from the CLI

```bash
curl -sI 'http://localhost:3000/api/files/object?key=sample-image.png'
#   -> Content-Type: image/png, Accept-Ranges: bytes

curl -sI -H 'Range: bytes=0-99' 'http://localhost:3000/api/files/object?key=sample-video.mp4'
#   -> HTTP/1.1 206 Partial Content, Content-Range: bytes 0-99/<size>

curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:3000/api/files/object?key=missing'
#   -> 404
```
