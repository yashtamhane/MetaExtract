import type { ProcessedFile, AppMode } from '../types/metadata';
import FileCard from './FileCard';

interface FileGridProps {
  files: ProcessedFile[];
  mode: AppMode;
  onFileClick: (file: ProcessedFile) => void;
  onDownloadFile?: (file: ProcessedFile) => void;
}

export default function FileGrid({ files, mode, onFileClick, onDownloadFile }: FileGridProps) {
  if (files.length === 0) return null;

  const analyzedCount = files.filter((f) => f.metadata).length;
  const scrubbedCount = files.filter((f) => f.status === 'scrubbed').length;

  return (
    <div className="px-6 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
          {files.length} file{files.length !== 1 ? 's' : ''}
          {mode === 'sanitize' && scrubbedCount > 0 && (
            <span className="text-cyber-green ml-2">({scrubbedCount} cleaned)</span>
          )}
          {mode === 'analyze' && analyzedCount > 0 && (
            <span className="text-gray-500 ml-2">({analyzedCount} analyzed)</span>
          )}
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {files.map((pf) => (
          <FileCard
            key={pf.id}
            processedFile={pf}
            mode={mode}
            onClick={() => onFileClick(pf)}
            onDownload={pf.status === 'scrubbed' && onDownloadFile ? () => onDownloadFile(pf) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
