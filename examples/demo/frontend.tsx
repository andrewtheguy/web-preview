import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FilePreview,
  createHttpAdapter,
  getEmbedType,
  type EmbedType,
  type PreviewItem,
} from '@andrewtheguy/web-preview';
import '@andrewtheguy/web-preview/styles.css';

// The adapter targets the SPEC.md contract implemented by server.ts.
const adapter = createHttpAdapter({ baseUrl: '/api/files' });

// Section order + labels, keyed by the library's EmbedType classifier.
const GROUPS: { type: EmbedType; label: string }[] = [
  { type: 'text', label: 'Text & code' },
  { type: 'image', label: 'Images' },
  { type: 'audio', label: 'Audio' },
  { type: 'video', label: 'Video' },
  { type: 'pdf', label: 'PDF' },
  { type: 'unsupported', label: 'Other' },
];

function App() {
  const [files, setFiles] = useState<PreviewItem[]>([]);
  const [item, setItem] = useState<PreviewItem | null>(null);

  useEffect(() => {
    fetch('/api/files/list')
      .then((res) => res.json())
      .then((data: PreviewItem[]) => setFiles(data))
      .catch((err) => console.error('failed to load file list', err));
  }, []);

  // Group files by preview type using the library's own classifier.
  const grouped = useMemo(() => {
    const byType = new Map<EmbedType, PreviewItem[]>();
    for (const file of files) {
      const type = getEmbedType(file.name);
      const list = byType.get(type) ?? [];
      list.push(file);
      byType.set(type, list);
    }
    return GROUPS.map((g) => ({ ...g, items: byType.get(g.type) ?? [] })).filter(
      (g) => g.items.length > 0,
    );
  }, [files]);

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      <aside
        style={{
          width: 260,
          borderRight: '1px solid #e5e7eb',
          padding: 16,
          overflowY: 'auto',
        }}
      >
        <h1 style={{ fontSize: 16, margin: '0 0 4px' }}>web-preview demo</h1>
        <p style={{ fontSize: 12, color: '#6b7280', margin: '0 0 16px' }}>
          {files.length} sample files
        </p>

        {grouped.map((group) => (
          <section key={group.type} style={{ marginBottom: 16 }}>
            <h2
              style={{
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#9ca3af',
                margin: '0 0 6px',
              }}
            >
              {group.label} ({group.items.length})
            </h2>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {group.items.map((file) => (
                <li key={file.key} style={{ marginBottom: 2 }}>
                  <button
                    type="button"
                    onClick={() => setItem(file)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '5px 8px',
                      borderRadius: 6,
                      border: '1px solid transparent',
                      background: item?.key === file.key ? '#eef2ff' : 'transparent',
                      cursor: 'pointer',
                      fontSize: 13,
                      fontFamily: 'ui-monospace, monospace',
                    }}
                  >
                    {file.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </aside>

      <main style={{ flex: 1, minWidth: 0 }}>
        {item ? (
          <FilePreview
            adapter={adapter}
            item={item}
            onBack={() => setItem(null)}
            onDownload={(key, versionId) => {
              window.location.href = adapter.buildObjectUrl(key, {
                disposition: 'attachment',
                versionId,
              });
            }}
          />
        ) : (
          <div style={{ padding: 24, color: '#6b7280' }}>
            Select a file on the left to preview it.
          </div>
        )}
      </main>
    </div>
  );
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
