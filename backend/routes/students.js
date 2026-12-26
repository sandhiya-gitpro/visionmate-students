import { Router } from 'express';
import { User, History } from '../models/index.js';
import { protect } from '../middleware/auth.js';
const router = Router();
router.use(protect('student'));

router.get('/profile', async (req, res) => res.json(await User.findById(req.user.id).select('-password')));
router.get('/history', async (req, res) =>
  res.json(await History.find({ studentId: req.user.id }).sort('-lastAccessed').populate('lessonId')));
router.post('/history', async (req, res) => {
  const { lessonId, progress } = req.body;
  await History.findOneAndUpdate({ studentId: req.user.id, lessonId },
    { listeningProgress: progress, lastAccessed: new Date() }, { upsert: true, runValidators: true });
  res.sendStatus(204);
});
export default router;
