import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  FilePreview,
  createHttpAdapter,
  type PreviewItem,
} from '@andrewtheguy/web-preview';
import '@andrewtheguy/web-preview/styles.css';

// The adapter targets the SPEC.md contract implemented by server.ts.
const adapter = createHttpAdapter({ baseUrl: '/api/files' });

function App() {
  const [files, setFiles] = useState<PreviewItem[]>([]);
  const [item, setItem] = useState<PreviewItem | null>(null);

  useEffect(() => {
    fetch('/api/files/list')
      .then((res) => res.json())
      .then((data: PreviewItem[]) => setFiles(data))
      .catch((err) => console.error('failed to load file list', err));
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif' }}>
      <aside
        style={{
          width: 240,
          borderRight: '1px solid #e5e7eb',
          padding: 16,
          overflowY: 'auto',
        }}
      >
        <h1 style={{ fontSize: 16, margin: '0 0 12px' }}>web-preview demo</h1>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {files.map((file) => (
            <li key={file.key} style={{ marginBottom: 4 }}>
              <button
                type="button"
                onClick={() => setItem(file)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '6px 8px',
                  borderRadius: 6,
                  border: '1px solid transparent',
                  background: item?.key === file.key ? '#eef2ff' : 'transparent',
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                {file.name}
              </button>
            </li>
          ))}
        </ul>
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
