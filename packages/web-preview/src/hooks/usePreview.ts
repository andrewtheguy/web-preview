import { useState, useCallback, useRef, useEffect } from 'react';
import { isPreviewableFile, getMimeType } from '../utils/previewUtils';
import { formatFileSize } from '../utils/formatters';
import type { EmbedType, PreviewItem, ServerAdapter } from '../types';

const DEFAULT_TEXT_PREVIEW_LIMIT_BYTES = 2 * 1024 * 1024;

export interface PreviewState {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  proxyUrl: string | null;
  textContent: string | null;
  embedType: EmbedType;
  item: PreviewItem | null;
  cannotPreviewReason: string | null;
}

export interface UsePreviewOptions {
  /** Files larger than this are not text-previewed. Defaults to 2 MiB. */
  textPreviewLimitBytes?: number;
}

export interface UsePreviewResult extends PreviewState {
  openPreview: (item: PreviewItem) => Promise<void>;
  closePreview: () => void;
}

const INITIAL_STATE: PreviewState = {
  isOpen: false,
  isLoading: false,
  error: null,
  proxyUrl: null,
  textContent: null,
  embedType: 'unsupported',
  item: null,
  cannotPreviewReason: null,
};

/**
 * Drives preview state for a single object at a time. All backend addressing is
 * delegated to the supplied {@link ServerAdapter}, so this hook has no knowledge
 * of S3, routing, or any app-specific context.
 */
export function usePreview(
  adapter: ServerAdapter,
  options?: UsePreviewOptions
): UsePreviewResult {
  const textPreviewLimitBytes =
    options?.textPreviewLimitBytes ?? DEFAULT_TEXT_PREVIEW_LIMIT_BYTES;

  const [state, setState] = useState<PreviewState>(INITIAL_STATE);

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Keep the latest adapter/limit accessible without re-creating openPreview,
  // which would otherwise change identity on every render for inline adapters.
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const limitRef = useRef(textPreviewLimitBytes);
  limitRef.current = textPreviewLimitBytes;

  const cancelActiveRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    requestIdRef.current++;
  }, []);

  // Cleanup on unmount: abort any in-flight request
  useEffect(() => {
    return cancelActiveRequest;
  }, [cancelActiveRequest]);

  const openPreview = useCallback(async (item: PreviewItem) => {
    const adapter = adapterRef.current;

    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Check previewability before allocating resources
    const previewability = isPreviewableFile(item.name);

    if (!previewability.canPreview) {
      setState({
        isOpen: true,
        isLoading: false,
        error: null,
        proxyUrl: null,
        textContent: null,
        embedType: previewability.embedType,
        item,
        cannotPreviewReason: previewability.reason || 'Cannot preview this file',
      });
      return;
    }

    const isTextPreview = previewability.embedType === 'text';
    const limit = limitRef.current;

    if (isTextPreview && typeof item.size === 'number' && item.size > limit) {
      setState({
        isOpen: true,
        isLoading: false,
        error: null,
        proxyUrl: null,
        textContent: null,
        embedType: previewability.embedType,
        item,
        cannotPreviewReason: `Text previews are limited to ${formatFileSize(limit)}. Download the file to view it.`,
      });
      return;
    }

    // Increment request ID to track this specific request
    const currentRequestId = ++requestIdRef.current;
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    setState({
      isOpen: true,
      isLoading: true,
      error: null,
      proxyUrl: null,
      textContent: null,
      embedType: previewability.embedType,
      item,
      cannotPreviewReason: null,
    });

    try {
      if (isTextPreview) {
        const textContent = await adapter.getObjectText(item.key, {
          signal: abortController.signal,
          versionId: item.versionId,
        });

        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        setState((prev) => ({
          ...prev,
          isLoading: false,
          textContent,
        }));
        return;
      }

      const mimeType = getMimeType(item.name);
      const proxyUrl = adapter.buildObjectUrl(item.key, {
        disposition: 'inline',
        contentType: mimeType,
        versionId: item.versionId,
      });

      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        proxyUrl,
      }));
    } catch (err) {
      // Ignore aborted requests
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      // Verify this request is still the active one before updating state
      if (currentRequestId !== requestIdRef.current) {
        return;
      }

      const message = err instanceof Error ? err.message : 'Failed to load file preview';
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: message,
      }));
    }
  }, []);

  const closePreview = useCallback(() => {
    cancelActiveRequest();
    setState(INITIAL_STATE);
  }, [cancelActiveRequest]);

  return {
    ...state,
    openPreview,
    closePreview,
  };
}
