export type EmbedType = 'text' | 'pdf' | 'image' | 'video' | 'audio' | 'unsupported';

/**
 * A previewable object, decoupled from any specific storage backend.
 * `key` is the backend-addressable identifier passed to the {@link ServerAdapter};
 * `name` is the human-facing file name used for type detection and display.
 */
export interface PreviewItem {
  /** Backend-addressable identifier (e.g. an object key or path). */
  key: string;
  /** File name used for extension-based type detection and display. */
  name: string;
  /** Size in bytes, when known. Used to enforce the text-preview size limit. */
  size?: number;
  /** Optional version identifier forwarded to the backend. */
  versionId?: string;
  /** Whether this item is a folder/prefix rather than a file. */
  isFolder?: boolean;
}

export interface ObjectUrlOptions {
  /** `inline` lets the browser render it in place; `attachment` forces download. */
  disposition?: 'inline' | 'attachment';
  /**
   * Overrides the Content-Type the backend would otherwise send. Used to coerce
   * ambiguous types (csv/html/xml) into `text/plain` so the browser previews
   * rather than downloads or executes them.
   */
  contentType?: string;
  versionId?: string;
}

export interface GetObjectTextOptions {
  signal?: AbortSignal;
  versionId?: string;
}

/**
 * The seam between the preview UI and a server backend. Any backend (in any
 * language) that satisfies the contract documented in SPEC.md can supply an
 * adapter. See {@link createHttpAdapter} for a ready-made implementation.
 */
export interface ServerAdapter {
  /**
   * Build a URL that media elements (`<img>`, `<video>`, `<audio>`, `<iframe>`)
   * can load directly. The backend at this URL must stream the object, honor
   * HTTP Range requests, and apply the supplied disposition/contentType.
   */
  buildObjectUrl(key: string, options?: ObjectUrlOptions): string;
  /** Fetch the full object body as decoded text (used for text/code previews). */
  getObjectText(key: string, options?: GetObjectTextOptions): Promise<string>;
}
