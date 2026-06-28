# web-preview

Server-assisted, in-browser file preview components for React. Backend-agnostic.

Extracted from [s3browser](https://github.com/andrewtheguy/s3browser) so the same
preview UI can be reused across projects with **any** server backend. The browser
never talks to storage directly: a server streams the bytes and sets the headers
(`Content-Type`, `Content-Disposition`, and `Range` support) that make inline
rendering and media seeking work. Your backend only has to implement a small HTTP
contract — see [SPEC.md](./packages/web-preview/SPEC.md).

## Supported previews

- Images
- Video
- Audio (with seeking via HTTP Range)
- PDFs
- Syntax-highlighted text / code

## Repository structure

This repository is a [Bun](https://bun.sh) workspace:

```
web-preview/
├── packages/
│   └── web-preview/    # the @andrewtheguy/web-preview library (publishable)
└── examples/
    └── demo/           # a minimal, runnable Bun backend that drives the library
```

| Path                   | What it is |
|------------------------|------------|
| [`packages/web-preview`](./packages/web-preview/README.md) | The `@andrewtheguy/web-preview` library — React preview components, the `ServerAdapter` seam, and `createHttpAdapter`. See its [README](./packages/web-preview/README.md) and the backend [SPEC](./packages/web-preview/SPEC.md). |
| [`examples/demo`](./examples/demo/README.md) | A self-contained Bun fullstack demo: one process serves the React app and an object endpoint implementing the SPEC contract, for local testing. |

## Getting started

```bash
bun install          # install the whole workspace
bun run build        # build the library (-> packages/web-preview/dist)
bun run dev          # run the example demo at http://localhost:3000
```

Other root scripts: `bun run typecheck`, `bun run lint`.

## Learn more

- **Using the library / API** → [`packages/web-preview/README.md`](./packages/web-preview/README.md)
- **Backend contract** (implement it in any language) → [`packages/web-preview/SPEC.md`](./packages/web-preview/SPEC.md)
- **Runnable example** → [`examples/demo/README.md`](./examples/demo/README.md)
