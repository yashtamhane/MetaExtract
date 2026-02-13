import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import JSZip from 'jszip';
import type { AppMode, ProcessedFile } from './types/metadata';
import { analyzeFile } from './utils/analyzer';
import { scrubFile } from './utils/scrubber';
import { decodeHEICToThumbnailURL } from './utils/heicDecoder';
import { getPersistEnabled, setPersistEnabled, saveFiles, loadFiles } from './utils/persistence';
import Header from './components/Header';
import HackerStats from './components/HackerStats';
import DropZone from './components/DropZone';
import FileCard from './components/FileCard';
import InspectorModal from './components/InspectorModal';
import ActionBar from './components/ActionBar';

function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

function isHEIC(file: File): boolean {
  const type = file.type.toLowerCase();
  return type === 'image/heic' || type === 'image/heif' || /\.heic$/i.test(file.name);
}

function createThumbnail(file: File): Promise<string> {
  return new Promise((resolve) => {
    if (isHEIC(file)) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(URL.createObjectURL(file)); };
      img.onerror = () => { URL.revokeObjectURL(url); decodeHEICToThumbnailURL(file).then(resolve); };
      img.src = url;
    } else if (file.type.startsWith('image/')) {
      resolve(URL.createObjectURL(file));
    } else if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      const url = URL.createObjectURL(file);
      video.src = url;
      video.currentTime = 1;
      video.addEventListener('seeked', () => {
        const canvas = document.createElement('canvas');
        canvas.width = 320; canvas.height = 180;
        const ctx = canvas.getContext('2d');
        if (ctx) { ctx.drawImage(video, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/jpeg', 0.7)); }
        else resolve('');
        URL.revokeObjectURL(url);
      });
      video.addEventListener('error', () => { URL.revokeObjectURL(url); resolve(''); });
    } else {
      resolve('');
    }
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('analyze');
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<ProcessedFile | null>(null);
  const [inspectClean, setInspectClean] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [persistEnabled, setPersist] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const filesRef = useRef(files);
  filesRef.current = files;
  const persistRef = useRef(persistEnabled);
  persistRef.current = persistEnabled;

  // Load persistence setting + stored files on mount
  useEffect(() => {
    (async () => {
      const enabled = await getPersistEnabled();
      setPersist(enabled);
      if (enabled) {
        const stored = await loadFiles();
        if (stored.length > 0) {
          // Regenerate thumbnails from stored blobs
          const restored = await Promise.all(
            stored.map(async (pf) => ({
              ...pf,
              thumbnail: pf.thumbnail.startsWith('data:')
                ? pf.thumbnail
                : await createThumbnail(pf.file),
            }))
          );
          setFiles(restored);
        }
      }
      setLoaded(true);
    })();
  }, []);

  // Auto-save to IndexedDB when files change (debounced)
  useEffect(() => {
    if (!loaded) return;
    if (!persistRef.current) return;
    const timer = setTimeout(() => {
      saveFiles(filesRef.current);
    }, 500);
    return () => clearTimeout(timer);
  }, [files, loaded]);

  const handlePersistToggle = useCallback(async (enabled: boolean) => {
    setPersist(enabled);
    await setPersistEnabled(enabled);
    if (enabled) {
      await saveFiles(filesRef.current);
    }
  }, []);

  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    const processed: ProcessedFile[] = await Promise.all(
      newFiles.map(async (file) => ({
        id: generateId(), file, thumbnail: await createThumbnail(file),
        metadata: null, scrubbed: null, scrubbedMetadata: null, status: 'pending' as const,
      }))
    );
    setFiles((prev) => [...prev, ...processed]);
    for (const pf of processed) {
      setFiles((prev) => prev.map((f) => (f.id === pf.id ? { ...f, status: 'analyzing' } : f)));
      try {
        const metadata = await analyzeFile(pf.file);
        setFiles((prev) => prev.map((f) => f.id === pf.id ? { ...f, metadata, status: 'analyzed' } : f));
      } catch (err) {
        setFiles((prev) => prev.map((f) => f.id === pf.id ? { ...f, status: 'error', error: (err as Error).message } : f));
      }
    }
  }, []);

  const handleRemoveOriginal = useCallback((id: string) => {
    setFiles((prev) => prev.map((f) => {
      if (f.id !== id) return f;
      // If it has a cleaned version, just hide the original
      if (f.scrubbed) return { ...f, originalRemoved: true };
      // Otherwise fully remove
      return null;
    }).filter(Boolean) as ProcessedFile[]);
    setSelectedIds((prev) => { const next = new Set(prev); next.delete(id); return next; });
  }, []);

  const handleRemoveClean = useCallback((id: string) => {
    setFiles((prev) => prev.map((f) => {
      if (f.id !== id) return f;
      // If original was already removed, fully delete
      if (f.originalRemoved) return null;
      // Otherwise revert to analyzed state
      return { ...f, scrubbed: null, scrubbedMetadata: null, status: 'analyzed' as const };
    }).filter(Boolean) as ProcessedFile[]);
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(new Set(filesRef.current.filter((f) => f.status === 'analyzed').map((f) => f.id)));
  }, []);

  const handleDeselectAll = useCallback(() => setSelectedIds(new Set()), []);

  const handleCleanSelected = useCallback(async () => {
    setIsScrubbing(true);
    const filesToScrub = filesRef.current.filter((f) => f.status === 'analyzed' && selectedIds.has(f.id));
    for (const pf of filesToScrub) {
      setFiles((prev) => prev.map((f) => (f.id === pf.id ? { ...f, status: 'scrubbing' } : f)));
      try {
        const scrubbed = await scrubFile(pf.file);
        let scrubbedMetadata = null;
        try { scrubbedMetadata = await analyzeFile(new File([scrubbed], pf.file.name, { type: pf.file.type })); } catch {}
        setFiles((prev) => prev.map((f) => f.id === pf.id ? { ...f, scrubbed, scrubbedMetadata, status: 'scrubbed' } : f));
      } catch (err) {
        setFiles((prev) => prev.map((f) => f.id === pf.id ? { ...f, status: 'error', error: (err as Error).message } : f));
      }
    }
    setSelectedIds(new Set());
    setIsScrubbing(false);
  }, [selectedIds]);

  const handleDownloadZip = useCallback(() => {
    const sf = filesRef.current.filter((f) => f.scrubbed);
    if (sf.length === 0) return;
    if (sf.length === 1) { downloadBlob(sf[0].scrubbed!, `clean_${sf[0].file.name}`); return; }
    const zip = new JSZip();
    sf.forEach((pf) => zip.file(`clean_${pf.file.name}`, pf.scrubbed!));
    zip.generateAsync({ type: 'blob' }).then((b) => downloadBlob(b, 'metashield_cleaned.zip'));
  }, []);

  const handleDownloadClean = useCallback((pf: ProcessedFile) => {
    if (pf.scrubbed) downloadBlob(pf.scrubbed, `clean_${pf.file.name}`);
  }, []);

  const handleDownloadOriginal = useCallback((pf: ProcessedFile) => downloadBlob(pf.file, pf.file.name), []);

  const handleFileClick = useCallback((pf: ProcessedFile, clean = false) => {
    const hasMeta = clean ? pf.scrubbedMetadata : pf.metadata;
    if (hasMeta) { setSelectedFile(pf); setInspectClean(clean); }
  }, []);

  const originalFiles = files.filter((f) => !f.originalRemoved);
  const scrubbedFiles = files.filter((f) => f.status === 'scrubbed' && f.scrubbed);
  const analyzedCount = originalFiles.filter((f) => f.status === 'analyzed').length;
  const selectedCount = [...selectedIds].filter((id) => files.find((f) => f.id === id && f.status === 'analyzed')).length;
  const hasCleaned = scrubbedFiles.length > 0;

  const totalTags = useMemo(() => {
    return files.reduce((sum, f) => {
      if (f.metadata) return sum + Object.keys(f.metadata.tags).length;
      return sum;
    }, 0);
  }, [files]);

  // Same grid classes for both sections — always full width
  const gridClasses = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4";

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <Header
        mode={mode}
        onModeChange={setMode}
        persistEnabled={persistEnabled}
        onPersistToggle={handlePersistToggle}
      />
      <HackerStats
        filesScanned={files.filter((f) => f.metadata).length}
        filesProtected={scrubbedFiles.length}
        totalTags={totalTags}
      />

      <main className="w-full px-5 sm:px-8 py-5">
        {/* Drop Zone */}
        <DropZone mode={mode} onFilesAdded={handleFilesAdded} hasFiles={originalFiles.length > 0 || scrubbedFiles.length > 0} />

        {(originalFiles.length > 0 || scrubbedFiles.length > 0) && (
          <div className="mt-6 space-y-8">
            {/* Uploaded / Original Files */}
            {originalFiles.length > 0 && <section>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-1 h-5 bg-warning rounded-full" />
                  <h2 className="text-sm font-bold text-text-primary uppercase tracking-wider">
                    {hasCleaned ? 'Original Files' : 'Uploaded Files'}
                  </h2>
                  <span className="text-sm text-text-muted font-mono">[{originalFiles.length}]</span>
                </div>
                {mode === 'sanitize' && analyzedCount > 0 && (
                  selectedCount < analyzedCount ? (
                    <button onClick={handleSelectAll} className="text-xs font-bold text-brand uppercase tracking-wider hover:text-brand-light transition-colors">
                      Select All
                    </button>
                  ) : (
                    <button onClick={handleDeselectAll} className="text-xs font-bold text-text-muted uppercase tracking-wider hover:text-text-secondary transition-colors">
                      Deselect All
                    </button>
                  )
                )}
              </div>
              <div className={gridClasses}>
                {originalFiles.map((pf, i) => (
                  <FileCard
                    key={pf.id} processedFile={pf} mode={mode} index={i}
                    onClick={() => handleFileClick(pf)}
                    onRemove={() => handleRemoveOriginal(pf.id)}
                    onDownloadOriginal={() => handleDownloadOriginal(pf)}
                    selected={selectedIds.has(pf.id)}
                    onToggleSelect={() => handleToggleSelect(pf.id)}
                  />
                ))}
              </div>
            </section>}

            {/* Separator + Cleaned Files */}
            {hasCleaned && (
              <>
                {/* Clear visual separator */}
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-brand/20" />
                  <div className="flex items-center gap-2 px-4 py-1.5 bg-brand/10 border border-brand/20 rounded-full">
                    <svg className="w-4 h-4 text-brand" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2L4 6v5c0 5.5 3.3 10.5 8 12 4.7-1.5 8-6.5 8-12V6l-8-4z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                      <path d="M9 12l2 2 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-xs font-bold text-brand uppercase tracking-widest">Metadata Removed</span>
                  </div>
                  <div className="flex-1 h-px bg-brand/20" />
                </div>

                <section style={{ animation: 'fade-up 0.4s ease-out' }}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-1 h-5 bg-brand rounded-full" />
                    <span className="w-2 h-2 rounded-full bg-brand" style={{ animation: 'pulse-soft 2s ease-in-out infinite' }} />
                    <h2 className="text-sm font-bold text-brand uppercase tracking-wider">
                      Cleaned Files
                    </h2>
                    <span className="text-sm text-brand font-mono">[{scrubbedFiles.length}]</span>
                  </div>
                  <div className={gridClasses}>
                    {scrubbedFiles.map((pf, i) => (
                      <FileCard
                        key={`clean-${pf.id}`} processedFile={pf} mode={mode} index={i}
                        onClick={() => handleFileClick(pf, true)}
                        onRemove={() => handleRemoveClean(pf.id)}
                        onDownload={() => handleDownloadClean(pf)}
                        isCleanVersion
                      />
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </main>

      {(mode === 'sanitize' || scrubbedFiles.length > 0) && files.length > 0 && (
        <ActionBar
          mode={mode} selectedCount={selectedCount} scrubbedCount={scrubbedFiles.length}
          totalFiles={files.length} onCleanSelected={handleCleanSelected}
          onDownloadZip={handleDownloadZip} isScrubbing={isScrubbing}
        />
      )}

      <InspectorModal file={selectedFile} onClose={() => setSelectedFile(null)} onDownload={handleDownloadClean} isCleanVersion={inspectClean} />
    </div>
  );
}
