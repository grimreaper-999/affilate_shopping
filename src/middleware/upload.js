import multer from 'multer';
import { HttpError } from './error.js';

// Photos stay in memory only, never written to disk
export const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ['image/jpeg', 'image/png'].includes(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, 'Only JPG or PNG images are allowed')),
}).single('photo');
