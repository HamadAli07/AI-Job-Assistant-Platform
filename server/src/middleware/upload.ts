import multer from 'multer';
import { Request } from 'express';
import { ApiError } from '../utils/ApiError';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTENSIONS = /\.(pdf|docx)$/i;

function fileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.test(file.originalname)) {
    return cb(
      ApiError.badRequest(
        'Only PDF and DOCX files are supported',
        'INVALID_FILE_TYPE',
      ),
    );
  }
  cb(null, true);
}

/**
 * In-memory multer instance — file Buffer is parsed and discarded,
 * never written to disk. Suitable for ephemeral environments (e.g. Railway).
 */
export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter,
});
