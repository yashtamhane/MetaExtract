import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import type { AppMode } from '../types/metadata';

interface DropZoneProps {
  mode: AppMode;
  onFilesAdded: (files: File[]) => void;
  hasFiles: boolean;
}

export default function DropZone({ mode, onFilesAdded, hasFiles }: DropZoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => onFilesAdded(acceptedFiles),
    [onFilesAdded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/heic': ['.heic'],
      'image/heif': ['.heif'],
      'video/mp4': ['.mp4'],
      'video/quicktime': ['.mov'],
    },
    multiple: true,
  });

  return (
    <div
      {...getRootProps()}
      className={`rounded-lg border cursor-pointer transition-all duration-300 ${
        isDragActive
          ? 'border-brand bg-brand/5'
          : 'border-border-default hover:border-brand/30 border-glow'
      } ${hasFiles ? 'px-6 py-5' : 'px-6 py-14 sm:py-16'}`}
    >
      <input {...getInputProps()} />

      <div className="flex flex-col items-center text-center">
        {/* Icon */}
        <div className={`mb-4 transition-colors ${isDragActive ? 'text-brand' : 'text-text-muted'}`}>
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" style={isDragActive ? { animation: 'float 1.5s ease-in-out infinite' } : undefined}>
            <path d="M12 2L4 6v5c0 5.5 3.3 10.5 8 12 4.7-1.5 8-6.5 8-12V6l-8-4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M9 12l2 2 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* Text */}
        <p className={`text-sm font-bold uppercase tracking-wider mb-1 transition-colors ${
          isDragActive ? 'text-brand glow-green' : 'text-text-secondary'
        }`}>
          {isDragActive
            ? '> drop files here_'
            : hasFiles
              ? `> add more files to ${mode === 'analyze' ? 'analyze' : 'sanitize'}_`
              : `> drop files to ${mode === 'analyze' ? 'scan metadata' : 'clean metadata'}_`}
        </p>
        <p className="text-xs text-text-muted">
          or click to browse
        </p>

        {/* Format chips */}
        {!hasFiles && (
          <div className="flex items-center gap-2 mt-5 flex-wrap justify-center">
            {['JPG', 'PNG', 'HEIC', 'MP4', 'MOV'].map((f) => (
              <span
                key={f}
                className="px-3 py-1 text-xs font-bold text-text-muted bg-bg-elevated rounded border border-border-subtle uppercase tracking-wider"
              >
                {f}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
