export interface GPSData {
  latitude: number;
  longitude: number;
}

export interface MetadataResult {
  fileName: string;
  fileType: string;
  fileSize: number;
  tags: Record<string, string | number | undefined>;
  gps: GPSData | null;
  cameraModel: string | null;
  software: string | null;
  dateTime: string | null;
  serialNumber: string | null;
  lensModel: string | null;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface ProcessedFile {
  id: string;
  file: File;
  thumbnail: string;
  metadata: MetadataResult | null;
  scrubbed: Blob | null;
  scrubbedMetadata: MetadataResult | null;
  status: 'pending' | 'analyzing' | 'analyzed' | 'scrubbing' | 'scrubbed' | 'error';
  error?: string;
  originalRemoved?: boolean;
}

export type AppMode = 'analyze' | 'sanitize';
