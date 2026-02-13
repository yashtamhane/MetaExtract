import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type { ProcessedFile } from '../types/metadata';

interface InspectorModalProps {
  file: ProcessedFile | null;
  onClose: () => void;
  onDownload?: (file: ProcessedFile) => void;
  isCleanVersion?: boolean;
}

function MapPreview({ lat, lng }: { lat: number; lng: number }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const L = await import('leaflet');
        if (cancelled || !mapRef.current) return;
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        });
        if (mapInstanceRef.current) mapInstanceRef.current.remove();
        const map = L.map(mapRef.current, { center: [lat, lng], zoom: 14, zoomControl: true });
        mapInstanceRef.current = map;
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);
        L.marker([lat, lng]).addTo(map);
        setTimeout(() => { if (!cancelled) map.invalidateSize(); }, 100);
        setTimeout(() => { if (!cancelled) map.invalidateSize(); }, 300);
        setTimeout(() => { if (!cancelled) map.invalidateSize(); }, 600);
      } catch { if (!cancelled) setError(true); }
    })();
    return () => { cancelled = true; if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; } };
  }, [lat, lng]);

  if (error) return <div className="h-full bg-bg-primary rounded-lg flex items-center justify-center text-text-muted text-xs uppercase tracking-wider">map unavailable</div>;
  return <div ref={mapRef} className="rounded-lg overflow-hidden border border-border-subtle h-full" style={{ zIndex: 0 }} />;
}

function categorizeTag(key: string): string {
  const k = key.toLowerCase();
  if (k.includes('gps') || k.includes('latitude') || k.includes('longitude') || k.includes('altitude')) return 'Location';
  if (k.includes('camera') || k.includes('model') || k.includes('make') || k.includes('lens') || k.includes('serial') || k.includes('body')) return 'Device';
  if (k.includes('date') || k.includes('time') || k.includes('offset')) return 'Date & Time';
  if (k.includes('software') || k.includes('processing') || k.includes('version')) return 'Software';
  if (k.includes('image') || k.includes('pixel') || k.includes('width') || k.includes('height') || k.includes('resolution') || k.includes('orientation') || k.includes('color') || k.includes('bit')) return 'Image';
  if (k.includes('exposure') || k.includes('iso') || k.includes('aperture') || k.includes('shutter') || k.includes('fnumber') || k.includes('focal') || k.includes('flash') || k.includes('white') || k.includes('metering') || k.includes('brightness')) return 'Camera';
  return 'Other';
}

function groupTags(tags: Record<string, string | number | undefined>) {
  const groups: Record<string, [string, string | number | undefined][]> = {};
  for (const [key, value] of Object.entries(tags)) {
    if (value === undefined || value === '') continue;
    const cat = categorizeTag(key);
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push([key, value]);
  }
  const order = ['Location', 'Device', 'Date & Time', 'Camera', 'Image', 'Software', 'Other'];
  const sorted: Record<string, [string, string | number | undefined][]> = {};
  for (const cat of order) { if (groups[cat]) sorted[cat] = groups[cat]; }
  return sorted;
}

function formatTagName(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/^./, (s) => s.toUpperCase());
}

function TagGroup({ name, tags }: { name: string; tags: [string, string | number | undefined][] }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-border-subtle rounded-lg overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-3 py-2 bg-bg-card hover:bg-bg-elevated transition-colors">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-text-secondary uppercase tracking-widest">{name}</span>
          <span className="text-xs text-text-muted bg-bg-primary px-1.5 py-0.5 rounded font-mono">{tags.length}</span>
        </div>
        <svg className={`w-3 h-3 text-text-muted transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 12 12" fill="none">
          <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="bg-bg-primary/50">
          {tags.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-3 px-3 py-1.5 border-t border-border-subtle">
              <span className="text-xs text-text-muted shrink-0">{formatTagName(key)}</span>
              <span className="text-xs text-brand text-right break-all font-mono">{String(value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function InspectorModal({ file, onClose, onDownload, isCleanVersion }: InspectorModalProps) {
  const [showRaw, setShowRaw] = useState(false);
  if (!file) return null;

  const metadata = isCleanVersion ? file.scrubbedMetadata : file.metadata;
  if (!metadata) return null;
  const grouped = groupTags(metadata.tags);
  const totalTags = Object.values(grouped).reduce((a, b) => a + b.length, 0);

  const riskCfg =
    metadata.riskLevel === 'high' ? { color: 'text-danger', bar: 'bg-danger', label: 'HIGH RISK' } :
    metadata.riskLevel === 'medium' ? { color: 'text-warning', bar: 'bg-warning', label: 'MEDIUM RISK' } :
    { color: 'text-brand', bar: 'bg-brand', label: 'LOW RISK' };

  return (
    <div
      className="fixed inset-0 z-50 bg-bg-primary/95 flex flex-col"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ animation: 'fade-in 0.15s ease-out' }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-border-default bg-bg-secondary shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs text-text-muted uppercase tracking-widest">{isCleanVersion ? '// clean file inspector' : '// file inspector'}</span>
          <span className="text-xs text-border-default">/</span>
          <span className="text-sm text-text-primary font-bold truncate">{metadata.fileName}</span>
          <span className="text-xs text-text-muted font-mono">{metadata.fileType} &middot; {metadata.fileSize < 1048576 ? (metadata.fileSize / 1024).toFixed(1) + ' KB' : (metadata.fileSize / 1048576).toFixed(1) + ' MB'}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 ml-3">
          {file.status === 'scrubbed' && onDownload && (
            <button onClick={() => onDownload(file)} className="px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-brand/15 text-brand border border-brand/25 hover:bg-brand/25 transition-colors">
              download clean
            </button>
          )}
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded hover:bg-bg-elevated text-text-muted hover:text-text-primary transition-colors">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          </button>
        </div>
      </div>

      {/* Full-screen content grid */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full" style={{ minHeight: 'calc(100vh - 120px)' }}>

          {/* Column 1: Image + Risk + Key Findings */}
          <div className="flex flex-col gap-4">
            {/* Image preview */}
            {file.thumbnail && (
              <div className="border border-border-subtle rounded-lg overflow-hidden bg-bg-card">
                <img src={file.thumbnail} alt="" className="w-full object-contain max-h-64" />
              </div>
            )}

            {/* Risk Score */}
            <div className="bg-bg-card rounded-lg p-4 border border-border-subtle">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-text-muted uppercase tracking-widest">privacy risk</span>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-bold font-mono ${riskCfg.color}`}>{metadata.riskScore}%</span>
                  <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                    metadata.riskLevel === 'high' ? 'text-danger border-danger/25 bg-danger/10' :
                    metadata.riskLevel === 'medium' ? 'text-warning border-warning/25 bg-warning/10' :
                    'text-brand border-brand/25 bg-brand/10'
                  }`}>{riskCfg.label}</span>
                </div>
              </div>
              <div className="w-full h-1.5 bg-bg-primary rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${riskCfg.bar}`} style={{ width: `${metadata.riskScore}%` }} />
              </div>
            </div>

            {/* Key Findings */}
            {(metadata.gps || metadata.cameraModel || metadata.dateTime || metadata.serialNumber) && (
              <div className="bg-bg-card rounded-lg p-4 border border-border-subtle flex-1">
                <div className="text-xs text-text-muted uppercase tracking-widest mb-3">key findings</div>
                <div className="space-y-2">
                  {metadata.gps && <FindingRow label="GPS" value={`${metadata.gps.latitude.toFixed(6)}, ${metadata.gps.longitude.toFixed(6)}`} level="danger" />}
                  {metadata.serialNumber && <FindingRow label="Serial #" value={metadata.serialNumber} level="danger" />}
                  {metadata.cameraModel && <FindingRow label="Camera" value={metadata.cameraModel} level="warning" />}
                  {metadata.dateTime && <FindingRow label="DateTime" value={metadata.dateTime} level="warning" />}
                  {metadata.software && <FindingRow label="Software" value={metadata.software} level="muted" />}
                  {metadata.lensModel && <FindingRow label="Lens" value={metadata.lensModel} level="muted" />}
                </div>
              </div>
            )}
          </div>

          {/* Column 2: Map + File details + Raw */}
          <div className="flex flex-col gap-4">
            {/* Map */}
            {metadata.gps ? (
              <div className="bg-bg-card rounded-lg p-3 border border-border-subtle" style={{ minHeight: '16rem' }}>
                <div className="text-xs text-text-muted uppercase tracking-widest mb-2">location trace</div>
                <div style={{ height: '14rem' }}>
                  <MapPreview lat={metadata.gps.latitude} lng={metadata.gps.longitude} />
                </div>
              </div>
            ) : (
              <div className="bg-bg-card rounded-lg p-4 border border-border-subtle flex items-center justify-center" style={{ minHeight: '8rem' }}>
                <span className="text-xs text-text-muted uppercase tracking-wider">no gps data found</span>
              </div>
            )}

            {/* File details */}
            <div className="bg-bg-card rounded-lg p-4 border border-border-subtle">
              <div className="text-xs text-text-muted uppercase tracking-widest mb-3">file details</div>
              <div className="space-y-1.5">
                <DetailRow label="filename" value={metadata.fileName} />
                <DetailRow label="type" value={metadata.fileType} />
                <DetailRow label="size" value={metadata.fileSize < 1048576 ? (metadata.fileSize / 1024).toFixed(1) + ' KB' : (metadata.fileSize / 1048576).toFixed(1) + ' MB'} />
                <DetailRow label="total tags" value={String(totalTags)} />
              </div>
            </div>

            {/* Raw JSON */}
            <div className="bg-bg-card rounded-lg p-4 border border-border-subtle flex-1">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-text-muted uppercase tracking-widest">raw data</span>
                <button onClick={() => setShowRaw(!showRaw)} className="text-xs font-bold text-brand uppercase tracking-wider hover:text-brand-light transition-colors">
                  {showRaw ? 'hide' : 'show json'}
                </button>
              </div>
              {showRaw && (
                <pre className="bg-bg-primary rounded-lg p-3 text-xs text-brand/70 overflow-auto max-h-48 font-mono leading-relaxed border border-border-subtle">
                  {JSON.stringify(metadata.tags, null, 2)}
                </pre>
              )}
              {!showRaw && (
                <p className="text-xs text-text-muted">Click "show json" to view raw metadata dump</p>
              )}
            </div>
          </div>

          {/* Column 3: All metadata groups */}
          <div className="flex flex-col gap-4">
            <div className="text-xs text-text-muted uppercase tracking-widest">all metadata ({totalTags} tags)</div>
            <div className="space-y-2 overflow-y-auto flex-1" style={{ maxHeight: 'calc(100vh - 180px)' }}>
              {Object.entries(grouped).map(([name, tags]) => (
                <TagGroup key={name} name={name} tags={tags} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FindingRow({ label, value, level }: { label: string; value: string; level: string }) {
  const color = level === 'danger' ? 'text-danger' : level === 'warning' ? 'text-warning' : 'text-text-muted';
  const dot = level === 'danger' ? 'bg-danger' : level === 'warning' ? 'bg-warning' : 'bg-text-muted';
  return (
    <div className="flex items-start gap-2">
      <span className={`w-1.5 h-1.5 rounded-full mt-1 shrink-0 ${dot}`} />
      <div className="min-w-0 flex-1">
        <span className={`text-xs font-bold uppercase tracking-wider ${color}`}>{label}</span>
        <p className="text-sm text-text-primary font-mono break-all leading-relaxed">{value}</p>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-xs text-text-muted uppercase tracking-wider">{label}</span>
      <span className="text-xs text-text-primary font-mono text-right break-all">{value}</span>
    </div>
  );
}
