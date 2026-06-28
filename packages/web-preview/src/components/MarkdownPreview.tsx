import type { ComponentPropsWithoutRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { highlightCode } from '../lib/highlight';

interface MarkdownPreviewProps {
  content: string;
}

/** Render a fenced code block with highlight.js, reusing the shared highlighter. */
function CodeBlock({ className, children, ...rest }: ComponentPropsWithoutRef<'code'>) {
  const match = /language-(\w+)/.exec(className ?? '');
  const text = String(children ?? '').replace(/\n$/, '');

  if (match) {
    const highlighted = highlightCode(text, match[1]);
    if (highlighted !== null) {
      return (
        <code
          className={`hljs ${className ?? ''}`}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: highlight.js sanitizes its own output
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      );
    }
  }

  // Inline code or an unknown/unspecified language.
  return (
    <code className={className} {...rest}>
      {children}
    </code>
  );
}

/**
 * Rendered markdown view (GitHub-flavored). react-markdown is XSS-safe by
 * default: raw HTML in the source is not executed and `javascript:` URLs are
 * stripped. Fenced code blocks are highlighted with the same theme as
 * {@link TextPreview}.
 */
export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className="wp-markdown h-full overflow-auto p-4 sm:p-6 text-sm">
      <Markdown remarkPlugins={[remarkGfm]} components={{ code: CodeBlock }}>
        {content}
      </Markdown>
    </div>
  );
}
