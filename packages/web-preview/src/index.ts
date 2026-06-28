// Types
export type {
  EmbedType,
  PreviewItem,
  ObjectUrlOptions,
  GetObjectTextOptions,
  ServerAdapter,
} from './types';

// Hook
export {
  usePreview,
  type PreviewState,
  type UsePreviewOptions,
  type UsePreviewResult,
} from './hooks/usePreview';

// Default adapter
export { createHttpAdapter, type HttpAdapterConfig } from './adapters/httpAdapter';

// Components
export { FilePreview, type FilePreviewProps } from './components/FilePreview';
export {
  PreviewPanel,
  type PreviewPanelProps,
  type TtlOption,
} from './components/PreviewPanel';
export { PreviewBody, type PreviewBodyProps } from './components/PreviewBody';
export { TextPreview } from './components/TextPreview';
export { MarkdownPreview } from './components/MarkdownPreview';

// Utilities (file-type detection, MIME mapping, highlight language resolution)
export {
  getEmbedType,
  isPreviewableFile,
  getMimeType,
  getHighlightLanguage,
  isJsonFile,
  isMarkdownFile,
  type PreviewabilityResult,
  TEXT_EXTENSIONS,
  IMAGE_EXTENSIONS,
  VIDEO_EXTENSIONS,
  AUDIO_EXTENSIONS,
  PDF_EXTENSIONS,
  PREVIEWABLE_FILENAMES,
} from './utils/previewUtils';
export { highlightCode } from './lib/highlight';
