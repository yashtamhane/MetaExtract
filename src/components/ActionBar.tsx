import type { AppMode } from '../types/metadata';

interface ActionBarProps {
  mode: AppMode;
  selectedCount: number;
  scrubbedCount: number;
  totalFiles: number;
  onCleanSelected: () => void;
  onDownloadZip: () => void;
  isScrubbing: boolean;
}

export default function ActionBar({
  mode,
  selectedCount,
  scrubbedCount,
  totalFiles,
  onCleanSelected,
  onDownloadZip,
  isScrubbing,
}: ActionBarProps) {
  if (totalFiles === 0) return null;
  if (mode === 'analyze' && scrubbedCount === 0) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30"
      style={{ animation: 'fade-up 0.3s ease-out' }}
    >
      <div className="bg-bg-elevated border border-border-default rounded-xl px-6 py-3 flex items-center gap-5 shadow-lg shadow-black/50">
        {/* Status */}
        <div className="flex items-center gap-2.5 whitespace-nowrap">
          {scrubbedCount > 0 ? (
            <>
              <span className="w-2 h-2 rounded-full bg-brand" style={{ animation: 'pulse-soft 2s ease-in-out infinite' }} />
              <span className="text-sm text-text-secondary">
                <span className="text-brand font-bold">{scrubbedCount}</span>/{totalFiles} cleaned
              </span>
            </>
          ) : selectedCount > 0 ? (
            <>
              <span className="w-2 h-2 rounded-full bg-warning" />
              <span className="text-sm text-text-secondary">
                <span className="text-text-primary font-bold">{selectedCount}</span> selected
              </span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-text-muted" />
              <span className="text-sm text-text-muted">Select files</span>
            </>
          )}
        </div>

        {/* Buttons */}
        {mode === 'sanitize' && selectedCount > 0 && (
          <button
            onClick={onCleanSelected}
            disabled={isScrubbing}
            className="px-6 py-2.5 bg-brand text-black text-sm font-bold uppercase tracking-wider rounded-lg hover:bg-brand-light transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap flex items-center gap-2"
            style={!isScrubbing ? { animation: 'glow-pulse 2s ease-in-out infinite' } : undefined}
          >
            {isScrubbing ? (
              <>
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Cleaning...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <path d="M12 2L4 6v5c0 5.5 3.3 10.5 8 12 4.7-1.5 8-6.5 8-12V6l-8-4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M9 12l2 2 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Clean {selectedCount} file{selectedCount !== 1 ? 's' : ''}
              </>
            )}
          </button>
        )}

        {scrubbedCount > 0 && (
          <button
            onClick={onDownloadZip}
            className="px-5 py-2.5 bg-brand/15 text-brand text-sm font-bold uppercase tracking-wider rounded-lg border border-brand/25 hover:bg-brand/25 transition-all whitespace-nowrap flex items-center gap-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v7M3 6l3 3 3-3M2 10h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {scrubbedCount > 1 ? 'Download All' : 'Download'}
          </button>
        )}
      </div>
    </div>
  );
}
