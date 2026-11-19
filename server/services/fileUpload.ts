import multer from "multer";
import path from "path";
import fs from "fs";

export const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2 MB
export const MAX_DOC_SIZE = 5 * 1024 * 1024; // 5 MB
export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads", "passports");
export const UPLOAD_DIR_DOCS = path.resolve(process.cwd(), "uploads", "documents");

// Ensure upload directories exist safely (no crash on read-only serverless environments)
try {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR_DOCS)) {
    fs.mkdirSync(UPLOAD_DIR_DOCS, { recursive: true });
  }
} catch {
  // Read-only filesystem in serverless container; ignored
}

// Storage engine
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanExt = ext === ".jpeg" || ext === ".jpg" ? ".jpg" : ".png";
    const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `passport_${uniqueSuffix}${cleanExt}`);
  },
});

// File filter based on MIME type and extension
const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowedMime = ["image/jpeg", "image/jpg", "image/png"];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = [".jpg", ".jpeg", ".png"];

  if (allowedMime.includes(file.mimetype) && allowedExt.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported file type. Only JPG/JPEG and PNG images are supported."));
  }
};

export const photoUpload = multer({
  storage,
  limits: {
    fileSize: MAX_PHOTO_SIZE,
  },
  fileFilter,
});

/**
 * Validates actual binary magic bytes of the file on disk to guarantee it is not a disguised payload.
 */
export function validateImageMagicBytes(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;

  const buffer = Buffer.alloc(8);
  const fd = fs.openSync(filePath, "r");
  fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);

  // JPEG magic bytes: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  return isJpeg || isPng;
}

// Storage engine for license/certificate documents
const docStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR_DOCS);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanExt = [".jpg", ".jpeg", ".png", ".pdf"].includes(ext) ? ext : ".jpg";
    const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `license_doc_${uniqueSuffix}${cleanExt}`);
  },
});

const docFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowedMime = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExt = [".jpg", ".jpeg", ".png", ".pdf"];

  if (allowedMime.includes(file.mimetype) && allowedExt.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Unsupported document type. Only JPG, PNG, and PDF documents are supported."));
  }
};

export const documentUpload = multer({
  storage: docStorage,
  limits: {
    fileSize: MAX_DOC_SIZE,
  },
  fileFilter: docFilter,
});

export function validateDocumentMagicBytes(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;

  const buffer = Buffer.alloc(8);
  const fd = fs.openSync(filePath, "r");
  fs.readSync(fd, buffer, 0, 8, 0);
  fs.closeSync(fd);

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  // PDF magic bytes: %PDF (0x25, 0x50, 0x44, 0x46)
  const isPdf =
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46;

  return isJpeg || isPng || isPdf;
}
