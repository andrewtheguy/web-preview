import type { GetObjectTextOptions, ObjectUrlOptions, ServerAdapter } from '../types';

export interface HttpAdapterConfig {
  /**
   * Base URL of the object-serving endpoint, e.g. `/api/files` or
   * `https://host/api/files`. The object key is appended as a `key` query
   * parameter to `${baseUrl}/object`. See SPEC.md for the full contract.
   */
  baseUrl: string;
  /** Optional fetch implementation (defaults to global `fetch`). */
  fetch?: typeof fetch;
  /** Extra headers (e.g. auth) sent with the text-fetch request. */
  headers?: Record<string, string>;
}

function buildObjectEndpoint(
  baseUrl: string,
  key: string,
  options: ObjectUrlOptions | undefined,
  includeDisposition: boolean
): string {
  const trimmed = baseUrl.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.append('key', key);
  if (options?.versionId) params.append('versionId', options.versionId);
  if (includeDisposition && options?.disposition) {
    params.append('disposition', options.disposition);
  }
  if (options?.contentType) params.append('contentType', options.contentType);
  return `${trimmed}/object?${params.toString()}`;
}

/**
 * Default {@link ServerAdapter} for backends that implement the HTTP object
 * contract documented in SPEC.md. Works with any server language as long as the
 * endpoint supports Range requests and the `disposition`/`contentType` params.
 */
export function createHttpAdapter(config: HttpAdapterConfig): ServerAdapter {
  const doFetch = config.fetch ?? globalThis.fetch;

  return {
    buildObjectUrl(key: string, options?: ObjectUrlOptions): string {
      return buildObjectEndpoint(config.baseUrl, key, options, true);
    },

    async getObjectText(key: string, options?: GetObjectTextOptions): Promise<string> {
      // Text fetch never sets a disposition: we want the raw body, not a download.
      const url = buildObjectEndpoint(
        config.baseUrl,
        key,
        { versionId: options?.versionId },
        false
      );
      const response = await doFetch(url, {
        signal: options?.signal,
        headers: config.headers,
      });
      if (!response.ok) {
        throw new Error(`Failed to load file (${response.status} ${response.statusText})`);
      }
      return await response.text();
    },
  };
}
