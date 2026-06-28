/**
 * Generates the TEXT/CODE sample files into ./samples, so the demo can show
 * every text preview the library supports (all syntax-highlighted languages,
 * config/text formats, and special filenames).
 *
 * Naming: extension-bearing fixtures are prefixed with `sample-` so they read
 * clearly as demo artifacts. Special filenames recognized by the library
 * (Dockerfile, Makefile, LICENSE, .gitignore, .editorconfig, .env) keep their
 * exact names — renaming them would make them "unsupported" — but their content
 * mentions "sample".
 *
 * Binary media (images, audio, video, PDF) lives in ./media as committed real
 * files — those cannot be reproducibly synthesized without codecs. See README.
 *
 * Delete the ./samples directory to regenerate.
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// filename -> contents. Filenames are chosen so getEmbedType()/getHighlightLanguage()
// in the library classify each one as intended.
const TEXT_SAMPLES: Record<string, string> = {
  // --- syntax-highlighted languages ---------------------------------------
  'sample.md': [
    '# web-preview demo',
    '',
    'This Markdown file is streamed by the demo backend. Toggle the',
    '**Render markdown** checkbox to switch between the rendered view and the',
    'raw syntax-highlighted source.',
    '',
    '## Features',
    '',
    '- text & code with syntax highlighting',
    '- images, audio, video, PDF',
    '- ~~plain text only~~ now with **rendered GitHub-flavored markdown**',
    '',
    '### Task list',
    '',
    '- [x] stream bytes with Range support',
    '- [x] render markdown',
    '- [ ] your next idea',
    '',
    '### Supported preview types',
    '',
    '| Type  | Example extensions          |',
    '| ----- | --------------------------- |',
    '| Image | png, jpg, gif, webp, svg    |',
    '| Audio | mp3, wav, flac, ogg, opus   |',
    '| Video | mp4, webm, ogv, mov         |',
    '| Docs  | pdf, md                     |',
    '',
    '### Code',
    '',
    '```ts',
    "import { createHttpAdapter } from '@andrewtheguy/web-preview';",
    "const adapter = createHttpAdapter({ baseUrl: '/api/files' });",
    '```',
    '',
    '> The browser never touches storage directly — the server streams the bytes.',
    '',
    'See the [backend contract](https://github.com/andrewtheguy/web-preview) for details.',
    '',
  ].join('\n'),

  'sample-example.ts': `// TypeScript
import { createHttpAdapter, type PreviewItem } from '@andrewtheguy/web-preview';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });

export async function loadReadme(): Promise<string> {
  return adapter.getObjectText('sample.md');
}

const items: PreviewItem[] = [{ key: 'sample.md', name: 'sample.md' }];
console.log(items.map((i) => i.name));
`,

  'sample-example.tsx': `// TSX
import { useState } from 'react';

export function Counter({ start = 0 }: { start?: number }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN((v) => v + 1)}>count: {n}</button>;
}
`,

  'sample-example.js': `// JavaScript
const primes = [2, 3, 5, 7, 11, 13];
const odd = primes.filter((n) => n % 2 !== 0);
console.log('odd primes:', odd);

export function greet(name = 'world') {
  return \`hello, \${name}\`;
}
`,

  'sample-example.jsx': `// JSX
export function Hello({ name }) {
  return <h1 className="title">Hello, {name}!</h1>;
}
`,

  'sample-data.json': JSON.stringify(
    {
      library: '@andrewtheguy/web-preview',
      kind: 'server-assisted in-browser preview',
      supports: ['text', 'image', 'audio', 'video', 'pdf'],
      nested: { ok: true, count: 3, items: ['a', 'b', 'c'] },
    },
    null,
    2,
  ),

  'sample-data.jsonl': [
    '{"event":"open","key":"sample.md"}',
    '{"event":"open","key":"sample-image.png"}',
    '{"event":"download","key":"sample-video.mp4"}',
  ].join('\n'),

  'sample-example.py': `# Python
from dataclasses import dataclass


@dataclass
class PreviewItem:
    key: str
    name: str


def previewable(name: str) -> bool:
    return name.rsplit(".", 1)[-1] in {"png", "md", "wav", "pdf"}


if __name__ == "__main__":
    print([previewable(n) for n in ("sample-a.png", "b.zip")])
`,

  'sample-config.yaml': `# YAML
service: web-preview-demo
server:
  port: 3000
  routes:
    - /
    - /api/files/list
    - /api/files/object
features: [text, image, audio, video, pdf]
`,

  'sample-config.yml': `# YAML (.yml)
enabled: true
limits:
  textPreviewBytes: 2097152
`,

  'sample-data.xml': `<?xml version="1.0" encoding="UTF-8"?>
<previews>
  <item type="image">sample-image.png</item>
  <item type="audio">sample-audio.wav</item>
  <item type="video">sample-video.mp4</item>
</previews>
`,

  'sample-page.html': `<!doctype html>
<html lang="en">
  <head><title>Sample</title></head>
  <body>
    <h1>web-preview</h1>
    <p>HTML is shown as <em>text</em>, never executed in the preview.</p>
  </body>
</html>
`,

  'sample-styles.css': `/* CSS */
:root { --accent: #4f46e5; }
.preview { display: flex; gap: 1rem; color: var(--accent); }
.preview:hover { opacity: 0.9; }
`,

  'sample-query.sql': `-- SQL
SELECT key, name, size
FROM objects
WHERE content_type LIKE 'image/%'
ORDER BY size DESC
LIMIT 10;
`,

  'sample-script.sh': `#!/usr/bin/env bash
# Bash
set -euo pipefail
for f in samples/*; do
  printf '%s\\t%s bytes\\n' "$f" "$(stat -c%s "$f")"
done
`,

  // --- plain text / config (no highlighting, still text previews) ----------
  'sample-notes.txt': `Plain text notes
================
Anything without a recognized code extension still previews as text.
`,

  'sample-app.log': `2026-06-28T15:00:01Z INFO  server started on :3000
2026-06-28T15:00:02Z DEBUG listing samples
2026-06-28T15:00:03Z INFO  GET /api/files/object?key=sample-image.png 200
`,

  'sample-table.csv': `key,name,type
sample-image.png,sample-image.png,image
sample-audio.wav,sample-audio.wav,audio
sample-video.mp4,sample-video.mp4,video
`,

  'sample-config.toml': `# TOML
[server]
port = 3000

[features]
preview = ["text", "image", "audio", "video", "pdf"]
`,

  'sample-settings.ini': `; INI
[server]
port = 3000
host = localhost
`,

  // --- other languages recognized as text (no dedicated highlighter) -------
  'sample-main.go': `package main

import "fmt"

func main() {
	fmt.Println("web-preview demo")
}
`,

  'sample-lib.rs': `// Rust
pub fn previewable(ext: &str) -> bool {
    matches!(ext, "png" | "md" | "wav" | "pdf")
}
`,

  // --- special filenames (PREVIEWABLE_FILENAMES): keep the exact name so the
  //     library still recognizes them; the word "sample" lives in the content.
  Dockerfile: `# sample Dockerfile for the web-preview demo
FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json ./
RUN bun install
COPY . .
CMD ["bun", "run", "examples/demo/server.ts"]
`,

  Makefile: `# sample Makefile for the web-preview demo
.PHONY: dev build
dev:
\tbun run dev
build:
\tbun run build
`,

  LICENSE: `MIT License (sample)

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy...
`,

  '.env': `# sample dotenv
PORT=3000
PUBLIC_BASE_URL=/api/files
`,

  '.gitignore': `# sample .gitignore
node_modules
dist
.DS_Store
`,

  '.editorconfig': `# sample editorconfig
root = true

[*]
indent_style = space
indent_size = 2
end_of_line = lf
`,
};

/**
 * Ensure the samples directory exists and is populated with the text/code
 * fixtures. Idempotent: only writes files that are missing. Returns the dir.
 */
export function ensureSamples(dir: string): string {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  for (const [name, contents] of Object.entries(TEXT_SAMPLES)) {
    const path = join(dir, name);
    if (!existsSync(path)) writeFileSync(path, contents);
  }
  return dir;
}

/** List files in a directory (non-recursive, files only, includes dotfiles). */
export function listDir(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name);
}
