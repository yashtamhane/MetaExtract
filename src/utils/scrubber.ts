import { decodeHEICToBlob } from './heicDecoder';

async function scrubJPEG(file: File): Promise<Blob> {
  // Canvas redraw creates a fresh image from pixels, stripping ALL metadata:
  // EXIF, XMP, IPTC, ICC profiles, comments, etc.
  // piexif.remove() only strips EXIF APP1, leaving XMP/IPTC/ICC intact.
  return scrubViaCanvas(file, 'image/jpeg', 0.95);
}

/**
 * Scrub via canvas redraw — works for any format the browser can decode natively.
 * Drawing to canvas strips all metadata by default.
 */
function scrubViaCanvas(file: File, outputType: string = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Could not get canvas context'));
        return;
      }

      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export canvas'));
        },
        outputType,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Browser cannot decode this image format'));
    };

    img.src = url;
  });
}

async function scrubPNG(file: File): Promise<Blob> {
  return scrubViaCanvas(file, 'image/png');
}

/**
 * HEIC scrubbing with multiple fallback strategies:
 * 1. Try native browser decoding via canvas (Safari, Chrome 126+)
 * 2. Fall back to heic-decode (modern libheif-js)
 * 3. Clear error if both fail
 */
async function scrubHEIC(file: File): Promise<Blob> {
  // Strategy 1: Native browser decoding via canvas (Safari, Chrome 126+)
  // Canvas redraw inherently strips all metadata.
  try {
    return await scrubViaCanvas(file, 'image/jpeg', 0.92);
  } catch {
    // Browser can't decode HEIC natively, try heic-decode
  }

  // Strategy 2: heic-decode → canvas redraw (Chrome, Firefox, etc.)
  // decodeHEICToBlob already renders via canvas, so output is metadata-free.
  try {
    return await decodeHEICToBlob(file);
  } catch {
    // heic-decode also failed
  }

  throw new Error(
    'HEIC not supported in this browser. Try Safari or convert to JPEG first.'
  );
}

async function scrubVideo(file: File): Promise<Blob> {
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');
  const { fetchFile } = await import('@ffmpeg/util');

  const ffmpeg = new FFmpeg();
  await ffmpeg.load();

  const inputName = 'input' + getExtension(file.name);
  const outputName = 'output' + getExtension(file.name);

  await ffmpeg.writeFile(inputName, await fetchFile(file));
  await ffmpeg.exec([
    '-i', inputName,
    '-map_metadata', '-1',
    '-c:v', 'copy',
    '-c:a', 'copy',
    outputName,
  ]);

  const data = await ffmpeg.readFile(outputName);
  const bytes = data instanceof Uint8Array ? data : new TextEncoder().encode(data as string);
  return new Blob([new Uint8Array(bytes)], { type: file.type });
}

function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.substring(idx) : '';
}

export async function scrubFile(file: File): Promise<Blob> {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  if (type === 'image/jpeg' || type === 'image/jpg') {
    return scrubJPEG(file);
  }

  if (type === 'image/png') {
    return scrubPNG(file);
  }

  if (type === 'image/heic' || type === 'image/heif' || name.endsWith('.heic') || name.endsWith('.heif')) {
    return scrubHEIC(file);
  }

  if (type.startsWith('video/')) {
    return scrubVideo(file);
  }

  // For unsupported types, return as-is with a warning
  throw new Error(`Unsupported file type: ${type}`);
}
