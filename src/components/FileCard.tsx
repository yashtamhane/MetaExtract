import type { ProcessedFile, AppMode } from '../types/metadata';

interface FileCardProps {
  processedFile: ProcessedFile;
  mode: AppMode;
  onClick: () => void;
  onRemove?: () => void;
  onDownload?: () => void;
  onDownloadOriginal?: () => void;
  selected?: boolean;
  onToggleSelect?: () => void;
  isCleanVersion?: boolean;
  index?: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function RiskBadge({ level, score }: { level: string; score: number }) {
  const cfg =
    level === 'high'
      ? 'text-danger border-danger/25 bg-danger/10'
      : level === 'medium'
        ? 'text-warning border-warning/25 bg-warning/10'
        : 'text-brand border-brand/25 bg-brand/10';

  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold border uppercase ${cfg}`}>
      {score}%
    </span>
  );
}

export default function FileCard({
  processedFile,
  mode,
  onClick,
  onRemove,
  onDownload,
  onDownloadOriginal,
  selected,
  onToggleSelect,
  isCleanVersion,
  index = 0,
}: FileCardProps) {
  const { file, thumbnail, metadata, scrubbedMetadata, status, error } = processedFile;
  const isLoading = status === 'analyzing' || status === 'scrubbing';
  const isScrubbed = status === 'scrubbed';
  const isError = status === 'error';
  const isAnalyzed = status === 'analyzed';
  const displayMeta = isCleanVersion ? scrubbedMetadata : metadata;
  const showSelect = mode === 'sanitize' && !isCleanVersion && isAnalyzed && !!onToggleSelect;

  return (
    <div
      className={`bg-bg-card rounded-lg overflow-hidden border transition-all duration-200 group card-glow ${
        isError
          ? 'border-danger/30'
          : selected
            ? 'border-brand/60 ring-2 ring-brand/20'
            : 'border-border-subtle hover:border-border-default'
      }`}
      style={{ animation: `fade-up 0.3s ease-out ${Math.min(index * 40, 300)}ms both` }}
    >
      {/* Thumbnail */}
      <div
        onClick={showSelect ? () => onToggleSelect!() : onClick}
        className="relative aspect-[4/3] bg-bg-primary overflow-hidden cursor-pointer"
      >
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={file.name}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500 opacity-85 group-hover:opacity-100"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-muted/20">
            <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none">
              {file.type.startsWith('video/') ? (
                <>
                  <rect x="3" y="5" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M17 9.5l4-2.5v10l-4-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
                </>
              ) : (
                <>
                  <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M8 7h8M8 11h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </>
              )}
            </svg>
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-bg-card via-transparent to-transparent opacity-50" />

        {/* Loading overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-bg-primary/85 flex flex-col items-center justify-center gap-2">
            <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-brand font-bold uppercase tracking-wider">
              {status === 'analyzing' ? 'Scanning...' : 'Cleaning...'}
            </span>
          </div>
        )}

        {/* Remove */}
        {onRemove && (
          <button
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="absolute top-2 left-2 w-7 h-7 rounded-lg bg-bg-primary/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all text-text-muted hover:text-danger z-10"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {/* Checkbox */}
        {showSelect && (
          <div
            onClick={(e) => { e.stopPropagation(); onToggleSelect!(); }}
            className={`absolute top-2 right-2 w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer transition-all z-10 border-2 ${
              selected
                ? 'bg-brand border-brand'
                : 'bg-bg-primary/70 border-border-default hover:border-brand/50'
            }`}
          >
            {selected && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 5l2.5 2.5L8 3" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        )}

        {/* Status badges */}
        {!showSelect && (
          <div className="absolute top-2 right-2">
            {isScrubbed && !isCleanVersion && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-brand/15 text-brand border border-brand/25 uppercase tracking-wider">
                CLEAN
              </span>
            )}
            {isCleanVersion && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-brand/15 text-brand border border-brand/25 uppercase tracking-wider">
                SAFE
              </span>
            )}
            {isError && !isCleanVersion && (
              <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-danger/15 text-danger border border-danger/25 uppercase tracking-wider">
                ERROR
              </span>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p
          className="text-sm text-text-primary font-medium truncate cursor-pointer hover:text-brand transition-colors leading-tight mb-2"
          onClick={onClick}
        >
          {isCleanVersion ? `clean_${file.name}` : file.name}
        </p>

        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted font-mono">{formatSize(file.size)}</span>
          {displayMeta && <RiskBadge level={displayMeta.riskLevel} score={displayMeta.riskScore} />}
        </div>

        {isError && error && !isCleanVersion && (
          <p className="mt-2 text-xs text-danger/70 truncate" title={error}>{error}</p>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-3">
          {!isCleanVersion && onDownloadOriginal && (isAnalyzed || isScrubbed) && (
            <button
              onClick={(e) => { e.stopPropagation(); onDownloadOriginal(); }}
              className="flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg border border-border-default bg-transparent text-text-muted hover:text-text-secondary hover:border-border-bright transition-all flex items-center justify-center gap-1.5"
            >
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <path d="M6 1v7M3 6l3 3 3-3M2 10h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Original
            </button>
          )}
          {isCleanVersion && onDownload && (
            <button
              onClick={(e) => { e.stopPropagation(); onDownload(); }}
              className="flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-brand/15 text-brand border border-brand/25 hover:bg-brand/25 transition-all flex items-center justify-center gap-1.5"
            >
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                <path d="M6 1v7M3 6l3 3 3-3M2 10h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Download
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
