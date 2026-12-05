/**
 * Browser-side image resizing and JPEG compression utility.
 * Automatically shrinks large smartphone camera photos (3 MB - 12 MB) and normalizes
 * WebP / PNG / HEIC (on supported browsers) into a clean, fast-uploading JPEG (~100-250 KB)
 * while respecting EXIF orientation so portrait photos never upload sideways.
 */

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxSizeBytes?: number;
  outputFilename?: string;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}

async function decodeImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  // Prefer createImageBitmap because modern mobile Chrome/Safari automatically apply EXIF orientation
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("UNSUPPORTED_IMAGE_FORMAT"));
    };
    img.src = url;
  });
}

export async function compressImageForUpload(
  file: File,
  options: CompressImageOptions = {}
): Promise<File> {
  const {
    maxWidth = 800,
    maxHeight = 1000,
    maxSizeBytes = 1.5 * 1024 * 1024,
    outputFilename = "passport.jpg",
  } = options;

  // Never alter PDF files
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  ) {
    return file;
  }

  let decoded: Awaited<ReturnType<typeof decodeImageSource>> | null = null;
  try {
    decoded = await decodeImageSource(file);

    const { source, width, height } = decoded;
    if (!width || !height) {
      throw new Error("UNSUPPORTED_IMAGE_FORMAT");
    }

    // Calculate proportional target dimensions (never upscale small photos)
    const scale = Math.min(1, maxWidth / width, maxHeight / height);
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    // Fill white background so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    // Step down JPEG quality only if needed to fit comfortably under the server limit
    const qualities = [0.85, 0.72, 0.58, 0.45];
    let bestBlob: Blob | null = null;

    for (const q of qualities) {
      const blob = await canvasToBlob(canvas, q);
      if (!blob) continue;
      bestBlob = blob;
      if (blob.size <= maxSizeBytes) {
        break;
      }
    }

    if (!bestBlob) {
      return file;
    }

    return new File([bestBlob], outputFilename, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch (err: any) {
    // If the browser couldn't decode (e.g., HEIC on an older Android device)
    const lowerName = (file.name || "").toLowerCase();
    if (lowerName.endsWith(".heic") || lowerName.endsWith(".heif")) {
      throw new Error(
        "Your phone saved this photo in HEIC format which this browser cannot read. Please take a screenshot of the photo or choose a JPG/PNG image from your gallery."
      );
    }

    // If the original file is already a small standard image, allow server upload directly
    const isStandardSmallImage =
      file.size <= 2 * 1024 * 1024 &&
      (file.type === "image/jpeg" ||
        file.type === "image/png" ||
        file.type === "image/webp" ||
        /\.(jpe?g|png|webp|jfif)$/i.test(lowerName));

    if (isStandardSmallImage) {
      return file;
    }

    throw new Error(
      err?.message && err.message !== "UNSUPPORTED_IMAGE_FORMAT"
        ? err.message
        : "Could not read this image file. Please select a clear photo (JPG or PNG) from your phone gallery."
    );
  } finally {
    if (decoded) {
      decoded.cleanup();
    }
  }
}
