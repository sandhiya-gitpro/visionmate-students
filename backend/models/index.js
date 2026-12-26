import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = (ref) => ({ type: Schema.Types.ObjectId, ref, required: true });
const text = { type: String, required: true, trim: true };

export const User = model('User', new Schema({
  name: text,
  email: { ...text, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'teacher'], required: true }
}, { timestamps: true }));

export const Lesson = model('Lesson', new Schema({
  title: text, subject: text, description: text,
  mediaUrl: text, mediaType: { type: String, enum: ['audio', 'video'] },
  teacherId: id('User')
}, { timestamps: true }));

export const History = model('History', new Schema({
  studentId: id('User'), lessonId: id('Lesson'),
  lastAccessed: Date, listeningProgress: { type: Number, default: 0, min: 0 }
}));
