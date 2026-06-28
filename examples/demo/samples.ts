/**
 * Generates an exhaustive set of TEXT/CODE sample files into ./samples on first
 * run, so the demo can show every text preview the library supports (all
 * syntax-highlighted languages, config/text formats, and special filenames).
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
  'readme.md': [
    '# web-preview demo',
    '',
    'This Markdown file is streamed by the demo backend and rendered inline.',
    '',
    '- text & code with syntax highlighting',
    '- images, audio, video, PDF',
    '',
    '```ts',
    "import { createHttpAdapter } from '@andrewtheguy/web-preview';",
    "const adapter = createHttpAdapter({ baseUrl: '/api/files' });",
    '```',
    '',
    '> The browser never touches storage directly — the server streams the bytes.',
    '',
  ].join('\n'),

  'example.ts': `// TypeScript
import { createHttpAdapter, type PreviewItem } from '@andrewtheguy/web-preview';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });

export async function loadReadme(): Promise<string> {
  return adapter.getObjectText('readme.md');
}

const items: PreviewItem[] = [{ key: 'readme.md', name: 'readme.md' }];
console.log(items.map((i) => i.name));
`,

  'example.tsx': `// TSX
import { useState } from 'react';

export function Counter({ start = 0 }: { start?: number }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN((v) => v + 1)}>count: {n}</button>;
}
`,

  'example.js': `// JavaScript
const primes = [2, 3, 5, 7, 11, 13];
const odd = primes.filter((n) => n % 2 !== 0);
console.log('odd primes:', odd);

export function greet(name = 'world') {
  return \`hello, \${name}\`;
}
`,

  'example.jsx': `// JSX
export function Hello({ name }) {
  return <h1 className="title">Hello, {name}!</h1>;
}
`,

  'data.json': JSON.stringify(
    {
      library: '@andrewtheguy/web-preview',
      kind: 'server-assisted in-browser preview',
      supports: ['text', 'image', 'audio', 'video', 'pdf'],
      nested: { ok: true, count: 3, items: ['a', 'b', 'c'] },
    },
    null,
    2,
  ),

  'data.jsonl': [
    '{"event":"open","key":"readme.md"}',
    '{"event":"open","key":"image.png"}',
    '{"event":"download","key":"video.mp4"}',
  ].join('\n'),

  'example.py': `# Python
from dataclasses import dataclass


@dataclass
class PreviewItem:
    key: str
    name: str


def previewable(name: str) -> bool:
    return name.rsplit(".", 1)[-1] in {"png", "md", "wav", "pdf"}


if __name__ == "__main__":
    print([previewable(n) for n in ("a.png", "b.zip")])
`,

  'config.yaml': `# YAML
service: web-preview-demo
server:
  port: 3000
  routes:
    - /
    - /api/files/list
    - /api/files/object
features: [text, image, audio, video, pdf]
`,

  'config.yml': `# YAML (.yml)
enabled: true
limits:
  textPreviewBytes: 2097152
`,

  'data.xml': `<?xml version="1.0" encoding="UTF-8"?>
<previews>
  <item type="image">image.png</item>
  <item type="audio">audio.wav</item>
  <item type="video">video.mp4</item>
</previews>
`,

  'page.html': `<!doctype html>
<html lang="en">
  <head><title>Sample</title></head>
  <body>
    <h1>web-preview</h1>
    <p>HTML is shown as <em>text</em>, never executed in the preview.</p>
  </body>
</html>
`,

  'styles.css': `/* CSS */
:root { --accent: #4f46e5; }
.preview { display: flex; gap: 1rem; color: var(--accent); }
.preview:hover { opacity: 0.9; }
`,

  'query.sql': `-- SQL
SELECT key, name, size
FROM objects
WHERE content_type LIKE 'image/%'
ORDER BY size DESC
LIMIT 10;
`,

  'script.sh': `#!/usr/bin/env bash
# Bash
set -euo pipefail
for f in samples/*; do
  printf '%s\\t%s bytes\\n' "$f" "$(stat -c%s "$f")"
done
`,

  Dockerfile: `# Dockerfile
FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json ./
RUN bun install
COPY . .
CMD ["bun", "run", "examples/demo/server.ts"]
`,

  // --- plain text / config (no highlighting, still text previews) ----------
  'notes.txt': `Plain text notes
================
Anything without a recognized code extension still previews as text.
`,

  'app.log': `2026-06-28T15:00:01Z INFO  server started on :3000
2026-06-28T15:00:02Z DEBUG listing samples
2026-06-28T15:00:03Z INFO  GET /api/files/object?key=image.png 200
`,

  'table.csv': `key,name,type
image.png,image.png,image
audio.wav,audio.wav,audio
video.mp4,video.mp4,video
`,

  'config.toml': `# TOML
[server]
port = 3000

[features]
preview = ["text", "image", "audio", "video", "pdf"]
`,

  'settings.ini': `; INI
[server]
port = 3000
host = localhost
`,

  '.env': `# dotenv
PORT=3000
PUBLIC_BASE_URL=/api/files
`,

  // --- other languages recognized as text (no dedicated highlighter) -------
  'main.go': `package main

import "fmt"

func main() {
	fmt.Println("web-preview demo")
}
`,

  'lib.rs': `// Rust
pub fn previewable(ext: &str) -> bool {
    matches!(ext, "png" | "md" | "wav" | "pdf")
}
`,

  // --- special filenames (PREVIEWABLE_FILENAMES) ---------------------------
  Makefile: `# Makefile
.PHONY: dev build
dev:
\tbun run dev
build:
\tbun run build
`,

  LICENSE: `MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy...
`,

  '.gitignore': `node_modules
dist
samples/
*.log
`,

  '.editorconfig': `root = true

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
