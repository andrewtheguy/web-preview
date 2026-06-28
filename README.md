# web-preview (monorepo)

This repository is a [Bun](https://bun.sh) workspace.

| Path                     | What it is                                                                 |
|--------------------------|---------------------------------------------------------------------------|
| `packages/web-preview`   | The `@andrewtheguy/web-preview` library — server-assisted in-browser file preview components for React. See its [README](./packages/web-preview/README.md) and [SPEC](./packages/web-preview/SPEC.md). |
| `examples/demo`          | A minimal, runnable Bun backend that drives the library end-to-end for local testing. See its [README](./examples/demo/README.md). |

## Getting started

```bash
bun install          # install the whole workspace
bun run build        # build the library (packages/web-preview/dist)
bun run dev          # run the example demo at http://localhost:3000
```

Other root scripts: `bun run typecheck`, `bun run lint`.
