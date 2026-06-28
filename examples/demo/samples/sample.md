# web-preview demo

This Markdown file is streamed by the demo backend. Toggle the
**Render markdown** checkbox to switch between the rendered view and the
raw syntax-highlighted source.

## Features

- text & code with syntax highlighting
- images, audio, video, PDF
- ~~plain text only~~ now with **rendered GitHub-flavored markdown**

### Task list

- [x] stream bytes with Range support
- [x] render markdown
- [ ] your next idea

### Supported preview types

| Type  | Example extensions          |
| ----- | --------------------------- |
| Image | png, jpg, gif, webp, svg    |
| Audio | mp3, wav, flac, ogg, opus   |
| Video | mp4, webm, ogv, mov         |
| Docs  | pdf, md                     |

### Code

```ts
import { createHttpAdapter } from '@andrewtheguy/web-preview';
const adapter = createHttpAdapter({ baseUrl: '/api/files' });
```

> The browser never touches storage directly — the server streams the bytes.

See the [backend contract](https://github.com/andrewtheguy/web-preview) for details.
