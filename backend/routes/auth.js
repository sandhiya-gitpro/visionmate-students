import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
const router = Router();

const reply = (res, user) => res.json({
  token: jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { name: user.name, role: user.role }
});

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ message: 'Enter a valid email and a password of 8+ characters' });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: 'Email already registered' });
  // Only the hash is stored, never the password
  reply(res, await User.create({ name, email, role, password: await bcrypt.hash(password, 10) }));
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password), user.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  reply(res, user);
});
export default router;
