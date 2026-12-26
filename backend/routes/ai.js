import { Router } from 'express';
import multer from 'multer';
import Tesseract from 'tesseract.js';
import { protect } from '../middleware/auth.js';
const router = Router();
const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png'].includes(file.mimetype))
});
router.post('/ocr', protect(), upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose a JPG or PNG image' });
  const { data } = await Tesseract.recognize(req.file.buffer, 'eng');
  res.json({ text: data.text.trim() });
});
export default router;
