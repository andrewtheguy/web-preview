import { ChevronLeft, Download, Info, Link } from 'lucide-react';
import { Button } from './ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import type { EmbedType, PreviewItem } from '../types';
import { PreviewBody } from './PreviewBody';

export interface TtlOption {
  /** Time-to-live in seconds for the generated link. */
  ttl: number;
  /** Short label shown on the inline button (e.g. "1h"). */
  shortLabel: string;
  /** Long label shown in tooltips/menu (e.g. "1 hour"). */
  longLabel: string;
}

export interface PreviewPanelProps {
  isLoading: boolean;
  error: string | null;
  proxyUrl: string | null;
  textContent: string | null;
  embedType: EmbedType;
  item: PreviewItem | null;
  cannotPreviewReason: string | null;
  fileName: string;
  onBack: () => void;
  onDownload: (key: string, versionId?: string) => void;
  /** When set with `ttlOptions`, renders time-limited link copy buttons. */
  onCopyUrl?: (key: string, ttl: number, versionId?: string) => void;
  ttlOptions?: TtlOption[];
  /** Whether to forward the item's versionId when copying a link. */
  includeVersionInUrl?: boolean;
  /** When set, renders a button to copy a backend-native URI for the item. */
  onCopyUri?: (key: string) => void;
  /** Label for the copy-URI button. Defaults to "URI". */
  copyUriLabel?: string;
  /** Tooltip for the copy-URI button. */
  copyUriTooltip?: string;
  /** When set, renders an info button that calls this to show details. */
  onShowDetails?: () => void;
}

export function PreviewPanel({
  isLoading,
  error,
  proxyUrl,
  textContent,
  embedType,
  item,
  cannotPreviewReason,
  fileName,
  onBack,
  onDownload,
  onCopyUrl,
  ttlOptions = [],
  includeVersionInUrl = false,
  onCopyUri,
  copyUriLabel = 'URI',
  copyUriTooltip = 'Copy URI',
  onShowDetails,
}: PreviewPanelProps) {
  const handleDownload = () => {
    if (item) {
      onDownload(item.key, item.versionId);
    }
  };

  const versionIdForUrl = includeVersionInUrl ? item?.versionId : undefined;
  const showActions = item && !item.isFolder;
  const showCopyUrl = Boolean(onCopyUrl) && ttlOptions.length > 0;
  const showCopyUri = Boolean(onCopyUri);
  const showAnyCopy = showCopyUrl || showCopyUri;

  return (
    <TooltipProvider>
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-1 sm:gap-2 px-4 sm:px-6 py-3 border-b shrink-0">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1 shrink-0">
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
          <span className="flex-1 truncate text-sm font-medium" title={fileName}>
            {fileName}
          </span>
          {showActions && (
            <>
              {showAnyCopy && (
                <div className="hidden sm:flex items-center gap-1">
                  {showCopyUrl &&
                    ttlOptions.map((option) => (
                      <Tooltip key={option.shortLabel}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="shrink-0 gap-1 px-2"
                            onClick={() => onCopyUrl?.(item.key, option.ttl, versionIdForUrl)}
                          >
                            <Link className="h-4 w-4" />
                            {option.shortLabel}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy link ({option.longLabel})</TooltipContent>
                      </Tooltip>
                    ))}
                  {showCopyUri && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0 gap-1 px-2"
                          onClick={() => onCopyUri?.(item.key)}
                        >
                          <Link className="h-4 w-4" />
                          {copyUriLabel}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{copyUriTooltip}</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              )}

              {showAnyCopy && (
                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 sm:hidden"
                        >
                          <Link className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                    </TooltipTrigger>
                    <TooltipContent>Copy link</TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent align="end">
                    {showCopyUrl &&
                      ttlOptions.map((option) => (
                        <DropdownMenuItem
                          key={option.shortLabel}
                          onClick={() => onCopyUrl?.(item.key, option.ttl, versionIdForUrl)}
                        >
                          Link ({option.longLabel})
                        </DropdownMenuItem>
                      ))}
                    {showCopyUri && (
                      <DropdownMenuItem onClick={() => onCopyUri?.(item.key)}>
                        {copyUriTooltip}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {onShowDetails && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={onShowDetails}
                    >
                      <Info className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Details</TooltipContent>
                </Tooltip>
              )}

              {!cannotPreviewReason && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="shrink-0"
                >
                  <Download className="h-4 w-4 sm:mr-2" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
              )}
            </>
          )}
        </div>
        <PreviewBody
          isLoading={isLoading}
          error={error}
          proxyUrl={proxyUrl}
          textContent={textContent}
          embedType={embedType}
          item={item}
          cannotPreviewReason={cannotPreviewReason}
          onDownload={onDownload}
        />
      </div>
    </TooltipProvider>
  );
}
