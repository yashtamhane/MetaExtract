/**
 * Decode HEIC/HEIF images using heic-decode (modern libheif-js).
 * Works on Chrome, Safari, Firefox, and other modern browsers.
 */

export async function decodeHEICToCanvas(file: File): Promise<HTMLCanvasElement> {
  const decode = (await import('heic-decode')).default;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);

  const { width, height, data } = await decode({ buffer });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const imageData = new ImageData(new Uint8ClampedArray(data), width, height);
  ctx.putImageData(imageData, 0, 0);

  return canvas;
}

export async function decodeHEICToBlob(
  file: File,
  type = 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  const canvas = await decodeHEICToCanvas(file);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
      type,
      quality
    );
  });
}

export async function decodeHEICToThumbnailURL(file: File): Promise<string> {
  try {
    const blob = await decodeHEICToBlob(file, 'image/jpeg', 0.5);
    return URL.createObjectURL(blob);
  } catch {
    return '';
  }
}
