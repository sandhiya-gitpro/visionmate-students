import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { Lesson, History } from '../models/index.js';
import { protect } from '../middleware/auth.js';
const router = Router();

const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null,
    /^(audio|video)\//.test(file.mimetype) && /\.(mp3|wav|m4a|ogg|mp4|webm)$/i.test(file.originalname))
});

router.get('/', protect(), async (req, res) => {
  const filter = req.user.role === 'teacher' ? { teacherId: req.user.id } : {};
  res.json(await Lesson.find(filter).sort('-createdAt'));
});
router.get('/:id', protect(), async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  lesson ? res.json(lesson) : res.status(404).json({ message: 'Lesson not found' });
});
router.post('/', protect('teacher'), upload.single('media'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Choose an audio or video file' });
  const { title, subject, description } = req.body;
  try {
    res.status(201).json(await Lesson.create({
      title, subject, description, teacherId: req.user.id,
      mediaUrl: '/uploads/' + req.file.filename,
      mediaType: req.file.mimetype.split('/')[0]
    }));
  } catch (err) {
    await fs.unlink(req.file.path); // do not keep orphan files
    throw err;
  }
});
// Filtering by teacherId means teachers can change only their own lessons
router.put('/:id', protect('teacher'), async (req, res) => {
  const { title, subject, description } = req.body;
  const lesson = await Lesson.findOneAndUpdate({ _id: req.params.id, teacherId: req.user.id },
    { title, subject, description }, { new: true, runValidators: true });
  lesson ? res.json(lesson) : res.status(404).json({ message: 'Lesson not found' });
});
router.delete('/:id', protect('teacher'), async (req, res) => {
  const lesson = await Lesson.findOneAndDelete({ _id: req.params.id, teacherId: req.user.id });
  if (!lesson) return res.status(404).json({ message: 'Lesson not found' });
  await fs.unlink('.' + lesson.mediaUrl).catch(() => {});
  await History.deleteMany({ lessonId: lesson._id });
  res.json({ message: 'Lesson deleted' });
});
export default router;
