import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import lessons from './routes/lessons.js';
import students from './routes/students.js';
import ai from './routes/ai.js';

const app = express();
app.use(cors(), express.json());
app.use('/uploads', express.static('uploads'));
app.use('/api/auth', auth);
app.use('/api/lessons', lessons);
app.use('/api/students', students);
app.use('/api/ai', ai);
// Express 5 sends errors from async routes here
app.use((err, req, res, next) => {
  console.error(err);
  const bad = ['ValidationError', 'CastError', 'MulterError'].includes(err.name);
  const status = bad ? 400 : err.status || 500;
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

await mongoose.connect(process.env.MONGO_URI);
app.listen(process.env.PORT || 5000, () => console.log('API running'));
