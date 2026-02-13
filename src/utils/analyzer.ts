import ExifReader from 'exifreader';
import type { MetadataResult, GPSData } from '../types/metadata';
import { calculateRiskScore } from './riskCalculator';

function parseGPS(tags: Record<string, any>): GPSData | null {
  try {
    const lat = tags['GPSLatitude'];
    const lon = tags['GPSLongitude'];
    if (lat && lon) {
      let latitude = parseFloat(lat.description);
      let longitude = parseFloat(lon.description);

      // Apply hemisphere sign from Ref tags
      const latRef = tags['GPSLatitudeRef']?.description || tags['GPSLatitudeRef']?.value;
      const lonRef = tags['GPSLongitudeRef']?.description || tags['GPSLongitudeRef']?.value;
      if (latRef === 'S' || latRef === 'South latitude') latitude = -Math.abs(latitude);
      if (lonRef === 'W' || lonRef === 'West longitude') longitude = -Math.abs(longitude);

      if (!isNaN(latitude) && !isNaN(longitude)) {
        return { latitude, longitude };
      }
    }
  } catch {
    // GPS data not available or malformed
  }
  return null;
}

function getTagValue(tags: Record<string, any>, key: string): string | null {
  const tag = tags[key];
  if (!tag) return null;
  return tag.description || tag.value?.toString() || null;
}

export async function analyzeFile(file: File): Promise<MetadataResult> {
  const arrayBuffer = await file.arrayBuffer();
  let tags: Record<string, any> = {};

  try {
    tags = await ExifReader.load(arrayBuffer, { expanded: false });
  } catch {
    // File may not contain EXIF data
  }

  const gps = parseGPS(tags);
  const cameraModel = getTagValue(tags, 'Model');
  const software = getTagValue(tags, 'Software');
  const dateTime = getTagValue(tags, 'DateTimeOriginal') || getTagValue(tags, 'DateTime');
  const serialNumber = getTagValue(tags, 'SerialNumber') || getTagValue(tags, 'BodySerialNumber');
  const lensModel = getTagValue(tags, 'LensModel');

  // Filter out non-privacy tags: file structure (JPEG SOF, JFIF, PNG header),
  // ICC color profile data (browser embeds sRGB by default on canvas export),
  // and format identifiers. None of these are user-originating or strippable.
  function isNonPrivacyTag(key: string): boolean {
    const k = key.toLowerCase();
    // ICC color profile tags (embedded by browser on canvas export)
    if (k.startsWith('icc') || k.includes('profile') || k.includes('cmm')
      || k.includes('color space') || k.includes('connection space')
      || k.includes('rendering intent') || k.includes('primary platform')
      || k.includes('device manufacturer') || k.includes('device class')
      || k.includes('icc signature')) return true;
    // JFIF / JPEG structural
    if (k.startsWith('jfif') || k.includes('thumbnail width') || k.includes('thumbnail height')
      || k.includes('thumbnail length')) return true;
    // Image dimensions & encoding (part of the file container, not metadata)
    if (k === 'image width' || k === 'image height' || k === 'image size'
      || k === 'bits per sample' || k === 'color components' || k === 'subsampling'
      || k === 'ycbcr sub sampling' || k === 'coding process'
      || k === 'compression' || k === 'photometricinterpretation'
      || k === 'samplesperpixel' || k === 'planarconfiguration') return true;
    // Resolution tags
    if (k === 'resolution unit' || k === 'resolutionunit'
      || k === 'xresolution' || k === 'yresolution') return true;
    // PNG structural
    if (k === 'bit depth' || k === 'color type' || k === 'interlace' || k === 'filter') return true;
    // File type identifier
    if (k === 'file type') return true;
    return false;
  }

  // Build simplified tags display, excluding structural/non-privacy tags
  const displayTags: Record<string, string | number | undefined> = {};
  for (const [key, value] of Object.entries(tags)) {
    if (value && typeof value === 'object' && 'description' in value && !isNonPrivacyTag(key)) {
      displayTags[key] = value.description;
    }
  }

  const { score, level } = calculateRiskScore({ gps, serialNumber, lensModel, dateTime });

  return {
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    tags: displayTags,
    gps,
    cameraModel,
    software,
    dateTime,
    serialNumber,
    lensModel,
    riskScore: score,
    riskLevel: level,
  };
}
