# @andrewtheguy/web-preview

Server-assisted, in-browser file preview components for React — extracted from
[s3browser](https://github.com/andrewtheguy/s3browser) so the same preview UI
can be reused across projects with **any** server backend.

It renders inline previews for images, video, audio, PDFs, and syntax-highlighted
text/code. The browser never talks to storage directly; a server streams the
bytes and sets the headers (`Content-Type`, `Content-Disposition`, `Range`
support) that make inline rendering and media seeking work. Your backend only
has to implement a small HTTP contract — see [SPEC.md](./SPEC.md).

## Install

```sh
bun add @andrewtheguy/web-preview
# peer deps: react, react-dom
```

Import the stylesheet once in your app (it carries the bundled Tailwind utilities,
theme tokens, and the highlight.js theme used by the components):

```ts
import '@andrewtheguy/web-preview/styles.css';
```

> The stylesheet sets a default border color globally so the bundled UI renders
> correctly. If that conflicts with your app, scope where you import it.

## Quick start

```tsx
import { useState } from 'react';
import {
  FilePreview,
  createHttpAdapter,
  type PreviewItem,
} from '@andrewtheguy/web-preview';
import '@andrewtheguy/web-preview/styles.css';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });

export function Example() {
  const [item, setItem] = useState<PreviewItem | null>(null);

  return (
    <div style={{ height: 600 }}>
      <button onClick={() => setItem({ key: 'docs/readme.md', name: 'readme.md' })}>
        Preview
      </button>
      <FilePreview
        adapter={adapter}
        item={item}
        onBack={() => setItem(null)}
        onDownload={(key) => {
          window.location.href = adapter.buildObjectUrl(key, { disposition: 'attachment' });
        }}
      />
    </div>
  );
}
```

## What's in the box

- **`FilePreview`** — drop-in pane: give it an `adapter` + `item` and it renders.
- **`usePreview(adapter, options?)`** — the state machine, if you want to build
  your own UI around it. Handles previewability, the text size limit, and
  request cancellation.
- **`PreviewPanel` / `PreviewBody` / `TextPreview`** — the render components, if
  you want to compose them yourself.
- **`createHttpAdapter`** — default [`ServerAdapter`](./src/types.ts) for backends
  matching [SPEC.md](./SPEC.md). Or implement the two-method interface yourself.
- **Utilities** — `getEmbedType`, `isPreviewableFile`, `getMimeType`,
  `getHighlightLanguage`, `highlightCode`, and the extension sets.

## Backend contract

The preview UI is decoupled from storage via the `ServerAdapter` seam. Any server
language works as long as the object endpoint streams bytes, honors `Range`
requests, and applies the `disposition`/`contentType` query params. Full details
and a reference implementation checklist are in **[SPEC.md](./SPEC.md)**.

## Build

```sh
bun install
bun run build        # JS (dist/index.js + .d.ts) and CSS (dist/styles.css)
bun run typecheck
bun run lint
```
