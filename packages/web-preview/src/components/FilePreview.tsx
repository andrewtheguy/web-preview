import { useEffect, useRef } from 'react';
import { usePreview, type UsePreviewOptions } from '../hooks/usePreview';
import type { PreviewItem, ServerAdapter } from '../types';
import { PreviewPanel, type PreviewPanelProps, type TtlOption } from './PreviewPanel';

export interface FilePreviewProps {
  /** Backend seam. See {@link ServerAdapter} and SPEC.md. */
  adapter: ServerAdapter;
  /** The item to preview. When null, nothing is rendered. */
  item: PreviewItem | null;
  onBack: () => void;
  onDownload: (key: string, versionId?: string) => void;
  /** Forwarded to {@link usePreview}. */
  previewOptions?: UsePreviewOptions;
  // Optional header actions, forwarded to PreviewPanel.
  onCopyUrl?: PreviewPanelProps['onCopyUrl'];
  ttlOptions?: TtlOption[];
  includeVersionInUrl?: boolean;
  onCopyUri?: PreviewPanelProps['onCopyUri'];
  copyUriLabel?: string;
  copyUriTooltip?: string;
  onShowDetails?: () => void;
}

/**
 * Self-contained preview pane: drives {@link usePreview} from the `item` prop and
 * renders the full {@link PreviewPanel}. Use this for the common case; drop down
 * to the hook + panel directly when you need finer control over state.
 */
export function FilePreview({
  adapter,
  item,
  onBack,
  onDownload,
  previewOptions,
  ...panelActions
}: FilePreviewProps) {
  const preview = usePreview(adapter, previewOptions);
  const { openPreview, closePreview } = preview;

  const itemId = item ? `${item.key}::${item.versionId ?? ''}` : null;
  // Track the last id we opened so re-renders with a fresh `item` object but the
  // same id don't re-trigger the preview request.
  const lastOpenedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (item) {
      if (lastOpenedIdRef.current !== itemId) {
        lastOpenedIdRef.current = itemId;
        void openPreview(item);
      }
    } else {
      lastOpenedIdRef.current = null;
      closePreview();
    }
  }, [item, itemId, openPreview, closePreview]);

  if (!item) {
    return null;
  }

  return (
    <PreviewPanel
      isLoading={preview.isLoading}
      error={preview.error}
      proxyUrl={preview.proxyUrl}
      textContent={preview.textContent}
      embedType={preview.embedType}
      item={preview.item}
      cannotPreviewReason={preview.cannotPreviewReason}
      fileName={item.name}
      onBack={onBack}
      onDownload={onDownload}
      {...panelActions}
    />
  );
}
