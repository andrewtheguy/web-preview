// TypeScript
import { createHttpAdapter, type PreviewItem } from '@andrewtheguy/web-preview';

const adapter = createHttpAdapter({ baseUrl: '/api/files' });

export async function loadReadme(): Promise<string> {
  return adapter.getObjectText('sample.md');
}

const items: PreviewItem[] = [{ key: 'sample.md', name: 'sample.md' }];
console.log(items.map((i) => i.name));
