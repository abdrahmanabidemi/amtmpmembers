import multer from "multer";
import path from "path";
import fs from "fs";
import { and, eq } from "drizzle-orm";
import { uploadedFiles } from "../db/schema.js";

export const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2 MB
export const MAX_DOC_SIZE = 5 * 1024 * 1024; // 5 MB
export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads", "passports");
export const UPLOAD_DIR_DOCS = path.resolve(process.cwd(), "uploads", "documents");

// Use in-memory storage so uploads work on read-only serverless filesystems (e.g. Netlify Functions / AWS Lambda)
// and are persisted permanently in PostgreSQL instead of ephemeral container disk.
const memoryStorage = multer.memoryStorage();

// File filter based on MIME type and extension for passport photos
const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowedMime = ["image/jpeg", "image/jpg", "image/pjpeg", "image/png"];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = [".jpg", ".jpeg", ".jfif", ".png"];

  if (allowedMime.includes(file.mimetype.toLowerCase()) && allowedExt.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type. Only JPG/JPEG and PNG images are supported."));
  }
};

export const photoUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_PHOTO_SIZE,
  },
  fileFilter,
});

// File filter for license/certificate documents
const docFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowedMime = ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "application/pdf"];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = [".jpg", ".jpeg", ".jfif", ".png", ".pdf"];

  if (allowedMime.includes(file.mimetype.toLowerCase()) && allowedExt.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported document type. Only JPG, PNG, and PDF documents are supported."));
  }
};

export const documentUpload = multer({
  storage: memoryStorage,
  limits: {
    fileSize: MAX_DOC_SIZE,
  },
  fileFilter: docFilter,
});

function readHeaderBytes(input: Buffer | string): Buffer | null {
  if (Buffer.isBuffer(input)) {
    return input.length >= 4 ? input.subarray(0, Math.min(8, input.length)) : null;
  }
  if (!fs.existsSync(input)) return null;
  const buffer = Buffer.alloc(8);
  const fd = fs.openSync(input, "r");
  const bytesRead = fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);
  return bytesRead >= 4 ? buffer.subarray(0, bytesRead) : null;
}

function isJpegBytes(buffer: Buffer): boolean {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

function isPngBytes(buffer: Buffer): boolean {
  return (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  );
}

function isPdfBytes(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  );
}

/**
 * Validates actual binary magic bytes of an image buffer or file path to guarantee it is not a disguised payload.
 */
export function validateImageMagicBytes(input: Buffer | string): boolean {
  const buffer = readHeaderBytes(input);
  if (!buffer) return false;
  return isJpegBytes(buffer) || isPngBytes(buffer);
}

/**
 * Validates actual binary magic bytes of a JPG, PNG, or PDF buffer or file path.
 */
export function validateDocumentMagicBytes(input: Buffer | string): boolean {
  const buffer = readHeaderBytes(input);
  if (!buffer) return false;
  return isJpegBytes(buffer) || isPngBytes(buffer) || isPdfBytes(buffer);
}

export function detectImageMimeType(buffer: Buffer): string {
  return isPngBytes(buffer) ? "image/png" : "image/jpeg";
}

export function detectDocumentMimeType(buffer: Buffer): string {
  if (isPdfBytes(buffer)) return "application/pdf";
  if (isPngBytes(buffer)) return "image/png";
  return "image/jpeg";
}

export function generatePassportFilename(originalName: string, buffer?: Buffer): string {
  const ext = path.extname(originalName).toLowerCase();
  const isPng = buffer ? isPngBytes(buffer) : ext === ".png";
  const cleanExt = isPng ? ".png" : ".jpg";
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  return `passport_${uniqueSuffix}${cleanExt}`;
}

export function generateDocumentFilename(originalName: string, buffer?: Buffer): string {
  const ext = path.extname(originalName).toLowerCase();
  let cleanExt = ".jpg";
  if (buffer) {
    if (isPdfBytes(buffer)) cleanExt = ".pdf";
    else if (isPngBytes(buffer)) cleanExt = ".png";
    else cleanExt = ".jpg";
  } else if ([".jpg", ".jpeg", ".png", ".pdf"].includes(ext)) {
    cleanExt = ext === ".jpeg" ? ".jpg" : ext;
  }
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  return `license_doc_${uniqueSuffix}${cleanExt}`;
}

/**
 * Persists an uploaded file into the PostgreSQL `uploaded_files` table and returns its public URL path.
 */
export async function saveUploadedFile(
  db: any,
  params: {
    category: "passports" | "documents";
    filename: string;
    mimeType: string;
    buffer: Buffer;
  }
): Promise<string> {
  await db.insert(uploadedFiles).values({
    category: params.category,
    filename: params.filename,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.length,
    dataBase64: params.buffer.toString("base64"),
    createdAt: new Date(),
  });

  return `/uploads/${params.category}/${params.filename}`;
}

/**
 * Safely deletes a previously uploaded file record from PostgreSQL when a member replaces their file.
 */
export async function deleteUploadedFileByRef(db: any, fileRef?: string | null): Promise<void> {
  if (!fileRef) return;
  const match = fileRef.match(/^\/uploads\/(passports|documents)\/([a-zA-Z0-9._-]+)$/);
  if (!match) return;
  const [, category, filename] = match;
  try {
    await db
      .delete(uploadedFiles)
      .where(and(eq(uploadedFiles.category, category), eq(uploadedFiles.filename, filename)));
  } catch {
    // Non-blocking cleanup
  }
}
